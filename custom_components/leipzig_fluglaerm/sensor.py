"""One independent update coordinator per municipal station."""
from datetime import datetime, timedelta
import asyncio
import logging
from zoneinfo import ZoneInfo

from aiohttp import ClientError
from homeassistant.components import persistent_notification
from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.storage import Store
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity, DataUpdateCoordinator, UpdateFailed

from . import DOMAIN
from .dfld import DEFAULT, STATIONS, daily_url, parse_daily, flagged_hours

LOGGER = logging.getLogger(__name__)
BERLIN = ZoneInfo("Europe/Berlin")
METRICS = {
    "count": ("Erkannte Überflüge heute", None, "mdi:airplane"),
    "night": ("Nacht und Kernnacht heute", None, "mdi:weather-night"),
    "peak": ("Maximalpegel Überflüge heute", "dB(A)", "mdi:volume-high"),
    "aircraft_lden": ("Fluglärm Lden heute", "dB(A)", "mdi:airplane-landing"),
    "ambient_leq": ("Gesamtlärm Leq3 heute", "dB(A)", "mdi:waveform"),
    "last_time": ("Letzter Überflug heute (Ortszeit)", None, "mdi:clock-outline"),
    "last_peak": ("Pegel letzter Überflug heute", "dB(A)", "mdi:volume-medium"),
    "date": ("Messtag", None, "mdi:calendar"),
}


class Station(DataUpdateCoordinator):
    def __init__(self, hass, entry, station):
        super().__init__(hass, LOGGER, name=f"DFLD {station}", config_entry=entry,
                         update_interval=timedelta(minutes=15), always_update=False)
        self.station = station
        self.store = Store(hass, 1, f"{DOMAIN}.{station}")
        self.history = {}
        self.day_db = entry.options.get("day_db", 70)
        self.night_db = entry.options.get("night_db", 60)
        self.notify = entry.options.get("notify", True)
        self.alert_store = Store(hass, 1, f"{DOMAIN}.alerts.{station}")
        self.sent = None
        self.enabled_codes = entry.options.get("stations", DEFAULT)

    async def _async_update_data(self):
        day = datetime.now(BERLIN).date()
        current = await self.fetch(day)
        if self.notify:
            await self.check_alerts(current)
        return current

    async def check_alerts(self, record):
        if self.sent is None:
            self.sent = await self.alert_store.async_load() or {}
        day = record["date"]
        alerts = flagged_hours(record["events"], self.day_db, self.night_db)
        if not alerts:
            return
        key = day.isoformat()
        values = {str(hour): peak for hour, (peak, _) in alerts.items()}
        if self.sent.get(key) == values:
            return
        rows = [f"- {hour:02d} Uhr · {peak:g} dB(A) über Prüfwert {limit:g} dB(A)"
                for hour, (peak, limit) in sorted(alerts.items())]
        persistent_notification.async_create(
            self.hass,
            f"{day:%d.%m.%Y} · DFLD-Stundenmaxima\n\n" + "\n".join(rows)
            + "\n\nPersönlicher Hinweis, kein Nachweis eines Rechtsverstoßes. "
            + "[Messdaten und E-Mail-Entwurf](/fluglaerm-leipzig)",
            title=f"Fluglärm {STATIONS[self.station]} · Prüfwert überschritten",
            notification_id=f"{DOMAIN}_{self.station}_{key}",
        )
        self.sent[key] = values
        self.sent = dict(sorted(self.sent.items())[-3:])
        await self.alert_store.async_save(self.sent)

    async def fetch(self, day):
        try:
            async with asyncio.timeout(15):
                async with async_get_clientsession(self.hass).get(
                    daily_url(self.station, day)
                ) as response:
                    response.raise_for_status()
                    html = await response.text(errors="replace")
            return await self.hass.async_add_executor_job(parse_daily, html, self.station, day)
        except (ClientError, TimeoutError, ValueError) as err:
            raise UpdateFailed(f"DFLD {self.station}: {err}") from err


    async def backfill(self):
        """Cache completed days separately from the live polling loop."""
        self.history = await self.store.async_load() or {}
        while True:
            now = datetime.now(BERLIN)
            days = [now.date() - timedelta(days=i) for i in range(1, 8)]
            keep = {day.isoformat() for day in days}
            self.history = {k: v for k, v in self.history.items() if k in keep}
            self.async_update_listeners()
            for day in days:
                key = day.isoformat()
                if key in self.history:
                    continue
                await asyncio.sleep(1)
                try:
                    record = await self.fetch(day)
                    if self.notify and day == days[0] and now.hour == 0:
                        await self.check_alerts(record)
                except UpdateFailed as err:
                    LOGGER.debug("Archive %s: %s", key, err)
                    continue
                self.history[key] = {**record, "date": key}
                self.async_update_listeners()
            await self.store.async_save(self.history)
            # Retry gaps hourly and roll over soon after local midnight.
            now = datetime.now(BERLIN)
            midnight = datetime.combine(now.date() + timedelta(days=1), datetime.min.time(), BERLIN)
            await asyncio.sleep(min(3600, midnight.timestamp() - now.timestamp() + 60))


async def async_setup_entry(hass, entry, async_add_entities):
    stations = [Station(hass, entry, code) for code in entry.options.get("stations", DEFAULT)]
    await asyncio.gather(*(station.async_refresh() for station in stations))
    for station in stations:
        entry.async_create_background_task(hass, station.backfill(), f"DFLD archive {station.station}")
    async_add_entities(Reading(station, key) for station in stations for key in METRICS)


class Reading(CoordinatorEntity, SensorEntity):
    _attr_has_entity_name = True
    _attr_attribution = "Deutscher Fluglärmdienst e. V. (DFLD) / Stadt Leipzig"

    def __init__(self, coordinator, key):
        super().__init__(coordinator)
        station = coordinator.station
        self.key = key
        self._attr_unique_id = f"{DOMAIN}_{station}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, station)}, name=f"Fluglärm {STATIONS[station]}",
            manufacturer="Stadt Leipzig" if station in DEFAULT else "DFLD", model=f"DFLD 009/{station}",
            configuration_url=f"https://www.dfld.de/Mess.php?R=9&S={station}",
        )
        self._attr_name, self._attr_native_unit_of_measurement, self._attr_icon = METRICS[key]
        if key == "date":
            self._attr_device_class = SensorDeviceClass.DATE
        elif key != "last_time":
            self._attr_state_class = SensorStateClass.MEASUREMENT

    _unrecorded_attributes = frozenset({"dfld_days", "dfld_current"})

    @property
    def extra_state_attributes(self):
        if self.key != "date":
            return None
        current = self.coordinator.data
        return {
            "dfld_limits": [self.coordinator.day_db, self.coordinator.night_db],
            "dfld_enabled": self.coordinator.enabled_codes,
            "dfld_station": self.coordinator.station,
            "dfld_days": self.coordinator.history.copy(),
            "dfld_current": {**current, "date": current["date"].isoformat()} if current else None,
        }

    @property
    def native_value(self):
        return self.coordinator.data[self.key] if self.coordinator.data else None

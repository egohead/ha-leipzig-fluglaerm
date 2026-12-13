"""One independent update coordinator per municipal station."""
from datetime import datetime, timedelta
import asyncio
import logging
from zoneinfo import ZoneInfo

from aiohttp import ClientError
from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity, DataUpdateCoordinator, UpdateFailed

from . import DOMAIN
from .dfld import STATIONS, daily_url, parse_daily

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

    async def _async_update_data(self):
        day = datetime.now(BERLIN).date()
        try:
            async with asyncio.timeout(25):
                async with async_get_clientsession(self.hass).get(
                    daily_url(self.station, day)
                ) as response:
                    response.raise_for_status()
                    html = await response.text(errors="replace")
            return await self.hass.async_add_executor_job(parse_daily, html, self.station, day)
        except (ClientError, TimeoutError, ValueError) as err:
            raise UpdateFailed(f"DFLD {self.station}: {err}") from err


async def async_setup_entry(hass, entry, async_add_entities):
    stations = [Station(hass, entry, code) for code in STATIONS]
    await asyncio.gather(*(station.async_refresh() for station in stations))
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
            manufacturer="Stadt Leipzig", model=f"DFLD 009/{station}",
            configuration_url=f"https://www.dfld.de/Mess.php?R=9&S={station}",
        )
        self._attr_name, self._attr_native_unit_of_measurement, self._attr_icon = METRICS[key]
        if key == "date":
            self._attr_device_class = SensorDeviceClass.DATE
        elif key != "last_time":
            self._attr_state_class = SensorStateClass.MEASUREMENT

    @property
    def native_value(self):
        return self.coordinator.data[self.key] if self.coordinator.data else None

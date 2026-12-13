"""Fluglärm Leipzig."""
from pathlib import Path

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.const import Platform

DOMAIN = "leipzig_fluglaerm"
PANEL = "fluglaerm-leipzig"
URL = "/leipzig_fluglaerm/dashboard-1.2.0.js"


async def async_setup_entry(hass, entry):
    if URL not in hass.data:
        await hass.http.async_register_static_paths([
            StaticPathConfig(URL, str(Path(__file__).with_name("dashboard.js")), False)
        ])
        hass.data[URL] = True
    frontend.add_extra_js_url(hass, URL)
    if not frontend.async_panel_exists(hass, PANEL):
        await panel_custom.async_register_panel(
            hass, PANEL, "leipzig-noise-panel", sidebar_title="Fluglärm",
            sidebar_icon="mdi:airplane-landing", module_url=URL,
        )
        entry.async_on_unload(lambda: frontend.async_remove_panel(hass, PANEL))
    entry.async_on_unload(lambda: frontend.remove_extra_js_url(hass, URL))
    await hass.config_entries.async_forward_entry_setups(entry, [Platform.SENSOR])
    return True


async def async_unload_entry(hass, entry):
    return await hass.config_entries.async_unload_platforms(entry, [Platform.SENSOR])

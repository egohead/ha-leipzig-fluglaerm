"""Configure Leipzig noise monitoring stations."""
import voluptuous as vol
from homeassistant.config_entries import ConfigFlow, OptionsFlowWithReload
from homeassistant.core import callback
from homeassistant.helpers.selector import SelectSelector, SelectSelectorConfig, SelectSelectorMode

from .dfld import DEFAULT, STATIONS

from . import DOMAIN


class LeipzigFlow(ConfigFlow, domain=DOMAIN):
    async def async_step_user(self, user_input=None):
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        if user_input is None:
            return self.async_show_form(step_id="user", data_schema=vol.Schema({}))
        return self.async_create_entry(title="Fluglärm Leipzig", data={})

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return StationOptions()


class StationOptions(OptionsFlowWithReload):
    async def async_step_init(self, user_input=None):
        errors = {}
        if user_input is not None:
            if user_input.get("stations"):
                return self.async_create_entry(data=user_input)
            errors["base"] = "choose_one"
        options = [{"label": label, "value": code} for code, label in STATIONS.items()]
        settings = self.config_entry.options
        schema = vol.Schema({
            vol.Required("day_db", default=settings.get("day_db", 70)): vol.All(vol.Coerce(int), vol.Range(min=30,max=130)),
            vol.Required("night_db", default=settings.get("night_db", 60)): vol.All(vol.Coerce(int), vol.Range(min=30,max=130)),
            vol.Required("notify", default=settings.get("notify", True)): bool,
            vol.Required("stations", default=self.config_entry.options.get("stations", DEFAULT)):
                SelectSelector(SelectSelectorConfig(options=options, multiple=True,
                                                    mode=SelectSelectorMode.LIST))
        })
        return self.async_show_form(step_id="init", data_schema=schema, errors=errors)

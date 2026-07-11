import { UserPreferencesItem } from "@/lib/validation/user-preferences/user-preferences.schema.js";
import { PreferencesSelect } from "@/database/repositories/user-preferences/user-preferences.repository.const.js";

export const mapUserPreferences = (
    prefs: PreferencesSelect
): UserPreferencesItem => ({
    displayCurrency: prefs.displayCurrency,
    defaultFeeRate: prefs.defaultFeeRate
        ? prefs.defaultFeeRate.toString()
        : null,
    theme: prefs.theme,
    telegramConnected: prefs.telegramChatId !== null,
});

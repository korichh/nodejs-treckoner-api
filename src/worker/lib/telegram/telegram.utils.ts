import { TELEGRAM_API_BASE_URL } from "./telegram.const.js";

export const getTelegramApiUrl = (botToken: string, method: string): string =>
    `${TELEGRAM_API_BASE_URL}/bot${botToken}/${method}`;

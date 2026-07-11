import { timingSafeEqual } from "crypto";
import {
    TELEGRAM_API_BASE_URL,
    TELEGRAM_LINK_TOKEN_PREFIX,
} from "./telegram.const.js";

export const getTelegramApiUrl = (botToken: string, method: string): string =>
    `${TELEGRAM_API_BASE_URL}/bot${botToken}/${method}`;

export const getTelegramLinkTokenKey = (token: string): string =>
    `${TELEGRAM_LINK_TOKEN_PREFIX}:${token}`;

export const isValidTelegramWebhookSecret = (
    secretToken: string | undefined,
    expectedSecret: string
): boolean => {
    if (!secretToken) {
        return false;
    }

    const expected = Buffer.from(expectedSecret);
    const actual = Buffer.from(secretToken);

    return (
        expected.length === actual.length && timingSafeEqual(expected, actual)
    );
};

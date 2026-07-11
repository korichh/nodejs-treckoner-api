import axios from "axios";
import { Redis } from "ioredis";
import { randomBytes } from "crypto";
import { IncomingHttpHeaders } from "http";
import { EnvConfig } from "@/plugins/env.js";
import { UnauthorizedError } from "@/lib/errors/errors.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { localization } from "@/lib/localization/localization.js";
import { TelegramUpdate } from "@/lib/domain/telegram/telegram.types.js";
import { TELEGRAM_START_COMMAND_PATTERN } from "@/lib/domain/telegram/telegram.const.js";
import { TELEGRAM_LINK_TOKEN_TTL_SECONDS } from "@/lib/domain/telegram/telegram.const.js";
import { UserPreferencesRepository } from "@/database/repositories/user-preferences/user-preferences.repository.js";
import {
    getTelegramApiUrl,
    getTelegramLinkTokenKey,
    isValidTelegramWebhookSecret,
} from "@/lib/domain/telegram/telegram.utils.js";
import {
    LinkTelegramResponse,
    TelegramWebhookResponse,
    UnlinkTelegramResponse,
} from "@/lib/validation/telegram/telegram.schema.js";

export type TelegramService = {
    createLink: (args: { userId: string }) => Promise<LinkTelegramResponse>;

    unlink: (args: { userId: string }) => Promise<UnlinkTelegramResponse>;

    handleWebhook: (args: {
        headers: IncomingHttpHeaders;
        body: TelegramUpdate;
    }) => Promise<TelegramWebhookResponse>;
};

export const createTelegramService = (
    config: EnvConfig,
    redis: Redis,
    userPreferencesRepository: UserPreferencesRepository
): TelegramService => {
    const sendMessage = async (chatId: number, text: string) => {
        await axios.post(
            getTelegramApiUrl(config.TELEGRAM_BOT_TOKEN, "sendMessage"),
            { chat_id: chatId, text }
        );
    };

    return {
        createLink: async ({ userId }) => {
            // eslint-disable-next-line no-magic-numbers
            const token = randomBytes(24).toString("hex");

            await redis.set(
                getTelegramLinkTokenKey(token),
                userId,
                "EX",
                TELEGRAM_LINK_TOKEN_TTL_SECONDS
            );

            return {
                message: localization.telegram.link,
                data: {
                    linkUrl: `https://t.me/${config.TELEGRAM_BOT_USERNAME}?start=${token}`,
                },
            };
        },

        unlink: async ({ userId }) => {
            await userPreferencesRepository.updatePreferences(userId, {
                telegramChatId: null,
            });

            return { message: localization.telegram.unlink };
        },

        handleWebhook: async ({ headers, body }) => {
            const secretToken = String(
                headers["x-telegram-bot-api-secret-token"]
            );

            if (
                !isValidTelegramWebhookSecret(
                    secretToken,
                    config.TELEGRAM_WEBHOOK_SECRET
                )
            ) {
                throw UnauthorizedError(
                    localization.telegram.invalidWebhookSecret
                );
            }

            const text = body.message?.text;
            const chatId = body.message?.chat?.id;

            if (!text || chatId === undefined) {
                return { ok: true };
            }

            const match = TELEGRAM_START_COMMAND_PATTERN.exec(text);

            if (!match) {
                return { ok: true };
            }

            const key = getTelegramLinkTokenKey(match[1]);
            const userId = await redis.get(key);

            if (!userId) {
                return { ok: true };
            }

            await redis.del(key);

            await userPreferencesRepository.updatePreferences(userId, {
                telegramChatId: chatId.toString(),
            });

            await sendMessage(chatId, localization.telegram.linked);

            return { ok: true };
        },
    };
};

addDIResolverName(createTelegramService, "telegramService");

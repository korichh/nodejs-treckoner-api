import axios from "axios";
import { AlertDirectionEnum } from "@prisma/client";
import { getTelegramApiUrl } from "./telegram.utils.js";
import { WorkerEnvConfig } from "@/worker/lib/env/env.js";

export type TelegramService = {
    sendPriceAlertTelegram: (args: {
        chatId: string;
        symbol: string;
        direction: AlertDirectionEnum;
        targetPrice: string;
        actualPrice: string;
        note?: string | null;
    }) => Promise<void>;
};

export const createTelegramService = (
    config: WorkerEnvConfig
): TelegramService => {
    const sendMessage = async (chatId: string, text: string) => {
        await axios.post(
            getTelegramApiUrl(config.TELEGRAM_BOT_TOKEN, "sendMessage"),
            { chat_id: chatId, text }
        );
    };

    return {
        sendPriceAlertTelegram: async ({
            chatId,
            symbol,
            direction,
            targetPrice,
            actualPrice,
            note,
        }) => {
            const comparator =
                direction === AlertDirectionEnum.Above ? "above" : "below";

            const lines = [
                "🔔 Price alert triggered",
                `${symbol} is now ${comparator} ${targetPrice} (current: ${actualPrice})`,
            ];

            if (note) {
                lines.push(`Note: ${note}`);
            }

            await sendMessage(chatId, lines.join("\n"));
        },
    };
};

import { AlertDirectionEnum } from "@prisma/client";

export enum TelegramWorkerJob {
    SendPriceAlertTelegram = "send-price-alert-telegram",
}

export type TelegramJobPayloads = {
    [TelegramWorkerJob.SendPriceAlertTelegram]: {
        chatId: string;
        symbol: string;
        direction: AlertDirectionEnum;
        targetPrice: string;
        actualPrice: string;
        note?: string | null;
    };
};

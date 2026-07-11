import { TelegramService } from "@/worker/lib/telegram/telegram.service.js";
import { TelegramJobPayloads, TelegramWorkerJob } from "../telegram.types.js";

export const sendPriceAlertTelegramJob = async (
    payload: TelegramJobPayloads[TelegramWorkerJob.SendPriceAlertTelegram],
    telegramService: TelegramService
) => {
    await telegramService.sendPriceAlertTelegram(payload);
};

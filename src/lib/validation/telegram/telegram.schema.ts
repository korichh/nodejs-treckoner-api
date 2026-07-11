import { z } from "zod";

export const linkTelegramResponseSchema = z.object({
    message: z.string(),
    data: z.object({ linkUrl: z.string() }),
});

export type LinkTelegramResponse = z.infer<typeof linkTelegramResponseSchema>;

export const unlinkTelegramResponseSchema = z.object({
    message: z.string(),
});

export type UnlinkTelegramResponse = z.infer<
    typeof unlinkTelegramResponseSchema
>;

export const telegramWebhookResponseSchema = z.object({
    ok: z.boolean(),
});

export type TelegramWebhookResponse = z.infer<
    typeof telegramWebhookResponseSchema
>;

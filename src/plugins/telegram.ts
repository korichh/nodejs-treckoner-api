import axios from "axios";
import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";
import { FastifyPlugin } from "@/lib/fastify/fastify.constant.js";
import { getTelegramApiUrl } from "@/lib/domain/telegram/telegram.utils.js";

// Re-registers the webhook URL with Telegram on every boot, so a rotating
// tunnel URL (e.g. ngrok in local dev) stays in sync with .env without a
// manual step.
const configureTelegram = async (fastify: FastifyInstance) => {
    if (!fastify.config.TELEGRAM_WEBHOOK_URL) {
        return;
    }

    fastify.addHook("onReady", async () => {
        try {
            await axios.post(
                getTelegramApiUrl(
                    fastify.config.TELEGRAM_BOT_TOKEN,
                    "setWebhook"
                ),
                {
                    url: fastify.config.TELEGRAM_WEBHOOK_URL,
                    secret_token: fastify.config.TELEGRAM_WEBHOOK_SECRET,
                }
            );
        } catch (err) {
            fastify.log.error({ err }, "Failed to register Telegram webhook");
        }
    });
};

export default fp(configureTelegram, {
    name: FastifyPlugin.Telegram,
    dependencies: [FastifyPlugin.Env],
});

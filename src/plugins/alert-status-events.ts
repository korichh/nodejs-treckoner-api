import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";
import { FastifyPlugin } from "@/lib/fastify/fastify.constant.js";
import { ALERT_STATUS_CHANGED_CHANNEL } from "@/lib/domain/alert/alert.const.js";

export type AlertStatusListener = () => void;

export type AlertStatusEvents = {
    subscribe: (alertId: string, listener: AlertStatusListener) => void;
    unsubscribe: (alertId: string, listener: AlertStatusListener) => void;
};

// Worker publishes here whenever it flips an alert's status (trigger/rearm)
// so open SSE connections can push a corrected update immediately, instead
// of waiting for/inferring it from the next price tick.
const configureAlertStatusEvents = async (fastify: FastifyInstance) => {
    const subscriber = fastify.redis.duplicate();
    const listenersByAlertId = new Map<string, Set<AlertStatusListener>>();

    subscriber.on("message", (_channel: string, message: string) => {
        const { alertId }: { alertId: string } = JSON.parse(message);

        listenersByAlertId.get(alertId)?.forEach((listener) => listener());
    });

    await subscriber.subscribe(ALERT_STATUS_CHANGED_CHANNEL);

    const alertStatusEvents: AlertStatusEvents = {
        subscribe: (alertId, listener) => {
            let listeners = listenersByAlertId.get(alertId);

            if (!listeners) {
                listeners = new Set();
                listenersByAlertId.set(alertId, listeners);
            }

            listeners.add(listener);
        },

        unsubscribe: (alertId, listener) => {
            const listeners = listenersByAlertId.get(alertId);

            if (!listeners) {
                return;
            }

            listeners.delete(listener);

            if (listeners.size === 0) {
                listenersByAlertId.delete(alertId);
            }
        },
    };

    fastify.decorate("alertStatusEvents", alertStatusEvents);

    fastify.addHook("onClose", async () => {
        await subscriber.quit();
    });
};

export default fp(configureAlertStatusEvents, {
    name: FastifyPlugin.AlertStatusEvents,
    dependencies: [FastifyPlugin.Redis],
});

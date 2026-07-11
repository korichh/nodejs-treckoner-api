import { AlertService } from "./alert.service.js";
import { initSse, writeSse } from "@/lib/sse/sse.js";
import { FastifyReply, FastifyRequest } from "fastify";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { PortfolioIdParam } from "@/lib/validation/trade/trade.schema.js";
import {
    AlertParam,
    CreateAlertBody,
    ListAlertsQuery,
    UpdateAlertBody,
} from "@/lib/validation/alert/alert.schema.js";

export type AlertHandler = {
    createAlert: (
        request: FastifyRequest<{
            Params: PortfolioIdParam;
            Body: CreateAlertBody;
        }>,
        reply: FastifyReply
    ) => Promise<void>;

    listAlerts: (
        request: FastifyRequest<{
            Params: PortfolioIdParam;
            Querystring: ListAlertsQuery;
        }>,
        reply: FastifyReply
    ) => Promise<void>;

    cancelAlert: (
        request: FastifyRequest<{ Params: AlertParam }>,
        reply: FastifyReply
    ) => Promise<void>;

    updateAlert: (
        request: FastifyRequest<{
            Params: AlertParam;
            Body: UpdateAlertBody;
        }>,
        reply: FastifyReply
    ) => Promise<void>;

    deleteAlert: (
        request: FastifyRequest<{ Params: AlertParam }>,
        reply: FastifyReply
    ) => Promise<void>;

    listAlertsStream: (
        request: FastifyRequest<{
            Params: PortfolioIdParam;
            Querystring: ListAlertsQuery;
        }>,
        reply: FastifyReply
    ) => Promise<void>;

    getAlertFilters: (
        request: FastifyRequest<{ Params: PortfolioIdParam }>,
        reply: FastifyReply
    ) => Promise<void>;
};

export const createAlertHandler = (
    alertService: AlertService
): AlertHandler => ({
    createAlert: async (request, reply) => {
        const data = await alertService.createAlert({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            input: request.body,
        });

        reply.status(201).send(data);
    },

    listAlerts: async (request, reply) => {
        const data = await alertService.listAlerts({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            query: request.query,
        });

        reply.send(data);
    },

    cancelAlert: async (request, reply) => {
        const data = await alertService.cancelAlert({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            alertId: request.params.alertId,
        });

        reply.send(data);
    },

    updateAlert: async (request, reply) => {
        const data = await alertService.updateAlert({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            alertId: request.params.alertId,
            input: request.body,
        });

        reply.send(data);
    },

    deleteAlert: async (request, reply) => {
        const data = await alertService.deleteAlert({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            alertId: request.params.alertId,
        });

        reply.send(data);
    },

    listAlertsStream: async (request, reply) => {
        const { data, unsubscribe } = await alertService.listAlertsStream({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            query: request.query,
            onUpdate: (updated) => writeSse(reply, "update", updated),
        });

        const stopHeartbeat = initSse(reply);
        writeSse(reply, "snapshot", data);

        request.raw.on("close", () => {
            stopHeartbeat();
            unsubscribe();
        });
    },

    getAlertFilters: async (request, reply) => {
        const data = await alertService.getAlertFilters({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
        });

        reply.send(data);
    },
});

addDIResolverName(createAlertHandler, "alertHandler");

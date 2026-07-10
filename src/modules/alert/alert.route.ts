import { FastifyInstance } from "fastify";
import { AlertHandler } from "./alert.handler.js";
import { PaymentPlanEnum, PlatformRoleEnum } from "@prisma/client";
import { portfolioIdParamSchema } from "@/lib/validation/trade/trade.schema.js";
import {
    alertFiltersResponseSchema,
    alertParamSchema,
    cancelAlertResponseSchema,
    createAlertBodySchema,
    createAlertResponseSchema,
    deleteAlertResponseSchema,
    listAlertsQuerySchema,
    listAlertsResponseSchema,
    updateAlertBodySchema,
    updateAlertResponseSchema,
} from "@/lib/validation/alert/alert.schema.js";

enum AlertRoutes {
    ByIdAlerts = "/:portfolioId/alerts",
    ByIdAlertsByAlertId = "/:portfolioId/alerts/:alertId",
    ByIdAlertsCancel = "/:portfolioId/alerts/:alertId/cancel",
    ByIdAlertsStream = "/:portfolioId/alerts/stream",
    ByIdAlertsFilters = "/:portfolioId/alerts/filters",
}

export const createAlertRoutes = (
    fastify: FastifyInstance,
    alertHandler: AlertHandler
) => {
    fastify.get(
        AlertRoutes.ByIdAlerts,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkAccess,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["alert"],
                summary: "List price alerts",
                params: portfolioIdParamSchema,
                querystring: listAlertsQuerySchema,
                response: { 200: listAlertsResponseSchema },
            },
        },
        alertHandler.listAlerts
    );

    fastify.post(
        AlertRoutes.ByIdAlerts,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkAccess,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["alert"],
                summary: "Create price alert",
                params: portfolioIdParamSchema,
                body: createAlertBodySchema,
                response: { 201: createAlertResponseSchema },
            },
        },
        alertHandler.createAlert
    );

    fastify.post(
        AlertRoutes.ByIdAlertsCancel,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkAccess,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["alert"],
                summary: "Cancel an active price alert",
                params: alertParamSchema,
                response: { 200: cancelAlertResponseSchema },
            },
        },
        alertHandler.cancelAlert
    );

    fastify.patch(
        AlertRoutes.ByIdAlertsByAlertId,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkAccess,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["alert"],
                summary:
                    "Update a price alert - also reactivates a cancelled or triggered alert back to Active",
                params: alertParamSchema,
                body: updateAlertBodySchema,
                response: { 200: updateAlertResponseSchema },
            },
        },
        alertHandler.updateAlert
    );

    fastify.delete(
        AlertRoutes.ByIdAlertsByAlertId,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkAccess,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["alert"],
                summary:
                    "Permanently delete a cancelled or triggered price alert",
                params: alertParamSchema,
                response: { 200: deleteAlertResponseSchema },
            },
        },
        alertHandler.deleteAlert
    );

    fastify.get(
        AlertRoutes.ByIdAlertsStream,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkAccess,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["alert"],
                summary: "Stream live price alert progress for a portfolio",
                params: portfolioIdParamSchema,
                querystring: listAlertsQuerySchema,
            },
        },
        alertHandler.listAlertsStream
    );

    fastify.get(
        AlertRoutes.ByIdAlertsFilters,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkAccess,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["alert"],
                summary: "Get available alert filter options",
                params: portfolioIdParamSchema,
                response: { 200: alertFiltersResponseSchema },
            },
        },
        alertHandler.getAlertFilters
    );
};

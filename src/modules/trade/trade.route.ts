import { FastifyInstance } from "fastify";
import { TradeHandler } from "./trade.handler.js";
import { PaymentPlanEnum, PlatformRoleEnum } from "@prisma/client";
import {
    assetParamSchema,
    createTradeBodySchema,
    createTradeResponseSchema,
    deleteTradeResponseSchema,
    getAssetResponseSchema,
    getTradeResponseSchema,
    listAssetsQuerySchema,
    listAssetsResponseSchema,
    listTradesQuerySchema,
    listTradesResponseSchema,
    portfolioIdParamSchema,
    tradeFiltersResponseSchema,
    tradeParamSchema,
    updateTradeBodySchema,
    updateTradeResponseSchema,
} from "@/lib/validation/trade/trade.schema.js";

enum TradeRoutes {
    ByIdTrades = "/:portfolioId/trades",
    ByIdTradesFilters = "/:portfolioId/trades/filters",
    ByIdTradesByTradeId = "/:portfolioId/trades/:tradeId",
    ByIdAssets = "/:portfolioId/assets",
    ByIdAssetsByAssetId = "/:portfolioId/assets/:assetId",
    ByIdAssetsStream = "/:portfolioId/assets/stream",
    ByIdAssetsByAssetIdStream = "/:portfolioId/assets/:assetId/stream",
}

export const createTradeRoutes = (
    fastify: FastifyInstance,
    tradeHandler: TradeHandler
) => {
    fastify.get(
        TradeRoutes.ByIdTrades,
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
                tags: ["trade"],
                summary: "List trades",
                params: portfolioIdParamSchema,
                querystring: listTradesQuerySchema,
                response: { 200: listTradesResponseSchema },
            },
        },
        tradeHandler.listTrades
    );

    fastify.get(
        TradeRoutes.ByIdTradesFilters,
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
                tags: ["trade"],
                summary: "Get trade filters",
                params: portfolioIdParamSchema,
                response: { 200: tradeFiltersResponseSchema },
            },
        },
        tradeHandler.getTradeFilters
    );

    fastify.get(
        TradeRoutes.ByIdTradesByTradeId,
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
                tags: ["trade"],
                summary: "Get trade",
                params: tradeParamSchema,
                response: { 200: getTradeResponseSchema },
            },
        },
        tradeHandler.getTrade
    );

    fastify.post(
        TradeRoutes.ByIdTrades,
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
                tags: ["trade"],
                summary: "Create trade",
                params: portfolioIdParamSchema,
                body: createTradeBodySchema,
                response: { 201: createTradeResponseSchema },
            },
        },
        tradeHandler.createTrade
    );

    fastify.patch(
        TradeRoutes.ByIdTradesByTradeId,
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
                tags: ["trade"],
                summary: "Update trade",
                params: tradeParamSchema,
                body: updateTradeBodySchema,
                response: { 200: updateTradeResponseSchema },
            },
        },
        tradeHandler.updateTrade
    );

    fastify.delete(
        TradeRoutes.ByIdTradesByTradeId,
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
                tags: ["trade"],
                summary: "Delete trade",
                params: tradeParamSchema,
                response: { 200: deleteTradeResponseSchema },
            },
        },
        tradeHandler.deleteTrade
    );

    fastify.get(
        TradeRoutes.ByIdAssets,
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
                tags: ["asset"],
                summary: "List assets",
                params: portfolioIdParamSchema,
                querystring: listAssetsQuerySchema,
                response: { 200: listAssetsResponseSchema },
            },
        },
        tradeHandler.listAssets
    );

    fastify.get(
        TradeRoutes.ByIdAssetsByAssetId,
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
                tags: ["asset"],
                summary: "Get asset",
                params: assetParamSchema,
                response: { 200: getAssetResponseSchema },
            },
        },
        tradeHandler.getAsset
    );

    fastify.get(
        TradeRoutes.ByIdAssetsStream,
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
                tags: ["asset"],
                summary: "Stream live asset prices for a portfolio",
                params: portfolioIdParamSchema,
                querystring: listAssetsQuerySchema,
            },
        },
        tradeHandler.listAssetsStream
    );

    fastify.get(
        TradeRoutes.ByIdAssetsByAssetIdStream,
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
                tags: ["asset"],
                summary: "Stream live price for a single asset",
                params: assetParamSchema,
            },
        },
        tradeHandler.getAssetStream
    );
};

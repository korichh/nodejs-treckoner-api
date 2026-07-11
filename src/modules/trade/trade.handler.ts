import { TradeService } from "./trade.service.js";
import { initSse, writeSse } from "@/lib/sse/sse.js";
import { FastifyReply, FastifyRequest } from "fastify";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import {
    AssetParam,
    CreateTradeBody,
    ListAssetsQuery,
    ListTradesQuery,
    PortfolioIdParam,
    TradeParam,
    UpdateTradeBody,
} from "@/lib/validation/trade/trade.schema.js";

export type TradeHandler = {
    listTrades: (
        request: FastifyRequest<{
            Params: PortfolioIdParam;
            Querystring: ListTradesQuery;
        }>,
        reply: FastifyReply
    ) => Promise<void>;

    getTradeFilters: (
        request: FastifyRequest<{ Params: PortfolioIdParam }>,
        reply: FastifyReply
    ) => Promise<void>;

    createTrade: (
        request: FastifyRequest<{
            Params: PortfolioIdParam;
            Body: CreateTradeBody;
        }>,
        reply: FastifyReply
    ) => Promise<void>;

    updateTrade: (
        request: FastifyRequest<{ Params: TradeParam; Body: UpdateTradeBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    deleteTrade: (
        request: FastifyRequest<{ Params: TradeParam }>,
        reply: FastifyReply
    ) => Promise<void>;

    listAssets: (
        request: FastifyRequest<{
            Params: PortfolioIdParam;
            Querystring: ListAssetsQuery;
        }>,
        reply: FastifyReply
    ) => Promise<void>;

    getAsset: (
        request: FastifyRequest<{ Params: AssetParam }>,
        reply: FastifyReply
    ) => Promise<void>;

    getTrade: (
        request: FastifyRequest<{ Params: TradeParam }>,
        reply: FastifyReply
    ) => Promise<void>;

    listAssetsStream: (
        request: FastifyRequest<{
            Params: PortfolioIdParam;
            Querystring: ListAssetsQuery;
        }>,
        reply: FastifyReply
    ) => Promise<void>;

    getAssetStream: (
        request: FastifyRequest<{ Params: AssetParam }>,
        reply: FastifyReply
    ) => Promise<void>;
};

export const createTradeHandler = (
    tradeService: TradeService
): TradeHandler => ({
    listTrades: async (request, reply) => {
        const data = await tradeService.listTrades({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            query: request.query,
        });

        reply.send(data);
    },

    getTradeFilters: async (request, reply) => {
        const data = await tradeService.getTradeFilters({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
        });

        reply.send(data);
    },

    createTrade: async (request, reply) => {
        const data = await tradeService.createTrade({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            input: request.body,
        });

        reply.status(201).send(data);
    },

    updateTrade: async (request, reply) => {
        const data = await tradeService.updateTrade({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            tradeId: request.params.tradeId,
            input: request.body,
        });

        reply.send(data);
    },

    deleteTrade: async (request, reply) => {
        const data = await tradeService.deleteTrade({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            tradeId: request.params.tradeId,
        });

        reply.send(data);
    },

    listAssets: async (request, reply) => {
        const data = await tradeService.listAssets({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            query: request.query,
        });

        reply.send(data);
    },

    getAsset: async (request, reply) => {
        const data = await tradeService.getAsset({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            assetId: request.params.assetId,
        });

        reply.send(data);
    },

    getTrade: async (request, reply) => {
        const data = await tradeService.getTrade({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            tradeId: request.params.tradeId,
        });

        reply.send(data);
    },

    listAssetsStream: async (request, reply) => {
        const { data, unsubscribe } = await tradeService.listAssetsStream({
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

    getAssetStream: async (request, reply) => {
        const { data, unsubscribe } = await tradeService.getAssetStream({
            userId: request.userInfo.id,
            portfolioId: request.params.portfolioId,
            assetId: request.params.assetId,
            onUpdate: (updated) => writeSse(reply, "update", updated),
        });

        const stopHeartbeat = initSse(reply);
        writeSse(reply, "snapshot", data);

        request.raw.on("close", () => {
            stopHeartbeat();
            unsubscribe();
        });
    },
});

addDIResolverName(createTradeHandler, "tradeHandler");

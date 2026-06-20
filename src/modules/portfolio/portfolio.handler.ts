import { FastifyReply, FastifyRequest } from "fastify";
import { PortfolioService } from "./portfolio.service.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import {
    CreatePortfolioBody,
    ListDeletedPortfoliosQuery,
    ListPortfoliosQuery,
    PortfolioParam,
    UpdatePortfolioBody,
} from "@/lib/validation/portfolio/portfolio.schema.js";

export type PortfolioHandler = {
    listPortfolios: (
        request: FastifyRequest<{ Querystring: ListPortfoliosQuery }>,
        reply: FastifyReply
    ) => Promise<void>;

    getPortfolio: (
        request: FastifyRequest<{ Params: PortfolioParam }>,
        reply: FastifyReply
    ) => Promise<void>;

    createPortfolio: (
        request: FastifyRequest<{ Body: CreatePortfolioBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    updatePortfolio: (
        request: FastifyRequest<{
            Params: PortfolioParam;
            Body: UpdatePortfolioBody;
        }>,
        reply: FastifyReply
    ) => Promise<void>;

    deletePortfolio: (
        request: FastifyRequest<{ Params: PortfolioParam }>,
        reply: FastifyReply
    ) => Promise<void>;

    listDeletedPortfolios: (
        request: FastifyRequest<{ Querystring: ListDeletedPortfoliosQuery }>,
        reply: FastifyReply
    ) => Promise<void>;

    restorePortfolio: (
        request: FastifyRequest<{ Params: PortfolioParam }>,
        reply: FastifyReply
    ) => Promise<void>;

    getSelectedPortfolio: (
        request: FastifyRequest,
        reply: FastifyReply
    ) => Promise<void>;

    clearSelectedPortfolio: (
        request: FastifyRequest,
        reply: FastifyReply
    ) => Promise<void>;

    selectPortfolio: (
        request: FastifyRequest<{ Params: PortfolioParam }>,
        reply: FastifyReply
    ) => Promise<void>;
};

export const createPortfolioHandler = (
    portfolioService: PortfolioService
): PortfolioHandler => ({
    listPortfolios: async (request, reply) => {
        const data = await portfolioService.listPortfolios({
            userId: request.userInfo.id,
            query: request.query,
        });

        reply.send(data);
    },

    getPortfolio: async (request, reply) => {
        const data = await portfolioService.getPortfolio({
            userId: request.userInfo.id,
            portfolioId: request.params.id,
        });

        reply.send(data);
    },

    createPortfolio: async (request, reply) => {
        const data = await portfolioService.createPortfolio({
            userId: request.userInfo.id,
            input: request.body,
        });

        reply.status(201).send(data);
    },

    updatePortfolio: async (request, reply) => {
        const data = await portfolioService.updatePortfolio({
            userId: request.userInfo.id,
            portfolioId: request.params.id,
            input: request.body,
        });

        reply.send(data);
    },

    deletePortfolio: async (request, reply) => {
        const data = await portfolioService.deletePortfolio({
            userId: request.userInfo.id,
            portfolioId: request.params.id,
        });

        reply.send(data);
    },

    listDeletedPortfolios: async (request, reply) => {
        const data = await portfolioService.listDeletedPortfolios({
            userId: request.userInfo.id,
            query: request.query,
        });

        reply.send(data);
    },

    restorePortfolio: async (request, reply) => {
        const data = await portfolioService.restorePortfolio({
            userId: request.userInfo.id,
            portfolioId: request.params.id,
        });

        reply.send(data);
    },

    getSelectedPortfolio: async (request, reply) => {
        const data = await portfolioService.getSelectedPortfolio({
            userId: request.userInfo.id,
        });

        reply.send(data);
    },

    clearSelectedPortfolio: async (request, reply) => {
        const data = await portfolioService.clearSelectedPortfolio({
            userId: request.userInfo.id,
        });

        reply.send(data);
    },

    selectPortfolio: async (request, reply) => {
        const data = await portfolioService.selectPortfolio({
            userId: request.userInfo.id,
            portfolioId: request.params.id,
        });

        reply.send(data);
    },
});

addDIResolverName(createPortfolioHandler, "portfolioHandler");

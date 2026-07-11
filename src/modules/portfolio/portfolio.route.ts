import { FastifyInstance } from "fastify";
import { PortfolioHandler } from "./portfolio.handler.js";
import { PaymentPlanEnum, PlatformRoleEnum } from "@prisma/client";
import {
    clearSelectedPortfolioResponseSchema,
    createPortfolioBodySchema,
    createPortfolioResponseSchema,
    deletePortfolioResponseSchema,
    getDashboardSummaryResponseSchema,
    getPortfolioOverviewResponseSchema,
    getPortfolioResponseSchema,
    getSelectedPortfolioResponseSchema,
    listDeletedPortfoliosQuerySchema,
    listDeletedPortfoliosResponseSchema,
    listPortfoliosQuerySchema,
    listPortfoliosResponseSchema,
    portfolioParamSchema,
    restorePortfolioResponseSchema,
    selectPortfolioResponseSchema,
    updatePortfolioBodySchema,
    updatePortfolioResponseSchema,
} from "@/lib/validation/portfolio/portfolio.schema.js";

enum PortfolioRoutes {
    Root = "/",
    Deleted = "/deleted",
    Selected = "/selected",
    ById = "/:id",
    Select = "/:id/select",
    Restore = "/:id/restore",
    DashboardSummary = "/dashboard-summary",
    DashboardSummaryStream = "/dashboard-summary/stream",
    Overview = "/:id/overview",
    OverviewStream = "/:id/overview/stream",
}

export const createPortfolioRoutes = (
    fastify: FastifyInstance,
    portfolioHandler: PortfolioHandler
) => {
    fastify.get(
        PortfolioRoutes.Root,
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
                tags: ["portfolio"],
                summary: "List portfolios",
                querystring: listPortfoliosQuerySchema,
                response: { 200: listPortfoliosResponseSchema },
            },
        },
        portfolioHandler.listPortfolios
    );

    fastify.get(
        PortfolioRoutes.Deleted,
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
                tags: ["portfolio"],
                summary: "List deleted portfolios",
                querystring: listDeletedPortfoliosQuerySchema,
                response: { 200: listDeletedPortfoliosResponseSchema },
            },
        },
        portfolioHandler.listDeletedPortfolios
    );

    fastify.get(
        PortfolioRoutes.Selected,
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
                tags: ["portfolio"],
                summary: "Get selected portfolio",
                response: { 200: getSelectedPortfolioResponseSchema },
            },
        },
        portfolioHandler.getSelectedPortfolio
    );

    fastify.delete(
        PortfolioRoutes.Selected,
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
                tags: ["portfolio"],
                summary: "Clear selected portfolio",
                response: { 200: clearSelectedPortfolioResponseSchema },
            },
        },
        portfolioHandler.clearSelectedPortfolio
    );

    fastify.get(
        PortfolioRoutes.ById,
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
                tags: ["portfolio"],
                summary: "Get portfolio",
                params: portfolioParamSchema,
                response: { 200: getPortfolioResponseSchema },
            },
        },
        portfolioHandler.getPortfolio
    );

    fastify.post(
        PortfolioRoutes.Root,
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
                tags: ["portfolio"],
                summary: "Create portfolio",
                body: createPortfolioBodySchema,
                response: { 201: createPortfolioResponseSchema },
            },
        },
        portfolioHandler.createPortfolio
    );

    fastify.patch(
        PortfolioRoutes.ById,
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
                tags: ["portfolio"],
                summary: "Update portfolio",
                params: portfolioParamSchema,
                body: updatePortfolioBodySchema,
                response: { 200: updatePortfolioResponseSchema },
            },
        },
        portfolioHandler.updatePortfolio
    );

    fastify.delete(
        PortfolioRoutes.ById,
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
                tags: ["portfolio"],
                summary: "Delete portfolio",
                params: portfolioParamSchema,
                response: { 200: deletePortfolioResponseSchema },
            },
        },
        portfolioHandler.deletePortfolio
    );

    fastify.post(
        PortfolioRoutes.Select,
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
                tags: ["portfolio"],
                summary: "Select portfolio",
                params: portfolioParamSchema,
                response: { 200: selectPortfolioResponseSchema },
            },
        },
        portfolioHandler.selectPortfolio
    );

    fastify.post(
        PortfolioRoutes.Restore,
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
                tags: ["portfolio"],
                summary: "Restore deleted portfolio",
                params: portfolioParamSchema,
                response: { 200: restorePortfolioResponseSchema },
            },
        },
        portfolioHandler.restorePortfolio
    );

    fastify.get(
        PortfolioRoutes.DashboardSummary,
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
                tags: ["portfolio"],
                summary: "Get dashboard summary across all portfolios",
                response: { 200: getDashboardSummaryResponseSchema },
            },
        },
        portfolioHandler.getDashboardSummary
    );

    fastify.get(
        PortfolioRoutes.DashboardSummaryStream,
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
                tags: ["portfolio"],
                summary: "Stream live dashboard summary across all portfolios",
            },
        },
        portfolioHandler.getDashboardSummaryStream
    );

    fastify.get(
        PortfolioRoutes.Overview,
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
                tags: ["portfolio"],
                summary: "Get value totals for a single portfolio",
                params: portfolioParamSchema,
                response: { 200: getPortfolioOverviewResponseSchema },
            },
        },
        portfolioHandler.getPortfolioOverview
    );

    fastify.get(
        PortfolioRoutes.OverviewStream,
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
                tags: ["portfolio"],
                summary: "Stream live value totals for a single portfolio",
                params: portfolioParamSchema,
            },
        },
        portfolioHandler.getPortfolioOverviewStream
    );
};

/* eslint-disable no-magic-numbers */
import z from "zod";
import { localization } from "@/lib/localization/localization.js";

export const listPortfoliosQuerySchema = z.object({
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().min(1).max(100).optional(),
});

export type ListPortfoliosQuery = z.infer<typeof listPortfoliosQuerySchema>;

export const portfolioParamSchema = z.object({
    id: z.uuid(),
});

export type PortfolioParam = z.infer<typeof portfolioParamSchema>;

export const createPortfolioBodySchema = z.object({
    name: z.string().trim().min(1).max(100),
    description: z.string().trim().max(500).optional(),
});

export type CreatePortfolioBody = z.infer<typeof createPortfolioBodySchema>;

export const updatePortfolioBodySchema = z
    .object({
        name: z.string().trim().min(1).max(100).optional(),
        description: z.string().trim().max(500).nullable().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: localization.validation.atLeastOneProvided,
    });

export type UpdatePortfolioBody = z.infer<typeof updatePortfolioBodySchema>;

export const portfolioItemSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    description: z.string().nullable(),
    createdAt: z.date(),
    updatedAt: z.date(),
});

export type PortfolioItem = z.infer<typeof portfolioItemSchema>;

export const listPortfoliosResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        items: z.array(portfolioItemSchema),
        total: z.number().int(),
        nextCursor: z.string().nullable(),
    }),
});

export type ListPortfoliosResponse = z.infer<
    typeof listPortfoliosResponseSchema
>;

export const getPortfolioResponseSchema = z.object({
    message: z.string(),
    data: portfolioItemSchema,
});

export type GetPortfolioResponse = z.infer<typeof getPortfolioResponseSchema>;

export const createPortfolioResponseSchema = z.object({
    message: z.string(),
    data: portfolioItemSchema,
});

export type CreatePortfolioResponse = z.infer<
    typeof createPortfolioResponseSchema
>;

export const updatePortfolioResponseSchema = z.object({
    message: z.string(),
    data: portfolioItemSchema,
});

export type UpdatePortfolioResponse = z.infer<
    typeof updatePortfolioResponseSchema
>;

export const deletePortfolioResponseSchema = z.object({
    message: z.string(),
});

export type DeletePortfolioResponse = z.infer<
    typeof deletePortfolioResponseSchema
>;

export const deletedPortfolioItemSchema = portfolioItemSchema.extend({
    deletedAt: z.date().nullable(),
});

export type DeletedPortfolioItem = z.infer<typeof deletedPortfolioItemSchema>;

export const listDeletedPortfoliosQuerySchema = z.object({
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListDeletedPortfoliosQuery = z.infer<
    typeof listDeletedPortfoliosQuerySchema
>;

export const listDeletedPortfoliosResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        items: z.array(deletedPortfolioItemSchema),
        total: z.number().int(),
        nextCursor: z.string().nullable(),
    }),
});

export type ListDeletedPortfoliosResponse = z.infer<
    typeof listDeletedPortfoliosResponseSchema
>;

export const getSelectedPortfolioResponseSchema = z.object({
    message: z.string(),
    data: portfolioItemSchema.nullable(),
});

export type GetSelectedPortfolioResponse = z.infer<
    typeof getSelectedPortfolioResponseSchema
>;

export const clearSelectedPortfolioResponseSchema = z.object({
    message: z.string(),
});

export type ClearSelectedPortfolioResponse = z.infer<
    typeof clearSelectedPortfolioResponseSchema
>;

export const selectPortfolioResponseSchema = z.object({
    message: z.string(),
    data: portfolioItemSchema,
});

export type SelectPortfolioResponse = z.infer<
    typeof selectPortfolioResponseSchema
>;

export const restorePortfolioResponseSchema = z.object({
    message: z.string(),
    data: portfolioItemSchema,
});

export type RestorePortfolioResponse = z.infer<
    typeof restorePortfolioResponseSchema
>;

export const dashboardPortfolioItemSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    totalValue: z.string(),
    unrealizedPnl: z.string(),
});

export type DashboardPortfolioItem = z.infer<
    typeof dashboardPortfolioItemSchema
>;

// The value totals for one portfolio, or summed across many - same shape
// either way, so both the single-portfolio overview and the multi-portfolio
// dashboard share it.
export const portfolioValueSummarySchema = z.object({
    totalValue: z.string(),
    totalValueChangeToday: z.string(),
    unrealizedPnl: z.string(),
    unrealizedPnlPercent: z.string().nullable(),
    realizedPnl: z.string(),
});

export type PortfolioValueSummary = z.infer<typeof portfolioValueSummarySchema>;

export const getPortfolioOverviewResponseSchema = z.object({
    message: z.string(),
    data: portfolioValueSummarySchema,
});

export type GetPortfolioOverviewResponse = z.infer<
    typeof getPortfolioOverviewResponseSchema
>;

export const dashboardSummarySchema = portfolioValueSummarySchema.extend({
    portfolioCount: z.number().int(),
    latestPortfolios: z.array(dashboardPortfolioItemSchema),
});

export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;

export const getDashboardSummaryResponseSchema = z.object({
    message: z.string(),
    data: dashboardSummarySchema,
});

export type GetDashboardSummaryResponse = z.infer<
    typeof getDashboardSummaryResponseSchema
>;

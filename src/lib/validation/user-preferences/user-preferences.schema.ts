import { z } from "zod";

export const userPreferencesItem = z.object({
    displayCurrency: z.string(),
    defaultFeeRate: z.string().nullable(),
});

export type UserPreferencesItem = z.infer<typeof userPreferencesItem>;

export const getUserPreferencesResponseSchema = z.object({
    message: z.string(),
    data: userPreferencesItem,
});

export type GetUserPreferencesResponse = z.infer<
    typeof getUserPreferencesResponseSchema
>;

/* eslint-disable no-magic-numbers */
import { z } from "zod";
import { ThemeEnum } from "@prisma/client";
import { localization } from "@/lib/localization/localization.js";

export const userPreferencesItem = z.object({
    displayCurrency: z.string(),
    defaultFeeRate: z.string().nullable(),
    theme: z.enum(ThemeEnum),
    telegramConnected: z.boolean(),
});

export type UserPreferencesItem = z.infer<typeof userPreferencesItem>;

export const getUserPreferencesResponseSchema = z.object({
    message: z.string(),
    data: userPreferencesItem,
});

export type GetUserPreferencesResponse = z.infer<
    typeof getUserPreferencesResponseSchema
>;

export const updatePreferencesBodySchema = z
    .object({
        displayCurrency: z.string().min(1).max(10).optional(),
        defaultFeeRate: z.string().nullable().optional(),
        theme: z.enum(ThemeEnum).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: localization.validation.atLeastOneProvided,
    });

export type UpdatePreferencesBody = z.infer<typeof updatePreferencesBodySchema>;

export const updatePreferencesResponseSchema = z.object({
    message: z.string(),
    data: userPreferencesItem,
});

export type UpdatePreferencesResponse = z.infer<
    typeof updatePreferencesResponseSchema
>;

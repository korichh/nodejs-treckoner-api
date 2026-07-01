/* eslint-disable no-magic-numbers */
import { z } from "zod";
import { localization } from "@/lib/localization/localization.js";
import { PaymentPlanEnum, PlatformRoleEnum } from "@prisma/client";

const userSchema = z.object({
    id: z.uuid(),
    email: z.email(),
    firstName: z.string(),
    lastName: z.string(),
    isVerified: z.boolean(),
    platformRole: z.enum(PlatformRoleEnum),
    paymentPlan: z.enum(PaymentPlanEnum),
});

export const getMeResponseSchema = z.object({
    message: z.string(),
    data: userSchema,
});

export type GetMeResponse = z.infer<typeof getMeResponseSchema>;

export const updateMeBodySchema = z
    .object({
        firstName: z.string().min(1).max(50).optional(),
        lastName: z.string().min(1).max(50).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: localization.validation.atLeastOneProvided,
    });

export type UpdateMeBody = z.infer<typeof updateMeBodySchema>;

export const updateMeResponseSchema = z.object({
    message: z.string(),
    data: userSchema,
});

export type UpdateMeResponse = z.infer<typeof updateMeResponseSchema>;

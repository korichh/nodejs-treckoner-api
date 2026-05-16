import { z } from "zod";
import { PaymentPlanEnum, PlatformRoleEnum } from "@prisma/client";

export const getMeResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        id: z.uuid(),
        email: z.email(),
        firstName: z.string(),
        lastName: z.string(),
        isVerified: z.boolean(),
        platformRole: z.enum(PlatformRoleEnum),
        paymentPlan: z.enum(PaymentPlanEnum),
    }),
});

export type GetMeResponse = z.infer<typeof getMeResponseSchema>;

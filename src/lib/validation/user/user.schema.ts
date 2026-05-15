import { z } from "zod";

export const getMeResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        id: z.uuid(),
        email: z.email(),
        firstName: z.string(),
        lastName: z.string(),
    }),
});

export type GetMeResponse = z.infer<typeof getMeResponseSchema>;

import z from "zod";
import { emailSchema, passwordSchema } from "../shared.schema.js";

export const loginUserBodySchema = z.object({
    email: emailSchema,
    password: passwordSchema,
});

export type LoginUserBody = z.infer<typeof loginUserBodySchema>;

export const loginUserResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        accessToken: z.string(),
    }),
});

export type LoginUserResponse = z.infer<typeof loginUserResponseSchema>;

export const refreshUserTokensResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        accessToken: z.string(),
    }),
});

export type RefreshUserTokensResponse = z.infer<
    typeof refreshUserTokensResponseSchema
>;

export const logoutUserResponseSchema = z.object({
    message: z.string(),
});

export type LogoutUserResponse = z.infer<typeof logoutUserResponseSchema>;

export const forgotPasswordBodySchema = z.object({
    email: emailSchema,
});

export type ForgotPasswordBody = z.infer<typeof forgotPasswordBodySchema>;

export const forgotPasswordResponseSchema = z.object({
    message: z.string(),
});

export type ForgotPasswordResponse = z.infer<
    typeof forgotPasswordResponseSchema
>;

export const resetPasswordBodySchema = z.object({
    resetPasswordToken: z.string(),
    password: passwordSchema,
    confirmPassword: passwordSchema,
});

export type ResetPasswordBody = z.infer<typeof resetPasswordBodySchema>;

export const resetPasswordResponseSchema = z.object({
    message: z.string(),
});

export type ResetPasswordResponse = z.infer<typeof resetPasswordResponseSchema>;

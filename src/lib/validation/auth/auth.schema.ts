/* eslint-disable no-magic-numbers */
import z from "zod";
import { emailSchema, passwordSchema } from "../shared.schema.js";

export const registerUserBodySchema = z.object({
    email: emailSchema,
    firstName: z.string().trim().min(1),
    lastName: z.string().trim().min(1),
});

export type RegisterUserBody = z.infer<typeof registerUserBodySchema>;

export const registerUserResponseSchema = z.object({
    message: z.string(),
});

export type RegisterUserResponse = z.infer<typeof registerUserResponseSchema>;

export const verifyEmailBodySchema = z.object({
    email: emailSchema,
    otpCode: z.string().length(6),
});

export type VerifyEmailBody = z.infer<typeof verifyEmailBodySchema>;

export const verifyEmailResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        verificationToken: z.string(),
    }),
});

export type VerifyEmailResponse = z.infer<typeof verifyEmailResponseSchema>;

export const resendOtpBodySchema = z.object({
    email: emailSchema,
});

export type ResendOtpBody = z.infer<typeof resendOtpBodySchema>;

export const resendOtpResponseSchema = z.object({
    message: z.string(),
});

export type ResendOtpResponse = z.infer<typeof resendOtpResponseSchema>;

export const setPasswordBodySchema = z.object({
    verificationToken: z.string(),
    password: passwordSchema,
    confirmPassword: passwordSchema,
});

export type SetPasswordBody = z.infer<typeof setPasswordBodySchema>;

export const setPasswordResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        accessToken: z.string(),
    }),
});

export type SetPasswordResponse = z.infer<typeof setPasswordResponseSchema>;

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

export const googleRedirectQuerySchema = z.object({});

export type GoogleRedirectQuery = z.infer<typeof googleRedirectQuerySchema>;

export const googleCallbackBodySchema = z.object({
    code: z.string(),
    state: z.string(),
});

export type GoogleCallbackBody = z.infer<typeof googleCallbackBodySchema>;

export const googleCallbackResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        accessToken: z.string(),
    }),
});

export type GoogleCallbackResponse = z.infer<
    typeof googleCallbackResponseSchema
>;

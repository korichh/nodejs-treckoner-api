import { FastifyInstance } from "fastify";
import { AuthHandler } from "./auth.handler.js";
import {
    forgotPasswordBodySchema,
    forgotPasswordResponseSchema,
    googleCallbackBodySchema,
    googleCallbackResponseSchema,
    loginUserBodySchema,
    loginUserResponseSchema,
    logoutUserResponseSchema,
    refreshUserTokensResponseSchema,
    registerUserBodySchema,
    registerUserResponseSchema,
    resendOtpBodySchema,
    resendOtpResponseSchema,
    resetPasswordBodySchema,
    resetPasswordResponseSchema,
    setPasswordBodySchema,
    setPasswordResponseSchema,
    verifyEmailBodySchema,
    verifyEmailResponseSchema,
} from "@/lib/validation/auth/auth.schema.js";

enum AuthRoutes {
    Register = "/register",
    VerifyEmail = "/verify-email",
    ResendOtp = "/resend-otp",
    SetPassword = "/set-password",
    Login = "/login",
    Refresh = "/refresh",
    Logout = "/logout",
    ForgotPassword = "/forgot-password",
    ResetPassword = "/reset-password",
    GoogleCallback = "/google/callback",
}

export const createAuthRoutes = (
    fastify: FastifyInstance,
    authHandler: AuthHandler
) => {
    fastify.post(
        AuthRoutes.Register,
        {
            schema: {
                tags: ["auth"],
                summary: "Register user",
                body: registerUserBodySchema,
                response: {
                    "200": registerUserResponseSchema,
                },
            },
        },
        authHandler.registerUser
    );

    fastify.post(
        AuthRoutes.VerifyEmail,
        {
            schema: {
                tags: ["auth"],
                summary: "Verify email with OTP code",
                body: verifyEmailBodySchema,
                response: {
                    "200": verifyEmailResponseSchema,
                },
            },
        },
        authHandler.verifyEmail
    );

    fastify.post(
        AuthRoutes.ResendOtp,
        {
            schema: {
                tags: ["auth"],
                summary: "Resend OTP verification code",
                body: resendOtpBodySchema,
                response: {
                    "200": resendOtpResponseSchema,
                },
            },
        },
        authHandler.resendOtp
    );

    fastify.post(
        AuthRoutes.SetPassword,
        {
            schema: {
                tags: ["auth"],
                summary: "Set password after email verification",
                body: setPasswordBodySchema,
                response: {
                    "200": setPasswordResponseSchema,
                },
            },
        },
        authHandler.setPassword
    );

    fastify.post(
        AuthRoutes.Login,
        {
            schema: {
                tags: ["auth"],
                summary: "Login user",
                body: loginUserBodySchema,
                response: {
                    "200": loginUserResponseSchema,
                },
            },
        },
        authHandler.loginUser
    );

    fastify.post(
        AuthRoutes.Refresh,
        {
            schema: {
                tags: ["auth"],
                summary: "Refresh user tokens",
                response: {
                    "200": refreshUserTokensResponseSchema,
                },
            },
        },
        authHandler.refreshUserTokens
    );

    fastify.post(
        AuthRoutes.Logout,
        {
            schema: {
                tags: ["auth"],
                summary: "Logout user",
                response: {
                    "200": logoutUserResponseSchema,
                },
            },
        },
        authHandler.logoutUser
    );

    fastify.post(
        AuthRoutes.ForgotPassword,
        {
            schema: {
                tags: ["auth"],
                summary: "Forgot password",
                body: forgotPasswordBodySchema,
                response: {
                    "200": forgotPasswordResponseSchema,
                },
            },
        },
        authHandler.forgotPassword
    );

    fastify.post(
        AuthRoutes.ResetPassword,
        {
            schema: {
                tags: ["auth"],
                summary: "Reset password",
                body: resetPasswordBodySchema,
                response: {
                    "200": resetPasswordResponseSchema,
                },
            },
        },
        authHandler.resetPassword
    );

    fastify.post(
        AuthRoutes.GoogleCallback,
        {
            schema: {
                tags: ["auth"],
                summary: "Google OAuth Callback",
                body: googleCallbackBodySchema,
                response: {
                    "200": googleCallbackResponseSchema,
                },
            },
        },
        authHandler.googleCallback
    );
};

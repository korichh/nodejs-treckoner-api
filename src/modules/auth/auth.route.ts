import { FastifyInstance } from "fastify";
import { AuthHandler } from "./auth.handler.js";
import {
    forgotPasswordBodySchema,
    forgotPasswordResponseSchema,
    loginUserBodySchema,
    loginUserResponseSchema,
    logoutUserResponseSchema,
    refreshUserTokensResponseSchema,
    resetPasswordBodySchema,
    resetPasswordResponseSchema,
} from "@/lib/validation/auth/auth.schema.js";

enum AuthRoutes {
    Login = "/login",
    Refresh = "/refresh",
    Logout = "/logout",
    ForgotPassword = "/forgot-password",
    ResetPassword = "/reset-password",
}

export const createAuthRoutes = (
    fastify: FastifyInstance,
    authHandler: AuthHandler
) => {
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
};

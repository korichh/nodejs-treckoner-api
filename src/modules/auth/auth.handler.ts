import { EnvConfig } from "@/plugins/env.js";
import { AuthService } from "./auth.service.js";
import { FastifyReply, FastifyRequest } from "fastify";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { parseExpiresIn } from "@/lib/domain/auth/token.utils.js";
import {
    ForgotPasswordBody,
    GoogleCallbackBody,
    LoginUserBody,
    RegisterUserBody,
    ResendOtpBody,
    ResetPasswordBody,
    SetPasswordBody,
    VerifyEmailBody,
} from "@/lib/validation/auth/auth.schema.js";

export type AuthHandler = {
    registerUser: (
        request: FastifyRequest<{ Body: RegisterUserBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    verifyEmail: (
        request: FastifyRequest<{ Body: VerifyEmailBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    resendOtp: (
        request: FastifyRequest<{ Body: ResendOtpBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    setPassword: (
        request: FastifyRequest<{ Body: SetPasswordBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    loginUser: (
        request: FastifyRequest<{ Body: LoginUserBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    refreshUserTokens: (
        request: FastifyRequest,
        reply: FastifyReply
    ) => Promise<void>;

    logoutUser: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;

    forgotPassword: (
        request: FastifyRequest<{ Body: ForgotPasswordBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    resetPassword: (
        request: FastifyRequest<{ Body: ResetPasswordBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    googleCallback: (
        request: FastifyRequest<{ Body: GoogleCallbackBody }>,
        reply: FastifyReply
    ) => Promise<void>;
};

export const createAuthHandler = (
    config: EnvConfig,
    authService: AuthService
): AuthHandler => {
    return {
        registerUser: async (request, reply) => {
            const data = await authService.registerUser({
                body: request.body,
            });

            return reply.status(200).send(data);
        },

        verifyEmail: async (request, reply) => {
            const data = await authService.verifyEmail({
                body: request.body,
            });

            return reply.status(200).send(data);
        },

        resendOtp: async (request, reply) => {
            const data = await authService.resendOtp({
                body: request.body,
            });

            return reply.status(200).send(data);
        },

        setPassword: async (request, reply) => {
            const { refreshToken, ...replyData } =
                await authService.setPassword({
                    body: request.body,
                });

            reply.setCookie("refresh_token", refreshToken, {
                expires: parseExpiresIn(config.JWT_REFRESH_EXPIRES_IN),
            });

            return reply.status(200).send(replyData);
        },

        loginUser: async (request, reply) => {
            const { refreshToken, ...replyData } = await authService.loginUser({
                body: request.body,
            });

            reply.setCookie("refresh_token", refreshToken, {
                expires: parseExpiresIn(config.JWT_REFRESH_EXPIRES_IN),
            });

            return reply.status(200).send(replyData);
        },

        refreshUserTokens: async (request, reply) => {
            const { refreshToken, ...replyData } =
                await authService.refreshUserTokens({
                    cookies: request.cookies,
                });

            reply.setCookie("refresh_token", refreshToken, {
                expires: parseExpiresIn(config.JWT_REFRESH_EXPIRES_IN),
            });

            return reply.status(200).send(replyData);
        },

        logoutUser: async (request, reply) => {
            const data = await authService.logoutUser({
                cookies: request.cookies,
            });

            reply.clearCookie("refresh_token");

            return reply.status(200).send(data);
        },

        forgotPassword: async (request, reply) => {
            const data = await authService.forgotPassword({
                body: request.body,
            });

            return reply.status(200).send(data);
        },

        resetPassword: async (request, reply) => {
            const data = await authService.resetPassword({
                body: request.body,
            });

            return reply.status(200).send(data);
        },

        googleCallback: async (request, reply) => {
            const { refreshToken, ...replyData } =
                await authService.googleCallback({
                    body: request.body,
                    cookies: request.cookies,
                });

            reply.clearCookie("oauth_state");

            reply.setCookie("refresh_token", refreshToken, {
                expires: parseExpiresIn(config.JWT_REFRESH_EXPIRES_IN),
            });

            return reply.status(200).send(replyData);
        },
    };
};

addDIResolverName(createAuthHandler, "authHandler");

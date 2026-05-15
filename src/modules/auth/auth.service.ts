import { FastifyBaseLogger } from "fastify";
import { EnvConfig } from "@/plugins/env.js";
import { TokenService } from "./token.service.js";
import { hashing } from "@/lib/hashing/hashing.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { EmailService } from "@/lib/email/email.service.js";
import { localization } from "@/lib/localization/localization.js";
import { parseExpiresIn } from "@/lib/domain/auth/token.utils.js";
import { buildUserInfo } from "@/lib/domain/auth/user-info.utils.js";
import { UserRepository } from "@/database/repositories/user/user.repository.js";
import { TokenRepository } from "@/database/repositories/token/token.repository.js";
import {
    BadRequestError,
    NotFoundError,
    UnauthorizedError,
} from "@/lib/errors/errors.js";
import {
    AuthJwtFields,
    JwtPayload,
    JwtType,
    ResetJwtFields,
} from "@/lib/domain/auth/token.types.js";
import {
    ForgotPasswordBody,
    ForgotPasswordResponse,
    LoginUserBody,
    LoginUserResponse,
    LogoutUserResponse,
    RefreshUserTokensResponse,
    ResetPasswordBody,
    ResetPasswordResponse,
} from "@/lib/validation/auth/auth.schema.js";

export type AuthService = {
    loginUser: (args: {
        body: LoginUserBody;
    }) => Promise<LoginUserResponse & { refreshToken: string }>;

    refreshUserTokens: (args: {
        cookies: Record<string, string | undefined>;
    }) => Promise<RefreshUserTokensResponse & { refreshToken: string }>;

    logoutUser: (args: {
        cookies: Record<string, string | undefined>;
    }) => Promise<LogoutUserResponse>;

    forgotPassword: (args: {
        body: ForgotPasswordBody;
    }) => Promise<ForgotPasswordResponse>;

    resetPassword: (args: {
        body: ResetPasswordBody;
    }) => Promise<ResetPasswordResponse>;
};

export const createAuthService = (
    config: EnvConfig,
    userRepository: UserRepository,
    tokenService: TokenService,
    tokenRepository: TokenRepository,
    emailService: EmailService,
    log: FastifyBaseLogger
): AuthService => ({
    loginUser: async ({ body }) => {
        const { email, password } = body;

        const user = await userRepository.findUserByEmail(email);

        if (!user || !user.passwordHash) {
            throw UnauthorizedError(localization.auth.invalidUserCredentials);
        }

        const isCredentialsMatch = await hashing.comparePassword(
            password,
            user.passwordHash
        );

        if (!isCredentialsMatch) {
            throw UnauthorizedError(localization.auth.invalidUserCredentials);
        }

        const userInfo = buildUserInfo(user);

        const tokens = tokenService.generateAuthTokens({ userInfo });

        await tokenRepository.createRefreshToken(user.id, {
            token: tokens.refreshToken,
            expiresAt: parseExpiresIn(config.JWT_REFRESH_EXPIRES_IN),
        });

        return {
            refreshToken: tokens.refreshToken,
            message: localization.auth.loginUser,
            data: {
                accessToken: tokens.accessToken,
            },
        };
    },

    refreshUserTokens: async ({ cookies }) => {
        const refreshToken = cookies?.["refresh_token"];

        if (!refreshToken) {
            throw UnauthorizedError(localization.auth.missingAuthToken);
        }

        const token = await tokenRepository.findValidToken(refreshToken);

        if (!token) {
            throw UnauthorizedError(localization.auth.invalidAuthToken);
        }

        const refreshPayload = tokenService.verifyToken<
            JwtPayload<AuthJwtFields>
        >(refreshToken, JwtType.Refresh);

        const user = await userRepository.findUserById(
            refreshPayload.userInfo.id
        );

        if (!user) {
            throw UnauthorizedError(localization.auth.invalidAuthToken);
        }

        const userInfo = buildUserInfo(user);

        const tokens = tokenService.generateAuthTokens({ userInfo });

        await tokenRepository.rotateRefreshToken(user.id, refreshToken, {
            token: tokens.refreshToken,
            expiresAt: parseExpiresIn(config.JWT_REFRESH_EXPIRES_IN),
        });

        return {
            refreshToken: tokens.refreshToken,
            message: localization.auth.refreshUserTokens,
            data: {
                accessToken: tokens.accessToken,
            },
        };
    },

    logoutUser: async ({ cookies }) => {
        const refreshToken = cookies?.["refresh_token"];

        if (!refreshToken) {
            throw UnauthorizedError(localization.auth.missingAuthToken);
        }

        await tokenRepository.deleteByToken(refreshToken);

        return {
            message: localization.auth.logoutUser,
        };
    },

    forgotPassword: async ({ body }) => {
        const { email } = body;

        const user = await userRepository.findUserByEmail(email);

        if (!user) {
            log.info(localization.auth.resetNotAllowed);

            return {
                message: localization.auth.forgotPassword,
            };
        }

        const resetPasswordToken = tokenService.generateResetPasswordToken({
            userId: user.id,
        });

        const resetPasswordUrl = `${config.FRONTEND_URL}/reset-password?token=${resetPasswordToken}`;

        await emailService.sendResetPasswordEmail({
            to: email,
            resetPasswordUrl,
        });

        await tokenRepository.createResetPasswordToken(user.id, {
            token: resetPasswordToken,
            expiresAt: parseExpiresIn(config.JWT_RESET_PASSWORD_EXPIRES_IN),
        });

        return {
            message: localization.auth.forgotPassword,
        };
    },

    resetPassword: async ({ body }) => {
        const { resetPasswordToken } = body;

        const token = await tokenRepository.findValidToken(resetPasswordToken);

        if (!token) {
            throw UnauthorizedError(localization.auth.invalidAuthToken);
        }

        const resetPasswordPayload = tokenService.verifyToken<
            JwtPayload<ResetJwtFields>
        >(resetPasswordToken, JwtType.ResetPassword);

        const user = await userRepository.findUserById(
            resetPasswordPayload.userId
        );

        if (!user) {
            throw NotFoundError(localization.auth.userNotFound);
        }

        const { password, confirmPassword } = body;

        if (password !== confirmPassword) {
            throw BadRequestError(localization.auth.passwordMismatch);
        }

        const passwordHash = await hashing.hashPassword(password);

        await userRepository.resetPassword(user.id, passwordHash);

        return {
            message: localization.auth.resetPassword,
        };
    },
});

addDIResolverName(createAuthService, "authService");

import { JWT } from "@fastify/jwt";
import { EnvConfig } from "@/plugins/env.js";
import { UnauthorizedError } from "@/lib/errors/errors.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { localization } from "@/lib/localization/localization.js";
import {
    AuthJwtFields,
    EmailVerificationJwtFields,
    ResetJwtFields,
    JwtPayload,
    JwtType,
} from "@/lib/domain/auth/token.types.js";

export type TokenService = {
    generateAuthTokens: (payloadFields: AuthJwtFields) => {
        accessToken: string;
        refreshToken: string;
    };

    generateResetPasswordToken: (payloadFields: ResetJwtFields) => string;

    generateEmailVerificationToken: (
        payloadFields: EmailVerificationJwtFields
    ) => string;

    verifyToken: <TPayload extends { type: JwtType }>(
        token: string,
        type: JwtType
    ) => TPayload;
};

export const createTokenService = (
    config: EnvConfig,
    jwt: JWT
): TokenService => {
    return {
        generateAuthTokens: (payloadFields) => {
            const accessPayload: JwtPayload<AuthJwtFields> = {
                type: JwtType.Access,
                ...payloadFields,
            };

            const refreshPayload: JwtPayload<AuthJwtFields> = {
                type: JwtType.Refresh,
                ...payloadFields,
            };

            const accessToken = jwt.sign(accessPayload, {
                expiresIn: config.JWT_ACCESS_EXPIRES_IN,
            });

            const refreshToken = jwt.sign(refreshPayload, {
                expiresIn: config.JWT_REFRESH_EXPIRES_IN,
            });

            return { accessToken, refreshToken };
        },

        generateResetPasswordToken: (payloadFields) => {
            const resetPasswordPayload: JwtPayload<ResetJwtFields> = {
                type: JwtType.ResetPassword,
                ...payloadFields,
            };

            return jwt.sign(resetPasswordPayload, {
                expiresIn: config.JWT_RESET_PASSWORD_EXPIRES_IN,
            });
        },

        generateEmailVerificationToken: (payloadFields) => {
            const emailVerificationPayload: JwtPayload<EmailVerificationJwtFields> =
                {
                    type: JwtType.EmailVerification,
                    ...payloadFields,
                };

            return jwt.sign(emailVerificationPayload, {
                expiresIn: config.JWT_EMAIL_VERIFICATION_EXPIRES_IN,
            });
        },

        verifyToken: <TPayload extends { type: JwtType }>(
            token: string,
            type: JwtType
        ) => {
            if (!token) {
                throw UnauthorizedError(localization.auth.missingAuthToken);
            }

            let tokenPayload: TPayload;

            try {
                tokenPayload = jwt.verify<TPayload>(token);
            } catch {
                throw UnauthorizedError(localization.auth.invalidAuthToken);
            }

            if (tokenPayload.type !== type) {
                throw UnauthorizedError(localization.auth.invalidAuthToken);
            }

            return tokenPayload;
        },
    };
};

addDIResolverName(createTokenService, "tokenService");

import axios from "axios";
import { FastifyBaseLogger } from "fastify";
import { EnvConfig } from "@/plugins/env.js";
import { Bullmq } from "@/plugins/bullmq.js";
import { hashing } from "@/lib/hashing/hashing.js";
import { OtpService } from "@/lib/auth/otp.service.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { TokenService } from "@/lib/auth/token.service.js";
import { OAuthService } from "@/lib/auth/oauth.service.js";
import { localization } from "@/lib/localization/localization.js";
import { parseExpiresIn } from "@/lib/domain/auth/token.utils.js";
import { buildUserInfo } from "@/lib/domain/auth/user-info.utils.js";
import { EmailWorkerJob } from "@/worker/workers/email/email.types.js";
import { parseOAuthStateQuery } from "@/lib/domain/auth/oauth.utils.js";
import { UserRepository } from "@/database/repositories/user/user.repository.js";
import { TokenRepository } from "@/database/repositories/token/token.repository.js";
import {
    BadRequestError,
    ConflictError,
    NotFoundError,
    UnauthorizedError,
} from "@/lib/errors/errors.js";
import {
    AuthJwtFields,
    EmailVerificationJwtFields,
    JwtPayload,
    JwtType,
    ResetJwtFields,
} from "@/lib/domain/auth/token.types.js";
import {
    getGoogleOAuthRedirectUri,
    GOOGLE_PROVIDER,
    GOOGLE_TOKEN_URL,
    GOOGLE_USERINFO_URL,
    GoogleTokenResponse,
    GoogleUserInfoResponse,
} from "@/lib/domain/auth/googleOAuth.js";
import {
    ForgotPasswordBody,
    ForgotPasswordResponse,
    GoogleCallbackBody,
    GoogleCallbackResponse,
    googleRedirectQuerySchema,
    LoginUserBody,
    LoginUserResponse,
    LogoutUserResponse,
    RefreshUserTokensResponse,
    RegisterUserBody,
    RegisterUserResponse,
    ResendOtpBody,
    ResendOtpResponse,
    ResetPasswordBody,
    ResetPasswordResponse,
    SetPasswordBody,
    SetPasswordResponse,
    VerifyEmailBody,
    VerifyEmailResponse,
} from "@/lib/validation/auth/auth.schema.js";

export type AuthService = {
    registerUser: (args: {
        body: RegisterUserBody;
    }) => Promise<RegisterUserResponse>;

    verifyEmail: (args: {
        body: VerifyEmailBody;
    }) => Promise<VerifyEmailResponse>;

    resendOtp: (args: { body: ResendOtpBody }) => Promise<ResendOtpResponse>;

    setPassword: (args: {
        body: SetPasswordBody;
    }) => Promise<SetPasswordResponse & { refreshToken: string }>;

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

    googleCallback: (args: {
        body: GoogleCallbackBody;
        cookies: Record<string, string | undefined>;
    }) => Promise<GoogleCallbackResponse & { refreshToken: string }>;
};

export const createAuthService = (
    config: EnvConfig,
    userRepository: UserRepository,
    tokenService: TokenService,
    tokenRepository: TokenRepository,
    otpService: OtpService,
    oauthService: OAuthService,
    bullmq: Bullmq,
    log: FastifyBaseLogger
): AuthService => ({
    registerUser: async ({ body }) => {
        const { email, firstName, lastName } = body;

        const existingUser = await userRepository.findUserForRegister(email);

        if (
            existingUser &&
            existingUser.isVerified &&
            (existingUser.oauthAccounts.length || existingUser.passwordHash)
        ) {
            throw ConflictError(localization.auth.userAlreadyExists);
        }

        let userId: string;

        if (existingUser) {
            userId = existingUser.id;
        } else {
            const user = await userRepository.createUser({
                email,
                firstName,
                lastName,
            });

            userId = user.id;
        }

        await otpService.deleteOtp(userId);

        const otpCode = await otpService.generateAndStoreOtp(userId);

        await bullmq.emailQueue.addTyped(EmailWorkerJob.SendOtpEmail, {
            to: email,
            otpCode,
        });

        return {
            message: existingUser
                ? localization.auth.resendOtp
                : localization.auth.registerUser,
        };
    },

    verifyEmail: async ({ body }) => {
        const { email, otpCode } = body;

        const user = await userRepository.findUserByEmail(email);

        if (!user) {
            throw NotFoundError(localization.auth.userNotFound);
        }

        if (
            user.isVerified &&
            (user.oauthAccounts.length || user.passwordHash)
        ) {
            throw BadRequestError(localization.auth.userAlreadyVerified);
        }

        const { valid, locked } = await otpService.verifyOtp(user.id, otpCode);

        if (locked) {
            throw UnauthorizedError(localization.auth.otpLocked);
        }

        if (!valid) {
            throw UnauthorizedError(localization.auth.invalidOtpCode);
        }

        await userRepository.verifyUser(user.id);

        const verificationToken = tokenService.generateEmailVerificationToken({
            userId: user.id,
        });

        await tokenRepository.createEmailVerificationToken(user.id, {
            token: verificationToken,
            expiresAt: parseExpiresIn(config.JWT_EMAIL_VERIFICATION_EXPIRES_IN),
        });

        return {
            message: localization.auth.verifyEmail,
            data: {
                verificationToken,
            },
        };
    },

    resendOtp: async ({ body }) => {
        const { email } = body;

        const user = await userRepository.findUserByEmail(email);

        if (!user) {
            log.info(localization.auth.userNotFound);

            return {
                message: localization.auth.resendOtp,
            };
        }

        if (
            user.isVerified &&
            (user.oauthAccounts.length || user.passwordHash)
        ) {
            throw BadRequestError(localization.auth.userAlreadyVerified);
        }

        await otpService.deleteOtp(user.id);

        const otpCode = await otpService.generateAndStoreOtp(user.id);

        await bullmq.emailQueue.addTyped(EmailWorkerJob.SendOtpEmail, {
            to: email,
            otpCode,
        });

        return {
            message: localization.auth.resendOtp,
        };
    },

    setPassword: async ({ body }) => {
        const { verificationToken, password, confirmPassword } = body;

        const token = await tokenRepository.findValidToken(verificationToken);

        if (!token) {
            throw UnauthorizedError(localization.auth.invalidAuthToken);
        }

        const verificationPayload = tokenService.verifyToken<
            JwtPayload<EmailVerificationJwtFields>
        >(verificationToken, JwtType.EmailVerification);

        const user = await userRepository.findUserById(
            verificationPayload.userId
        );

        if (!user) {
            throw NotFoundError(localization.auth.userNotFound);
        }

        if (
            user.isVerified &&
            (user.oauthAccounts.length || user.passwordHash)
        ) {
            throw BadRequestError(localization.auth.userAlreadyVerified);
        }

        if (password !== confirmPassword) {
            throw BadRequestError(localization.auth.passwordMismatch);
        }

        const passwordHash = await hashing.hashPassword(password);

        await userRepository.setPassword(user.id, passwordHash);

        await tokenRepository.deleteEmailVerificationTokensByUser(user.id);

        await bullmq.emailQueue.addTyped(EmailWorkerJob.SendWelcomeEmail, {
            to: user.email,
            firstName: user.firstName,
        });

        const userInfo = buildUserInfo(user);

        const tokens = tokenService.generateAuthTokens({ userInfo });

        await tokenRepository.createRefreshToken(user.id, {
            token: tokens.refreshToken,
            expiresAt: parseExpiresIn(config.JWT_REFRESH_EXPIRES_IN),
        });

        return {
            refreshToken: tokens.refreshToken,
            message: localization.auth.setPassword,
            data: {
                accessToken: tokens.accessToken,
            },
        };
    },

    loginUser: async ({ body }) => {
        const { email, password } = body;

        const user = await userRepository.findUserByEmail(email);

        if (!user || !user.passwordHash) {
            throw UnauthorizedError(localization.auth.invalidUserCredentials);
        }

        if (!user.isVerified) {
            throw UnauthorizedError(localization.auth.unverifiedAccount);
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

        const isResetAllowed = user && user.isVerified;

        if (!isResetAllowed) {
            log.info(localization.auth.resetNotAllowed);

            return {
                message: localization.auth.forgotPassword,
            };
        }

        const resetPasswordToken = tokenService.generateResetPasswordToken({
            userId: user.id,
        });

        const resetPasswordUrl = `${config.FRONTEND_URL}/reset-password?token=${resetPasswordToken}`;

        await bullmq.emailQueue.addTyped(
            EmailWorkerJob.SendResetPasswordEmail,
            { to: email, resetPasswordUrl }
        );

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

    googleCallback: async ({ body, cookies }) => {
        parseOAuthStateQuery(body.state, cookies, googleRedirectQuerySchema);

        const { data: tokenData } = await axios.post<GoogleTokenResponse>(
            GOOGLE_TOKEN_URL,
            {
                code: body.code,
                client_id: config.GOOGLE_CLIENT_ID,
                client_secret: config.GOOGLE_CLIENT_SECRET,
                redirect_uri: getGoogleOAuthRedirectUri(config.FRONTEND_URL),
                grant_type: "authorization_code",
            }
        );

        const { data: googleData } = await axios.get<GoogleUserInfoResponse>(
            GOOGLE_USERINFO_URL,
            {
                headers: {
                    Authorization: `Bearer ${tokenData.access_token}`,
                },
            }
        );

        const { userId, isNew, tokens } = await oauthService.handleCallback({
            provider: GOOGLE_PROVIDER,
            providerId: googleData.id,
            email: googleData.email,
            firstName: googleData.given_name ?? "",
            lastName: googleData.family_name ?? "",
        });

        await tokenRepository.createRefreshToken(userId, {
            token: tokens.refreshToken,
            expiresAt: parseExpiresIn(config.JWT_REFRESH_EXPIRES_IN),
        });

        if (isNew) {
            await bullmq.emailQueue.addTyped(EmailWorkerJob.SendWelcomeEmail, {
                to: googleData.email,
                firstName: googleData.given_name ?? "",
            });
        }

        return {
            refreshToken: tokens.refreshToken,
            message: localization.auth.googleCallback,
            data: {
                accessToken: tokens.accessToken,
            },
        };
    },
});

addDIResolverName(createAuthService, "authService");

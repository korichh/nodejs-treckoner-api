import { Prisma } from "@prisma/client";
import { TokenService } from "./token.service.js";
import { NotFoundError } from "@/lib/errors/errors.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { localization } from "@/lib/localization/localization.js";
import { buildUserInfo } from "@/lib/domain/auth/user-info.utils.js";
import { UserRepository } from "@/database/repositories/user/user.repository.js";
import { OAuthAccountRepository } from "@/database/repositories/oauth-account/oauth-account.repository.js";

export type OAuthService = {
    handleCallback: (args: {
        provider: string;
        providerId: string;
        email: string;
        firstName: string;
        lastName: string;
    }) => Promise<{
        userId: string;
        isNew: boolean;
        tokens: {
            accessToken: string;
            refreshToken: string;
        };
    }>;
};

export const createOAuthService = (
    userRepository: UserRepository,
    oauthAccountRepository: OAuthAccountRepository,
    tokenService: TokenService
): OAuthService => {
    return {
        handleCallback: async ({
            provider,
            providerId,
            email,
            firstName,
            lastName,
        }) => {
            const existingOAuthAccount =
                await oauthAccountRepository.findByProviderAccount(
                    provider,
                    providerId
                );

            if (existingOAuthAccount) {
                const user = await userRepository.findUserById(
                    existingOAuthAccount.userId
                );

                if (!user) {
                    throw NotFoundError(localization.auth.userNotFound);
                }

                const userInfo = buildUserInfo(user);

                const tokens = tokenService.generateAuthTokens({ userInfo });

                return { userId: user.id, isNew: false, tokens };
            }

            const existingUser = await userRepository.findUserByEmail(email);

            if (existingUser) {
                try {
                    await oauthAccountRepository.linkAccount(
                        existingUser.id,
                        provider,
                        providerId
                    );
                } catch (error) {
                    if (
                        !(
                            error instanceof
                                Prisma.PrismaClientKnownRequestError &&
                            error.code === "P2002"
                        )
                    ) {
                        throw error;
                    }
                }

                const userInfo = buildUserInfo(existingUser);

                const tokens = tokenService.generateAuthTokens({ userInfo });

                return { userId: existingUser.id, isNew: false, tokens };
            }

            let user;

            try {
                user = await userRepository.createOAuthUser({
                    email,
                    firstName,
                    lastName,
                    provider,
                    providerId,
                });
            } catch (error) {
                if (
                    !(
                        error instanceof Prisma.PrismaClientKnownRequestError &&
                        error.code === "P2002"
                    )
                ) {
                    throw error;
                }

                const racedUser = await userRepository.findUserByEmail(email);

                if (!racedUser) {
                    throw NotFoundError(localization.auth.userNotFound);
                }

                try {
                    await oauthAccountRepository.linkAccount(
                        racedUser.id,
                        provider,
                        providerId
                    );
                } catch (oauthError) {
                    if (
                        !(
                            oauthError instanceof
                                Prisma.PrismaClientKnownRequestError &&
                            oauthError.code === "P2002"
                        )
                    ) {
                        throw oauthError;
                    }
                }

                const userInfo = buildUserInfo(racedUser);

                const tokens = tokenService.generateAuthTokens({ userInfo });

                return { userId: racedUser.id, isNew: false, tokens };
            }

            const userInfo = buildUserInfo(user);

            const tokens = tokenService.generateAuthTokens({ userInfo });

            return { userId: user.id, isNew: true, tokens };
        },
    };
};

addDIResolverName(createOAuthService, "oauthService");

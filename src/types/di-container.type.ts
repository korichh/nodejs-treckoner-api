import Stripe from "stripe";
import { Redis } from "ioredis";
import { JWT } from "@fastify/jwt";
import { FastifyBaseLogger } from "fastify";
import { EnvConfig } from "@/plugins/env.js";
import { Bullmq } from "@/plugins/bullmq.js";
import { OtpService } from "@/lib/auth/otp.service.js";
import { PrismaClient } from "@prisma/client/extension";
import { TokenService } from "@/lib/auth/token.service.js";
import { OAuthService } from "@/lib/auth/oauth.service.js";
import { EmailService } from "@/lib/email/email.service.js";
import { UserService } from "@/modules/user/user.service.js";
import { UserHandler } from "@/modules/user/user.handler.js";
import { AuthService } from "@/modules/auth/auth.service.js";
import { AuthHandler } from "@/modules/auth/auth.handler.js";
import { StripeService } from "@/modules/billing/stripe.service.js";
import { BillingService } from "@/modules/billing/billing.service.js";
import { BillingHandler } from "@/modules/billing/billing.handler.js";
import { PortfolioService } from "@/modules/portfolio/portfolio.service.js";
import { PortfolioHandler } from "@/modules/portfolio/portfolio.handler.js";
import { UserRepository } from "@/database/repositories/user/user.repository.js";
import { ApplicationService } from "@/modules/application/application.service.js";
import { ApplicationHandler } from "@/modules/application/application.handler.js";
import { TokenRepository } from "@/database/repositories/token/token.repository.js";
import { PortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";
import { SubscriptionRepository } from "@/database/repositories/subscription/subscription.repository.js";
import { OAuthAccountRepository } from "@/database/repositories/oauth-account/oauth-account.repository.js";

export type Cradle = {
    log: FastifyBaseLogger;
    prisma: PrismaClient;
    redis: Redis;
    stripe: Stripe;
    bullmq: Bullmq;
    config: EnvConfig;

    portfolioRepository: PortfolioRepository;

    portfolioService: PortfolioService;
    portfolioHandler: PortfolioHandler;

    subscriptionRepository: SubscriptionRepository;
    oauthAccountRepository: OAuthAccountRepository;
    tokenRepository: TokenRepository;
    userRepository: UserRepository;

    jwt: JWT;

    emailService: EmailService;
    otpService: OtpService;
    tokenService: TokenService;
    oauthService: OAuthService;
    stripeService: StripeService;

    userService: UserService;
    userHandler: UserHandler;

    authService: AuthService;
    authHandler: AuthHandler;

    billingService: BillingService;
    billingHandler: BillingHandler;

    applicationService: ApplicationService;
    applicationHandler: ApplicationHandler;
};

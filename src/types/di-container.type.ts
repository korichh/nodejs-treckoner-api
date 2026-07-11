import Stripe from "stripe";
import { Redis } from "ioredis";
import { JWT } from "@fastify/jwt";
import { FastifyBaseLogger } from "fastify";
import { EnvConfig } from "@/plugins/env.js";
import { Bullmq } from "@/plugins/bullmq.js";
import { Binance } from "@/plugins/binance.js";
import { OtpService } from "@/lib/auth/otp.service.js";
import { PrismaClient } from "@prisma/client/extension";
import { TagService } from "@/modules/tag/tag.service.js";
import { TagHandler } from "@/modules/tag/tag.handler.js";
import { TokenService } from "@/lib/auth/token.service.js";
import { OAuthService } from "@/lib/auth/oauth.service.js";
import { UserService } from "@/modules/user/user.service.js";
import { UserHandler } from "@/modules/user/user.handler.js";
import { AuthService } from "@/modules/auth/auth.service.js";
import { AuthHandler } from "@/modules/auth/auth.handler.js";
import { AlertService } from "@/modules/alert/alert.service.js";
import { AlertHandler } from "@/modules/alert/alert.handler.js";
import { AssetService } from "@/modules/asset/asset.service.js";
import { AssetHandler } from "@/modules/asset/asset.handler.js";
import { TradeService } from "@/modules/trade/trade.service.js";
import { TradeHandler } from "@/modules/trade/trade.handler.js";
import { BinanceService } from "@/lib/binance/binance.service.js";
import { AssetPriceEvents } from "@/plugins/asset-price-events.js";
import { StripeService } from "@/modules/billing/stripe.service.js";
import { AlertStatusEvents } from "@/plugins/alert-status-events.js";
import { BillingService } from "@/modules/billing/billing.service.js";
import { BillingHandler } from "@/modules/billing/billing.handler.js";
import { TelegramService } from "@/modules/telegram/telegram.service.js";
import { TelegramHandler } from "@/modules/telegram/telegram.handler.js";
import { PortfolioService } from "@/modules/portfolio/portfolio.service.js";
import { PortfolioHandler } from "@/modules/portfolio/portfolio.handler.js";
import { TagRepository } from "@/database/repositories/tag/tag.repository.js";
import { UserRepository } from "@/database/repositories/user/user.repository.js";
import { ApplicationService } from "@/modules/application/application.service.js";
import { ApplicationHandler } from "@/modules/application/application.handler.js";
import { TradeRepository } from "@/database/repositories/trade/trade.repository.js";
import { AssetRepository } from "@/database/repositories/asset/asset.repository.js";
import { TokenRepository } from "@/database/repositories/token/token.repository.js";
import { UserPreferencesService } from "@/modules/user-preferences/user-preferences.service.js";
import { UserPreferencesHandler } from "@/modules/user-preferences/user-preferences.handler.js";
import { PortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";
import { PriceAlertRepository } from "@/database/repositories/price-alert/price-alert.repository.js";
import { SubscriptionRepository } from "@/database/repositories/subscription/subscription.repository.js";
import { OAuthAccountRepository } from "@/database/repositories/oauth-account/oauth-account.repository.js";
import { PortfolioAssetRepository } from "@/database/repositories/portfolio-asset/portfolio-asset.repository.js";
import { UserPreferencesRepository } from "@/database/repositories/user-preferences/user-preferences.repository.js";

export type Cradle = {
    log: FastifyBaseLogger;
    prisma: PrismaClient;
    redis: Redis;
    stripe: Stripe;
    bullmq: Bullmq;
    binance: Binance;
    assetPriceEvents: AssetPriceEvents;
    alertStatusEvents: AlertStatusEvents;
    config: EnvConfig;

    alertService: AlertService;
    alertHandler: AlertHandler;

    telegramService: TelegramService;
    telegramHandler: TelegramHandler;

    priceAlertRepository: PriceAlertRepository;

    tagRepository: TagRepository;

    tagService: TagService;
    tagHandler: TagHandler;

    binanceService: BinanceService;

    portfolioAssetRepository: PortfolioAssetRepository;

    userPreferencesService: UserPreferencesService;
    userPreferencesHandler: UserPreferencesHandler;

    userPreferencesRepository: UserPreferencesRepository;

    tradeRepository: TradeRepository;

    assetRepository: AssetRepository;

    assetService: AssetService;
    assetHandler: AssetHandler;

    tradeService: TradeService;
    tradeHandler: TradeHandler;

    portfolioRepository: PortfolioRepository;

    portfolioService: PortfolioService;
    portfolioHandler: PortfolioHandler;

    subscriptionRepository: SubscriptionRepository;
    oauthAccountRepository: OAuthAccountRepository;
    tokenRepository: TokenRepository;
    userRepository: UserRepository;

    jwt: JWT;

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

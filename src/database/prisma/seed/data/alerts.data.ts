import { D } from "../lib/decimal.util.js";
import { SeedPortfolioName } from "./portfolios.data.js";
import { AlertDirectionEnum, AlertStatusEnum, Prisma } from "@prisma/client";

export type SeedAlert = {
    symbol: string;
    portfolio: SeedPortfolioName;
    direction: AlertDirectionEnum;
    targetPrice: Prisma.Decimal;
    repeat: boolean;
    status: AlertStatusEnum;
    note?: string;
    actualPrice?: Prisma.Decimal;
    triggeredDaysAgo?: number;
};

export const SEED_ALERTS: SeedAlert[] = [
    {
        symbol: "BTCUSDT",
        portfolio: "Main Portfolio",
        direction: AlertDirectionEnum.Above,
        targetPrice: D("75000"),
        repeat: false,
        status: AlertStatusEnum.Active,
        note: "Take-profit zone",
    },
    {
        symbol: "ETHUSDT",
        portfolio: "Main Portfolio",
        direction: AlertDirectionEnum.Below,
        targetPrice: D("2200"),
        repeat: false,
        status: AlertStatusEnum.Active,
        note: "Add more if it dips",
    },
    {
        symbol: "SOLUSDT",
        portfolio: "Main Portfolio",
        direction: AlertDirectionEnum.Above,
        targetPrice: D("190"),
        repeat: true,
        status: AlertStatusEnum.Active,
    },
    {
        symbol: "BNBUSDT",
        portfolio: "Altcoin Bag",
        direction: AlertDirectionEnum.Below,
        targetPrice: D("500"),
        repeat: false,
        status: AlertStatusEnum.Cancelled,
    },
    {
        symbol: "DOGEUSDT",
        portfolio: "Altcoin Bag",
        direction: AlertDirectionEnum.Above,
        targetPrice: D("0.13"),
        repeat: false,
        status: AlertStatusEnum.Triggered,
        actualPrice: D("0.1305"),
        triggeredDaysAgo: 22,
    },
];

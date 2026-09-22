/* eslint-disable no-magic-numbers */
import { D } from "../lib/decimal.util.js";
import { daysAgo } from "../lib/date.util.js";
import { Prisma, TradeSideEnum } from "@prisma/client";
import { SeedPortfolioName } from "./portfolios.data.js";

export type SeedTrade = {
    side: TradeSideEnum;
    price: Prisma.Decimal;
    amount: Prisma.Decimal;
    feeRate: Prisma.Decimal;
    executedAt: Date;
    note?: string;
    tags?: string[];
};

export type SeedPortfolioTrades = {
    symbol: string;
    portfolio: SeedPortfolioName;
    trades: SeedTrade[];
};

export const SEED_TRADES: SeedPortfolioTrades[] = [
    {
        symbol: "BTCUSDT",
        portfolio: "Main Portfolio",
        trades: [
            {
                side: TradeSideEnum.Buy,
                price: D("58000"),
                amount: D("0.05"),
                feeRate: D("0.1"),
                executedAt: daysAgo(45),
                note: "First BTC buy",
                tags: ["DCA"],
            },
            {
                side: TradeSideEnum.Buy,
                price: D("62000"),
                amount: D("0.03"),
                feeRate: D("0.1"),
                executedAt: daysAgo(30),
                tags: ["DCA"],
            },
            {
                side: TradeSideEnum.Buy,
                price: D("65000"),
                amount: D("0.02"),
                feeRate: D("0.1"),
                executedAt: daysAgo(10),
            },
            {
                side: TradeSideEnum.Sell,
                price: D("67000"),
                amount: D("0.02"),
                feeRate: D("0.1"),
                executedAt: daysAgo(3),
                note: "Took some profit",
                tags: ["Swing"],
            },
        ],
    },
    {
        symbol: "ETHUSDT",
        portfolio: "Main Portfolio",
        trades: [
            {
                side: TradeSideEnum.Buy,
                price: D("2450"),
                amount: D("1.5"),
                feeRate: D("0.1"),
                executedAt: daysAgo(40),
                tags: ["DCA"],
            },
            {
                side: TradeSideEnum.Buy,
                price: D("2700"),
                amount: D("1.0"),
                feeRate: D("0.1"),
                executedAt: daysAgo(20),
                tags: ["DCA"],
            },
            {
                side: TradeSideEnum.Sell,
                price: D("3100"),
                amount: D("0.5"),
                feeRate: D("0.1"),
                executedAt: daysAgo(5),
                tags: ["Swing"],
            },
        ],
    },
    {
        symbol: "SOLUSDT",
        portfolio: "Main Portfolio",
        trades: [
            {
                side: TradeSideEnum.Buy,
                price: D("135"),
                amount: D("10"),
                feeRate: D("0.1"),
                executedAt: daysAgo(38),
                tags: ["DCA"],
            },
            {
                side: TradeSideEnum.Buy,
                price: D("158"),
                amount: D("6"),
                feeRate: D("0.1"),
                executedAt: daysAgo(14),
            },
        ],
    },
    {
        symbol: "XRPUSDT",
        portfolio: "Main Portfolio",
        trades: [
            {
                side: TradeSideEnum.Buy,
                price: D("0.52"),
                amount: D("2000"),
                feeRate: D("0.1"),
                executedAt: daysAgo(35),
                tags: ["Long-term"],
            },
            {
                side: TradeSideEnum.Buy,
                price: D("0.58"),
                amount: D("1500"),
                feeRate: D("0.1"),
                executedAt: daysAgo(15),
                tags: ["Long-term"],
            },
        ],
    },
    {
        symbol: "BNBUSDT",
        portfolio: "Altcoin Bag",
        trades: [
            {
                side: TradeSideEnum.Buy,
                price: D("560"),
                amount: D("2"),
                feeRate: D("0.1"),
                executedAt: daysAgo(50),
            },
            {
                side: TradeSideEnum.Buy,
                price: D("600"),
                amount: D("1"),
                feeRate: D("0.1"),
                executedAt: daysAgo(12),
            },
        ],
    },
    {
        symbol: "DOGEUSDT",
        portfolio: "Altcoin Bag",
        trades: [
            {
                side: TradeSideEnum.Buy,
                price: D("0.11"),
                amount: D("5000"),
                feeRate: D("0.1"),
                executedAt: daysAgo(60),
                tags: ["Long-term"],
            },
            {
                side: TradeSideEnum.Buy,
                price: D("0.14"),
                amount: D("3000"),
                feeRate: D("0.1"),
                executedAt: daysAgo(25),
            },
            {
                side: TradeSideEnum.Sell,
                price: D("0.15"),
                amount: D("2000"),
                feeRate: D("0.1"),
                executedAt: daysAgo(8),
                tags: ["Swing"],
            },
        ],
    },
];

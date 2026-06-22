import { TradeSideEnum } from "@prisma/client";

export const RECENT_TRADES_LIMIT = 10;

export const SPOT_SIDES = new Set<TradeSideEnum>([
    TradeSideEnum.Buy,
    TradeSideEnum.Sell,
]);
export const FUTURES_SIDES = new Set<TradeSideEnum>([
    TradeSideEnum.Long,
    TradeSideEnum.Short,
]);

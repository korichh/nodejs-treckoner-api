-- CreateTable
CREATE TABLE "portfolio_assets" (
    "id" UUID NOT NULL,
    "total_bought" DECIMAL(24,8) NOT NULL DEFAULT 0,
    "total_bought_value" DECIMAL(24,8) NOT NULL DEFAULT 0,
    "total_sold" DECIMAL(24,8) NOT NULL DEFAULT 0,
    "total_sold_value" DECIMAL(24,8) NOT NULL DEFAULT 0,
    "trade_count" INTEGER NOT NULL DEFAULT 0,
    "portfolio_id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "portfolio_assets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "portfolio_assets_portfolio_id_idx" ON "portfolio_assets"("portfolio_id");

-- CreateIndex
CREATE UNIQUE INDEX "portfolio_assets_portfolio_id_asset_id_key" ON "portfolio_assets"("portfolio_id", "asset_id");

-- AddForeignKey
ALTER TABLE "portfolio_assets" ADD CONSTRAINT "portfolio_assets_portfolio_id_fkey" FOREIGN KEY ("portfolio_id") REFERENCES "portfolios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_assets" ADD CONSTRAINT "portfolio_assets_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill: compute running totals from existing trades
INSERT INTO "portfolio_assets" (
    "id",
    "portfolio_id",
    "asset_id",
    "total_bought",
    "total_bought_value",
    "total_sold",
    "total_sold_value",
    "trade_count",
    "created_at",
    "updated_at"
)
SELECT
    gen_random_uuid(),
    t."portfolio_id",
    t."asset_id",
    COALESCE(SUM(CASE WHEN t."side" = 'buy' THEN t."amount" ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN t."side" = 'buy' THEN t."price" * t."amount" ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN t."side" = 'sell' THEN t."amount" ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN t."side" = 'sell' THEN t."price" * t."amount" ELSE 0 END), 0),
    COUNT(*),
    NOW(),
    NOW()
FROM "trades" t
GROUP BY t."portfolio_id", t."asset_id"
ON CONFLICT ("portfolio_id", "asset_id") DO NOTHING;

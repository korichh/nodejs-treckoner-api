-- CreateEnum
CREATE TYPE "alert_direction_enum" AS ENUM ('above', 'below');

-- CreateEnum
CREATE TYPE "alert_target_mode_enum" AS ENUM ('absolute', 'percent_from_current', 'percent_from_avg_entry');

-- CreateEnum
CREATE TYPE "alert_status_enum" AS ENUM ('active', 'triggered', 'cancelled');

-- CreateEnum
CREATE TYPE "alert_channel_enum" AS ENUM ('email', 'telegram');

-- CreateTable
CREATE TABLE "price_alerts" (
    "id" UUID NOT NULL,
    "symbol" TEXT NOT NULL,
    "direction" "alert_direction_enum" NOT NULL,
    "target_mode" "alert_target_mode_enum" NOT NULL,
    "target_value" DECIMAL(24,8) NOT NULL,
    "target_price" DECIMAL(24,8) NOT NULL,
    "origin_price" DECIMAL(24,8) NOT NULL,
    "note" TEXT,
    "repeat" BOOLEAN NOT NULL DEFAULT false,
    "channels" "alert_channel_enum"[],
    "status" "alert_status_enum" NOT NULL DEFAULT 'active',
    "triggered_at" TIMESTAMP(3),
    "actual_price" DECIMAL(24,8),
    "portfolio_id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "price_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "price_alerts_symbol_status_idx" ON "price_alerts"("symbol", "status");

-- CreateIndex
CREATE INDEX "price_alerts_portfolio_id_idx" ON "price_alerts"("portfolio_id");

-- AddForeignKey
ALTER TABLE "price_alerts" ADD CONSTRAINT "price_alerts_portfolio_id_fkey" FOREIGN KEY ("portfolio_id") REFERENCES "portfolios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_alerts" ADD CONSTRAINT "price_alerts_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

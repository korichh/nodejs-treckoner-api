/*
  Warnings:

  - You are about to drop the column `coin_id` on the `trades` table. All the data in the column will be lost.
  - You are about to drop the column `coin_name` on the `trades` table. All the data in the column will be lost.
  - Added the required column `asset_id` to the `trades` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "asset_type_enum" AS ENUM ('spot', 'futures');

-- DropIndex
DROP INDEX "trades_portfolio_id_coin_name_idx";

-- AlterTable
ALTER TABLE "trades" DROP COLUMN "coin_id",
DROP COLUMN "coin_name",
ADD COLUMN     "asset_id" UUID NOT NULL;

-- CreateTable
CREATE TABLE "assets" (
    "id" UUID NOT NULL,
    "symbol" TEXT NOT NULL,
    "base_asset" TEXT NOT NULL,
    "base_asset_name" TEXT,
    "quote_asset" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "is_spot_trading_allowed" BOOLEAN NOT NULL,
    "type" "asset_type_enum" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "assets_base_asset_idx" ON "assets"("base_asset");

-- CreateIndex
CREATE UNIQUE INDEX "assets_symbol_type_key" ON "assets"("symbol", "type");

-- CreateIndex
CREATE INDEX "trades_portfolio_id_asset_id_idx" ON "trades"("portfolio_id", "asset_id");

-- AddForeignKey
ALTER TABLE "trades" ADD CONSTRAINT "trades_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

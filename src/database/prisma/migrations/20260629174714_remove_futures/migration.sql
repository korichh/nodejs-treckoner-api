/*
  Warnings:

  - The values [long,short] on the enum `trade_side_enum` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `type` on the `assets` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `portfolios` table. All the data in the column will be lost.
  - You are about to drop the column `leverage` on the `trades` table. All the data in the column will be lost.
  - You are about to drop the column `liquidation_price` on the `trades` table. All the data in the column will be lost.
  - You are about to drop the column `margin` on the `trades` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[symbol]` on the table `assets` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "trade_side_enum_new" AS ENUM ('buy', 'sell');
ALTER TABLE "trades" ALTER COLUMN "side" TYPE "trade_side_enum_new" USING ("side"::text::"trade_side_enum_new");
ALTER TYPE "trade_side_enum" RENAME TO "trade_side_enum_old";
ALTER TYPE "trade_side_enum_new" RENAME TO "trade_side_enum";
DROP TYPE "public"."trade_side_enum_old";
COMMIT;

-- DropIndex
DROP INDEX "assets_symbol_type_key";

-- AlterTable
ALTER TABLE "assets" DROP COLUMN "type";

-- AlterTable
ALTER TABLE "portfolios" DROP COLUMN "type";

-- AlterTable
ALTER TABLE "trades" DROP COLUMN "leverage",
DROP COLUMN "liquidation_price",
DROP COLUMN "margin";

-- DropEnum
DROP TYPE "asset_type_enum";

-- DropEnum
DROP TYPE "portfolio_type_enum";

-- CreateIndex
CREATE UNIQUE INDEX "assets_symbol_key" ON "assets"("symbol");

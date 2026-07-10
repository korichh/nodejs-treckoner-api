/*
  Warnings:

  - You are about to drop the column `origin_price` on the `price_alerts` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "price_alerts" DROP COLUMN "origin_price";

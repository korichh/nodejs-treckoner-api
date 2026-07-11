/*
  Warnings:

  - A unique constraint covering the columns `[telegram_chat_id]` on the table `user_preferences` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "user_preferences" ADD COLUMN     "telegram_chat_id" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "user_preferences_telegram_chat_id_key" ON "user_preferences"("telegram_chat_id");

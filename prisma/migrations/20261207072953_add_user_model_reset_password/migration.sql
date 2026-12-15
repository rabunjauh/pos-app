/*
  Warnings:

  - You are about to drop the column `updatedAt` on the `operational_expenses` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `payment_methods` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `transaction_categories` table. All the data in the column will be lost.
  - You are about to drop the `app_settings` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `cash_transactions` table. If the table is not empty, all the data it contains will be lost.
  - Made the column `category` on table `products` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "daily_sales_reports" ALTER COLUMN "date" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "totalPotentialSales" DROP DEFAULT,
ALTER COLUMN "totalActualSales" DROP DEFAULT;

-- AlterTable
ALTER TABLE "operational_expenses" DROP COLUMN "updatedAt",
ALTER COLUMN "date" SET DATA TYPE TIMESTAMP(3),
ALTER COLUMN "paymentMethod" SET DEFAULT 'Cash';

-- AlterTable
ALTER TABLE "payment_methods" DROP COLUMN "updatedAt";

-- AlterTable
ALTER TABLE "products" ALTER COLUMN "category" SET NOT NULL;

-- AlterTable
ALTER TABLE "transaction_categories" DROP COLUMN "updatedAt";

-- DropTable
DROP TABLE "app_settings";

-- DropTable
DROP TABLE "cash_transactions";

-- CreateTable
CREATE TABLE "settings" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "floatAmount" DOUBLE PRECISION DEFAULT 500000,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "settings_key_key" ON "settings"("key");

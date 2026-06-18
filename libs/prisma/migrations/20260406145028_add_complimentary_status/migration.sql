-- AlterEnum
ALTER TYPE "PlanStatus" ADD VALUE 'COMPLIMENTARY';

-- AlterTable
ALTER TABLE "user_billing" ADD COLUMN     "complimentaryExpiresAt" TIMESTAMP(3);

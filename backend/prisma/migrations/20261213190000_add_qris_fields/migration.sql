ALTER TABLE "Tagihan"
ADD COLUMN "qrisOrderId" TEXT,
ADD COLUMN "qrisQrString" TEXT,
ADD COLUMN "qrisExpiresAt" TIMESTAMP(3);

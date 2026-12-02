-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "scope" TEXT,
    "expires" TIMESTAMP(3),
    "accessToken" TEXT NOT NULL,
    "userId" BIGINT,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "accountOwner" BOOLEAN NOT NULL DEFAULT false,
    "locale" TEXT,
    "collaborator" BOOLEAN DEFAULT false,
    "emailVerified" BOOLEAN DEFAULT false,
    "refreshToken" TEXT,
    "refreshTokenExpires" TIMESTAMP(3),

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuyNowClick" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "productId" TEXT,
    "productName" TEXT,
    "variantId" TEXT NOT NULL,
    "variantName" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "sellingPlanId" TEXT,
    "status" TEXT NOT NULL,
    "error" TEXT,
    "orderId" TEXT,
    "convertedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuyNowClick_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BuyNowClick_shop_createdAt_idx" ON "BuyNowClick"("shop", "createdAt");

-- CreateIndex
CREATE INDEX "BuyNowClick_shop_variantId_createdAt_idx" ON "BuyNowClick"("shop", "variantId", "createdAt");

-- CreateIndex
CREATE INDEX "BuyNowClick_shop_status_createdAt_idx" ON "BuyNowClick"("shop", "status", "createdAt");

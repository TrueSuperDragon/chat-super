ALTER TABLE "User" ADD COLUMN "loginId" TEXT;

UPDATE "User"
SET "loginId" = "username"
WHERE "loginId" IS NULL;

ALTER TABLE "User" ALTER COLUMN "loginId" SET NOT NULL;

CREATE UNIQUE INDEX "User_loginId_key" ON "User"("loginId");

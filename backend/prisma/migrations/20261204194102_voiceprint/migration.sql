-- CreateTable
CREATE TABLE "VoicePrint" (
    "userId" TEXT NOT NULL,
    "audio" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoicePrint_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "VoicePrint" ADD CONSTRAINT "VoicePrint_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

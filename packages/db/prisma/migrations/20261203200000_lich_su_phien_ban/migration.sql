-- HD9B (APP_INTEGRITY 2.6): lịch sử phiên bản đã đo tải được theo kênh - nguồn của `recent` trong bản kê.
CREATE TABLE "AppVersionHistory" (
    "product" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "url" TEXT,
    "verifiedAt" TIMESTAMP(3) NOT NULL,
    "raisedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppVersionHistory_pkey" PRIMARY KEY ("product","channel","version")
);

-- Điền ban đầu: `latest` hiện hành của mỗi kênh đã qua chốt chặn đo URL lúc được nâng.
INSERT INTO "AppVersionHistory" ("product", "channel", "version", "url", "verifiedAt", "raisedBy")
SELECT "product", "channel", "latest", "url", "verifiedAt", "raisedBy" FROM "AppVersionChannel";

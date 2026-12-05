-- TM5 (ADR-0006): rpID mà passkey được buộc vào. Mọi khoá có trước TM5 đều đăng ký trên tsudev.com (production);
-- lần đăng nhập kế tiếp ghi lại giá trị thật do authenticator ký, nên bản ghi dev (tsudev.localhost) tự sửa.
ALTER TABLE "WebAuthnCredential" ADD COLUMN "rpId" TEXT;
UPDATE "WebAuthnCredential" SET "rpId" = 'tsudev.com' WHERE "rpId" IS NULL;

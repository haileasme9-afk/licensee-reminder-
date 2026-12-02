import { createHmac } from "node:crypto";

import { getJwtSecret } from "./jwt";

export function hashResetEmail(email: string): string {
  return createHmac("sha256", getJwtSecret())
    .update(`password-reset-email:${email}`)
    .digest("hex");
}

export function hashResetCode(userId: string, code: string): string {
  return createHmac("sha256", getJwtSecret())
    .update(`password-reset-code:${userId}:${code}`)
    .digest("hex");
}

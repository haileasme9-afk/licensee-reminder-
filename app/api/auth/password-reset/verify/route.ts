import { NextResponse } from "next/server";

import { hashPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import { hashResetCode } from "@/lib/password-reset";
import { isEmail } from "@/lib/validate";

const invalidCodeResponse = {
  error: "The code is invalid or expired. Request a new code and try again.",
};

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { email?: unknown; code?: unknown; password?: unknown }
      | null;
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body?.code === "string" ? body.code : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!isEmail(email) || !/^\d{8}$/.test(code)) {
      return NextResponse.json(invalidCodeResponse, { status: 400 });
    }
    if (
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return NextResponse.json(
        { error: "Choose a password between 8 and 72 bytes." },
        { status: 400 }
      );
    }

    const requests = (await sql`
      select pr.id, pr.user_id, pr.code_hash
      from password_reset_requests pr
      join users u on u.id = pr.user_id
      where lower(u.email) = ${email}
        and pr.code_hash is not null
        and pr.used_at is null
        and pr.expires_at > now()
        and pr.attempts < 5
      order by pr.created_at desc
      limit 1
    `) as Array<{ id: string; user_id: string; code_hash: string }>;

    const resetRequest = requests[0];
    if (!resetRequest) {
      return NextResponse.json(invalidCodeResponse, { status: 400 });
    }

    const codeHash = hashResetCode(resetRequest.user_id, code);
    if (codeHash !== resetRequest.code_hash) {
      await sql`
        update password_reset_requests
        set attempts = attempts + 1
        where id = ${resetRequest.id} and attempts < 5
      `;
      return NextResponse.json(invalidCodeResponse, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const updated = (await sql`
      with consumed as (
        update password_reset_requests
        set used_at = now()
        where id = ${resetRequest.id}
          and code_hash = ${codeHash}
          and used_at is null
          and expires_at > now()
          and attempts < 5
        returning user_id
      )
      update users
      set password_hash = ${passwordHash},
          session_version = session_version + 1
      from consumed
      where users.id = consumed.user_id
      returning users.id
    `) as Array<{ id: string }>;

    if (!updated[0]) {
      return NextResponse.json(invalidCodeResponse, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Password reset verification failed", error);
    return NextResponse.json(
      { error: "Unable to reset your password right now." },
      { status: 500 }
    );
  }
}

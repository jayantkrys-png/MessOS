import crypto from "node:crypto";
import { NextResponse } from "next/server";

function safeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function POST(request: Request) {
  const ownerEmail = process.env.PLATFORM_OWNER_EMAIL?.trim().toLowerCase();
  const ownerPassword = process.env.PLATFORM_OWNER_PASSWORD;
  const ownerName = process.env.PLATFORM_OWNER_NAME?.trim() || "Platform Owner";

  if (!ownerEmail || !ownerPassword) {
    return NextResponse.json({ ok: false, matched: false }, { status: 401 });
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, matched: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const submittedEmail =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const submittedPassword =
    typeof body.password === "string" ? body.password : "";

  if (!submittedEmail || submittedEmail !== ownerEmail) {
    return NextResponse.json({ ok: false, matched: false }, { status: 401 });
  }

  if (!submittedPassword || !safeEqual(submittedPassword, ownerPassword)) {
    return NextResponse.json(
      { ok: false, matched: true, error: "Invalid email or password." },
      { status: 401 },
    );
  }

  return NextResponse.json({
    ok: true,
    owner: {
      id: "usr-owner-env",
      fullName: ownerName,
      email: ownerEmail,
    },
  });
}

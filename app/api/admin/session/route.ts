import { NextResponse } from "next/server";
import {
  ADMIN_ACCESS_COOKIE,
  verifyAdminAccessToken,
} from "../../../../lib/adminAuth";

function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/admin",
    maxAge: 60 * 60,
  };
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json(
      { error: "Expected a JSON request." },
      { status: 415 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const accessToken =
    body && typeof body === "object" && "accessToken" in body
      ? body.accessToken
      : null;
  if (
    typeof accessToken !== "string" ||
    accessToken.length < 20 ||
    accessToken.length > 8192
  ) {
    return NextResponse.json(
      { error: "Invalid session token." },
      { status: 400 },
    );
  }

  try {
    const user = await verifyAdminAccessToken(accessToken);
    if (!user) {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set(ADMIN_ACCESS_COOKIE, accessToken, cookieOptions());
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to verify the admin session." },
      { status: 503 },
    );
  }
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_ACCESS_COOKIE, "", {
    ...cookieOptions(),
    maxAge: 0,
    expires: new Date(0),
  });
  return response;
}

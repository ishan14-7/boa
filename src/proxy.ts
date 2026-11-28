import { NextResponse, type NextRequest } from "next/server";

/**
 * Every browser gets its own workspace id. Companies you onboard belong to it,
 * so other visitors never see them. The demo companies are shared.
 */
export function proxy(req: NextRequest) {
  if (req.cookies.get("boa_ws")) return NextResponse.next();
  const ws = crypto.randomUUID();
  const headers = new Headers(req.headers);
  headers.set("cookie", `${req.headers.get("cookie") ? `${req.headers.get("cookie")}; ` : ""}boa_ws=${ws}`);
  const res = NextResponse.next({ request: { headers } });
  res.cookies.set("boa_ws", ws, { httpOnly: true, sameSite: "lax", secure: req.nextUrl.protocol === "https:", maxAge: 60 * 60 * 24 * 365, path: "/" });
  return res;
}

export const config = { matcher: ["/((?!_next/|samples/|favicon).*)"] };

import { NextRequest, NextResponse } from "next/server";
import { createSessionSchema } from "@/domain/contracts";
import { getSessionService } from "@/server/session-service";
import { COOKIE, handle, readJson, sameOrigin } from "@/server/http";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  return handle(async () => {
    sameOrigin(request);
    const input = await readJson(request, createSessionSchema);
    const { session, token } = await getSessionService().create(input);
    const response = NextResponse.json(session, { status: 201 });
    response.cookies.set(COOKIE, token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge: 1800,
      path: "/",
    });
    return response;
  });
}

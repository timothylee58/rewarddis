import { NextRequest, NextResponse } from "next/server";
import { updateSessionSchema } from "@/domain/contracts";
import { getSessionService } from "@/server/session-service";
import {
  COOKIE,
  handle,
  readJson,
  sameOrigin,
  sessionToken,
} from "@/server/http";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: NextRequest, context: Context) {
  return handle(async () =>
    NextResponse.json(
      await getSessionService().read(
        (await context.params).id,
        sessionToken(request),
      ),
    ),
  );
}
export async function PATCH(request: NextRequest, context: Context) {
  return handle(async () => {
    sameOrigin(request);
    const { version, preferences } = await readJson(
      request,
      updateSessionSchema,
    );
    return NextResponse.json(
      await getSessionService().update(
        (await context.params).id,
        sessionToken(request),
        version,
        preferences,
      ),
    );
  });
}
export async function DELETE(request: NextRequest, context: Context) {
  return handle(async () => {
    sameOrigin(request);
    await getSessionService().delete(
      (await context.params).id,
      sessionToken(request),
    );
    const response = new NextResponse(null, { status: 204 });
    response.cookies.set(COOKIE, "", {
      maxAge: 0,
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
    });
    return response;
  });
}

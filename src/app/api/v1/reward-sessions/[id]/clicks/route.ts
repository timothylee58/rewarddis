import { NextRequest, NextResponse } from "next/server";
import { marketplaceClickSchema } from "@/domain/marketplace";
import { getSessionService } from "@/server/session-service";
import { handle, readJson, sameOrigin, sessionToken } from "@/server/http";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function POST(request: NextRequest, context: Context) {
  return handle(async () => {
    sameOrigin(request);
    const input = await readJson(request, marketplaceClickSchema);
    return NextResponse.json(
      await getSessionService().recordClick(
        (await context.params).id,
        sessionToken(request),
        input,
      ),
    );
  });
}
export async function GET(request: NextRequest, context: Context) {
  return handle(async () => {
    const session = await getSessionService().read(
      (await context.params).id,
      sessionToken(request),
    );
    const events = session.outboundClicks ?? [];
    return NextResponse.json({
      events,
      counts: {
        total: events.length,
        shopee: events.filter((event) => event.provider === "shopee").length,
        lazada: events.filter((event) => event.provider === "lazada").length,
      },
      expiresAt: session.expiresAt,
    });
  });
}

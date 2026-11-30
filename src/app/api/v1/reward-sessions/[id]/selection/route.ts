import { NextRequest, NextResponse } from "next/server";
import { selectProductSchema } from "@/domain/contracts";
import { getSessionService } from "@/server/session-service";
import { handle, readJson, sameOrigin, sessionToken } from "@/server/http";

export const runtime = "nodejs";
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    sameOrigin(request);
    const input = await readJson(request, selectProductSchema);
    return NextResponse.json(
      await getSessionService().select(
        (await context.params).id,
        sessionToken(request),
        input.version,
        input.productId,
      ),
    );
  });
}

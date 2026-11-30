import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ServiceError } from "./sessions";

export const COOKIE = "rewarddis_session";
export function sessionToken(request: NextRequest) { return request.cookies.get(COOKIE)?.value; }
export function sameOrigin(request: NextRequest) {
  // Next normalizes loopback request URLs to localhost. Preserve the actual
  // inbound Host so 127.0.0.1 and localhost both enforce their own origin.
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  if (request.headers.get("origin") !== `${url.protocol}//${host}`) {
    throw new ServiceError(403, "origin_rejected", "Use this app’s own page to make changes.");
  }
}

export async function readJson<T>(request: NextRequest, schema: z.ZodType<T>): Promise<T> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    throw new ServiceError(415, "content_type", "Send a JSON request.");
  }
  const reader = request.body?.getReader();
  if (!reader) throw new ServiceError(400, "invalid_json", "A request body is required.");
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > 16_384) {
      await reader.cancel();
      throw new ServiceError(413, "body_too_large", "Keep your request under 16 KB.");
    }
    chunks.push(value);
  }
  let body: unknown;
  try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new ServiceError(400, "invalid_json", "The request must contain valid JSON."); }
  const result = schema.safeParse(body);
  if (!result.success) throw new ServiceError(400, "invalid_request", "Check your entries and try again.");
  return result.data;
}

export async function handle(action: () => Promise<NextResponse> | NextResponse) {
  try {
    const response = await action();
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    const known = error instanceof ServiceError;
    return NextResponse.json({ error: { code: known ? error.code : "internal_error", message: known ? error.message : "Something went wrong. Please try again." } },
      { status: known ? error.status : 500, headers: { "Cache-Control": "no-store" } });
  }
}

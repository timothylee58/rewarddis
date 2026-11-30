import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import type { RewardSession } from "../src/domain/contracts";
import { POST as create } from "../src/app/api/v1/reward-sessions/route";
import {
  GET,
  PATCH,
  DELETE,
} from "../src/app/api/v1/reward-sessions/[id]/route";
import { sameOrigin } from "../src/server/http";

const base = "http://localhost:3000";
test("origin validation respects inbound Host when Next normalizes loopback URLs", () => {
  const request = new NextRequest(`${base}/api/v1/reward-sessions`, {
    headers: { host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000" },
  });
  assert.doesNotThrow(() => sameOrigin(request));
  request.headers.set("origin", base);
  assert.throws(() => sameOrigin(request));
});
function req(method: string, body?: unknown, cookie?: string, origin = base) {
  return new NextRequest(`${base}/api/v1/reward-sessions`, {
    method,
    headers: {
      origin,
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

test("HTTP session lifecycle uses scoped cookies, validation and version checks", async () => {
  const created = await create(
    req("POST", { occasion: "A milestone", maxMinor: 15000 }),
  );
  assert.equal(created.status, 201);
  assert.equal(created.headers.get("cache-control"), "no-store");
  const cookieHeader = created.headers.get("set-cookie")!;
  assert.match(cookieHeader, /HttpOnly/i);
  assert.match(cookieHeader, /SameSite=strict/i);
  const cookie = cookieHeader.split(";")[0];
  const session = (await created.json()) as RewardSession;
  const context = { params: Promise.resolve({ id: session.id }) };
  assert.equal((await GET(req("GET"), context)).status, 404);
  assert.equal((await GET(req("GET", undefined, cookie), context)).status, 200);
  assert.equal(
    (
      await PATCH(
        req("PATCH", { version: 1, preferences: { maxMinor: 19.99 } }, cookie),
        context,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await PATCH(
        req("PATCH", { version: 1, preferences: { maxMinor: 1900 } }, cookie),
        context,
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await PATCH(
        req("PATCH", { version: 1, preferences: {} }, cookie),
        context,
      )
    ).status,
    409,
  );
  assert.equal(
    (await DELETE(req("DELETE", undefined, cookie), context)).status,
    204,
  );
  assert.equal((await GET(req("GET", undefined, cookie), context)).status, 404);
});

test("HTTP rejects cross-origin writes, malformed JSON and oversized bodies", async () => {
  assert.equal(
    (
      await create(
        req(
          "POST",
          { occasion: "test", maxMinor: 1000 },
          undefined,
          "https://other.example",
        ),
      )
    ).status,
    403,
  );
  const malformed = new NextRequest(`${base}/api/v1/reward-sessions`, {
    method: "POST",
    headers: { origin: base, "content-type": "application/json" },
    body: "{",
  });
  assert.equal((await create(malformed)).status, 400);
  assert.equal(
    (await create(req("POST", { occasion: "x".repeat(17000), maxMinor: 1000 })))
      .status,
    413,
  );
});

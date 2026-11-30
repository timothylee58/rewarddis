import assert from "node:assert/strict";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:8787").origin;
const market = process.argv[3] ?? "SG";
assert.ok(["SG", "MY"].includes(market), "Choose SG or MY for the smoke test");
const api = "/api/v1/reward-sessions";
let cookie;
let sessionId;

async function request(
  path,
  { method = "GET", body, authenticated = true, origin = base } = {},
) {
  const response = await fetch(`${base}${path}`, {
    method,
    signal: AbortSignal.timeout(20_000),
    headers: {
      origin,
      "content-type": "application/json",
      ...(authenticated && cookie ? { cookie } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  // Drain even status-only asset checks so unfinished streams cannot hold the CLI open.
  const bytes = await response.arrayBuffer();
  return new Response(response.status === 204 ? null : bytes, {
    status: response.status,
    headers: response.headers,
  });
}

async function json(response, expected = 200) {
  const data = await response.json();
  assert.equal(response.status, expected, JSON.stringify(data));
  return data;
}

try {
  const home = await request("/");
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.match(html, /A reward finder for your little wins/);
  assert.match(html, /href="\/discover"/);
  assert.equal((await request("/discover")).status, 200);
  assert.equal((await json(await request("/api/health"))).persistence, "d1");

  // Verify every first-party script, stylesheet and image linked by the homepage.
  const assets = new Set(
    [...html.matchAll(/(?:src|href)="([^"#]+)"/g)]
      .map((match) => match[1].replaceAll("&amp;", "&"))
      .filter(
        (path) =>
          path.startsWith("/") &&
          /\.(?:js|css|webp|svg|jpg)(?:\?|$)/.test(path),
      ),
  );
  for (const asset of assets)
    assert.equal((await request(asset)).status, 200, asset);
  assert.equal((await request("/share.jpg")).status, 200);

  const created = await request(api, {
    method: "POST",
    body: { occasion: "Deployment smoke test", market, maxMinor: 10000 },
  });
  const setCookie = created.headers.get("set-cookie");
  assert.match(setCookie ?? "", /HttpOnly/i);
  assert.match(setCookie ?? "", /SameSite=Strict/i);
  if (base.startsWith("https:")) assert.match(setCookie ?? "", /Secure/i);
  cookie = setCookie.split(";")[0];
  let session = await json(created, 201);
  sessionId = session.id;
  assert.equal(session.preferences.market, market);
  const path = `${api}/${session.id}`;
  assert.equal((await request(path, { authenticated: false })).status, 404);
  assert.equal(
    (
      await request(path, {
        method: "PATCH",
        origin: "https://other.example",
        body: { version: session.version, preferences: {} },
      })
    ).status,
    403,
  );
  assert.equal((await request(path)).headers.get("cache-control"), "no-store");

  for (const preferences of [
    { rewardStyle: "everyday_upgrade" },
    { direction: "commute" },
    { routine: "practical" },
  ]) {
    session = await json(
      await request(path, {
        method: "PATCH",
        body: { version: session.version, preferences },
      }),
    );
  }
  assert.equal(session.stage, "recommendations");
  assert.ok(
    session.recommendations.length > 0 && session.recommendations.length <= 3,
  );
  for (const product of session.recommendations)
    assert.ok(product.priceMinor <= session.preferences.maxMinor);

  // Both requests carry the same version; D1 must accept exactly one.
  const updates = await Promise.all(
    [4000, 6000].map((maxMinor) =>
      request(path, {
        method: "PATCH",
        body: { version: session.version, preferences: { maxMinor } },
      }),
    ),
  );
  assert.deepEqual(
    updates.map((response) => response.status).sort(),
    [200, 409],
  );
  session = await json(await request(path));
  const selected = await json(
    await request(`${path}/selection`, {
      method: "POST",
      body: {
        version: session.version,
        productId: session.recommendations[0].id,
      },
    }),
  );
  assert.equal(selected.stage, "selected");
  assert.ok(
    selected.recommendations.every(
      (product) =>
        product.market === market &&
        product.currency === (market === "SG" ? "SGD" : "MYR"),
    ),
  );
  assert.deepEqual((await json(await request(`${path}/clicks`))).counts, {
    total: 0,
    shopee: 0,
    lazada: 0,
  });
  assert.equal(
    (await request(`${path}/clicks`, { authenticated: false })).status,
    404,
  );
  if (selected.mode === "demo") {
    assert.equal(
      (
        await request(`${path}/clicks`, {
          method: "POST",
          body: {
            version: selected.version,
            productId: selected.recommendations[0].id,
            offerId: "not-configured",
            eventId: crypto.randomUUID(),
          },
        })
      ).status,
      409,
    );
  }
  assert.equal(
    (await json(await request(path))).selectedProductId,
    selected.selectedProductId,
  );
  assert.equal((await request(path, { method: "DELETE" })).status, 204);
  assert.equal((await request(path)).status, 404);
  sessionId = undefined;
  console.log(
    `PASS ${base} (${market}): pages, ${assets.size} assets, native currency, D1 lifecycle, click-report ownership, origin checks, concurrent updates, selection and deletion.`,
  );
} finally {
  if (sessionId) await request(`${api}/${sessionId}`, { method: "DELETE" });
}

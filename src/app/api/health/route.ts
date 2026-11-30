import { curatedCatalog } from "@/server/curated-catalog";

export function GET() {
  return Response.json(
    {
      status: "ok",
      mode: curatedCatalog.length ? "curated" : "demo",
      markets: ["SG", "MY"],
      tracking: "session_clicks",
      conversions: "not_connected",
      persistence: process.env.SESSION_STORE === "d1" ? "d1" : "memory",
      payments: "disabled",
      ai: "disabled",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

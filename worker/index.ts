import {ticketPath, handleTickets} from "./tickets";
import { handleCinema, handleMarketNotes, pruneMarketNotes } from "./market-cabins";
import { handleMarketRoom } from "./market-room";
import { handleFerrisWheel } from "./ferris-wheel";
import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const worker = {
  async fetch(request: Request, env: Cloudflare.Env & { ABLY_API_KEY?: string; JJ_NOTE_BLOCKLIST_EXTRA?: string }, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const url = new URL(request.url);
    if (ticketPath(url.pathname)) return handleTickets(request,env);
    if (url.pathname === "/api/cinema") return handleCinema(request, env.DB, allowedRooms);
    if (url.pathname === "/api/market-notes") return handleMarketNotes(request, env.DB, env.JJ_NOTE_BLOCKLIST_EXTRA);
    if (url.pathname === "/api/market-room") {
      ctx.waitUntil(pruneMarketNotes(env.DB));
      return handleMarketRoom(request,env.DB,allowedRooms);
    }
    if (url.pathname === "/api/ably-token") {
      return issueAblyToken(request, env.ABLY_API_KEY);
    }
    if (url.pathname === "/api/ferris-wheel") {
      return handleFerrisWheel(request, env.DB, allowedRooms);
    }
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    return runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
  },
};

const allowedRooms = new Set([
  "main-square",
  ...Array.from({ length: 32 }, (_, index) => `market-${String(index + 1).padStart(2, "0")}`),
]);

async function issueAblyToken(request: Request, apiKey?: string) {
  if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
  if (!apiKey || !apiKey.includes(":")) {
    return Response.json({ error: "Ably is not configured" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  const url = new URL(request.url);
  const room = url.searchParams.get("room") ?? "";
  const clientId = url.searchParams.get("clientId") ?? "";
  if (!allowedRooms.has(room) || !/^[a-zA-Z0-9-]{8,64}$/.test(clientId)) {
    return Response.json({ error: "Invalid room or guest id" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const keyName = apiKey.slice(0, apiKey.indexOf(":"));
  try {
    const result = await fetch(`https://rest.ably.io/keys/${encodeURIComponent(keyName)}/requestToken`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${btoa(apiKey)}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        clientId,
        capability: JSON.stringify({ [`market:${room}`]: ["publish", "subscribe", "presence"] }),
        ttl: 60 * 60 * 1000,
      }),
      cache: "no-store",
    });
    const body = await result.text();
    if (!result.ok) return new Response(JSON.stringify({ error: "Ably token service rejected the request" }), { status: 502, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    return new Response(body, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Ably token service is unreachable" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}

export default worker;

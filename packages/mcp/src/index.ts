// Server only. Narrow projections are the only values returned or cached.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { SEED_CAMPUSES, SEED_MENU_ITEMS, SEED_RESTAURANTS } from '@campus-plus/sim';
import type { Provenance } from '@campus-plus/schemas';
import { z } from 'zod';

const tools = ['search_restaurants', 'get_restaurant_menu'] as const;
type Tool = (typeof tools)[number];
type Listing = { id: string; name: string; pricePaise?: number };
type Hit = { data: Listing[]; provenance: Provenance };
export const isToolAllowed = (name: string) => ({ allowed: tools.some((t) => t === name) });
export function getDemoMode(_ignored?: unknown) {
  const mode = process.env.DEMO_MODE;
  return mode === 'live' || mode === 'replay' ? mode : 'sim';
}
const idSchema = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/);
const listing = z.object({
  id: idSchema,
  name: z
    .string()
    .trim()
    .min(1)
    .max(140)
    .refine((s) => !/@|https?:|\d{10}/i.test(s)),
  pricePaise: z.number().int().positive().max(1e7).optional(),
});
const location = SEED_CAMPUSES[0]!.centroid;
const coords = { latitude: location.lat, longitude: location.lng };
const endpoint = 'https://mcp.swiggy.com/food';
const cache = new Map<string, Hit>();
const recordSchema = z.object({
  tool: z.enum(tools),
  key: z.string().max(80),
  fetchedAt: z.string().datetime(),
  data: z.array(listing).max(100),
});
export function normalize(raw: unknown, menu: boolean) {
  const rows = new Map<string, Listing>();
  let recognized = false;
  function visit(data: unknown, depth: number, list = false) {
    if (depth > 9) return;
    if (Array.isArray(data)) {
      if (!data.length && list) recognized = true;
      for (const row of data.slice(0, 100)) visit(row, depth + 1, list);
      return;
    }
    if (!data || typeof data !== 'object') return;
    const a = data as Record<string, unknown>;
    if (list) {
      const id = menu ? (a.itemId ?? a.menuItemId ?? a.dishId ?? a.id) : (a.restaurantId ?? a.id);
      const name = menu ? (a.itemName ?? a.dishName ?? a.name) : (a.restaurantName ?? a.name);
      const price = menu ? (a.pricePaise ?? a.priceInPaise) : undefined;
      // No inference from an ambiguous numeric price. Explicit INR strings are safe.
      const match =
        menu && typeof a.price === 'string'
          ? a.price.match(/^(?:₹|INR\s*)\s*(\d+(?:\.\d{1,2})?)$/)
          : null;
      const parsed = listing.safeParse({
        id: String(id ?? ''),
        name,
        pricePaise: price ?? (match ? Math.round(Number(match[1]) * 100) : undefined),
      });
      if (parsed.success) {
        recognized = true;
        rows.set(parsed.data.id, parsed.data);
      }
    }
    for (const key of [
      'data',
      'result',
      'results',
      'info',
      'restaurants',
      'items',
      'categories',
      'subcategories',
      'dishes',
      'menu',
      'menuItems',
      'restaurant',
      'item',
    ]) {
      if (key in a)
        visit(
          a[key],
          depth + 1,
          [
            'restaurants',
            'items',
            'results',
            'dishes',
            'menuItems',
            'restaurant',
            'item',
            'info',
          ].includes(key) ||
            (key === 'data' && Array.isArray(a[key])),
        );
    }
  }
  visit(raw, 0, Array.isArray(raw));
  if (!recognized) throw Error('Unrecognized discovery result');
  return [...rows.values()].slice(0, 100);
}
async function read(tool: Tool, args: Record<string, unknown>) {
  const token = process.env.SWIGGY_MCP_TOKEN?.trim();
  if (!token) throw Error('No configured authorization');
  const client = new Client({ name: 'campus-plus-private', version: '2.0.0' });
  const signal = AbortSignal.timeout(8500);
  const transport = new StreamableHTTPClientTransport(new URL(endpoint), {
    requestInit: { headers: { Authorization: 'Bearer ' + token } },
    fetch: (url, init) => fetch(url, { ...init, redirect: 'error', signal }),
  });
  try {
    await client.connect(transport, { signal });
    const found = await client.listTools(undefined, { signal });
    const spec = found.tools.find((t) => t.name === tool);
    if (!spec || spec.inputSchema.required?.some((k) => !(k in args)))
      throw Error('Tool unavailable');
    const result = await client.callTool({ name: tool, arguments: args }, undefined, { signal });
    if (result.isError) throw Error('Discovery failed');
    if (result.structuredContent)
      try {
        return normalize(result.structuredContent, tool === tools[1]);
      } catch {
        /* try text blocks */
      }
    if (Array.isArray(result.content))
      for (const block of result.content) {
        if (block.type === 'text')
          try {
            return normalize(JSON.parse(block.text), tool === tools[1]);
          } catch {
            /* skip malformed blocks */
          }
      }
    throw Error('No supported result');
  } finally {
    await client.close().catch(() => {});
  }
}
let failures = 0,
  until = 0;
export const mcpGateway = {
  getDiagnostics(_override?: unknown) {
    return {
      mode: getDemoMode(),
      mcpConfigured: !!process.env.SWIGGY_MCP_TOKEN,
      readOnly: tools,
      paused: until > Date.now(),
    };
  },
  async invokeTool(name: string, key: string): Promise<Hit | null> {
    if (!isToolAllowed(name).allowed) throw Error('Blocked tool');
    const tool = name as Tool;
    const mode = getDemoMode();
    if (mode === 'sim') return null;
    const args =
      tool === tools[0]
        ? { ...coords, query: z.string().min(1).max(60).parse(key) }
        : { ...coords, restaurantId: idSchema.parse(key) };
    const ck = JSON.stringify([tool, key]),
      now = Date.now(),
      old = cache.get(ck);
    if (mode === 'live' && now >= until && process.env.SWIGGY_MCP_TOKEN) {
      try {
        const data = await read(tool, args);
        const hit: Hit = {
          data,
          provenance: { source: 'mcp', tool, fetchedAt: new Date().toISOString() },
        };
        if (cache.size >= 60) cache.delete(cache.keys().next().value!);
        cache.set(ck, hit);
        failures = 0;
        return hit;
      } catch {
        if (++failures >= 3) {
          until = now + 30000;
          failures = 0;
        }
      }
    }
    if (old && now - Date.parse(old.provenance.fetchedAt) < 900000)
      return { ...old, provenance: { ...old.provenance, source: 'mcp-recorded' } };
    try {
      const saved = recordSchema
        .array()
        .max(50)
        .parse(JSON.parse(process.env.MCP_REPLAY_JSON || '[]'))
        .find((r) => r.tool === tool && r.key === key);
      if (saved)
        return {
          data: saved.data,
          provenance: { tool, source: 'mcp-recorded', fetchedAt: saved.fetchedAt },
        };
    } catch {
      /* invalid recordings are never passed through */
    }
    return null;
  },
};
const simulated = (): Provenance => ({ source: 'simulated', fetchedAt: new Date().toISOString() });
export const catalogResolver = {
  async discoverRestaurants(p: { query?: string; campusId: string; modeOverride?: string | null }) {
    const query = p.query?.trim().slice(0, 60) || 'thali';
    const hit = await mcpGateway.invokeTool(tools[0], query);
    if (hit) return hit;
    const data = SEED_RESTAURANTS.filter(
      (r) =>
        !p.query ||
        [
          r.name,
          r.cuisine,
          ...SEED_MENU_ITEMS.filter((d) => d.restaurantId === r.id).map((d) => d.name),
        ]
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase()),
    ).map(({ id, name }) => ({ id, name }));
    return { data, provenance: simulated() };
  },
  async getMenu(p: { restaurantId: string; modeOverride?: string | null }) {
    if (!idSchema.safeParse(p.restaurantId).success) return { data: null, provenance: simulated() };
    const items = SEED_MENU_ITEMS.filter((d) => d.restaurantId === p.restaurantId).map(
      ({ id, name, pricePaise }) => ({ id, name, pricePaise }),
    );
    if (items.length) return { data: { items }, provenance: simulated() };
    const hit = await mcpGateway.invokeTool(tools[1], p.restaurantId);
    return hit
      ? { data: { items: hit.data }, provenance: hit.provenance }
      : { data: null, provenance: simulated() };
  },
};

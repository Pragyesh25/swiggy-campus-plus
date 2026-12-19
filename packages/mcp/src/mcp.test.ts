import { expect, it, vi, afterEach } from 'vitest';
import { normalize, catalogResolver, mcpGateway, isToolAllowed } from './index';
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it('pins the server, uses MCP handshake, tool discovery and read requests only', async () => {
  vi.stubEnv('DEMO_MODE', 'live');
  vi.stubEnv('SWIGGY_MCP_TOKEN', 'test-fixture');
  const calls: string[] = [];
  const fetcher = vi.fn(async (url: URL, init: RequestInit) => {
    expect(String(url)).toBe('https://mcp.swiggy.com/food');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer test-fixture');
    const body = JSON.parse(String(init.body));
    calls.push(body.method);
    const ok = (result: unknown) => Response.json({ jsonrpc: '2.0', id: body.id, result });
    if (body.method === 'initialize')
      return ok({
        protocolVersion: body.params.protocolVersion,
        capabilities: { tools: {} },
        serverInfo: { name: 'test', version: '1' },
      });
    if (body.method === 'notifications/initialized') return new Response(null, { status: 202 });
    if (body.method === 'tools/list')
      return ok({
        tools: ['search_restaurants', 'get_restaurant_menu'].map((name) => ({
          name,
          inputSchema: { type: 'object' },
        })),
      });
    expect(body.method).toBe('tools/call');
    expect(body.params.arguments).toMatchObject({ latitude: 21.2497, longitude: 81.605 });
    if (body.params.name === 'search_restaurants')
      return ok({
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              restaurants: [{ restaurantId: '321', name: 'Kitchen', privateField: 'hidden' }],
            }),
          },
        ],
      });
    expect(body.params.name).toBe('get_restaurant_menu');
    return ok({
      content: [],
      structuredContent: { categories: [{ items: [{ itemId: 5, name: 'Dal', price: '₹99' }] }] },
    });
  });
  vi.stubGlobal('fetch', fetcher);
  const r = await catalogResolver.discoverRestaurants({ campusId: 'nitr', query: 'dal' });
  expect(r.provenance.source).toBe('mcp');
  expect(r.data).toEqual([{ id: '321', name: 'Kitchen' }]);
  expect((await catalogResolver.getMenu({ restaurantId: '321' })).data?.items[0]?.pricePaise).toBe(
    9900,
  );
  expect(calls.filter((m) => m === 'tools/call')).toHaveLength(2);
  vi.stubEnv('SWIGGY_MCP_TOKEN', '');
  expect((await mcpGateway.invokeTool('search_restaurants', 'dal'))?.provenance.source).toBe(
    'mcp-recorded',
  );
});
it('never permits mutations or sends requests when credentials are absent', async () => {
  vi.stubEnv('DEMO_MODE', 'live');
  vi.stubEnv('SWIGGY_MCP_TOKEN', '');
  const f = vi.fn();
  vi.stubGlobal('fetch', f);
  for (const name of [
    'place_food_order',
    'update_food_cart',
    'get_addresses',
    'checkout',
    'pay_now',
  ]) {
    expect(isToolAllowed(name).allowed).toBe(false);
    await expect(mcpGateway.invokeTool(name, 'x')).rejects.toThrow();
  }
  expect((await catalogResolver.discoverRestaurants({ campusId: 'nitr' })).provenance.source).toBe(
    'simulated',
  );
  expect(f).not.toHaveBeenCalled();
});
it('projects fields and rejects unknown schemas and ambiguous price units', () => {
  expect(
    normalize(
      { categories: [{ subcategories: [{ dishes: [{ id: 1, name: 'Tea', price: 200 }] }] }] },
      true,
    )[0]?.pricePaise,
  ).toBeUndefined();
  expect(() => normalize({ secret: 'value' }, false)).toThrow();
});
it('supports offline sanitized server replay', async () => {
  vi.stubEnv('DEMO_MODE', 'replay');
  vi.stubEnv(
    'MCP_REPLAY_JSON',
    JSON.stringify([
      {
        tool: 'search_restaurants',
        key: 'rice',
        data: [{ name: 'Example', id: '1234' }],
        fetchedAt: '2026-12-17T09:00:00Z',
      },
    ]),
  );
  expect((await mcpGateway.invokeTool('search_restaurants', 'rice'))?.provenance.source).toBe(
    'mcp-recorded',
  );
});

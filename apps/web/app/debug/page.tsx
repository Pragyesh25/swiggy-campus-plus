'use client';
import { dish, isAddon } from '@campus-plus/sim';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatINR } from '@campus-plus/pricing';
import type { Provenance } from '@campus-plus/schemas';
type Item = { id: string; name: string; pricePaise?: number };
export default function Debug() {
  const [selected, choose] = useState<Item | null>(null),
    [query, setQuery] = useState('thali'),
    [term, setTerm] = useState('thali');
  const q = useQuery({
    queryKey: ['read-only', query, selected?.id],
    queryFn: async () => {
      const res = await fetch(
        selected
          ? '/api/menu/' + encodeURIComponent(selected.id)
          : '/api/discovery?q=' + encodeURIComponent(query),
        { cache: 'no-store' },
      );
      if (!res.ok) throw Error('Unavailable');
      const json = await res.json();
      return {
        rows: (selected ? json.data.items : json.data) as Item[],
        source: json.provenance as Provenance,
      };
    },
    retry: false,
    refetchOnWindowFocus: false,
  });
  const p = q.data?.source;
  return (
    <main className="wrap narrow">
      <button className="back" onClick={() => location.assign('/ops')}>
        ← Operations
      </button>
      <div className="eyebrow">Swiggy Food MCP · read only</div>
      <h1>Campus supply check</h1>
      <p>
        Use dish names only. Look for nearby kitchens at the NIT Raipur demo coordinates. Menu
        samples may be incomplete. No cart or account is changed.
      </p>
      {!selected ? (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            if (term.trim() === query) void q.refetch();
            else setQuery(term.trim());
          }}
        >
          <input
            aria-label="Search kitchens"
            maxLength={60}
            value={term}
            placeholder="Dish or kitchen"
            onChange={(e) => setTerm(e.target.value)}
          />
          <button className="primary" disabled={!term.trim()}>
            Search
          </button>
        </form>
      ) : (
        <button className="accent" onClick={() => choose(null)}>
          ← All kitchens
        </button>
      )}
      {q.isPending ? (
        <p>Checking catalogue…</p>
      ) : q.isError ? (
        <p className="notice">
          No usable menu response. Check access or try another kitchen. The simulated checkout is
          still available.
        </p>
      ) : (
        p && (
          <section className="panel">
            <h2>{selected?.name ?? 'Kitchens near campus'}</h2>
            <p className={p.source === 'mcp' ? 'success' : 'notice'}>
              {p.source === 'mcp'
                ? 'Live Swiggy response'
                : p.source === 'mcp-recorded'
                  ? 'Recorded MCP sample'
                  : 'Simulated fallback · no live data used'}
              <small>
                {p.tool ?? 'Demo catalogue'} ·{' '}
                {new Date(p.fetchedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
              </small>
            </p>
            {selected && (
              <small>
                {p.source === 'simulated'
                  ? 'Sample food prices before checkout charges.'
                  : 'Menu prices only. Delivery, fees and packaging require a separate quote.'}
              </small>
            )}
            {!q.data?.rows.length && <p>No matches for this search.</p>}
            {q.data?.rows.map((d) =>
              selected ? (
                <div key={d.id} className="line">
                  <b>{d.name}</b>
                  <small>
                    {d.pricePaise ? formatINR(d.pricePaise) + ' food' : 'Price units unavailable'}
                    {p.source === 'simulated' && dish(d.id) && isAddon(d.id)
                      ? ' · Optional side'
                      : null}
                  </small>
                </div>
              ) : (
                <button key={d.id} className="switcher" onClick={() => choose(d)}>
                  {d.name} →
                </button>
              ),
            )}
          </section>
        )
      )}
      <button className="back" onClick={() => q.refetch()}>
        Refresh results
      </button>
    </main>
  );
}

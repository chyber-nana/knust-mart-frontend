import { useCallback, useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { api, mediaUrl } from "../api";

interface Item { id: string; title: string; price: number; stock: number | null; status: string; image: string | null }

/** One-tap stock control for the dashboard: +1, +10, -1, or mark sold out (handy for food that ran out today). */
export default function QuickRestock() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [all, setAll] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [err, setErr] = useState("");
  const load = useCallback(() => { api<Item[]>("/products/mine").then(setItems).catch((e) => setErr(e.message)); }, []);
  useEffect(load, [load]);

  const send = async (item: Item, body: { add?: number; stock?: number }) => {
    setBusyId(item.id); setErr("");
    try {
      const r = await api<{ stock: number; status: string }>(`/products/${item.id}/restock`, { method: "POST", body });
      setItems((list) => (list ?? []).map((x) => (x.id === item.id ? { ...x, stock: r.stock, status: r.status } : x)));
    } catch (e) { setErr((e as Error).message); } finally { setBusyId(""); }
  };

  if (!items || items.length === 0) return null;
  const shown = all ? items : items.slice(0, 5);
  return (
    <section aria-label="My items" className="space-y-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-brand">Inventory</p>
        <h2 className="mt-1 font-display text-xl font-bold">Your products</h2>
        <p className="mt-1 text-xs text-ink/55">Keep stock up to date so customers know what is available.</p>
      </div>
      {err && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      <ul className="card divide-y divide-line overflow-hidden rounded-2xl">
        {shown.map((i) => {
          const out = (i.stock ?? 0) <= 0;
          return (
            <li key={i.id} className="flex items-center gap-3 px-3 py-3.5 transition hover:bg-paper/70 sm:px-4">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#ebe9e2] ring-1 ring-black/5">{i.image && <img src={mediaUrl(i.image)} alt="" className="h-full w-full object-cover" />}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{i.title}</p>
                <p className="mt-0.5 text-xs font-semibold text-ink/60">GH₵{Number(i.price).toFixed(2)}</p>
                <p className={`mt-1 text-[11px] font-bold ${out ? "text-red-600" : (i.stock ?? 0) <= 3 ? "text-amber-700" : "text-brand"}`}>{out ? "Sold out" : (i.stock ?? 0) <= 3 ? `Only ${i.stock} left · low stock` : `${i.stock} in stock`}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button type="button" aria-label="One less" disabled={busyId === i.id || out} onClick={() => void send(i, { stock: Math.max(0, (i.stock ?? 0) - 1) })} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-paper text-ink transition hover:border-brand/50 hover:text-brand disabled:opacity-40"><Minus size={16} /></button>
                <button type="button" aria-label="One more" disabled={busyId === i.id} onClick={() => void send(i, { add: 1 })} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-paper text-ink transition hover:border-brand/50 hover:text-brand"><Plus size={16} /></button>
                <button type="button" disabled={busyId === i.id} onClick={() => void send(i, { add: 10 })} className="h-10 rounded-full bg-brand px-3 text-sm font-bold text-white">+10</button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-2">
        {items.length > 5 && <button type="button" onClick={() => setAll((v) => !v)} className="btn-ghost">{all ? "Show fewer" : `Show all (${items.length})`}</button>}
      </div>
    </section>
  );
}
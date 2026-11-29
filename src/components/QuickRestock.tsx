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
    <section aria-label="My items" className="space-y-2">
      <h2 className="font-display text-lg font-bold">My items · stock</h2>
      {err && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      <ul className="card divide-y divide-line rounded-2xl">
        {shown.map((i) => {
          const out = (i.stock ?? 0) <= 0;
          return (
            <li key={i.id} className="flex items-center gap-3 px-3 py-3">
              <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[#ebe9e2]">{i.image && <img src={mediaUrl(i.image)} alt="" className="h-full w-full object-cover" />}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{i.title}</p>
                <p className={`text-xs font-bold ${out ? "text-red-700" : "text-ink/60"}`}>{out ? "Sold out" : `${i.stock} left`}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button type="button" aria-label="One less" disabled={busyId === i.id || out} onClick={() => void send(i, { stock: Math.max(0, (i.stock ?? 0) - 1) })} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white disabled:opacity-40"><Minus size={16} /></button>
                <button type="button" aria-label="One more" disabled={busyId === i.id} onClick={() => void send(i, { add: 1 })} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white"><Plus size={16} /></button>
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
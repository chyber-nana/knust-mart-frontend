import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { api } from "../api";

interface Hours { open: boolean; paused: boolean; message: string | null; opens_at: string; closes_at: string; open_time: string; close_time: string }

const OPENS = [["06:00", "6 am"], ["07:00", "7 am"], ["08:00", "8 am"], ["09:00", "9 am"], ["10:00", "10 am"], ["12:00", "12 pm"]] as const;
const CLOSES = [["19:00", "7 pm"], ["20:00", "8 pm"], ["21:00", "9 pm"], ["22:00", "10 pm"]] as const;

/** Big, simple controls for a food seller's opening hours. Buyers cannot order outside these hours. */
export default function ShopHoursCard() {
  const [h, setH] = useState<Hours | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { api<Hours>("/shop/hours").then(setH).catch((e) => setErr((e as Error).message)); }, []);
  const run = async (fn: () => Promise<Hours>) => {
    setBusy(true); setErr("");
    try { setH(await fn()); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const save = (open_time: string, close_time: string) => run(() => api<Hours>("/shop/hours", { method: "PUT", body: { open_time, close_time } }));
  const pause = (paused: boolean) => run(() => api<Hours>("/shop/pause", { method: "POST", body: { paused } }));
  if (!h) return err ? <p role="alert" className="text-sm text-red-700">{err}</p> : null;
  const chip = (active: boolean) => `min-h-11 rounded-xl border px-4 text-sm font-semibold ${active ? "border-brand bg-brand text-white" : "border-line bg-white text-ink/70"}`;
  return (
    <section className="card space-y-4 p-4 sm:p-5" aria-label="Opening hours">
      <div className="flex items-center gap-3">
        <span className={`grid h-11 w-11 place-items-center rounded-[30%] ${h.open ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}><Clock size={21} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold">{h.open ? "Shop is OPEN" : h.paused ? "Orders paused today" : "Shop is CLOSED"}</p>
          <p className="text-xs text-ink/60">Open {h.opens_at} to {h.closes_at}. Food orders stop 20 minutes before closing.</p>
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-sm font-semibold">We open at</p>
        <div className="flex flex-wrap gap-2">{OPENS.map(([v, l]) => <button key={v} type="button" disabled={busy} onClick={() => void save(v, h.close_time)} className={chip(h.open_time === v)}>{l}</button>)}</div>
      </div>
      <div>
        <p className="mb-1.5 text-sm font-semibold">We close at</p>
        <div className="flex flex-wrap gap-2">{CLOSES.map(([v, l]) => <button key={v} type="button" disabled={busy} onClick={() => void save(h.open_time, v)} className={chip(h.close_time === v)}>{l}</button>)}</div>
      </div>
      {h.paused
        ? <button type="button" disabled={busy} onClick={() => void pause(false)} className="btn-primary min-h-12 w-full text-base">Start taking orders again</button>
        : <button type="button" disabled={busy} onClick={() => void pause(true)} className="btn-ghost min-h-12 w-full text-base">Stop orders for today</button>}
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
    </section>
  );
}
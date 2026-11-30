import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Eye, Globe, UserCheck, UserPlus, Users } from "lucide-react";
import { api } from "../api";
import { useToast } from "../components/Toast";

interface Report {
  days: number;
  totals: { page_views: number; visitors: number; sessions: number; new_visitors: number; returning_visitors: number };
  registrations: { total: number; verified: number; tracked: number; visitors_not_registered: number; conversion: number };
  daily: { date: string; visitors: number; sessions: number; page_views: number; signups: number }[];
  sources: { source: string; medium: string; campaign: string; visitors: number; sessions: number; signups: number; conversion: number }[];
}

const RANGES = [7, 30, 90];
const PRESETS = [
  { label: "Printed flyer QR", source: "flyer", medium: "qr" },
  { label: "WhatsApp channel", source: "whatsapp_channel", medium: "social" },
  { label: "WhatsApp status", source: "whatsapp_status", medium: "social" },
  { label: "Instagram", source: "instagram", medium: "social" },
  { label: "Twitter / X", source: "twitter", medium: "social" },
];

function Stat({ icon, label, value, note }: { icon: React.ReactNode; label: string; value: string | number; note?: string }) {
  return <div className="card rounded-2xl p-4"><p className="flex items-center gap-1.5 text-xs font-semibold text-ink/60">{icon}{label}</p><p className="mt-1 font-display text-2xl font-bold">{value}</p>{note && <p className="text-[11px] text-ink/50">{note}</p>}</div>;
}

export default function AdminAnalytics() {
  const toast = useToast();
  const [days, setDays] = useState(30);
  const [source, setSource] = useState("");
  const [campaign, setCampaign] = useState("");
  const [r, setR] = useState<Report | null>(null);
  const [err, setErr] = useState("");
  const [name, setName] = useState("campus_launch");

  useEffect(() => {
    const q = new URLSearchParams({ days: String(days) });
    if (source) q.set("source", source);
    if (campaign) q.set("campaign", campaign);
    api<Report>(`/admin/analytics?${q}`).then((x) => { setR(x); setErr(""); }).catch((e) => setErr(e.message));
  }, [days, source, campaign]);

  const link = (s: string, m: string) => `${window.location.origin}/?utm_source=${s}&utm_medium=${m}&utm_campaign=${encodeURIComponent(name.trim().toLowerCase().replace(/\s+/g, "_") || "campus_launch")}`;
  const copy = async (text: string) => { try { await navigator.clipboard.writeText(text); toast("Link copied", text); } catch { toast("Copy failed", "Select and copy the link manually."); } };
  const peak = Math.max(1, ...(r?.daily.map((d) => d.visitors) ?? [1]));
  const campaigns = Array.from(new Set(r?.sources.map((s) => s.campaign).filter(Boolean)));
  const sourceNames = Array.from(new Set(r?.sources.map((s) => s.source)));

  return (
    <div className="space-y-5 pb-8">
      <header>
        <p className="text-[10px] font-bold uppercase tracking-[.17em] text-gold">Admin</p>
        <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Traffic &amp; sign-ups</h1>
        <p className="mt-1 text-xs text-ink/55">Anonymous counts only: no names, IP addresses or devices are stored.</p>
      </header>
      <div className="flex flex-wrap items-center gap-2">
        {RANGES.map((n) => <button key={n} type="button" onClick={() => setDays(n)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${days === n ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>Last {n} days</button>)}
        <select aria-label="Source" className="input !w-auto !py-1.5 text-xs" value={source} onChange={(e) => setSource(e.target.value)}><option value="">All sources</option>{sourceNames.map((s) => <option key={s}>{s}</option>)}</select>
        <select aria-label="Campaign" className="input !w-auto !py-1.5 text-xs" value={campaign} onChange={(e) => setCampaign(e.target.value)}><option value="">All campaigns</option>{campaigns.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
      {r && <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={<Users size={14} />} label="Unique visitors" value={r.totals.visitors} note={`${r.totals.new_visitors} new · ${r.totals.returning_visitors} returning`} />
          <Stat icon={<Globe size={14} />} label="Sessions" value={r.totals.sessions} note={`${r.totals.page_views} page views`} />
          <Stat icon={<UserPlus size={14} />} label="Sign-ups" value={r.registrations.total} note={`${r.registrations.verified} verified`} />
          <Stat icon={<UserCheck size={14} />} label="Visitor to sign-up" value={`${r.registrations.conversion}%`} note={`${r.registrations.visitors_not_registered} visitors did not register`} />
        </div>

        <section className="card rounded-2xl p-4">
          <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><Eye size={16} />Visitors per day</h2>
          {r.daily.length === 0 ? <p className="text-sm text-ink/55">No visits recorded yet in this period.</p> : (
            <div className="flex h-40 items-end gap-1 overflow-x-auto" role="img" aria-label="Bar chart of visitors per day">
              {r.daily.map((d) => (
                <div key={d.date} className="flex min-w-[14px] flex-1 flex-col items-center justify-end gap-1" title={`${d.date}: ${d.visitors} visitors, ${d.signups} sign-ups`}>
                  <div className="w-full rounded-t bg-brand/80" style={{ height: `${Math.max(3, (d.visitors / peak) * 120)}px` }} />
                  {d.signups > 0 && <span className="text-[9px] font-bold text-gold">+{d.signups}</span>}
                </div>
              ))}
            </div>
          )}
          <p className="mt-2 text-[11px] text-ink/50">Gold numbers are new accounts created that day.</p>
        </section>

        <section className="card overflow-x-auto rounded-2xl p-4">
          <h2 className="mb-3 font-display text-lg font-bold">Where visitors come from</h2>
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead><tr className="text-[11px] uppercase tracking-wide text-ink/50"><th className="pb-2">Source</th><th>Campaign</th><th className="text-right">Visitors</th><th className="text-right">Sessions</th><th className="text-right">Sign-ups</th><th className="text-right">Rate</th></tr></thead>
            <tbody className="divide-y divide-line">
              {r.sources.map((s) => <tr key={`${s.source}|${s.medium}|${s.campaign}`}><td className="py-2 font-semibold">{s.source}<span className="ml-1 text-[11px] font-normal text-ink/50">{s.medium}</span></td><td>{s.campaign || "-"}</td><td className="text-right">{s.visitors}</td><td className="text-right">{s.sessions}</td><td className="text-right font-bold">{s.signups}</td><td className="text-right">{s.conversion}%</td></tr>)}
              {r.sources.length === 0 && <tr><td colSpan={6} className="py-3 text-ink/55">Nothing yet.</td></tr>}
            </tbody>
          </table>
        </section>
      </>}

      <section className="card rounded-2xl p-4">
        <h2 className="font-display text-lg font-bold">Campaign links &amp; QR codes</h2>
        <p className="mt-1 text-xs text-ink/55">Make a QR code from each link for each place you share it, so you can see which one works.</p>
        <label className="mt-3 block text-xs font-semibold">Campaign name
          <input className="input mt-1 font-normal" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
        </label>
        <ul className="mt-3 space-y-3">
          {PRESETS.map((p) => {
            const url = link(p.source, p.medium);
            return (
              <li key={p.source} className="flex items-center gap-3 rounded-xl border border-line p-3">
                <div className="shrink-0 rounded bg-white p-1"><QRCodeSVG value={url} size={64} /></div>
                <div className="min-w-0 flex-1"><p className="text-sm font-bold">{p.label}</p><p className="break-all text-[11px] text-ink/55">{url}</p></div>
                <button type="button" onClick={() => void copy(url)} aria-label={`Copy ${p.label} link`} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-white"><Copy size={15} /></button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
import { FormEvent, useState } from "react";
import { BellRing, Send } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { Navigate } from "react-router-dom";

export default function AdminNotifications() {
  const { me } = useAuth();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const send = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setError(""); setSuccess("");
    try {
      const result = await api<{ sent: number }>("/notifications/admin/broadcast", {
        method: "POST",
        body: { title: title.trim(), body: body.trim(), link: link.trim() || null },
      });
      setSuccess(`Announcement sent to ${result.sent} eligible users. Users with phone notifications enabled will also receive a push alert.`);
      setTitle(""); setBody(""); setLink("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!me?.is_admin) return <Navigate to="/" replace />;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.15em] text-brand"><BellRing size={15} /> Admin tools</p>
        <h1 className="mt-1 font-display text-2xl font-bold">Notifications</h1>
        <p className="mt-1 text-sm text-ink/60">Send an announcement to eligible KNUST Mart users.</p>
      </header>

      <form onSubmit={send} className="card space-y-4 rounded-2xl p-4 sm:p-6">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink/55">Notification title</span>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="e.g. Important update" required />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink/55">Message</span>
          <textarea className="input min-h-28 resize-y" value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} placeholder="Write a short, helpful announcement…" required />
          <span className="block text-right text-[11px] text-ink/45">{body.length}/500</span>
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink/55">In-app link (optional)</span>
          <input className="input" value={link} onChange={(e) => setLink(e.target.value)} maxLength={500} placeholder="/products or /orders" />
          <span className="block text-xs text-ink/50">Use an internal path beginning with /.</span>
        </label>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {success && <p role="status" className="rounded-xl bg-green-50 px-3 py-2 text-sm text-green-800">{success}</p>}
        <button className="btn-primary inline-flex items-center justify-center gap-2" disabled={busy || !title.trim() || !body.trim()}>
          <Send size={16} />{busy ? "Sending…" : "Send announcement"}
        </button>
      </form>

      <section className="card space-y-2 rounded-2xl p-4 sm:p-5">
        <h2 className="font-display text-lg font-bold">Automatic product spotlights</h2>
        <p className="text-sm leading-6 text-ink/65">KNUST Mart checks for active products once a day. It uses the product name and seller description to create a short promotional message, then links users directly to that product.</p>
        <p className="text-sm font-semibold text-brand">Frequency limit: no more than one product promotion per user every 14 days.</p>
        <p className="text-xs leading-5 text-ink/50">AI-generated copy requires an AI API key on the backend. If it is not configured or temporarily unavailable, the system uses a factual message based on the seller's description.</p>
      </section>
    </div>
  );
}

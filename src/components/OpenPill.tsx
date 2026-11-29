import { Clock } from "lucide-react";

export interface Ordering {
  open: boolean;
  paused: boolean;
  message: string | null;
  opens_at: string; // formatted like "10am"
  closes_at: string;
  open_time?: string; // "HH:MM"
  close_time?: string;
}

interface Props {
  ordering?: Ordering | null;
  available_from?: string | null;
  available_until?: string | null;
  /** Last fallback copy when nothing else matches. */
  variant?: "pill" | "inline";
}

const toMinutes = (value: string) => {
  const [h, m] = value.split(":");
  return Number(h) * 60 + Number(m);
};
const fmt = (value: string) => {
  const total = toMinutes(value);
  const h24 = Math.floor(total / 60);
  const m = total % 60;
  const period = h24 < 12 ? "am" : "pm";
  const h12 = h24 % 12 || 12;
  return `${h12}:${m.toString().padStart(2, "0")}${period}`;
};
const nowMinutes = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

/** Single-line summary for a listing or vendor. Renders nothing if there is no relevant signal. */
export default function OpenPill({ ordering, available_from, available_until, variant = "pill" }: Props) {
  const hasWindow = !!available_from && !!available_until;
  const clock = nowMinutes();
  const inWindow =
    hasWindow &&
    toMinutes(available_from as string) <= clock &&
    clock < toMinutes(available_until as string);

  let tone: "green" | "amber" | "red" | "blue" | "muted" = "muted";
  let label = "";
  if (ordering?.paused) {
    tone = "amber";
    label = "Paused today";
  } else if (ordering && !ordering.open) {
    tone = "amber";
    // Use the server-provided message when there is one (it's already user-friendly).
    label = ordering.message ?? "Closed right now";
  } else if (hasWindow && !inWindow) {
    tone = "blue";
    label = `Served ${fmt(available_from as string)}–${fmt(available_until as string)}`;
  } else if (ordering?.open) {
    tone = "green";
    label = `Open · closes ${ordering.closes_at}`;
  }
  if (!label) return null;
  const palette = {
    green: "bg-emerald-50 text-emerald-800 border-emerald-200",
    amber: "bg-amber-50 text-amber-900 border-amber-200",
    red: "bg-red-50 text-red-700 border-red-200",
    blue: "bg-sky-50 text-sky-800 border-sky-200",
    muted: "bg-paper text-ink/60 border-line",
  }[tone];
  const icon = tone === "blue" ? <Clock size={12} aria-hidden="true" /> : <span aria-hidden="true">●</span>;
  if (variant === "inline") {
    return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${palette}`}>{icon}{label}</span>;
  }
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${palette}`}>{icon}{label}</span>;
}

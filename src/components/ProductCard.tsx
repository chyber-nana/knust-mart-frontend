import { Link } from "react-router-dom";
import { MapPin, Sparkles } from "lucide-react";
import { Card, mediaUrl } from "../api";
import OpenPill from "./OpenPill";
import { KindIcon, kindOf } from "./ListingKind";

const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;

export default function ProductCard({ p, onClick }: { p: Card; onClick?: () => void }) {
  const kind = kindOf(p.category);
  const created = (p as Card & { created_at?: string }).created_at;
  const isNew = !!created && Date.now() - Date.parse(created) < THREE_DAYS;
  const content = <>
      <div className="relative aspect-square overflow-hidden bg-[#ebe9e2]">
        {p.image && <img src={mediaUrl(p.image)} alt={p.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.06]" loading="lazy" onError={(e) => { e.currentTarget.style.opacity = "0"; }} />}
        {p.is_promoted
          ? <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase text-gold"><Sparkles size={11} />Featured</span>
          : isNew && <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase text-brand">New</span>}
      </div>
      <div className="flex-1 space-y-1.5 p-3">
        <p className="font-display text-lg font-bold tracking-tight">GH₵{p.price.toFixed(2)}</p>
        <p className="line-clamp-2 min-h-10 text-[13px] leading-5 text-ink/80">{p.title}</p>
        {p.category === "Food & Snacks" && <OpenPill variant="pill" ordering={p.seller.ordering} available_from={p.available_from ?? null} available_until={p.available_until ?? null} />}
        <p className="flex items-center gap-1 truncate text-[11px] text-ink/55">
          {kind === "service" ? <KindIcon kind="service" size={12} className="shrink-0" /> : <MapPin size={12} className="shrink-0" />}
          {kind === "service" ? "Service" : [p.hall_location, p.condition].filter(Boolean).join(" · ")}
        </p>
        <p className="truncate text-[11px] text-ink/45">{p.seller.name}</p>
      </div>
    </>;
  const className = "product-card group flex h-full w-full flex-col overflow-hidden rounded-[1.25rem] border border-line bg-white text-left";
  return onClick
    ? <div role="button" tabIndex={0} onClick={onClick} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onClick(); } }} className={`${className} cursor-pointer`}>{content}</div>
    : <Link to={`/products/${p.id}`} className={className}>{content}</Link>;
}

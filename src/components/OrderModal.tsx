import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin, X } from "lucide-react";
import { api, Card, HALLS, HOSTELS, mediaUrl, Meta } from "../api";
import { useAuth } from "../auth";
import { useFlags } from "../flags";
import { useToast } from "./Toast";
import LocationPicker from "./LocationPicker";
const CAMPUS_NAMES = [...HALLS, ...HOSTELS, "Evandy", "Queen Elizabeth II", "Main Library", "Student Union Building"].map((n) => n.toLowerCase());

type OrderProduct = Card & { images?: string[]; status?: string };

export default function OrderModal({
  product,
  meta,
  onClose,
  hintId,
  showProductLink = false,
  prefill,
}: {
  product: OrderProduct;
  meta: Meta | null;
  onClose: () => void;
  hintId?: number;
  showProductLink?: boolean;
  prefill?: { fulfillment: string; location: string };
}) {
  const { me } = useAuth();
  const navigate = useNavigate();
  const flags = useFlags();
  const notify = useToast();
  const [location, setLocation] = useState(prefill?.location ?? "");
    // Sellers with no MoMo payout account can't take in-app payment: they meet the buyer in person instead of using a courier.
  const inApp = !flags.escrow || !!product.seller.pays_in_app;
  const [chosen, setFulfillment] = useState<"courier" | "pickup" | "meetup">(prefill?.fulfillment === "courier" || prefill?.fulfillment === "pickup" || prefill?.fulfillment === "meetup" ? prefill.fulfillment : inApp ? "courier" : "meetup");
  const fulfillment: "courier" | "pickup" | "meetup" = inApp ? (flags.courier ? (chosen === "meetup" ? "courier" : chosen) : "pickup") : (chosen === "courier" ? "meetup" : chosen);
  const needsPlace = fulfillment === "courier" || fulfillment === "meetup";
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const image = product.images?.[0] ?? product.image;
  const pickupLocation = product.seller.pickup_location || product.hall_location;
  const isMine = me?.id === product.seller.id;
  const deliveryFee = fulfillment === "courier" ? (meta?.delivery_fee ?? 5) : 0;
  const placeOk = fulfillment === "courier" ? CAMPUS_NAMES.includes(location.trim().toLowerCase()) : location.trim().length > 1;
  const estBase = Math.round((product.price + deliveryFee) * 100);
  const estTotal = Math.ceil((estBase + (fulfillment === "courier" ? 200 : 100)) / (1 - 0.0195)) / 100; // matches the server quote
  const isAvailable = !product.status || product.status === "active";
  const closedMessage = product.seller.ordering && !product.seller.ordering.open ? (product.seller.ordering.message ?? "This shop is closed right now.") : null;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  const placeOrder = async () => {
    if ((product.colors?.length && !color) || (product.sizes?.length && !size)) { setError(`Please choose a ${product.colors?.length && !color ? "colour" : "size"}.`); return; }
    if (!meta || (needsPlace && !placeOk) || (fulfillment === "pickup" && !pickupLocation)) return;
    setBusy(true);
    setError("");
    try {
      const delivery = await api<{ id: string; payment_mode?: "in_app" | "in_person" }>("/deliveries", {
        method: "POST",
        body: {
          product_id: product.id,
          hint_id: hintId,
          pickup_location: pickupLocation,
          dropoff_location: needsPlace ? location : undefined,
          fulfillment_type: fulfillment === "meetup" ? "pickup" : fulfillment,
          dropoff_note: needsPlace && note.trim() ? note.trim() : undefined,
          color: color || undefined,
          size: size || undefined,
        },
      });
      notify("Order requested", fulfillment === "meetup" ? "The seller will confirm, then meet you at your hall or hostel. Pay by MoMo or cash once you have the item." : delivery.payment_mode === "in_app" ? "The seller will confirm availability. Then pay securely in the app; your money is held until you confirm receipt." : fulfillment === "courier" ? `This seller uses in-person payment. Pay GH₵${(product.price + (meta?.delivery_fee ?? 5)).toFixed(2)} at handover, by MoMo or cash. Only pay once the item is in your hand.` : `This seller uses in-person payment. Pay GH₵${product.price.toFixed(2)} by MoMo or cash when you collect the item.`);
      navigate(`/orders/${delivery.id}`);
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <section role="dialog" aria-modal="true" aria-labelledby="order-modal-title" className="modal-panel relative flex max-h-[80dvh] w-full max-w-sm flex-col overflow-hidden rounded-3xl border border-line bg-paper shadow-2xl">
        <div className="relative h-40 shrink-0 bg-[#eae8e0] sm:aspect-[4/3] sm:h-auto">
          {image && <img src={mediaUrl(image)} alt={product.title} className="h-full w-full object-cover" />}
          <button type="button" aria-label="Close order popup" onClick={onClose} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink shadow">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-2 overflow-y-auto p-3 sm:space-y-2.5 sm:p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-ink/60">{product.seller.name}</p>
              <h2 id="order-modal-title" className="mt-1 line-clamp-2 font-display text-lg font-bold">{product.title}</h2>
            </div>
            <p className="shrink-0 font-display text-lg font-bold text-brand">GH₵{product.price.toFixed(2)}</p>
          </div>
          {isMine ? <p className="text-sm text-ink/65">This is your listing.</p>
            : !isAvailable ? <p className="text-sm font-semibold text-red-700">This listing is no longer available.</p>
                            : closedMessage ? <p role="status" className="rounded-xl bg-[#f0eadc] px-3 py-3 text-sm font-semibold leading-5 text-ink/80">{closedMessage}</p>: me ? <>
                {([["Colour", product.colors, color, setColor], ["Size", product.sizes, size, setSize]] as const).map(([label, list, value, set]) => list && list.length > 0 && <div key={label}><p className="mb-1 text-xs font-semibold text-ink/60">{label}</p><div className="flex flex-wrap gap-1.5">{list.map((v) => <button key={v} type="button" aria-pressed={value === v} onClick={() => set(v)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${value === v ? "border-brand bg-brand text-white" : "border-line bg-white text-ink/70"}`}>{v}</button>)}</div></div>)}
                <div className={`grid gap-2 ${inApp && !flags.courier ? "grid-cols-1" : "grid-cols-2"}`}>
                  {!inApp && <button type="button" aria-pressed={fulfillment === "meetup"} onClick={() => setFulfillment("meetup")} className={`rounded-xl border px-3 py-2 text-sm font-semibold ${fulfillment === "meetup" ? "border-brand bg-brand/5 text-brand" : "border-line text-ink/60"}`}>Seller meets me</button>}
                  {inApp && flags.courier && <button type="button" aria-pressed={fulfillment === "courier"} onClick={() => setFulfillment("courier")} className={`rounded-xl border px-3 py-2 text-sm font-semibold ${fulfillment === "courier" ? "border-brand bg-brand/5 text-brand" : "border-line text-ink/60"}`}>Courier · GH₵{meta?.delivery_fee.toFixed(2) ?? "–"}</button>}
                  <button type="button" aria-pressed={fulfillment === "pickup"} onClick={() => setFulfillment("pickup")} className={`rounded-xl border px-3 py-2 text-sm font-semibold ${fulfillment === "pickup" ? "border-brand bg-brand/5 text-brand" : "border-line text-ink/60"}`}>{inApp ? "Pickup · Free" : "I'll collect it"}</button>
                </div>
          {needsPlace ? (
<div className="flex items-start gap-2 rounded-xl border border-line bg-white px-3 py-2">
  <MapPin size={17} className="mt-2 shrink-0 text-brand" />
  <div className="min-w-0 flex-1"><LocationPicker value={location} onChange={setLocation} placeholder={fulfillment === "meetup" ? "Where should the seller meet you?" : "Choose your hall or hostel"} selectClass="w-full bg-transparent py-1 text-sm outline-none" inputClass="w-full border-t border-line bg-transparent py-1 text-sm outline-none" /></div>
</div>
                ) : (
                  <p className="rounded-xl border border-line bg-white px-3 py-3 text-sm">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-ink/50">Pickup location</span>
                    <span className="mt-1 flex items-center gap-2"><MapPin size={16} className="shrink-0 text-brand" />{pickupLocation || "Seller has not added a pickup location"}</span>
                  </p>
                )}
                {fulfillment === "courier" && location && !CAMPUS_NAMES.includes(location.trim().toLowerCase()) && <p role="note" className="rounded-xl bg-[#f0eadc] px-3 py-2.5 text-xs leading-5 text-ink/75">Couriers only deliver between campus halls and hostels. For anywhere else, choose Pickup instead.</p>}
                {fulfillment === "meetup" && <p role="note" className="rounded-xl bg-[#f0eadc] px-3 py-2.5 text-xs leading-5 text-ink/75">This seller hasn't set up in-app payment. They'll come to you, and you pay them by MoMo or cash once you have the item.</p>}
                {needsPlace && <input className="input py-2 text-sm" maxLength={120} placeholder="Room number or landmark (optional)" value={note} onChange={(e) => setNote(e.target.value)} />}
                {flags.escrow && inApp && <p className="rounded-xl bg-[#e6ebdf] px-3 py-2 text-xs leading-5 text-ink/75">You pay after the seller confirms: {fulfillment === "courier" ? "item + delivery" : "item"} + a small service fee, about <b>GH₵{estTotal.toFixed(2)}</b> in total. Your money is held safely and only released when you give the courier your code{fulfillment === "pickup" ? " (or confirm pickup)" : ""}.</p>}
                <button type="button" className="btn-primary w-full" disabled={(needsPlace && !placeOk) || (fulfillment === "pickup" && !pickupLocation) || !meta || busy} onClick={placeOrder}>{busy ? "Ordering…" : "Order"}</button>
              </> : <Link to="/login" state={{ from: `/products/${product.id}` }} className="btn-primary w-full">Sign in to order</Link>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {showProductLink && <Link to={`/products/${product.id}`} onClick={onClose} className="btn-ghost w-full">View product</Link>}
        </div>
      </section>
    </div>
  );
}

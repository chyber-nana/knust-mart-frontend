import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { AlertTriangle, CheckCircle2, ShieldCheck } from "lucide-react";
import { api, canBuyerCancelDelivery } from "../api";
import CourierOffers from "../components/CourierOffers";
import StatusBadge from "../components/StatusBadge";
import { useToast } from "../components/Toast";
import ReviewModal from "../components/ReviewModal";
import { CallLink, NextStepCard, PlaceLink } from "../components/NextStep";
import { useRealtime } from "../realtime";
import { useConfirm } from "../components/ConfirmDialog";

interface R {
  status: string;
  role: "buyer" | "seller";
  fulfillment_type: "courier" | "pickup";
  product_id: string;
  product_title: string;
  options?: string;
  vendor_name: string;
  pickup: string;
  dropoff: string;
  fee: number;
  buyer_id: string | null;
  qr_token: string | null;
  pin_code: string | null;
  pickup_code?: string | null; 
  ready_at?: string | null;
  reviewed?: boolean;
  released?: boolean;
  choose_courier?: boolean;
  dropoff_note?: string | null;
  courier_name?: string | null;
  courier_phone?: string | null;
  item_amount?: number | null;
  service_fee?: number | null;
  total?: number | null;
  paid?: boolean;
  refunded?: boolean;
}

export default function Receipt() {
  const confirm = useConfirm();
  const { id } = useParams();
  const toast = useToast();
  const previousStatus = useRef<string | null>(null);
  const [r, setR] = useState<R | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [reviewDismissed, setReviewDismissed] = useState(false);
  const load = useCallback(() => api<R>(`/deliveries/${id}/receipt`).then((result) => {
    if (previousStatus.current && previousStatus.current !== "delivered" && result.status === "delivered") {
      toast("Order received", "Your delivery has been completed.");
    }
    previousStatus.current = result.status;
    setR(result);
  }).catch((e) => setErr(e.message)), [id, toast]);
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);
  useRealtime(() => { void load(); });
  const handedOver = async () => {
    setBusy(true); setErr("");
    try { await api(`/deliveries/${id}/release`, { method: "POST" }); await load(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };

  const report = async () => {
    if (!(await confirm({ title: "Report this delivery as stolen?", body: "The courier's account will be suspended immediately.", confirmLabel: "Report", danger: true }))) return;
    try { await api(`/deliveries/${id}/report-stolen`, { method: "POST" }); load(); } catch (e) { setErr((e as Error).message); }
  };
  const confirmPickup = async () => {
    if (!(await confirm({ title: "Did you collect the item?", body: "Only confirm once the item is in your hands. This releases the payment.", confirmLabel: "Yes, I have it" }))) return;
    setBusy(true);
    setErr("");
    try {
      await api(`/deliveries/${id}/confirm-pickup`, { method: "POST" });
      await load();
    } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  };
  const payNow = async () => {
    setBusy(true);
    setErr("");
    try {
      const c = await api<{ authorization_url: string }>(`/deliveries/${id}/pay`, { method: "POST" });
      window.location.href = c.authorization_url;
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  const respondToOrder = async (available: boolean) => {
    if (!available && !(await confirm({ title: "Mark this item as unavailable?", body: "The buyer's order will be released.", confirmLabel: "Mark unavailable", danger: true }))) return;
    setBusy(true);
    setErr("");
    try {
      await api(`/deliveries/${id}/seller-response`, { method: "POST", body: { available } });
      await load();
    } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  };
  const cancelOrder = async () => {
    const message = r?.fulfillment_type === "courier"
      ? "Cancel this order? This is only possible before the item is handed to the courier."
      : "Cancel this pickup order?";
    if (!r || !(await confirm({ title: "Cancel this order?", body: message, confirmLabel: "Cancel order", cancelLabel: "Keep order", danger: true }))) return;
    setBusy(true);
    setErr("");
    try {
      await api(`/deliveries/${id}/cancel`, { method: "POST" });
      toast("Order cancelled", "The seller has been notified.");
      await load();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  if (err) return <p className="text-sm text-red-700">{err}</p>;
  if (!r) return <p className="text-sm">Loading…</p>;
  const done = r.status === "delivered";
  const showReview = done && r.role === "buyer" && !r.reviewed && !reviewDismissed;
  const canReport = r.role === "buyer" && r.fulfillment_type === "courier" && ["in_transit", "delivered", "failed"].includes(r.status);
  const steps = r.fulfillment_type === "pickup"
    ? [{ key: "awaiting_seller", label: "Seller confirming" }, { key: "awaiting_payment", label: "Payment" }, { key: "ready_for_pickup", label: "Ready for pickup" }, { key: "delivered", label: "Picked up" }]
    : [{ key: "awaiting_seller", label: "Seller confirming" }, { key: "awaiting_payment", label: "Payment" }, { key: "pending", label: "Finding courier" }, { key: "accepted", label: "Courier assigned" }, { key: "in_transit", label: "On the way" }, { key: "delivered", label: "Delivered" }];
  const progressIndex = r.status === "cancelled" ? -1 : r.status === "delivered" ? steps.length - 1 : steps.findIndex((step) => step.key === r.status);
  return (
    <div className="mx-auto max-w-md">
      <div className="mb-5 text-center"><div className={`mx-auto mb-3 grid h-14 w-14 place-items-center rounded-[30%] ${done ? "bg-[#e6ebdf] text-brand" : "bg-[#f0eadc] text-gold"}`}>{done ? <CheckCircle2 size={26} /> : <ShieldCheck size={26} />}</div><p className="mb-1 text-[10px] font-bold uppercase tracking-[.18em] text-gold">{r.role === "seller" ? "Order progress" : r.fulfillment_type === "pickup" ? "Seller pickup" : "Campus handover"}</p><h1 className="font-display text-2xl font-bold">{r.product_title}</h1>{r.options && <p className="mt-1 text-sm font-semibold text-ink/65">{r.options}</p>}<div className="mt-2"><StatusBadge status={r.status} /></div></div>
      <NextStepCard info={{ role: r.role, status: r.status, fulfillment_type: r.fulfillment_type, released: r.released, pickup: r.pickup, dropoff: r.dropoff, dropoff_note: r.dropoff_note }} />
      {r.fulfillment_type === "courier" && r.role === "buyer" && r.status === "pending" && <div className="mb-4">{r.choose_courier ? <CourierOffers deliveryId={id ?? ""} onChosen={() => void load()} /> : <p className="text-xs text-ink/65">Finding a courier at GH₵{Number(r.fee).toFixed(2)}. <button type="button" className="font-semibold text-brand underline" onClick={() => void api(`/deliveries/${id}/choose-mode`, { method: "POST" }).then(() => load()).catch(() => undefined)}>Compare courier prices instead</button></p>}</div>}
      {r.fulfillment_type === "courier" && r.role === "seller" && r.status === "accepted" && !r.released && <button type="button" disabled={busy} onClick={() => void handedOver()} className="btn-primary mb-4 w-full">{busy ? "Confirming…" : "I handed it to the courier"}</button>}
      {r.fulfillment_type === "courier" && r.courier_name && ["accepted", "in_transit"].includes(r.status) && <div className="card mb-4 flex flex-wrap items-center gap-2 rounded-2xl p-3"><span className="mr-auto text-sm font-semibold">Courier: {r.courier_name}</span><CallLink phone={r.courier_phone} label="Call courier" /></div>}
      {r.fulfillment_type === "courier" && r.role === "buyer" && ["accepted", "in_transit"].includes(r.status) && <div className="mb-4"><PlaceLink place={r.dropoff} label="Show my drop-off on map" /></div>}
      <section className="card mb-4 rounded-2xl p-4">
        <h2 className="mb-4 text-sm font-semibold">Order progress</h2>
        <ol className="space-y-3">
          {steps.map((step, index) => <li key={step.key} className="flex items-center gap-3">
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${index <= progressIndex && !["failed", "disputed"].includes(r.status) ? "bg-brand text-white" : "border border-line text-ink/35"}`}>{index < progressIndex ? "✓" : index + 1}</span>
            <span className={`text-sm ${index === progressIndex ? "font-semibold text-ink" : "text-ink/55"}`}>{step.label}</span>
          </li>)}
        </ol>
        {["failed", "disputed"].includes(r.status) && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{r.status === "failed" ? "This order could not be completed." : "This order is under review. Your payment stays held until our team decides."}</p>}
        {r.status === "cancelled" && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">This order was cancelled before handoff.</p>}
        <p className="mt-4 border-t border-line pt-3 text-xs text-ink/60">{r.fulfillment_type === "pickup" ? `Meet at ${r.dropoff} · Free` : `${r.pickup} → ${r.dropoff} · GH₵${Number(r.fee).toFixed(2)}`}</p>
        {r.role === "seller" && r.buyer_id && <Link className="btn-ghost mt-3 w-full" to={`/chat/${r.product_id}/${r.buyer_id}`}>Message buyer</Link>}
      </section>
      {r.item_amount != null && <section className="card mb-4 rounded-2xl p-4 text-sm">
        <h2 className="mb-3 text-sm font-semibold">{r.role === "buyer" ? "Payment" : "Your earnings"}</h2>
        {r.role === "buyer" ? <dl className="space-y-1.5">
          <div className="flex justify-between"><dt className="text-ink/65">Item</dt><dd>GH₵{Number(r.item_amount).toFixed(2)}</dd></div>
          {r.fulfillment_type === "courier" && <div className="flex justify-between"><dt className="text-ink/65">Delivery</dt><dd>GH₵{Number(r.fee).toFixed(2)}</dd></div>}
          <div className="flex justify-between"><dt className="text-ink/65">Service fee</dt><dd>GH₵{Number(r.service_fee ?? 0).toFixed(2)}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Total</dt><dd>GH₵{(r.total ?? Number(r.item_amount) + (r.fulfillment_type === "courier" ? Number(r.fee) : 0) + Number(r.service_fee ?? 0)).toFixed(2)}</dd></div>
          <p className="pt-2 text-xs text-ink/55">{r.refunded ? "This payment was refunded to you in full." : r.paid ? "Paid. Your money is held safely and goes to the seller only when you give the courier your code or confirm pickup." : "Not paid yet."}</p>
        </dl> : <p>You receive <b>GH₵{Number(r.item_amount).toFixed(2)}</b> by MoMo once the handover is confirmed. The buyer pays all fees.{r.paid ? " The buyer has paid and the money is held." : " Waiting for the buyer to pay."}</p>}
      </section>}
      {r.role === "buyer" && r.status === "awaiting_payment" && <button type="button" disabled={busy} onClick={() => void payNow()} className="btn-primary mb-4 w-full">{busy ? "Opening checkout…" : `Pay GH₵${(Number(r.item_amount ?? 0) + (r.fulfillment_type === "courier" ? Number(r.fee) : 0) + Number(r.service_fee ?? 0)).toFixed(2)}`}</button>}
      {canBuyerCancelDelivery(r) && <button type="button" disabled={busy} onClick={() => void cancelOrder()} className="btn-danger mb-4 w-full rounded-xl">{busy ? "Cancelling…" : "Cancel order"}</button>}
      {r.role === "seller" && r.status === "awaiting_seller" && <div className="card mb-4 space-y-2 rounded-2xl p-4">
        <p className="text-sm font-semibold">Can you fulfill this order?</p>
        <button type="button" disabled={busy} onClick={() => void respondToOrder(true)} className="btn-primary w-full">Yes, I have it</button>
        <button type="button" disabled={busy} onClick={() => void respondToOrder(false)} className="btn-ghost w-full">Mark unavailable</button>
      </div>}
      {r.role === "buyer" && ["delivered", "cancelled", "failed"].includes(r.status) && (
  <Link className="btn-primary mb-4 w-full" to={`/products/${r.product_id}?again=1&ft=${r.fulfillment_type === "courier" ? "courier" : r.dropoff !== r.pickup ? "meetup" : "pickup"}${r.fulfillment_type === "courier" || r.dropoff !== r.pickup ? `&to=${encodeURIComponent(r.dropoff)}` : ""}`}>Order again</Link>
)}
      {r.pickup_code && <div className="card mb-4 rounded-2xl p-5 text-center">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink/55">Show this code at the shop</p>
      <p className="mt-1 font-display text-4xl font-bold tracking-[0.28em] text-brand">{r.pickup_code}</p>
      {r.ready_at && <p className="mt-2 text-sm font-semibold">Ready at {new Date(r.ready_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</p>}
      <p className="mt-1 text-[11px] text-ink/45">Only show it when you are collecting your food.</p>
      </div>}
      {r.fulfillment_type === "pickup" && r.role === "buyer" && r.status === "ready_for_pickup" && <button type="button" disabled={busy} onClick={() => void confirmPickup()} className="btn-primary mb-4 w-full">{busy ? "Confirming…" : "I picked it up"}</button>}
      {r.fulfillment_type === "courier" && r.role === "buyer" && (r.status === "in_transit" || done) && <div className="card rounded-2xl p-5 text-center sm:p-7">
        {done ? <div className="py-8"><CheckCircle2 className="mx-auto text-brand" size={38} /><p className="mt-3 font-display text-xl font-bold text-brand">Safely handed over</p><p className="mt-1 text-sm text-ink/60">This QR code and PIN have been used.</p></div> : (
          <>
            <p className="mx-auto mb-4 max-w-xs text-sm leading-5 text-ink/65">Show this pass to your courier only when the item is in your hands.</p>
            {r.qr_token && <div className="inline-block rounded-2xl border border-line bg-white p-3"><QRCodeSVG value={r.qr_token} size={200} /></div>}
            <div className="my-4 flex items-center gap-3 text-[10px] uppercase tracking-[.16em] text-ink/35"><span className="h-px flex-1 bg-line" />camera-free handover<span className="h-px flex-1 bg-line" /></div>
            {r.pin_code && <><p className="text-xs font-semibold uppercase tracking-wide text-ink/55">Your private 6-digit PIN</p>
            <p className="mt-1 font-display text-4xl font-bold tracking-[0.28em] text-brand">{r.pin_code}</p>
            <p className="mt-2 text-[11px] text-ink/45">Don’t share this PIN before you receive your item.</p></>}
          </>
        )}
      </div>}
      {canReport && <button onClick={report} className="btn-danger mt-4 w-full rounded-xl"><AlertTriangle size={16} />Items missing or stolen? Report</button>}
      {err && <p role="alert" className="mt-3 text-sm text-red-700">{err}</p>}
      {showReview && <ReviewModal
        deliveryId={id ?? ""}
        productTitle={r.product_title}
        sellerName={r.vendor_name}
        onClose={() => setReviewDismissed(true)}
        onSubmitted={() => {
          setR((current) => current ? { ...current, reviewed: true } : current);
          setReviewDismissed(true);
          toast("Review submitted", "Thanks for sharing your experience.");
        }}
      />}
    </div>
  );
}

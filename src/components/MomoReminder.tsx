import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { Wallet } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { useFlags } from "../flags";

const LATER_KEY = "knust:momo-later";
const LATER_HOURS = 12;

/** Popup for sellers and couriers who have not added a payout MoMo number yet. */
export default function MomoReminder() {
  const { me } = useAuth();
  const flags = useFlags();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [missing, setMissing] = useState(false);
  const [open, setOpen] = useState(false);
  const needs = !!me && flags.escrow && (me.store_active || me.is_courier);

  useEffect(() => {
    if (!needs) { setMissing(false); setOpen(false); return; }
    let alive = true;
    api<{ confirmed: boolean }>("/payments/momo").then((m) => {
      if (!alive) return;
      setMissing(!m.confirmed);
      let snoozed = false;
      try { snoozed = Date.now() - Number(localStorage.getItem(LATER_KEY) ?? 0) < LATER_HOURS * 3600_000; } catch { /* ignore */ }
      setOpen(!m.confirmed && !snoozed);
    }).catch(() => undefined);
    return () => { alive = false; };
  }, [needs, me?.id]);

  useEffect(() => {
    if (!needs || !missing || pathname.startsWith("/store/activated")) return;
    api<{ confirmed: boolean }>("/payments/momo").then((m) => { if (m.confirmed) { setMissing(false); setOpen(false); } }).catch(() => undefined);
  }, [pathname]);

  if (!open || !missing || pathname.startsWith("/settings") || pathname.startsWith("/store/activated")) return null;
  const later = () => { setOpen(false); try { localStorage.setItem(LATER_KEY, String(Date.now())); } catch { /* ignore */ } };
  const addNow = () => { setOpen(false); navigate("/settings#payout"); };

  return createPortal(
    <div className="modal-backdrop fixed inset-0 z-[90] grid place-items-center bg-black/55 p-4" role="presentation">
      <div role="alertdialog" aria-modal="true" aria-labelledby="momo-reminder-title" className="modal-panel card w-full max-w-sm p-5 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-[30%] bg-[#e6ebdf] text-brand"><Wallet size={22} aria-hidden="true" /></span>
        <h2 id="momo-reminder-title" className="mt-3 font-display text-lg font-bold">Add your MoMo number</h2>
        <p className="mt-2 text-sm leading-6 text-ink/70">
          {me?.is_courier && !me?.store_active
            ? "Add the MoMo number where your delivery earnings should be sent. You can't be paid until you do."
            : "Add the MoMo number where your sales should be sent. Until you do, buyers can't pay you in the app and you'll need to meet them in person."}
        </p>
        <button type="button" className="btn-primary mt-4 w-full" onClick={addNow}>Add MoMo number</button>
        <button type="button" className="btn-ghost mt-2 w-full" onClick={later}>Remind me later</button>
      </div>
    </div>,
    document.body,
  );
}
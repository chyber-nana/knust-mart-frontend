import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, Building2, FileText, KeyRound, LogOut, PlayCircle, Truck, Users } from "lucide-react";
import { GUIDES } from "../guides";
import { disablePush, enablePush, pushState, PushState } from "../push";
import { START_TOUR_EVENT } from "../components/GuidedTour";
import { api } from "../api";
import { useAuth } from "../auth";
import { BADGES, BadgePill } from "../components/badgeCatalog";
import PasswordChecklist, { isStrongPassword } from "../components/PasswordChecklist";
import ThemeToggle from "../components/ThemeToggle";
import LocationPicker from "../components/LocationPicker";
import { useFlags } from "../flags";
import MomoForm from "../components/MomoForm";
import { useConfirm } from "../components/ConfirmDialog";

function PhoneNotifications() {
  const [state, setState] = useState<PushState | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { void pushState().then(setState); }, []);
  if (!state) return null;
  const toggle = async () => {
    setBusy(true); setErr("");
    try { if (state === "on") await disablePush(); else await enablePush(); setState(await pushState()); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const note = state === "ios-install" ? "On iPhone: tap Share, then “Add to Home Screen”, and open KNUST Mart from there."
    : state === "unsupported" ? "This browser doesn’t support phone notifications."
    : state === "blocked" ? "Notifications are blocked. Allow them for this site in your browser settings."
    : state === "on" ? "On. You’ll get alerts for orders, courier offers and messages." : "Get alerts for orders, courier offers and messages.";
  return <section className="card flex items-center gap-3 p-4">
    <div className="min-w-0 flex-1"><h2 className="font-display text-lg font-bold">Phone notifications</h2><p className="text-xs leading-5 text-ink/60">{note}</p>{err && <p role="alert" className="mt-1 text-xs text-red-700">{err}</p>}</div>
    {(state === "on" || state === "off") && <button type="button" disabled={busy} onClick={toggle} className={state === "on" ? "btn-ghost px-4 py-2 text-xs" : "btn-primary px-4 py-2 text-xs"}>{busy ? "…" : state === "on" ? "Turn off" : "Turn on"}</button>}
  </section>;
}

function ProductPromotionPreference() {
  const [enabled, setEnabled] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    api<{ enabled: boolean }>("/notifications/preferences/product-promotions")
      .then((result) => setEnabled(result.enabled))
      .catch((cause) => setError((cause as Error).message))
      .finally(() => setLoaded(true));
  }, []);
  const update = async (next: boolean) => {
    setBusy(true); setError("");
    try {
      const result = await api<{ enabled: boolean }>("/notifications/preferences/product-promotions", { method: "PATCH", body: { enabled: next } });
      setEnabled(result.enabled);
    } catch (cause) { setError((cause as Error).message); }
    finally { setBusy(false); }
  };
  return <section className="card flex items-center justify-between gap-4 p-4">
    <div className="min-w-0 flex-1"><h2 className="text-sm font-semibold">Occasional product offers</h2><p className="mt-1 text-xs leading-5 text-ink/60">Receive occasional product spotlights from KNUST Mart. You can turn these off anytime. Order and account alerts are not affected.</p>{error && <p role="alert" className="mt-1 text-xs text-red-700">{error}</p>}</div>
    <button type="button" disabled={!loaded || busy} onClick={() => void update(!enabled)} aria-pressed={enabled} className={enabled ? "btn-primary shrink-0 px-3 py-2 text-xs" : "btn-ghost shrink-0 px-3 py-2 text-xs"}>{!loaded || busy ? "…" : enabled ? "On" : "Off"}</button>
  </section>;
}

export default function Settings() {
  const confirm = useConfirm();
  const { me, logout, refresh } = useAuth();
  const flags = useFlags();
  const [location, setLocation] = useState(me?.hostel_or_business_address ?? "");
  const [whatsapp, setWhatsapp] = useState(me?.whatsapp_number ?? "");
  const [contactBusy, setContactBusy] = useState(false);
  const [contactMessage, setContactMessage] = useState("");
  const [contactError, setContactError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [earned, setEarned] = useState<string[]>([]);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    if (!me?.id) return;
    api<{ badges?: string[] }>(`/vendors/${me.id}`).then((v) => setEarned(v.badges ?? [])).catch(() => setEarned([]));
  }, [me?.id]);

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!isStrongPassword(newPassword)) {
      setError("Your new password does not meet all the requirements yet.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: { current_password: currentPassword, new_password: newPassword },
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage("Password updated.");
    } catch (x) {
      setError((x as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const saveContacts = async (event: FormEvent) => {
    event.preventDefault();
    setContactBusy(true);
    setContactMessage("");
    setContactError("");
    try {
      await api("/vendors/me/contacts", {
        method: "PATCH",
        body: {
          whatsapp_number: whatsapp,
          hostel_or_business_address: location,
        },
      });
      setContactMessage("Seller contact details updated.");
    } catch (cause) {
      setContactError((cause as Error).message);
    } finally {
      setContactBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[.17em] text-gold">Account</p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">Settings</h1>
      </header>

      <p className="max-w-xl text-sm text-ink/60">Manage your preferences, storefront, payments and account security from one place.</p>

      <details className="card overflow-hidden" open>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4"><span><span className="block text-sm font-bold">Preferences &amp; help</span><span className="text-xs text-ink/55">Appearance, notifications and getting started</span></span><span className="text-ink/45">⌄</span></summary>
        <div className="space-y-3 border-t border-line p-3">
      <section className="card flex items-center justify-between gap-4 p-4">
        <div>
          <h2 className="text-sm font-semibold">Appearance</h2>
          <p className="mt-1 text-xs text-ink/60">Switch between light and dark mode.</p>
        </div>
        <ThemeToggle />
      </section>

      <PhoneNotifications />

      <ProductPromotionPreference />

      <section data-tour="guides" className="card overflow-hidden" aria-labelledby="how-it-works">
        <div className="flex items-center justify-between gap-3 p-4">
          <div><h2 id="how-it-works" className="font-display text-lg font-bold">How it works</h2><p className="text-xs text-ink/60">Short guides for getting started</p></div>
          <button type="button" onClick={() => window.dispatchEvent(new Event(START_TOUR_EVENT))} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:bg-paper"><PlayCircle size={14} />Replay tour</button>
        </div>
        <div className="divide-y divide-line border-t border-line">
          {GUIDES.filter((g) => (flags.courier || !(["become-courier", "courier-tasks"].includes(g.id))) && (flags.escrow || g.id !== "payments")).map((g) => <details key={g.id} className="group">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-4 transition hover:bg-paper">
              <span className="flex-1"><span className="block text-sm font-semibold">{g.title}</span><span className="text-xs text-ink/60">{g.summary}</span></span>
              <span aria-hidden="true" className="text-ink/40 transition group-open:rotate-90">›</span>
            </summary>
            <div className="px-4 pb-4">
              <ol className="space-y-3">{g.steps.map((s, n) => <li key={s.title} className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#e6ebdf] text-xs font-bold text-brand">{n + 1}</span>
                <span className="text-sm"><b className="block">{s.title}</b><span className="text-ink/70">{s.body}</span></span>
              </li>)}</ol>
              {g.cta && <Link to={g.cta.to} className="btn-ghost mt-4 inline-flex text-xs">{g.cta.label}</Link>}
            </div>
          </details>)}
        </div>
      </section>

        </div>
      </details>

      <details className="card overflow-hidden" open>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4"><span><span className="block text-sm font-bold">Storefront &amp; selling</span><span className="text-xs text-ink/55">Business profile, payout setup, seller details and achievements</span></span><span className="text-ink/45">⌄</span></summary>
        <div className="space-y-3 border-t border-line p-3">
      <section className="card divide-y divide-line overflow-hidden">
        <Link to={`/vendors/${me?.id}`} className="flex items-center gap-3 p-4 transition hover:bg-paper">
          <Building2 size={19} className="text-brand" />
          <span className="flex-1"><span className="block text-sm font-semibold">My storefront</span><span className="text-xs text-ink/60">View your public store</span></span>
          <span aria-hidden="true" className="text-ink/40">›</span>
        </Link>
        <Link data-tour="create-business" to={me?.store_active ? "/store/edit" : "/store/create"} className="flex items-center gap-3 p-4 transition hover:bg-paper">
          <Building2 size={19} className="text-brand" />
          <span className="flex-1"><span className="block text-sm font-semibold">{me?.store_active ? "Edit storefront" : "Create your business"}</span><span className="text-xs text-ink/60">{me?.store_active ? "Update your business details and banner" : "Open a storefront and sell as a business"}</span></span>
          <span aria-hidden="true" className="text-ink/40">›</span>
        </Link>
        {flags.courier && <Link to="/courier" className="flex items-center gap-3 p-4 transition hover:bg-paper">
          <Truck size={19} className="text-brand" />
          <span className="flex-1"><span className="block text-sm font-semibold">Courier</span><span className="text-xs text-ink/60">{me?.is_courier ? "Manage delivery jobs" : "Join the student courier network"}</span></span>
          <span aria-hidden="true" className="text-ink/40">›</span>
        </Link>}
        <Link to="/terms" className="flex items-center gap-3 p-4 transition hover:bg-paper">
          <FileText size={19} className="text-brand" />
          <span className="flex-1"><span className="block text-sm font-semibold">Terms and Conditions</span><span className="text-xs text-ink/60">Review the current terms and business rules</span></span>
          <span aria-hidden="true" className="text-ink/40">›</span>
        </Link>
        {me?.is_admin && <Link to="/admin/badges" className="flex items-center gap-3 p-4 transition hover:bg-paper">
          <Award size={19} className="text-gold" />
          <span className="flex-1"><span className="block text-sm font-semibold">Manage user badges</span><span className="text-xs text-ink/60">Assign or revoke community badges</span></span>
          <span aria-hidden="true" className="text-ink/40">›</span>
        </Link>}
        {me?.is_admin && <Link to="/admin" className="flex items-center gap-3 p-4 transition hover:bg-paper">
          <Users size={19} className="text-brand" />
          <span className="flex-1"><span className="block text-sm font-semibold">Admin dashboard</span><span className="text-xs text-ink/60">Users, businesses, bans, and suspensions</span></span>
          <span aria-hidden="true" className="text-ink/40">›</span>
        </Link>}
      </section>

      <section className="card space-y-4 p-4 sm:p-5" aria-labelledby="badges-heading">
        <div>
          <h2 id="badges-heading" className="font-display text-lg font-bold">Badges &amp; Achievements</h2>
          <p className="mt-1 text-xs text-ink/60">Badges appear on your storefront. Misusing or gaming them can lead to removal (see Terms, section 10).</p>
        </div>
        <ul className="divide-y divide-line">
          {BADGES.map((badge) => {
            const has = earned.includes(badge.key);
            return (
              <li key={badge.key} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-line bg-paper text-ink/70">{badge.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold">{badge.label}</h3>
                    {has ? <BadgePill icon={badge.key} label="Earned" /> : <span className="rounded-full bg-paper px-2 py-1 text-[10px] font-semibold text-ink/50">Not yet earned</span>}
                  </div>
                  <p className="mt-0.5 text-xs text-ink/70">{badge.description}</p>
                  <p className="mt-1 text-xs text-ink/55"><span className="font-semibold text-ink/70">To earn: </span>{badge.criteria}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {(flags.escrow || me?.store_active || me?.is_courier || me?.is_admin) && <MomoForm />}

      <form onSubmit={saveContacts} className="card space-y-3 p-4 sm:p-5">
        <div><h2 className="font-display text-lg font-bold">Seller contact details</h2><p className="mt-1 text-xs text-ink/60">Buyers can use these details from your storefront and product pages.</p></div>
        <label className="block space-y-1 text-sm"><span className="font-medium">Pickup or business location</span><LocationPicker value={location} onChange={setLocation} placeholder="Choose a hall or hostel" /><span className="block text-xs text-ink/55">This is shown to buyers choosing in-person pickup.</span></label>
        <label className="block space-y-1 text-sm"><span className="font-medium">WhatsApp number</span><input className="input" type="tel" placeholder="+233…" maxLength={32} value={whatsapp} onChange={(event: ChangeEvent<HTMLInputElement>) => setWhatsapp(event.target.value)} /><span className="block text-xs text-ink/55">Include your country code.</span></label>
        {contactError && <p role="alert" className="text-sm text-red-700">{contactError}</p>}
        {contactMessage && <p role="status" className="text-sm text-brand">{contactMessage}</p>}
        <button type="submit" className="btn-primary" disabled={contactBusy}>{contactBusy ? "Saving…" : "Save contact details"}</button>
      </form>

        </div>
      </details>

      <details className="card overflow-hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4"><span><span className="block text-sm font-bold">Account &amp; security</span><span className="text-xs text-ink/55">Password, account management and sign out</span></span><span className="text-ink/45">⌄</span></summary>
        <div className="space-y-3 border-t border-line p-3">
      <form onSubmit={changePassword} className="card space-y-3 p-4 sm:p-5">
        <div className="flex items-center gap-2"><KeyRound size={18} className="text-brand" /><h2 className="font-display text-lg font-bold">Change password</h2></div>
        <label className="block space-y-1 text-sm"><span className="font-medium">Current password</span><input className="input" type="password" autoComplete="current-password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></label>
        <label className="block space-y-1 text-sm"><span className="font-medium">New password</span><input className="input" type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
        <PasswordChecklist password={newPassword} />
        <label className="block space-y-1 text-sm"><span className="font-medium">Confirm new password</span><input className="input" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />{confirmPassword && newPassword !== confirmPassword && <span className="block text-xs text-red-700">Passwords do not match yet.</span>}</label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="text-sm text-brand">{message}</p>}
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
      </form>

      {me?.store_active && (
        <section className="card space-y-3 p-4 sm:p-5">
          <h2 className="font-display text-lg font-bold">Delete business</h2>
          <p className="text-xs text-ink/60">You can close your storefront only when you have no pending orders. Your personal account stays active.</p>
          {deleteError && <p role="alert" className="text-sm text-red-700">{deleteError}</p>}
          <button
            type="button"
            className="btn-danger"
            disabled={deleteBusy}
            onClick={async () => {
              if (!(await confirm({ title: "Delete your business account?", body: "Listings will be taken down. This is blocked if you have a pending order.", confirmLabel: "Delete", danger: true }))) return;
              setDeleteBusy(true);
              setDeleteError("");
              try {
                await api("/stores/me", { method: "DELETE" });
                await refresh();
              } catch (cause) {
                setDeleteError((cause as Error).message);
              } finally {
                setDeleteBusy(false);
              }
            }}
          >
            {deleteBusy ? "Deleting…" : "Delete business account"}
          </button>
        </section>
      )}

      <button type="button" onClick={logout} className="btn-ghost w-full text-red-700"><LogOut size={17} />Sign out</button>
        </div>
      </details>
    </div>
  );
}

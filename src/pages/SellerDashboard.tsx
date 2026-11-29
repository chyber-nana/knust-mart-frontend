import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, Navigate } from "react-router-dom";
import { Bell, BellOff, Check, X, Wallet, Clock3, Truck, BadgeCheck, Store, PlusCircle, ShoppingBag, ArrowUpRight, Package } from "lucide-react";
import { api, Delivery } from "../api";
import { useAuth } from "../auth";
import { useRealtime } from "../realtime";
import { useConfirm } from "../components/ConfirmDialog";
import ShopHoursCard from "../components/ShopHoursCard";
import { nextStep } from "../components/NextStep";
import QuickRestock from "../components/QuickRestock";

interface Stats {
  has_food: boolean;
  sold_today: number;
  orders_today: number;
  coming_tonight: number;
  coming_tomorrow: number;
  on_the_way: number;
  paid_so_far: number;
}
type WakeLock = { release(): Promise<void> };

const cedi = (n: number) => `GH₵${n.toFixed(2)}`;
const REASONS = [
  "Out of stock",
  "Too busy right now",
  "Closing early",
  "Something else",
];

function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const left = Math.max(0, Math.floor((new Date(to).getTime() - now) / 1000));
  return (
    <span
      className={`font-bold ${left < 60 ? "text-red-700" : "text-amber-700"}`}
    >
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} left to
      answer
    </span>
  );
}
const LIVE = [
  "awaiting_payment",
  "pending",
  "ready_for_pickup",
  "accepted",
  "in_transit",
];

/** Loud repeating beep while new orders wait, and keep the screen awake. Needs one tap to switch on (phones block sound otherwise). */
function useOrderSound(waiting: number, enabled: boolean) {
  const ctx = useRef<AudioContext | null>(null);
  const lock = useRef<WakeLock | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const nav = navigator as Navigator & {
      wakeLock?: { request(type: "screen"): Promise<WakeLock> };
    };
    const grab = () => {
      nav.wakeLock
        ?.request("screen")
        .then((l) => {
          lock.current = l;
        })
        .catch(() => undefined);
    };
    grab();
    const onVisible = () => {
      if (document.visibilityState === "visible") grab();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      void lock.current?.release().catch(() => undefined);
      lock.current = null;
    };
  }, [enabled]);
  useEffect(() => {
    if (!enabled || waiting < 1) return;
    const beep = () => {
      try {
        const AC =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        ctx.current ??= new AC();
        const c = ctx.current;
        void c.resume();
        [0, 0.28].forEach((offset) => {
          const o = c.createOscillator();
          const g = c.createGain();
          o.type = "square";
          o.frequency.value = 880;
          g.gain.value = 0.25;
          o.connect(g);
          g.connect(c.destination);
          o.start(c.currentTime + offset);
          o.stop(c.currentTime + offset + 0.2);
        });
        navigator.vibrate?.([300, 150, 300]);
      } catch {
        /* sound is a bonus */
      }
    };
    beep();
    const t = window.setInterval(beep, 5000);
    return () => window.clearInterval(t);
  }, [waiting, enabled]);
}

export default function SellerDashboard() {
  const { me } = useAuth();
  const confirm = useConfirm();
  const [stats, setStats] = useState<Stats | null>(null);
  const [orders, setOrders] = useState<Delivery[]>([]);
  const [busyId, setBusyId] = useState("");
  const [err, setErr] = useState("");
  const [sound, setSound] = useState(false);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [cancelFor, setCancelFor] = useState<Delivery | null>(null);

  const load = useCallback(async () => {
    try {
      const [s, o] = await Promise.all([
        api<Stats>("/shop/dashboard"),
        api<Delivery[]>("/deliveries/mine"),
      ]);
      setStats(s);
      setOrders(o.filter((d) => d.role === "seller"));
      setErr("");
    } catch (e) {
      setErr((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void load();
    const t = window.setInterval(load, 10000);
    return () => window.clearInterval(t);
  }, [load]);
  useRealtime(() => {
    void load();
  });

  const fresh = orders.filter((d) => d.status === "awaiting_seller");
  const live = orders.filter((d) => LIVE.includes(d.status));
  const done = orders.filter((d) => d.status === "delivered").slice(0, 5);
  useOrderSound(fresh.length, sound);

  const act = async (d: Delivery, path: string, body?: unknown) => {
    setBusyId(d.id);
    setErr("");
    try {
      await api(`/deliveries/${d.id}/${path}`, { method: "POST", body });
      await load();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusyId("");
    }
  };
  const cancelWith = async (reason: string) => {
    const d = cancelFor;
    setCancelFor(null);
    if (d) await act(d, "seller-cancel", { reason });
  };
  const decline = async (d: Delivery) => {
    if (
      await confirm({
        title: "Decline this order?",
        body: "The buyer will be told it is not available.",
        confirmLabel: "Decline order",
        danger: true,
      })
    )
      void act(d, "seller-response", { available: false });
  };

  if (me && !me.store_active) return <Navigate to="/" replace />;
  if (!stats)
    return err ? (
      <p role="alert" className="text-sm text-red-700">
        {err}
      </p>
    ) : (
      <p className="text-sm">Loading…</p>
    );
  const title = (d: Delivery) =>
    `${d.product_title ?? "Order"}${d.options ? ` (${d.options})` : ""}`;
  const where = (d: Delivery) =>
    d.fulfillment_type === "courier"
      ? `Deliver to ${d.dropoff}`
      : d.dropoff !== d.pickup
        ? `Take to ${d.dropoff}`
        : "Buyer will collect";
  const tiles = [
    {
      label: "Sold today",
      value: cedi(stats.sold_today),
      note: `${stats.orders_today} order${stats.orders_today === 1 ? "" : "s"}`,
      icon: Wallet,
      accent: "text-brand bg-brand/10",
    },
    {
      label: "Coming tonight",
      value: cedi(stats.coming_tonight),
      note: "Delivered. Sent to your MoMo at 10:30pm tonight",
      icon: Clock3,
      accent: "text-brand bg-brand/10",
    },
    ...(stats.coming_tomorrow > 0
      ? [
          {
            label: "Coming tomorrow",
            value: cedi(stats.coming_tomorrow),
            note: "Delivered after 10:30pm. Sent tomorrow night",
                  icon: Clock3,
            accent: "text-brand bg-brand/10",
          },
        ]
      : []),
    {
      label: "Still on the way",
      value: cedi(stats.on_the_way),
      note: "Sent after the buyer gets it",
      icon: Truck,
      accent: "text-gold bg-gold/10",
    },
    {
      label: "Paid to you so far",
      value: cedi(stats.paid_so_far),
      note: "Total sent to your MoMo",
      icon: BadgeCheck,
      accent: "text-brand bg-brand/10",
    },
  ];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const shortcuts = [
    { to: "/sell", label: "Add product", detail: "List something new", icon: PlusCircle },
    { to: `/vendors/${me?.id}`, label: "My storefront", detail: "See your public shop", icon: Store },
    { to: "/sales", label: "Sold items", detail: "Review your sales", icon: ShoppingBag },
    { to: "/", label: "Browse market", detail: "Explore the marketplace", icon: Package },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-5">
      <header className="relative overflow-hidden rounded-3xl border border-brand/15 bg-gradient-to-br from-[#174b30] via-[#1f5d3a] to-[#28764a] p-5 text-white shadow-lg shadow-brand/10 sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full border-[24px] border-white/5" />
        <div className="relative flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white/75">{greeting} 👋</p>
            <h1 className="mt-1 truncate font-display text-2xl font-bold sm:text-3xl">
              {me?.store_name || "My shop"}
            </h1>
            <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-emerald-100">
              <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_0_4px_rgba(110,231,183,.15)]" />
              Your store is active on KNUST Mart
            </p>
          </div>
        <button
          type="button"
          onClick={() => setSound((v) => !v)}
          aria-pressed={sound}
          className={`relative z-10 inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition sm:px-4 sm:text-sm ${sound ? "border-white/30 bg-white text-brand" : "border-white/25 bg-white/10 text-white hover:bg-white/15"}`}
        >
          {sound ? <Bell size={16} /> : <BellOff size={16} />}
          {sound ? "Sound ON" : "Turn on sound"}
        </button>
        </div>
      </header>
      {err && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {err}
        </p>
      )}

      {stats.has_food && <ShopHoursCard />}

      <section aria-label="Money overview" className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-brand">Business overview</p>
            <h2 className="mt-1 font-display text-xl font-bold">Your earnings</h2>
          </div>
          <span className="pb-1 text-xs text-ink/50">Live summary</span>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {tiles.map((t) => {
            const Icon = t.icon;
            return (
              <div key={t.label} className="card group rounded-2xl p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink/60 sm:text-sm">{t.label}</p>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${t.accent}`}><Icon size={17} /></span>
                </div>
                <p className="mt-3 font-display text-xl font-bold tracking-tight sm:text-2xl">{t.value}</p>
                <p className="mt-1 text-[11px] leading-4 text-ink/55 sm:text-xs">{t.note}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-label="Quick actions" className="space-y-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-brand">Manage your shop</p>
          <h2 className="mt-1 font-display text-xl font-bold">Quick actions</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return <Link key={item.label} to={item.to} className="card group flex min-h-28 items-start gap-3 rounded-2xl p-4 transition duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand"><Icon size={20} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">{item.label}</span>
                <span className="mt-1 block text-xs leading-4 text-ink/55">{item.detail}</span>
              </span>
              <ArrowUpRight size={15} className="shrink-0 text-ink/35 transition group-hover:text-brand" />
            </Link>;
          })}
        </div>
      </section>

      <section aria-label="New orders" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">
          {fresh.length ? `New orders (${fresh.length})` : "New orders"}
          </h2>
          {fresh.length > 0 && <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-bold text-red-600">Needs attention</span>}
        </div>
        {fresh.length === 0 && <div className="card flex items-center gap-3 rounded-2xl p-4"><span className="grid h-10 w-10 place-items-center rounded-full bg-brand/10 text-brand"><Check size={19}/></span><div><p className="text-sm font-semibold">You're all caught up</p><p className="text-xs text-ink/55">New customer orders will appear here.</p></div></div>}
        {fresh.map((d) => (
          <div
            key={d.id}
            className="card rounded-2xl border-2 border-brand/40 p-4"
          >
            <p className="text-base font-bold">{title(d)}</p>
            <p className="text-sm text-ink/65">
              {d.price != null ? `${cedi(Number(d.price))} · ` : ""}
              {where(d)}
            </p>
            {d.accept_by && (
              <p className="mt-1 text-sm">
                <Countdown to={d.accept_by} />
              </p>
            )}
            {d.is_food ? (
              <>
                <p className="mt-3 text-sm font-semibold">
                  ACCEPT. It will be ready in:
                </p>
                <div className="mt-1 grid grid-cols-3 gap-2">
                  {[10, 20, 30].map((m) => (
                    <button
                      key={m}
                      type="button"
                      disabled={busyId === d.id}
                      onClick={() =>
                        void act(d, "seller-response", {
                          available: true,
                          prep_minutes: m,
                        })
                      }
                      className="btn-primary min-h-14 text-base"
                    >
                      {m} min
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busyId === d.id}
                  onClick={() => void decline(d)}
                  className="btn-ghost mt-3 min-h-12 w-full border-red-300 text-base text-red-700"
                >
                  <X size={18} />
                  DECLINE
                </button>
              </>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={busyId === d.id}
                  onClick={() =>
                    void act(d, "seller-response", { available: true })
                  }
                  className="btn-primary min-h-14 text-base"
                >
                  <Check size={18} />
                  ACCEPT
                </button>
                <button
                  type="button"
                  disabled={busyId === d.id}
                  onClick={() => void decline(d)}
                  className="btn-ghost min-h-14 border-red-300 text-base text-red-700"
                >
                  <X size={18} />
                  DECLINE
                </button>
              </div>
            )}
          </div>
        ))}
      </section>

      {live.length > 0 && (
        <section aria-label="Orders in progress" className="space-y-3">
          <h2 className="font-display text-lg font-bold">Orders in progress</h2>
          {live.map((d) => {
            const step = nextStep({
              role: "seller",
              status: d.status,
              fulfillment_type: d.fulfillment_type,
              released: d.released,
              pickup: d.pickup,
              dropoff: d.dropoff,
              dropoff_note: d.dropoff_note,
              paid: d.paid,
            });
            return (
              <div key={d.id} className="card rounded-2xl p-4">
                <p className="font-bold">{title(d)}</p>
                {d.ready_at ? (
                  <p className="text-xs font-semibold text-amber-700">
                    Ready at{" "}
                    {new Date(d.ready_at).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                ) : d.prep_minutes ? (
                  <p className="text-xs font-semibold text-amber-700">
                    Ready in {d.prep_minutes} min
                  </p>
                ) : null}
                <p className="text-sm text-ink/65">
                  {step?.title ?? d.status}
                  {step ? `: ${step.text}` : ""}
                </p>
                {d.is_food &&
                  d.fulfillment_type === "pickup" &&
                  d.status === "ready_for_pickup" &&
                  d.paid && (
                    <div className="mt-3 flex gap-2">
                      <input
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="Buyer's 6-digit code"
                        value={codes[d.id] ?? ""}
                        onChange={(e) =>
                          setCodes((c) => ({
                            ...c,
                            [d.id]: e.target.value.replace(/\D/g, ""),
                          }))
                        }
                        className="min-h-12 min-w-0 flex-1 rounded-xl border border-line px-3 text-lg tracking-widest"
                      />
                      <button
                        type="button"
                        disabled={
                          busyId === d.id || (codes[d.id] ?? "").length !== 6
                        }
                        onClick={() =>
                          void act(d, "seller-confirm-pickup", {
                            pin_code: codes[d.id],
                          })
                        }
                        className="btn-primary min-h-12 text-base"
                      >
                        Give food
                      </button>
                    </div>
                  )}
                <div className="mt-3 flex gap-2">
                  {d.fulfillment_type === "courier" &&
                    d.status === "accepted" &&
                    !d.released && (
                      <button
                        type="button"
                        disabled={busyId === d.id}
                        onClick={() => void act(d, "release")}
                        className="btn-primary min-h-12 flex-1 text-base"
                      >
                        I handed it to the courier
                      </button>
                    )}
                  <Link
                    to={`/orders/${d.id}`}
                    className="btn-ghost min-h-12 flex-1 text-base"
                  >
                    Open
                  </Link>
                  {!d.released && d.status !== "in_transit" && (
                    <button
                      type="button"
                      disabled={busyId === d.id}
                      onClick={() => setCancelFor(d)}
                      className="btn-ghost min-h-12 flex-1 border-red-300 text-base text-red-700"
                    >
                      Cancel order
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}
      <QuickRestock />
      
      {done.length > 0 && (
        <section aria-label="Recent sales" className="space-y-2">
          <h2 className="font-display text-lg font-bold">Recently delivered</h2>
          <ul className="card divide-y divide-line rounded-2xl">
            {done.map((d) => (
              <li
                key={d.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <span className="truncate font-semibold">{title(d)}</span>
                <span className="shrink-0 font-bold text-brand">
                  {d.item_amount != null ? cedi(Number(d.item_amount)) : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {cancelFor &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Why are you cancelling?"
            className="fixed inset-0 z-[95] flex items-end justify-center bg-black/50 p-3 sm:items-center"
            onClick={() => setCancelFor(null)}
          >
            <div
              className="w-full max-w-sm space-y-2 rounded-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="font-display text-lg font-bold">
                Why are you cancelling?
              </h2>
              <p className="text-sm text-ink/65">
                The buyer gets all their money back.
              </p>
              {REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => void cancelWith(r)}
                  className="btn-ghost min-h-12 w-full text-base"
                >
                  {r}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCancelFor(null)}
                className="min-h-11 w-full text-sm font-semibold text-ink/60"
              >
                Keep the order
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

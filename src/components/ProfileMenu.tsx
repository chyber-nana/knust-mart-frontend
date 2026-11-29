import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BadgeCheck,
  Building2,
  ChevronRight,
  CircleUserRound,
  Cog,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageCircle,
  Moon,
  PackageCheck,
  Receipt,
  Scale,
  Plus,
  Shield,
  Store,
  Sun,
  Truck,
  Users,
} from "lucide-react";
import { useAuth } from "../auth";
import Avatar from "./Avatar";
import OrdersDot from "./OrdersDot";

function readTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  const saved = localStorage.getItem("theme");
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function writeTheme(theme: "light" | "dark") {
  try { document.documentElement.classList.toggle("dark", theme === "dark"); } catch { /* ignore */ }
  try { localStorage.setItem("theme", theme); } catch { /* ignore */ }
  try { window.dispatchEvent(new CustomEvent("knust-theme-change", { detail: theme })); } catch { /* ignore */ }
}

/**
 * Single menu surface that powers both the header avatar button and the bottom-nav "Me" button.
 * `variant=popover` anchors a dropdown under the trigger; `variant=sheet` slides up from the bottom on mobile.
 */
export default function ProfileMenu({
  variant = "popover",
  className,
}: {
  variant?: "popover" | "sheet";
  className?: string;
}) {
  const { me, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [theme, setLocalTheme] = useState<"light" | "dark">(() => "light");
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setLocalTheme(readTheme()); }, []);
  useEffect(() => {
    if (!open) return;
    setLocalTheme(readTheme());
    const onSync = (event: Event) => {
      const detail = (event as CustomEvent<"light" | "dark">).detail;
      if (detail === "light" || detail === "dark") setLocalTheme(detail);
    };
    window.addEventListener("knust-theme-change", onSync);
    return () => window.removeEventListener("knust-theme-change", onSync);
  }, [open]);

  const close = () => setOpen(false);
  useEffect(() => {
  if (!open) return;
  const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}, [open]);
  const go = (path: string) => { close(); navigate(path); };
  const signOut = () => { close(); logout(); navigate("/"); };

  // Trigger render: avatar circle, 36×36 (h-9 w-9), used in both header and bottom nav.
  const trigger = me ? (
    <button
      type="button"
      aria-label={variant === "sheet" ? "Open profile" : "Open profile menu"}
      aria-expanded={open}
      aria-haspopup="menu"
      onClick={() => setOpen((current) => !current)}
            className={
        variant === "sheet"
          ? `flex min-w-[3.75rem] flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] font-semibold transition ${open ? "bg-brand/10 text-brand" : "text-ink/45 hover:text-ink"}`
          : "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white text-[12px] font-bold text-ink/75 transition hover:text-brand"
      }
    >
      {variant === "sheet" ? (
        <>
          <span className="relative">{me.store_name ? <Store size={19} aria-hidden="true" /> : <CircleUserRound size={19} aria-hidden="true" />}<OrdersDot /></span>
          <span>Me</span>
        </>
      ) : me.store_name ? <Store size={16} aria-hidden="true" /> : <CircleUserRound size={16} aria-hidden="true" />}
    </button>
  ) : (
    <Link
      to="/login"
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white text-ink/70 transition hover:text-brand"
      aria-label="Sign in"
    >
      <CircleUserRound size={16} aria-hidden="true" />
    </Link>
  );

  const isVendor = !!me?.store_active;
  const visibleSelling = isVendor;
  const visibleAdmin = !!me?.is_admin;

  const menu = me ? (
    <div
      role="menu"
      aria-label="Profile menu"
      className={
        variant === "sheet"
          ? "flex max-h-[90dvh] w-full max-w-md flex-col rounded-t-3xl border border-line bg-white shadow-2xl"
          : "absolute right-0 top-[calc(100%+10px)] z-[70] w-[min(94vw,22rem)] overflow-hidden rounded-2xl border border-line bg-white shadow-xl"
      }
      style={variant === "sheet" ? { paddingBottom: "max(env(safe-area-inset-bottom), 1rem)" } : undefined}
      onClick={(event) => event.stopPropagation()}
    >
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Avatar src={null} name={me.full_name} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{me.full_name}</p>
          <p className="truncate text-[11px] text-ink/55">
            {[me.store_name, me.is_admin ? "Admin" : me.user_type === "student" ? "Student" : "External"].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-2 py-2 text-sm">
        <Row icon={<PackageCheck size={16} />} label="My orders" onClick={() => go("/orders")} active={location.pathname.startsWith("/orders")} />
        <Row icon={<MessageCircle size={16} />} label="Inbox" onClick={() => go("/inbox")} active={location.pathname.startsWith("/inbox")} />
        <Row icon={<Building2 size={16} />} label="My storefront" onClick={() => go(`/vendors/${me.id}`)} active={location.pathname === `/vendors/${me.id}`} />
        <Row icon={<Cog size={16} />} label="Settings" onClick={() => go("/settings")} active={location.pathname === "/settings"} />
        {me.is_courier && (
          <Row icon={<Truck size={16} />} label="Courier board" onClick={() => go("/courier")} active={location.pathname === "/courier"} />
        )}

        {visibleSelling && (
          <Section label="Selling">
            <Row icon={<LayoutDashboard size={16} />} label="Dashboard" onClick={() => go("/dashboard")} active={location.pathname === "/dashboard"} />
            <Row icon={<Plus size={16} />} label="Add a listing" onClick={() => go("/sell")} active={location.pathname === "/sell"} />
            <Row icon={<Receipt size={16} />} label="Sold items" onClick={() => go("/sales")} active={location.pathname === "/sales"} />
          </Section>
        )}

        {visibleAdmin && (
          <Section label="Admin tools">
            <Row icon={<Shield size={16} />} label="Admin dashboard" onClick={() => go("/admin")} active={location.pathname === "/admin"} />
<Row icon={<Users size={16} />} label="Users" onClick={() => go("/admin/users")} active={location.pathname === "/admin/users"} />
<Row icon={<Megaphone size={16} />} label="Flyers" onClick={() => go("/admin/ads")} active={location.pathname === "/admin/ads"} />
<Row icon={<BadgeCheck size={16} />} label="Badges" onClick={() => go("/admin/badges")} active={location.pathname === "/admin/badges"} />
<Row icon={<Scale size={16} />} label="Appeals" onClick={() => go("/admin/appeals")} active={location.pathname === "/admin/appeals"} />
    
          </Section>
        )}

        <Section label="Theme">
          <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-ink/75">
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            <span className="font-semibold">{theme === "dark" ? "Dark mode" : "Light mode"}</span>
            <div className="ml-auto flex gap-1 rounded-full border border-line bg-paper p-0.5">
              <button
                type="button"
                onClick={() => { writeTheme("light"); setLocalTheme("light"); }}
                aria-pressed={theme === "light"}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${theme === "light" ? "bg-brand text-white" : "text-ink/60"}`}
              >
                Light
              </button>
              <button
                type="button"
                onClick={() => { writeTheme("dark"); setLocalTheme("dark"); }}
                aria-pressed={theme === "dark"}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${theme === "dark" ? "bg-brand text-white" : "text-ink/60"}`}
              >
                Dark
              </button>
            </div>
          </div>
        </Section>
      </div>
      <button
        type="button"
        onClick={signOut}
        className="flex items-center gap-3 border-t border-line px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50"
      >
        <LogOut size={16} aria-hidden="true" />Sign out
      </button>
    </div>
  ) : null;

  return (
    <>
      <div ref={wrapRef} className={`relative ${className ?? ""}`}>
        {trigger}
        {open && variant === "popover" && (
          <>
            <button
              type="button"
              aria-label="Close profile menu"
              tabIndex={-1}
              onClick={close}
              className="fixed inset-0 z-[69] cursor-default bg-transparent"
            />
            {menu}
          </>
        )}
      </div>
{open && variant === "sheet" && createPortal(
  <div className="fixed inset-0 z-[119] flex items-end justify-center bg-black/40" onClick={close}>
    {menu}
  </div>,
  document.body,
)}
    </>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-2 border-t border-line pt-2 first:mt-0 first:border-t-0 first:pt-0">
      <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[.12em] text-ink/45">{label}</p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function Row({ icon, label, onClick, active }: { icon: React.ReactNode; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-paper ${active ? "bg-brand/10 text-brand" : "text-ink/80"}`}
    >
      {icon}
      <span className="flex-1">{label}</span>
      <ChevronRight size={14} aria-hidden="true" className="text-ink/30" />
    </button>
  );
}

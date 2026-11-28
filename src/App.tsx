import { useFlags } from "./flags";
import AppPrompt from "./components/AppPrompt";
import { ReactNode, useEffect, useState } from "react";
import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Building2, Compass, LayoutDashboard, LogIn, Megaphone, MessageCircle, PackageCheck, Settings as SettingsIcon, Shield, Truck } from "lucide-react";
import { useAuth } from "./auth";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Verify from "./pages/Verify";
import ForgotPassword from "./pages/ForgotPassword";
import CreateBusiness from "./pages/CreateBusiness";
import StoreActivated from "./pages/StoreActivated";
import Appeals from "./pages/Appeals";
import AdminAppeals from "./pages/AdminAppeals";
import AdminAds from "./pages/AdminAds";
import AdminBadges from "./pages/AdminBadges";
import AdminUsers from "./pages/AdminUsers";
import GuidedTour from "./components/GuidedTour";
import PushPrompt from "./components/PushPrompt";
import WhatsAppPopup from "./components/WhatsAppPopup";
import AdminShell from "./pages/AdminShell";
import AdminDashboard from "./pages/AdminDashboard";
import Inbox from "./pages/Inbox";
import InboxBadge from "./components/InboxBadge";
import OrdersDot from "./components/OrdersDot";
import SalesPage from "./pages/Sales";
import SellerDashboard from "./pages/SellerDashboard";
import DashboardHome from "./components/DashboardHome";
import Chat from "./pages/Chat";
import ReviewOrder from "./pages/ReviewOrder";
import Browse from "./pages/Browse";
import ProductDetail from "./pages/ProductDetail";
import Sell from "./pages/Sell";
import Vendor from "./pages/Vendor";
import EditStore from "./pages/EditStore";
import Orders from "./pages/Orders";
import Receipt from "./pages/Receipt";
import CourierBoard from "./pages/CourierBoard";
import CourierActivity from "./pages/CourierActivity";
import ThemeToggle from "./components/ThemeToggle";
import NotificationCenter from "./components/NotificationCenter";
import OrderAlerts from "./components/OrderAlerts";
import Settings from "./pages/Settings";
import Terms from "./pages/Terms";
import DirectChat from "./pages/DirectChat";
import ProductEdit from "./pages/ProductEdit";
import MomoReminder from "./components/MomoReminder";

function PublicLayout() {
  const { me, appealOnly, loading } = useAuth();
  const flags = useFlags();
  const location = useLocation();
  const [scrollProgress, setScrollProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    const updateProgress = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        setScrollProgress(scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0);
      });
    };
    updateProgress();
    const resizeObserver = new ResizeObserver(updateProgress);
    resizeObserver.observe(document.body);
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".scroll-reveal, .animate-rise").forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });
    const revealSelector = ".animate-rise, main section:not([role=dialog]), main .card:not(.modal-panel), main .product-card";
    const observe = (root: ParentNode) => {
      root.querySelectorAll(revealSelector).forEach((el) => {
        el.classList.add("scroll-reveal");
        revealObserver.observe(el);
      });
    };
    observe(document);
    const mutationObserver = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node instanceof HTMLElement) {
          if (node.matches(revealSelector)) {
            node.classList.add("scroll-reveal");
            revealObserver.observe(node);
          }
          observe(node);
        }
      }));
    });
    mutationObserver.observe(document.querySelector("main") ?? document.body, { childList: true, subtree: true });
    return () => {
      revealObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [location.pathname]);
  const navClass = (path: string) => `flex min-w-0 flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] font-semibold transition duration-200 hover:-translate-y-0.5 ${location.pathname === path || (path === "/" && location.pathname.startsWith("/products")) ? "bg-brand/10 text-brand" : "text-ink/45 hover:bg-white/70 hover:text-ink"}`;
  return (
    <div className="min-h-[100dvh] pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-0">
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-brand transition-transform duration-100" style={{ transform: `scaleX(${scrollProgress})` }} />
      <header className="site-header sticky top-0 z-40">
        <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center gap-4 px-4 sm:h-16 sm:px-8 lg:px-12">
          <Link to="/" className="group flex items-center gap-2 font-display text-lg font-bold tracking-tight text-brand sm:text-xl">
            <img
              src="https://vkhgvaencdidocddyorp.supabase.co/storage/v1/object/public/knust-mart/logo.jpg"
              alt=""
              className="brand-logo h-9 w-9 shrink-0 rounded-[28%] object-contain transition duration-300 group-hover:rotate-[-7deg] group-hover:scale-110"
            />
            <span className={`whitespace-nowrap ${me || loading ? "" : "max-[419px]:hidden"}`}>KNUST <span className="text-ink">Mart</span></span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            {me && <NotificationCenter />}
            {me?.is_courier && flags.courier && <Link data-tour="courier" to="/courier" aria-label="Courier" title="Courier" className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white/80 transition hover:text-brand ${location.pathname === "/courier" ? "text-brand" : "text-ink/70"}`}><Truck size={17} /></Link>}
            <ThemeToggle />
            {me?.is_admin && <Link to="/admin" className="hidden rounded-full px-3 py-2 text-xs font-semibold text-ink/60 transition hover:bg-white md:block">Admin</Link>}
            {me?.is_admin && <Link to="/admin" aria-label="Admin dashboard" title="Admin dashboard" className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white/80 text-ink/70 transition hover:text-brand md:hidden"><Shield size={16} /></Link>}
            {me?.is_admin && <Link to="/admin/ads" aria-label="Manage campus flyers" title="Flyers" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white/80 text-ink/70 transition hover:-translate-y-0.5 hover:text-brand"><Megaphone size={16} /></Link>}
            {me?.is_admin && <Link to="/admin/badges" className="hidden rounded-full px-3 py-2 text-xs font-semibold text-ink/60 transition hover:bg-white md:block">Badges</Link>}
            {appealOnly && <Link to="/appeals" className="rounded-full border border-line bg-white px-3 py-2 text-xs font-semibold">Account appeal</Link>}
            {loading ? <span className="h-8 w-16 animate-pulse rounded-full bg-line/60" /> : !me && !appealOnly
              ? <div className="flex items-center gap-2"><Link to="/login" className="whitespace-nowrap rounded-full px-2 py-2 text-xs font-semibold text-ink/70 hover:text-ink sm:px-3">Sign in</Link><Link to="/register" className="whitespace-nowrap rounded-full bg-brand px-3 py-2 text-xs font-bold text-white transition hover:bg-brand/90 sm:px-4">Join campus</Link></div>
              : null}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-8 sm:py-7 lg:px-12"><div key={location.pathname} className="page-enter"><Outlet /></div></main>
      <AppPrompt />
      {me && <OrderAlerts />}
      <nav aria-label="Main navigation" className="site-nav fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-[var(--surface)] px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 shadow-[0_-8px_24px_rgba(28,27,23,.06)] md:static md:mx-auto md:mt-4 md:flex md:w-full md:max-w-[1600px] md:justify-center md:gap-10 md:border-0 md:bg-transparent md:px-12 md:pb-4 md:pt-0 md:shadow-none">
        <div className="mx-auto flex max-w-md items-center justify-around md:max-w-none md:justify-center md:gap-10">
          <Link to="/" className={navClass("/")}><Compass size={19} /><span>Explore</span></Link>
          {me ? <>
          {me.store_active && <Link to="/dashboard" className={navClass("/dashboard")}><LayoutDashboard size={19} /><span>Dashboard</span></Link>}
            <div className="relative flex min-w-0 flex-col items-center">
              <Link data-tour="mystore" to={`/vendors/${me.id}`} aria-label="My storefront" title="My storefront" className={navClass(`/vendors/${me.id}`)}><Building2 size={19} /><span>My store</span></Link>
            </div>
            <Link to="/inbox" className={navClass("/inbox")}><span className="relative"><MessageCircle size={19} /><InboxBadge /></span><span>Inbox</span></Link>
            <Link data-tour="orders" to="/orders" className={navClass("/orders")}><span className="relative"><PackageCheck size={19} /><OrdersDot /></span><span>Orders</span></Link>
            <Link data-tour="settings" to="/settings" className={navClass("/settings")}><SettingsIcon size={19} /><span>Settings</span></Link>
          </> : <>
            <Link to="/login" className={navClass("/login")}><LogIn size={19} /><span>Sign in</span></Link>
          </>}
        </div>
      </nav>
      <GuidedTour />
      <PushPrompt />
      <DashboardHome />
      <MomoReminder />
      <WhatsAppPopup />
    </div>
  );
}

function CourierGate({ children }: { children: ReactNode }) {
  const flags = useFlags();
  if (!flags.ready) return null;
  return flags.courier ? <>{children}</> : <div className="mx-auto max-w-md py-16 text-center"><h1 className="font-display text-2xl font-bold">Courier delivery is coming soon</h1><p className="mt-2 text-sm text-ink/60">For now, all orders are pickup. Meet the seller, check the item, and pay on the spot.</p><Link to="/" className="btn-primary mt-5 inline-flex">Back to browsing</Link></div>;
}

function RequireAuth() {
  const { me, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="p-6 text-sm">Loading…</p>;
  if (!me) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

function RequireStore({ children }: { children: ReactNode }) {
  const { me } = useAuth();
  if (!me?.store_active) return <Navigate to="/store/create" replace />;
  return <>{children}</>;
}

function StandaloneLayout() {
  return (
    <>
      <div className="fixed right-4 top-4 z-50"><ThemeToggle /></div>
      <Outlet />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<StandaloneLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/verify" element={<Verify />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/appeals" element={<Appeals />} />
      </Route>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Browse />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/vendors/:id" element={<Vendor />} />
        <Route element={<RequireAuth />}>
          <Route path="/inbox" element={<Inbox />} /><Route path="/inbox/dm/:friendId" element={<DirectChat />} />
          <Route path="/chat/:productId/:counterpartId" element={<Chat />} />
          <Route element={<AdminShell />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/appeals" element={<AdminAppeals />} />
            <Route path="/admin/ads" element={<AdminAds />} />
            <Route path="/admin/badges" element={<AdminBadges />} />
            <Route path="/admin/users" element={<AdminUsers />} />
          </Route>
          <Route path="/sell" element={<Sell />} />
          <Route path="/products/:id/edit" element={<ProductEdit />} />
          <Route path="/store/create" element={<CreateBusiness />} />
          <Route path="/store/activated" element={<StoreActivated />} />
          <Route path="/store/edit" element={<RequireStore><EditStore /></RequireStore>} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/sales" element={<SalesPage />} />
          <Route path="/dashboard" element={<SellerDashboard />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/orders/:id/review" element={<ReviewOrder />} />
          <Route path="/orders/:id" element={<Receipt />} />
          <Route path="/courier/history" element={<CourierGate><CourierActivity mode="history" /></CourierGate>} />
          <Route path="/courier/payouts" element={<CourierGate><CourierActivity mode="payouts" /></CourierGate>} />
          <Route path="/courier" element={<CourierGate><CourierBoard /></CourierGate>} />
        </Route>
      </Route>
    </Routes>
  );
}

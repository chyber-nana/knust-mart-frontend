import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

/** Sellers land on their dashboard the first time they open the site in a session. */
export default function DashboardHome() {
  const { me } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (!me?.store_active || pathname !== "/") return;
    try {
      if (sessionStorage.getItem("knust:dash-seen")) return;
      sessionStorage.setItem("knust:dash-seen", "1");
    } catch { return; }
    navigate("/dashboard", { replace: true });
  }, [me?.id, me?.store_active, pathname]);
  return null;
}
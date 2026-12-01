import { unlinkPush } from "./push";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api } from "./api";

export interface Me { id: string; full_name: string; username: string | null; user_type: string; is_courier: boolean; courier_activated?: boolean; is_verified_student: boolean; is_admin: boolean; store_active: boolean; store_name: string | null; phone_number: string | null; whatsapp_number: string | null; hostel_or_business_address: string | null }
interface Ctx { me: Me | null; appealOnly: boolean; loading: boolean; login: (e: string, p: string) => Promise<boolean>; completeAuth: (token: string) => Promise<void>; logout: () => void; refresh: () => Promise<void> }
const AuthCtx = createContext<Ctx>(null!);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [appealOnly, setAppealOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const refresh = async () => {
    if (!localStorage.getItem("token")) { setMe(null); setAppealOnly(false); return; }
    try {
      setMe(await api<Me>("/auth/me"));
      setAppealOnly(false);
    } catch (e) {
      if ((e as { status?: number }).status === undefined) return; // network error: keep the saved login
      try {
        await api("/appeals");
        setMe(null);
        setAppealOnly(true);
      } catch {
        localStorage.removeItem("token");
        setMe(null);
        setAppealOnly(false);
      }
    }
  };
  useEffect(() => { refresh().finally(() => setLoading(false)); }, []);
  const login = async (identifier: string, password: string) => {
    const phoneLogin = !identifier.includes("@");
    const r = await api<{ access_token: string; scope?: string }>(
      phoneLogin ? "/auth/phone/login" : "/auth/login",
      { method: "POST", body: phoneLogin ? { phone: identifier, password } : { email: identifier, password } },
    );
    if (r.scope === "appeal") {
      localStorage.setItem("token", r.access_token);
      setMe(null);
      setAppealOnly(true);
      return true;
    }
    await completeAuth(r.access_token);
    return false;
  };
  const completeAuth = async (token: string) => {
    localStorage.setItem("token", token);
    try { localStorage.setItem("knust:wa-popup-pending", "1"); } catch { /* ignore */ }
    await refresh();
  };
  const logout = () => { void unlinkPush().finally(() => { localStorage.removeItem("token"); setMe(null); setAppealOnly(false); }); };
  return <AuthCtx.Provider value={{ me, appealOnly, loading, login, completeAuth, logout, refresh }}>{children}</AuthCtx.Provider>;
}

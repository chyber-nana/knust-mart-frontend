export const BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";

function authHeaders(token: string | null): Record<string, string> {
  return token ? { Authorization: ["Bearer", token].join(" ") } : {};
}

async function responseError(res: Response): Promise<Error> {
  const error = await res.json().catch(() => ({}));
  return Object.assign(new Error(typeof error.detail === "string" ? error.detail : "Something went wrong. Try again."), { status: res.status });
}

export async function api<T>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = localStorage.getItem("token");
  const res = await fetch(BASE + path, {
    method: opts.method ?? "GET",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) throw await responseError(res);
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function apiForm<T>(path: string, form: FormData, method = "POST"): Promise<T> {
  const token = localStorage.getItem("token");
  const res = await fetch(BASE + path, {
    method,
    headers: authHeaders(token),
    body: form,
  });
  if (!res.ok) throw await responseError(res);
  if (res.status === 204) return undefined as T;
  return res.json();
}

export interface Delivery { id: string; role: "buyer" | "courier" | "seller"; status: string; fulfillment_type: "courier" | "pickup"; choose_courier?: boolean; options?: string; released?: boolean; dropoff_note?: string | null; seller_name?: string; seller_phone?: string | null; buyer_name?: string; buyer_phone?: string | null; pickup: string; dropoff: string; fee: number; item_amount?: number; price?: number; is_food?: boolean; prep_minutes?: number | null; ready_at?: string | null; accept_by?: string | null; paid?: boolean; product_id?: string; product_title?: string; vendor_id?: string; vendor_name?: string; buyer_id?: string; reviewed?: boolean }
export const canBuyerCancelDelivery = (delivery: Pick<Delivery, "role" | "status" | "fulfillment_type">) =>
  delivery.role === "buyer" && (delivery.fulfillment_type === "courier"
    ? ["awaiting_seller", "awaiting_payment", "pending", "accepted"].includes(delivery.status)
    : ["awaiting_seller", "awaiting_payment", "ready_for_pickup"].includes(delivery.status));
export interface Job { id: string; pickup: string; dropoff: string; fee: number; price_min: number; price_max: number; my_offer: number | null; options?: string; choose_courier: boolean; open_offers: number; fixed_accept_open: boolean; available_at: string | null; product_title: string }
export interface CourierOffer { id: string; courier_name: string; price: number; completed: number; is_new: boolean; verified_student: boolean }
export const HALLS = ["Africa", "Republic", "Unity", "Katanga", "Queens", "Independence"];
export const HOSTELS = ["Wilkado Hostel", "SRC Hostel", "Brunei Hostel", "GUSSS Hostel"];
export const OFF_CAMPUS = "Off campus";

export const mediaUrl = (u?: string | null) => (u ? (u.startsWith("http") ? u : BASE + u) : "");
export const whatsappUrl = (number: string) => {
  const digits = number.replace(/\D/g, "");
  const international = number.trim().startsWith("+")
    ? digits
    : digits.startsWith("0") ? `233${digits.slice(1)}` : digits;
  return `https://wa.me/${international}`;
};
const UPLOAD_TIMEOUT_MS = 30_000;

async function uploadOnce(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), UPLOAD_TIMEOUT_MS);
  try {
    const res = await fetch(BASE + "/uploads", {
      method: "POST",
      headers: authHeaders(localStorage.getItem("token")),
      body: fd,
      signal: ctl.signal,
    });
    if (!res.ok) throw await responseError(res);
    return (await res.json()).url;
  } catch (e) {
    if ((e as { status?: number }).status !== undefined) throw e; // a real answer from the server
    throw Object.assign(new Error("The upload is slow or your connection dropped. Check your network and try again."), { retryable: true });
  } finally { clearTimeout(timer); }
}

/** Uploads one image with a 30 s timeout. Retries once on a network failure or a 5xx from the server. */
export async function upload(file: File): Promise<string> {
  try { return await uploadOnce(file); }
  catch (e) {
    const err = e as { retryable?: boolean; status?: number };
    if (!err.retryable && !(err.status && err.status >= 500)) throw e;
    return uploadOnce(file);
  }
}

export interface Ordering { open: boolean; paused: boolean; message: string | null; opens_at: string; closes_at: string; open_time?: string; close_time?: string }
export interface Seller { id: string; name: string; user_type: string; pickup_location?: string | null; pays_in_app ?: boolean; ordering?: Ordering;phone_number?: string | null; whatsapp_number?: string | null }
export interface Card {
  stock: number | null; colors?: string[]; sizes?: string[]; available_from?: string | null; available_until?: string | null;
  is_food?: boolean; id: string; title: string; price: number; category: string; condition: string | null; hall_location: string | null; image: string | null; is_promoted: boolean; seller: Seller }
export interface Business {
  id: string; name: string; user_type: string; bio: string | null; address: string | null;
  logo_url: string | null; logo_position_x?: number; logo_position_y?: number;
  banner_url: string | null; banner_position_x?: number; banner_position_y: number;
  rating: number | null; review_count: number; active_listings: number; payout_verified?: boolean;
  has_food?: boolean; food_count?: number; ordering?: Ordering;
}
export interface Meta { categories: string[]; conditions: string[]; locations: string[]; fees: Record<string, { listing: number; promotion: number }>; delivery_fee: number; courier_enabled?: boolean; escrow_enabled?: boolean }
export interface ChatMessage { id: number; product_id: string; sender_id: string; receiver_id: string; message: string; sent_at: string }
export interface ChatThread { product_id: string; product_title: string; counterpart_id: string; counterpart_name: string; last_message: string; sent_at: string; unread_count: number }
export interface Payout { delivery_id: string; product_title: string; amount: number; status: string; created_at: string }
export interface DirectMessage { id: number; sender_id: string; receiver_id: string; kind: string; body: string | null; created_at: string; expires_at: string | null; hint_status?: string | null; product?: { id: string; title: string; price: number; image: string | null; status: string; stock: number | null } | null }

import { api } from "./api";

const rand = () => {
  try { return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join(""); }
  catch { return Math.random().toString(16).slice(2) + Date.now().toString(16); }
};
const read = (store: "localStorage" | "sessionStorage", key: string) => { try { return window[store].getItem(key); } catch { return null; } };
const write = (store: "localStorage" | "sessionStorage", key: string, value: string) => { try { window[store].setItem(key, value); } catch { /* storage can be blocked */ } };

/** Random anonymous id kept in this browser so a refresh or return visit is not counted as a new person. */
export function visitorId() {
  let id = read("localStorage", "knust:vid");
  if (!id) { id = rand(); write("localStorage", "knust:vid", id); }
  return id;
}
function sessionId() {
  let id = read("sessionStorage", "knust:sid");
  if (!id) { id = rand(); write("sessionStorage", "knust:sid", id); }
  return id;
}

export interface Attribution { source: string; medium: string; campaign: string }
const DIRECT: Attribution = { source: "direct", medium: "none", campaign: "" };

/** Where this visitor came from: ?utm_ links (QR codes) first, then the referring site, otherwise direct. The last non-direct source is remembered. */
export function attribution(): Attribution {
  try {
    const q = new URLSearchParams(window.location.search);
    const source = q.get("utm_source");
    if (source) {
      const found = { source: source.toLowerCase(), medium: (q.get("utm_medium") ?? "none").toLowerCase(), campaign: (q.get("utm_campaign") ?? "").toLowerCase() };
      write("localStorage", "knust:attr", JSON.stringify(found));
      write("sessionStorage", "knust:attr", JSON.stringify(found));
      return found;
    }
    if (document.referrer) {
      const host = new URL(document.referrer).hostname;
      if (host && host !== window.location.hostname && !read("sessionStorage", "knust:attr")) {
        const found = { source: host.replace(/^www\./, ""), medium: "referral", campaign: "" };
        write("localStorage", "knust:attr", JSON.stringify(found));
        write("sessionStorage", "knust:attr", JSON.stringify(found));
        return found;
      }
    }
  } catch { /* fall through to saved or direct */ }
  const saved = read("sessionStorage", "knust:attr") ?? read("localStorage", "knust:attr");
  try { return saved ? { ...DIRECT, ...JSON.parse(saved) } : DIRECT; } catch { return DIRECT; }
}

/** Fields added to the sign-up request so registrations can be traced to a campaign. */
export function signupAttribution() {
  const a = attribution();
  return { visitor_id: visitorId(), signup_source: a.source, signup_medium: a.medium, signup_campaign: a.campaign };
}

export function trackPageView(path: string) {
  if (path.startsWith("/admin") || navigator.doNotTrack === "1") return;
  const a = attribution();
  void api("/track", { method: "POST", body: { visitor_id: visitorId(), session_id: sessionId(), path, source: a.source, medium: a.medium, campaign: a.campaign, referrer: document.referrer ? new URL(document.referrer).hostname : undefined } }).catch(() => undefined);
}
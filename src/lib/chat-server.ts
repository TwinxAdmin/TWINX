// TWINX Chat — szerveroldali beállítások és ellenőrzések (10. lépés, D78; terv 35). CSAK szerveren használható.
//
// Környezeti változók (értékük a .env.local-ban / Vercelen, a böngészőbe SOHA nem kerülnek):
//   CHATER_URL     — a belső ügynök végpontjának alapcíme (helyben pl. http://127.0.0.1:<port>)
//   CHATER_SECRET  — közös titok, X-Chater-Secret fejlécben megy
//   CHAT_VISIBILITY — "admin" (alapértelmezés) | "public": KÖZPONTI LÁTHATÓSÁGI KAPCSOLÓ. Ha bármelyik URL/titok hiányzik,
//                     a chat senkinek nem jelenik meg.
import { createClient } from "@/lib/supabase/server";

export type ChatVisibility = "admin" | "public";

export const CHAT_VISIBILITY: ChatVisibility = process.env.CHAT_VISIBILITY === "public" ? "public" : "admin";

export function chatConfigured(): boolean {
  return Boolean(process.env.CHATER_URL?.trim() && process.env.CHATER_SECRET?.trim());
}

export function chatEndpoint(): { url: string; secret: string } | null {
  const base = process.env.CHATER_URL?.trim();
  const secret = process.env.CHATER_SECRET?.trim();
  if (!base || !secret) return null;
  return { url: `${base.replace(/\/+$/, "")}/chater/chat`, secret };
}

/** Használhatja-e a chatet a jelenlegi látogató (szerveroldali döntés). */
export async function chatAllowed(): Promise<boolean> {
  if (!chatConfigured()) return false;
  if (CHAT_VISIBILITY === "public") return true;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  return me?.role === "admin";
}

// Egyszerű sebességkorlát: munkamenetenként (és felhasználónként) 10 üzenet / perc. Memóriában él, ezért szerverpéldányonként
// számol — a fő védelem (20 üzenet / beszélgetés, napi költségplafon) az ügynök oldalán van.
const WINDOW_MS = 60_000;
const LIMIT = 10;
const hits = new Map<string, number[]>();

export function rateLimited(key: string): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (arr.length >= LIMIT) { hits.set(key, arr); return true; }
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return false;
}

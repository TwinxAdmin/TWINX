// /api/chat — TWINX Chat szerveroldali közvetítője (10. lépés, D78; terv 35).
// GET  → { enabled } : megjelenhet-e a chat ennek a látogatónak (most: csak admin, és csak ha be van állítva).
// POST → jogosultság (nem adminnak 403) → validáció → sebességkorlát → továbbítás a belső ügynöknek 20 mp időkorláttal.
// A cím és a titok csak itt, a szerveren él; a böngésző csak ezt az útvonalat látja. Adatbázisba most semmi nem íródik.
// Időtúllépés / hiba / hibás válasz esetén a route maga adja a fallback választ (a felület a tartalék szöveget mutatja).
import { NextResponse } from "next/server";
import { chatAllowed, chatEndpoint, rateLimited } from "@/lib/chat-server";
import { CHAT_MAX_MESSAGE, type ChatReply } from "@/lib/chat-copy";
import { LEGAL_VERSION } from "@/lib/legal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TIMEOUT_MS = 20_000;
const FALLBACK: ChatReply = { reply: "", suggestions: [], ask_lead: false, lead_saved: false, fallback: true };

const SESSION_RE = /^[A-Za-z0-9_-]{8,100}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9 ()/-]{6,20}$/;

export async function GET() {
  return NextResponse.json({ enabled: await chatAllowed() }, { headers: { "Cache-Control": "no-store" } });
}

type LeadOut = { name: string; company: string; phone: string; email: string; consent: true; consent_version: string };

function validate(body: Record<string, unknown>): { errors: Record<string, string>; session_id: string; message: string; lead: LeadOut | null } {
  const errors: Record<string, string> = {};
  const session_id = typeof body.session_id === "string" ? body.session_id : "";
  if (!SESSION_RE.test(session_id)) errors.session_id = "Érvénytelen munkamenet.";

  const message = typeof body.message === "string" ? body.message.replace(/\u0000/g, "").trim() : "";
  if (message.length > CHAT_MAX_MESSAGE) errors.message = `Az üzenet legfeljebb ${CHAT_MAX_MESSAGE} karakter lehet.`;

  let lead: LeadOut | null = null;
  if (body.lead != null) {
    const l = (typeof body.lead === "object" ? body.lead : {}) as Record<string, unknown>;
    const s = (k: string, max: number) => (typeof l[k] === "string" ? (l[k] as string).trim().slice(0, max) : "");
    const name = s("name", 100), company = s("company", 120), phone = s("phone", 30), email = s("email", 160);
    if (!name) errors.name = "Add meg a neved.";
    if (!phone && !email) errors.contact = "Adj meg telefonszámot vagy e-mail-címet.";
    if (phone && !PHONE_RE.test(phone)) errors.phone = "Érvénytelen telefonszám.";
    if (email && !EMAIL_RE.test(email)) errors.email = "Érvénytelen e-mail-cím.";
    if (l.consent !== true) errors.consent = "A hozzájárulás kötelező.";
    // A változat a szerver szerint (az aktuális adatkezelési tájékoztató), nem a böngésző szerint.
    lead = { name, company, phone, email, consent: true, consent_version: LEGAL_VERSION };
  } else if (!message) {
    errors.message = "Írj egy üzenetet.";
  }
  return { errors, session_id, message, lead };
}

function sanitize(raw: unknown): ChatReply | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.fallback === true) return FALLBACK;
  const reply = typeof r.reply === "string" ? r.reply.trim().slice(0, 4000) : "";
  const suggestions = Array.isArray(r.suggestions)
    ? r.suggestions.filter((x): x is string => typeof x === "string" && x.trim().length > 0).map((x) => x.trim().slice(0, 80)).slice(0, 4)
    : [];
  const lead_saved = r.lead_saved === true;
  if (!reply && !lead_saved) return null;
  return { reply, suggestions, ask_lead: r.ask_lead === true, lead_saved, fallback: false };
}

export async function POST(request: Request) {
  if (!(await chatAllowed())) return NextResponse.json({ error: "Nincs jogosultság." }, { status: 403 });
  const endpoint = chatEndpoint();
  if (!endpoint) return NextResponse.json({ error: "Nincs jogosultság." }, { status: 403 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Érvénytelen kérés." }, { status: 400 });
  const { errors, session_id, message, lead } = validate(body);
  if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 422 });

  if (rateLimited(`s:${session_id}`)) {
    return NextResponse.json({ error: "Túl sok üzenet rövid idő alatt. Várj egy percet, és próbáld újra." }, { status: 429 });
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(endpoint.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Chater-Secret": endpoint.secret },
      body: JSON.stringify({ session_id, message, lead }),
      signal: ctrl.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("TWINX Chat: a belső végpont hibát adott:", res.status);
      return NextResponse.json(FALLBACK);
    }
    const out = sanitize(await res.json().catch(() => null));
    return NextResponse.json(out ?? FALLBACK);
  } catch (e) {
    console.error("TWINX Chat: a belső végpont nem érhető el / időtúllépés:", (e as Error).name);
    return NextResponse.json(FALLBACK);
  } finally {
    clearTimeout(timer);
  }
}

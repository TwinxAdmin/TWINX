"use client";
// TWINX Chat — chat-gomb és chat-ablak (10. lépés, D78; terv 35).
// - A gomb bal alul, a „Kapcsolat" gomb FÖLÖTT (globals.css: .twx-chat-fab), sötét kapszula pulzáló réz peremfénnyel.
// - Csak akkor jelenik meg, ha a szerver azt mondja, hogy ez a látogató használhatja (GET /api/chat → enabled).
//   A döntés szerveroldali (most: csak admin + beállított környezeti változók); a POST nem adminnak 403-at ad.
// - 4 fix kérdés kicsiben a beviteli mező fölött (ami nem fér el, a sor fölé törik); a kattintott (vagy beírt) kérdés
//   eltűnik, de a helye megmarad, így a többi nem mozdul. Az API `suggestions` mezőjét
//   most nem jelenítjük meg (Márk döntése 2026-11-30).
// - Az ablak desktopon ~380×560 px, felfelé nyílik; mobilon alulról felcsúszó, teljes szélességű lap. Fix méret,
//   az üzenetlista belül görget. A beszélgetés csak a memóriában él; a session_id a sessionStorage-ban.
// - Szövegek: src/lib/chat-copy.ts. A belső ügynök neve sehol nem jelenik meg.
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gaEvent } from "@/lib/analytics";
import { isEnglishPath } from "@/lib/lang";
import { CHAT_COPY, CHAT_MAX_MESSAGE, type ChatReply } from "@/lib/chat-copy";

type Msg = { id: number; role: "assistant" | "user"; text: string; kind?: "fallback" | "thanks" };

const OPEN_MS = 400;
const CLOSE_MS = 220;
const SESSION_KEY = "twx-chat-session";

function sessionId(): string {
  try {
    const old = sessionStorage.getItem(SESSION_KEY);
    if (old) return old;
    const id = (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, "");
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return `t${Date.now()}${Math.random().toString(36).slice(2, 10)}`;
  }
}

export default function TwinxChat() {
  const path = usePathname() ?? "/";
  const [enabled, setEnabled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, role: "assistant", text: CHAT_COPY.greeting }]);
  // 4 fix kérdés a beviteli mező fölött (Márk kérése 2026-11-30); a kattintott eltűnik, a többi marad.
  const [used, setUsed] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [askLead, setAskLead] = useState(false);
  const [lead, setLead] = useState({ name: "", company: "", phone: "", email: "", consent: false });
  const [leadErr, setLeadErr] = useState<string | null>(null);

  const fabRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const timer = useRef<number | null>(null);
  const sid = useRef<string>("");

  // Jogosultság: a szerver dönt (útvonalváltáskor újra rákérdezünk — pl. belépés / kilépés után).
  useEffect(() => {
    let alive = true;
    fetch("/api/chat", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { enabled: false }))
      .then((d: { enabled?: boolean }) => { if (alive) setEnabled(d.enabled === true); })
      .catch(() => { if (alive) setEnabled(false); });
    return () => { alive = false; };
  }, [path]);

  const push = (m: Omit<Msg, "id">) => setMsgs((xs) => [...xs, { ...m, id: nextId.current++ }]);

  const open = () => {
    if (timer.current) window.clearTimeout(timer.current);
    if (!sid.current) sid.current = sessionId();
    setMounted(true);
    gaEvent("chat_open");
    requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
  };

  const close = useCallback(() => {
    setShown(false);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setMounted(false);
      fabRef.current?.focus({ preventScroll: true });
    }, CLOSE_MS);
  }, []);

  // Megnyitáskor a fókusz a szövegmezőbe; Esc zár.
  useEffect(() => {
    if (!mounted) return;
    const t = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 30);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); close(); } };
    document.addEventListener("keydown", onKey);
    return () => { window.clearTimeout(t); document.removeEventListener("keydown", onKey); };
  }, [mounted, close]);

  // Új üzenetnél az alja látszódjon.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, busy, askLead]);

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  async function call(payload: { message: string; lead: null | Record<string, unknown> }): Promise<ChatReply | null> {
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sid.current || (sid.current = sessionId()), ...payload }),
      });
      if (res.status === 422) {
        const d = (await res.json().catch(() => ({}))) as { errors?: Record<string, string> };
        setLeadErr(Object.values(d.errors ?? {})[0] ?? "Ellenőrizd a megadott adatokat.");
        return null;
      }
      if (res.status === 429) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        push({ role: "assistant", text: d.error ?? "Túl sok üzenet rövid idő alatt. Várj egy percet." });
        return null;
      }
      if (!res.ok) return { reply: "", suggestions: [], ask_lead: false, lead_saved: false, fallback: true };
      return (await res.json()) as ChatReply;
    } catch {
      return { reply: "", suggestions: [], ask_lead: false, lead_saved: false, fallback: true };
    }
  }

  function apply(r: ChatReply) {
    if (r.fallback) { push({ role: "assistant", text: CHAT_COPY.fallback, kind: "fallback" }); return; }
    if (r.reply) push({ role: "assistant", text: r.reply });
    if (r.lead_saved) { push({ role: "assistant", text: CHAT_COPY.thanks, kind: "thanks" }); setAskLead(false); }
    else if (r.ask_lead) setAskLead(true);
  }

  async function send(text: string) {
    const message = text.trim().slice(0, CHAT_MAX_MESSAGE);
    if (!message || busy) return;
    push({ role: "user", text: message });
    setInput("");
    if (CHAT_COPY.starters.includes(message)) setUsed((xs) => (xs.includes(message) ? xs : [...xs, message]));
    setBusy(true);
    gaEvent("chat_message");
    const r = await call({ message, lead: null });
    setBusy(false);
    if (r) apply(r);
    inputRef.current?.focus({ preventScroll: true });
  }

  async function submitLead(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setLeadErr(null);
    if (!lead.name.trim()) { setLeadErr("Add meg a neved."); return; }
    if (!lead.phone.trim() && !lead.email.trim()) { setLeadErr("Adj meg telefonszámot vagy e-mail-címet."); return; }
    if (!lead.consent) { setLeadErr("A hozzájárulás kötelező."); return; }
    setBusy(true);
    gaEvent("chat_lead_submit");
    const r = await call({
      message: "",
      lead: { name: lead.name.trim(), company: lead.company.trim(), phone: lead.phone.trim(), email: lead.email.trim(), consent: true },
    });
    setBusy(false);
    if (r) apply(r);
  }

  if (!enabled || isEnglishPath(path)) return null;

  const dur = shown ? OPEN_MS : CLOSE_MS;
  const field = "h-10 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 text-[14px] text-b-on-dark placeholder:text-b-on-dark-2/60 outline-none focus:border-[rgba(255,154,126,0.7)]";

  return (
    <>
      <button ref={fabRef} type="button" onClick={mounted ? close : open} aria-haspopup="dialog" aria-expanded={mounted}
        aria-label={CHAT_COPY.fab} title={`${CHAT_COPY.fab} — ${CHAT_COPY.subtitle}`}
        className="twx-chat-fab fixed z-30 flex h-11 items-center gap-2 rounded-full pl-3 pr-3 text-sm font-semibold sm:pr-4">
        <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-full bg-b-accent text-white">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" /></svg>
        </span>
        <span className="hidden sm:inline">{CHAT_COPY.fab}</span>
      </button>

      {mounted && (
        <div
          role="dialog"
          aria-label={`${CHAT_COPY.title} – ${CHAT_COPY.subtitle}`}
          className={`twx-chat-panel fixed z-[95] flex flex-col overflow-hidden text-b-on-dark transition-[opacity,transform] ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transform-none motion-reduce:transition-none
            inset-x-0 bottom-0 h-[min(85dvh,640px)] rounded-t-[22px]
            sm:inset-x-auto sm:bottom-[146px] sm:left-3 sm:h-[min(560px,calc(100dvh-170px))] sm:w-[380px] sm:rounded-[22px]
            max-md:sm:bottom-[206px] max-md:sm:h-[min(560px,calc(100dvh-230px))]
            ${shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
          style={{ transitionDuration: `${dur}ms` }}
        >
          {/* Fejléc */}
          <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3">
            <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-b-accent text-white shadow-[0_0_14px_rgba(255,122,79,0.45)]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" /></svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-[16px] font-bold leading-tight">{CHAT_COPY.title}</p>
              <p className="text-[12px] leading-tight text-b-on-dark-2">{CHAT_COPY.subtitle}</p>
            </div>
            <button type="button" onClick={close} aria-label="Bezárás" className="flex h-9 w-9 items-center justify-center rounded-full text-b-on-dark-2 hover:bg-white/10 hover:text-b-on-dark">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>

          {/* Üzenetlista — fix magasságú dobozon belül görget */}
          <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4" aria-live="polite" aria-relevant="additions">
            <ul className="flex flex-col gap-2.5">
              {msgs.map((m) => (
                <li key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[14px] leading-[1.55] ${
                    m.role === "user"
                      ? "rounded-br-md bg-b-accent text-white"
                      : m.kind === "fallback"
                        ? "rounded-bl-md border border-[rgba(255,154,126,0.35)] bg-white/[0.05]"
                        : "rounded-bl-md bg-white/[0.07]"}`}>
                    {m.role === "assistant" && <span className="sr-only">{CHAT_COPY.subtitle}: </span>}
                    {m.text}
                  </p>
                </li>
              ))}
              {busy && (
                <li className="flex justify-start">
                  <p className="rounded-2xl rounded-bl-md bg-white/[0.07] px-3.5 py-2.5 text-[13px] italic text-b-on-dark-2">{CHAT_COPY.typing}</p>
                </li>
              )}
            </ul>

            {/* Felmérés-kérő mezők (ask_lead) */}
            {askLead && (
              <form onSubmit={submitLead} noValidate className="mt-3 rounded-2xl border border-[rgba(214,140,92,0.4)] bg-white/[0.04] p-3.5">
                <p className="text-[14px] font-semibold">{CHAT_COPY.leadTitle}</p>
                <p className="mb-2.5 text-[12px] text-b-on-dark-2">{CHAT_COPY.leadHint}</p>
                <div className="flex flex-col gap-2">
                  <label className="sr-only" htmlFor="twx-chat-name">Név</label>
                  <input id="twx-chat-name" className={field} placeholder="Név" autoComplete="name" maxLength={100}
                    value={lead.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} />
                  <label className="sr-only" htmlFor="twx-chat-company">Cégnév</label>
                  <input id="twx-chat-company" className={field} placeholder="Cégnév" autoComplete="organization" maxLength={120}
                    value={lead.company} onChange={(e) => setLead({ ...lead, company: e.target.value })} />
                  <label className="sr-only" htmlFor="twx-chat-phone">Telefonszám</label>
                  <input id="twx-chat-phone" className={field} placeholder="Telefonszám" type="tel" autoComplete="tel" maxLength={30}
                    value={lead.phone} onChange={(e) => setLead({ ...lead, phone: e.target.value })} />
                  <label className="sr-only" htmlFor="twx-chat-email">E-mail</label>
                  <input id="twx-chat-email" className={field} placeholder="E-mail" type="email" autoComplete="email" maxLength={160}
                    value={lead.email} onChange={(e) => setLead({ ...lead, email: e.target.value })} />
                  <label className="mt-1 flex items-start gap-2 text-[12px] leading-snug text-b-on-dark-2">
                    <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#c8401f]" checked={lead.consent}
                      onChange={(e) => setLead({ ...lead, consent: e.target.checked })} />
                    <span>
                      {CHAT_COPY.consentBefore}
                      <a href="/adatkezeles" target="_blank" rel="noopener" className="font-medium text-b-accent-on-dark underline underline-offset-2">{CHAT_COPY.consentLink}</a>.
                    </span>
                  </label>
                </div>
                <p className="mt-2 h-4 text-[12px] text-[#ffb3a1]" role="alert">{leadErr ?? ""}</p>
                <button type="submit" disabled={busy} className="b-btn mt-1 h-10 w-full px-4 py-0 text-[14px]">{CHAT_COPY.leadSubmit}</button>
              </form>
            )}
          </div>

          {/* Fix kérdések (Márk kérése 2026-11-30): kicsi, visszafogott sáv a beviteli mező fölött. Ami nem fér a sorba, az
              FÖLÉ kerül (flex-wrap-reverse). Mind a 4 hely megmarad: a kattintott kérdés láthatatlanná válik, de a helyét
              megtartja, így a többi nem mozdul. Ha mind elfogyott, a sáv eltűnik. */}
          {used.length < CHAT_COPY.starters.length && (
            <div className="shrink-0 border-t border-white/10 px-3 pt-2.5">
              <div className="flex flex-wrap-reverse gap-1.5" role="group" aria-label="Javasolt kérdések">
                {CHAT_COPY.starters.map((q) => {
                  const gone = used.includes(q);
                  return (
                    <button key={q} type="button" onClick={() => void send(q)} disabled={busy || gone}
                      aria-hidden={gone || undefined} tabIndex={gone ? -1 : undefined}
                      className={`h-[26px] shrink-0 whitespace-nowrap rounded-full border border-white/12 px-2.5 text-[12px] text-b-on-dark-2 transition-colors hover:border-[rgba(255,154,126,0.5)] hover:text-b-on-dark disabled:opacity-50 ${gone ? "invisible" : ""}`}>
                      {q}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Beviteli sáv */}
          <form className={`flex shrink-0 items-end gap-2 px-3 py-3 ${used.length < CHAT_COPY.starters.length ? "" : "border-t border-white/10"}`}
            onSubmit={(e) => { e.preventDefault(); void send(input); }}>
            <label htmlFor="twx-chat-input" className="sr-only">Üzenet</label>
            <textarea id="twx-chat-input" ref={inputRef} rows={1} maxLength={CHAT_MAX_MESSAGE} value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(input); } }}
              placeholder={CHAT_COPY.placeholder}
              className="h-11 max-h-11 min-h-11 flex-1 resize-none rounded-2xl border border-white/15 bg-white/[0.06] px-3.5 py-[11px] text-[14px] leading-[1.4] text-b-on-dark placeholder:text-b-on-dark-2/60 outline-none focus:border-[rgba(255,154,126,0.7)]" />
            <button type="submit" disabled={busy || !input.trim()} aria-label={CHAT_COPY.send}
              className="b-btn h-11 shrink-0 px-4 py-0 text-[14px] disabled:opacity-50">{CHAT_COPY.send}</button>
          </form>
        </div>
      )}
    </>
  );
}

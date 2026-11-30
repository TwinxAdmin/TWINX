// TWINX Chat — a felület szövegei és a kliens-oldali közös típusok (10. lépés, D78; terv 35).
// EGY helyen, könnyen cserélhetően. A belső ügynök neve (D76) a felületen SEHOL nem jelenik meg.
// Ez a fájl a böngészőbe is bekerül: titok, cím vagy belső név ne legyen benne.

export const CHAT_COPY = {
  fab: "TWINX Chat",
  title: "TWINX Chat",
  subtitle: "AI-asszisztens",
  greeting: "Szia! A TWINX AI-asszisztense vagyok. Kérdezz bátran a cégre szabott modulokról.",
  starters: ["Mi az egyedi modul?", "Milyen feladatokra építetek?", "Hogyan zajlik a felmérés?", "Kérek egy ingyenes felmérést"],
  placeholder: "Írd ide a kérdésed…",
  send: "Küldés",
  typing: "gépel…",
  thanks: "Köszönjük! Hamarosan keresünk.",
  // Márk döntése (terv 35, 2. szakasz): itt a telefonszámok is szerepelnek.
  fallback: "Most nem tudok válaszolni. Írj nekünk: office@twinx.hu, vagy hívj: +36 20 563 0561, +36 70 207 7988.",
  leadTitle: "Ingyenes felmérés kérése",
  leadHint: "A telefonszám és az e-mail közül egy is elég.",
  consentBefore: "Hozzájárulok, hogy a TWINX az adataimat az ingyenes felmérés egyeztetésére kezelje. Részletek: ",
  consentLink: "Adatkezelési tájékoztató",
  leadSubmit: "Elküldöm",
};

export const CHAT_MAX_MESSAGE = 1000;

export type ChatLead = { name: string; company: string; phone: string; email: string; consent: true; consent_version: string };

/** A /api/chat válasza (terv 35, 2. szakasz). */
export type ChatReply = { reply: string; suggestions: string[]; ask_lead: boolean; lead_saved: boolean; fallback: boolean };

// TWINX Chat — helyi PRÓBA-végpont a felület teszteléséhez, amíg az igazi ügynök-végpont nem fut (10. lépés, terv 35).
// Indítás:  CHATER_SECRET=proba123 node scripts/chat-mock.mjs        (alap port: 8787, PORT=... felülírja)
// .env.local: CHATER_URL=http://127.0.0.1:8787   CHATER_SECRET=proba123
// Viselkedés: „felmérés" szóra ask_lead; lead küldésre lead_saved; „lassú" szóra 25 mp-et vár (→ fallback a twinx.hu-n);
// „hiba" szóra 500-at ad. Csak a 127.0.0.1-en figyel. Élesben NEM használjuk.
import http from "node:http";

const PORT = Number(process.env.PORT || 8787);
const SECRET = process.env.CHATER_SECRET || "";
if (!SECRET) { console.error("Add meg: CHATER_SECRET=..."); process.exit(1); }

http.createServer((req, res) => {
  const send = (code, obj) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };
  if (req.method !== "POST" || req.url !== "/chater/chat") return send(404, { error: "not found" });
  if (req.headers["x-chater-secret"] !== SECRET) return send(401, { error: "unauthorized" });
  let raw = "";
  req.on("data", (c) => { raw += c; if (raw.length > 20000) req.destroy(); });
  req.on("end", () => {
    let body; try { body = JSON.parse(raw); } catch { return send(400, { error: "bad json" }); }
    const msg = String(body.message || "").toLowerCase();
    console.log("kérés:", body.session_id, JSON.stringify(body.message), body.lead ? "(lead)" : "");
    if (body.lead) return send(200, { reply: "", suggestions: [], ask_lead: false, lead_saved: true, fallback: false });
    if (msg.includes("hiba")) return send(500, { error: "teszt-hiba" });
    if (msg.includes("lassú")) return setTimeout(() => send(200, { reply: "késve", suggestions: [], ask_lead: false, lead_saved: false, fallback: false }), 25000);
    if (msg.includes("felmérés")) return send(200, {
      reply: "Szívesen egyeztetünk egy ingyenes felmérést. Add meg az elérhetőséged, és keresni fogunk.",
      suggestions: [], ask_lead: true, lead_saved: false, fallback: false });
    send(200, {
      reply: `(Próba-válasz) Ezt kérdezted: „${body.message}". Az igazi válaszokat az AI-asszisztens adja majd.`,
      suggestions: ["Mi az egyedi modul?", "Kérek egy ingyenes felmérést"], ask_lead: false, lead_saved: false, fallback: false });
  });
}).listen(PORT, "127.0.0.1", () => console.log(`TWINX Chat próba-végpont: http://127.0.0.1:${PORT}/chater/chat`));

"use client";
// InfoDialog — közös, sötét „filmes" felugró ablak a nyilvános oldalakhoz (a „TWINX AI" ablak mintájára, 2026-12-04).
// Elsötétített, elmosott háttér; sötétbarna, áttetsző felület réz peremmel (globals.css: .twx-appstore-panel).
// Beúszás ~480 ms, zárás ~260 ms; Esc / háttér / „Bezárás" zár; fókuszcsapda; görgetés-zár; zárás után a fókusz
// visszakerül a megnyitó elemre (`returnFocus`). „Mozgás csökkentése" esetén nincs animáció.
// Az „Ingyenes felmérés" gomb bezár és a #kapcsolat blokkhoz görget.
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

const OPEN_MS = 480;
const CLOSE_MS = 260;

export default function InfoDialog({ open, onClose, title, children, returnFocus, onCta, ctaLabel = "Ingyenes felmérés", closeLabel = "Bezárás" }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  returnFocus?: RefObject<HTMLElement | null>;
  /** Az „Ingyenes felmérés" gomb kattintásakor (pl. mérés). */
  onCta?: () => void;
  ctaLabel?: string;
  closeLabel?: string;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const timer = useRef<number | null>(null);
  const after = useRef<(() => void) | null>(null);

  // Nyitás / zárás animációval: a DOM-ban marad, amíg a zárás le nem fut.
  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current);
    if (open) {
      setMounted(true);
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      return () => cancelAnimationFrame(id);
    }
    setShown(false);
    timer.current = window.setTimeout(() => {
      setMounted(false);
      returnFocus?.current?.focus({ preventScroll: true });
      const fn = after.current; after.current = null; fn?.();
    }, CLOSE_MS);
  }, [open, returnFocus]);

  const close = useCallback(() => onClose(), [onClose]);

  useEffect(() => {
    if (!mounted) return;
    const html = document.documentElement;
    const prevBody = document.body.style.overflow;
    const prevHtml = html.style.overflow;
    document.body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    dialogRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button, a[href], [tabindex]:not([tabindex='-1'])"));
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === dialogRef.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevBody;
      html.style.overflow = prevHtml;
    };
  }, [mounted, close]);

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  if (!mounted) return null;
  const dur = shown ? OPEN_MS : CLOSE_MS;

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6">
      <div aria-hidden onClick={close}
        className={`absolute inset-0 bg-[rgba(14,10,7,0.58)] backdrop-blur-[6px] transition-opacity ease-out motion-reduce:transition-none ${shown ? "opacity-100" : "opacity-0"}`}
        style={{ transitionDuration: `${dur}ms` }} />
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="twx-info-title" tabIndex={-1}
        className={`twx-appstore-panel relative flex max-h-[calc(100dvh-24px)] w-full max-w-[560px] flex-col rounded-[24px] text-b-on-dark outline-none transition-[opacity,transform,filter] ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transform-none motion-reduce:transition-none motion-reduce:[filter:none] sm:max-h-[calc(100dvh-48px)] ${shown ? "translate-y-0 opacity-100 [filter:blur(0)]" : "translate-y-2 opacity-0 [filter:blur(6px)]"}`}
        style={{ transitionDuration: `${dur}ms` }}>
        <div className="min-h-0 overflow-y-auto px-6 pb-2 pt-6 sm:px-8 sm:pt-8">
          <h2 id="twx-info-title" className="font-display text-[26px] font-bold leading-tight tracking-[-0.5px] sm:text-[30px]">{title}</h2>
          <div className="mt-4 font-sans text-[15.5px] leading-[1.75] text-b-on-dark sm:text-[16px]">{children}</div>
        </div>
        <div className="flex shrink-0 flex-col gap-2.5 px-6 pb-6 pt-4 sm:flex-row sm:justify-end sm:px-8 sm:pb-8">
          <button type="button" onClick={close} className="b-btn-outline border-white/35 text-b-on-dark hover:bg-white/10 sm:order-1">{closeLabel}</button>
          <button type="button" className="b-btn sm:order-2" onClick={() => {
            onCta?.();
            after.current = () => document.getElementById("kapcsolat")?.scrollIntoView({ behavior: "smooth", block: "start" });
            close();
          }}>{ctaLabel}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

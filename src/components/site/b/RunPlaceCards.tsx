"use client";
// „Hol fut a modul?" kártyák (11. lépés, D80; Márk kérése 2026-12-04): 3 fix méretű, egyenrangú kártya. A kártyára
// kattintva felugró ablak (InfoDialog) nyílik a bővebb leírással (`RUN_PLACES[].details`). A kártya alján egy kis sor
// jelzi, hogy rákattintva részletesebben olvashatsz róla. Mérés: GA4 „run_place_open" (place = kártya címe).
import { useRef, useState } from "react";
import Reveal from "@/components/motion/Reveal";
import InfoDialog from "@/components/site/b/InfoDialog";
import { gaEvent } from "@/lib/analytics";
import { RUN_PLACES, RUN_PLACE_MORE } from "@/lib/site-copy";

export default function RunPlaceCards() {
  const [active, setActive] = useState<number | null>(null);
  const [last, setLast] = useState(0); // a záró animáció alatt is az utolsó kártya tartalma látszik
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusRef = useRef<HTMLElement | null>(null);
  const place = RUN_PLACES[last];

  return (
    <>
      <div className="flex flex-wrap justify-center gap-4">
        {RUN_PLACES.map((p, i) => (
          <Reveal key={p.title} delay={i * 0.06} className="w-full sm:w-[calc((100%-16px)/2)] lg:w-[calc((100%-32px)/3)]">
            <button
              type="button"
              ref={(el) => { btnRefs.current[i] = el; }}
              onClick={() => { focusRef.current = btnRefs.current[i]; setLast(i); setActive(i); gaEvent("run_place_open", { place: p.title }); }}
              aria-haspopup="dialog"
              className="group flex min-h-[236px] w-full flex-col rounded-[18px] border-[1.5px] border-b-line bg-b-card p-[22px] text-left transition-[border-color,box-shadow] duration-200 hover:border-b-accent hover:shadow-b-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-b-accent sm:h-[236px] sm:overflow-hidden"
            >
              {/* Fix magasságú ikon-sor: a kártyák címei egy vonalban maradnak. */}
              <span className="flex h-[22px] items-center">
                {p.icon === "desktop" && (
                  <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="text-b-accent-ink">
                    <rect x="2.5" y="3.5" width="19" height="13" rx="2" /><path d="M8 20.5h8M12 16.5v4" />
                  </svg>
                )}
              </span>
              <span className="mb-2 mt-1 block text-lg font-semibold text-b-ink">{p.title}</span>
              <span className="block text-sm leading-normal text-b-ink-2">{p.text}</span>
              <span className="mt-auto block pt-3 text-[13px] font-semibold text-b-accent-ink">
                {RUN_PLACE_MORE} <span aria-hidden className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
              </span>
            </button>
          </Reveal>
        ))}
      </div>

      <InfoDialog open={active !== null} onClose={() => setActive(null)} title={place.title} returnFocus={focusRef}
        onCta={() => gaEvent("run_place_cta_click", { place: place.title })}>
        {place.details.map((d) => <p key={d} className="mb-3 last:mb-0">{d}</p>)}
      </InfoDialog>
    </>
  );
}

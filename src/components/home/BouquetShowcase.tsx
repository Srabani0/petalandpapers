"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface ShowcaseImage {
  url: string;
  alt: string;
}

/** Handmade pipe-cleaner flowers shown in any slot that has no photo yet. */
const FALLBACK_FLOWERS = [
  { src: "/studio/library/chenille/sunflower-classic.webp", alt: "Handmade pipe-cleaner sunflower", bg: "#fbf1d6" },
  { src: "/studio/library/chenille/rose-pink.webp", alt: "Handmade pipe-cleaner pink rose", bg: "#f8e4e6" },
  { src: "/studio/library/chenille/daisy-lilac.webp", alt: "Handmade pipe-cleaner lilac daisy", bg: "#ece6f4" },
  { src: "/studio/library/chenille/tulip-red.webp", alt: "Handmade pipe-cleaner red tulip", bg: "#f9e2dc" },
];

/** Washi-tape looks: a few colours and stripe patterns, like a real roll drawer. */
const TAPES = [
  "repeating-linear-gradient(-45deg, rgba(201,143,160,.62) 0 5px, rgba(201,143,160,.42) 5px 10px)",
  "repeating-linear-gradient(90deg, rgba(138,154,135,.55) 0 3px, rgba(170,184,167,.45) 3px 9px)",
  "radial-gradient(circle at 4px 4px, rgba(166,124,61,.45) 1.4px, transparent 1.6px) 0 0/9px 9px, rgba(199,154,93,.32)",
  "repeating-linear-gradient(45deg, rgba(232,180,150,.6) 0 6px, rgba(250,234,237,.55) 6px 12px)",
];

// Torn ends on both sides, never quite square — tape is ripped, not cut.
const TAPE_CLIP =
  "polygon(0 12%, 3% 0, 7% 10%, 11% 2%, 89% 4%, 93% 0, 97% 9%, 100% 3%, 98% 52%, 100% 96%, 95% 88%, 91% 100%, 8% 95%, 4% 100%, 1% 90%, 2% 48%)";

type Slot = {
  /** Position/size of the polaroid within the collage box, in %. */
  box: string;
  rotate: number;
  z: number;
  tape: { pos: string; rotate: number; pattern: number };
};

// Hand-placed, deliberately uneven: no two angles or overlaps alike.
const SLOTS: Slot[] = [
  { box: "left-[17%] top-[5%] w-[49%]", rotate: -4.5, z: 10, tape: { pos: "left-[30%] -top-3 w-[42%]", rotate: -3, pattern: 0 } },
  { box: "right-[1%] top-[8%] w-[35%]", rotate: 5.5, z: 20, tape: { pos: "-right-4 top-1 w-[46%]", rotate: 38, pattern: 1 } },
  { box: "left-[0%] bottom-[3%] w-[37%]", rotate: 2.5, z: 30, tape: { pos: "-left-4 top-0 w-[44%]", rotate: -36, pattern: 3 } },
  { box: "right-[9%] bottom-[0%] w-[33%]", rotate: -7, z: 40, tape: { pos: "left-[28%] -top-3 w-[44%]", rotate: 4, pattern: 2 } },
];

/** Short, pen-written caption for a polaroid. */
function caption(alt: string) {
  const words = alt.replace(/\s+/g, " ").trim().split(" ");
  const short = words.slice(0, 3).join(" ");
  return words.length > 3 ? `${short}…` : short;
}

export function BouquetShowcase({ images, className }: { images: ShowcaseImage[]; className?: string }) {
  return (
    <div className={cn("relative mx-auto aspect-square w-full max-w-[560px]", className)}>
      {/* pencil doodle: a little sprig sketched in the corner of the page */}
      <svg
        aria-hidden
        viewBox="0 0 120 120"
        className="pointer-events-none absolute -bottom-6 left-[38%] h-20 w-20 text-sage-dark/45 sm:h-24 sm:w-24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      >
        <path d="M14 108c18-20 34-44 44-70 5-13 7-22 8-31" />
        <path d="M40 66c-12-2-20-9-23-19 11-1 20 5 23 19Z" />
        <path d="M49 47c-10-6-14-15-13-25 10 3 15 12 13 25Z" />
        <path d="M45 58c11-5 21-4 29 3-9 6-19 6-29-3Z" />
        <path d="M54 37c9-7 19-8 27-3-7 8-17 9-27 3Z" />
        <path d="M30 84c10-6 20-6 27 0-8 6-18 6-27 0Z" />
      </svg>

      {SLOTS.map((slot, i) => {
        const image = images[i] ?? null;
        const fallback = FALLBACK_FLOWERS[i % FALLBACK_FLOWERS.length];
        const label = image ? caption(image.alt) : fallback.alt.replace("Handmade pipe-cleaner ", "");
        return (
          <motion.figure
            key={i}
            initial={{ opacity: 0, y: -28, rotate: slot.rotate + (i % 2 ? 7 : -7) }}
            animate={{ opacity: 1, y: 0, rotate: slot.rotate }}
            transition={{ type: "spring", stiffness: 140, damping: 16, delay: 0.15 + i * 0.13 }}
            whileHover={{ rotate: slot.rotate * 0.3, scale: 1.04, zIndex: 60, transition: { duration: 0.25 } }}
            style={{ zIndex: slot.z }}
            className={cn(
              "absolute bg-[#fffdf9] p-[3.2%] pb-0 shadow-[0_1px_1px_rgba(36,31,26,.08),0_14px_28px_-14px_rgba(36,31,26,.45)]",
              slot.box,
            )}
          >
            {/* washi tape holding it to the page */}
            <span
              aria-hidden
              className={cn("absolute z-10 h-[18px] sm:h-[22px]", slot.tape.pos)}
              style={{
                background: TAPES[slot.tape.pattern],
                clipPath: TAPE_CLIP,
                transform: `rotate(${slot.tape.rotate}deg)`,
              }}
            />

            <div
              className="relative aspect-[4/5] w-full overflow-hidden"
              style={image ? undefined : { background: fallback.bg }}
            >
              <Image
                src={image ? image.url : fallback.src}
                alt={image ? image.alt : fallback.alt}
                fill
                priority={i === 0}
                sizes="(min-width: 768px) 280px, 46vw"
                className={image ? "object-cover object-[50%_42%]" : "object-contain p-[12%]"}
              />
              {/* faint print grain so photos sit in the paper, not on it */}
              <span aria-hidden className="absolute inset-0 shadow-[inset_0_0_0_1px_rgba(36,31,26,.06)]" />
            </div>

            <figcaption className="truncate py-[6%] text-center font-hand text-sm leading-none text-ink/75 sm:text-lg">
              {label}
            </figcaption>
          </motion.figure>
        );
      })}

      {/* kraft gift tag tied on with twine */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0, rotate: -24 }}
        animate={{ opacity: 1, rotate: [-24, -6, -13, -10] }}
        transition={{ duration: 1.6, delay: 0.8, ease: "easeOut" }}
        style={{ transformOrigin: "50% 0%" }}
        className="absolute -top-[4%] left-[2%] z-50 w-[19%] min-w-[64px]"
      >
        <svg viewBox="0 0 80 150" className="w-full drop-shadow-[0_6px_8px_rgba(36,31,26,.22)]">
          {/* twine loop */}
          <path
            d="M40 4c-9 4-10 16-3 23m3-23c9 4 9 15 2 22"
            fill="none"
            stroke="#a27a4f"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* tag body: clipped top corners, slightly uneven like hand-cut card */}
          <path
            d="M22 30 39 21l18 9.5 1 111c-12 1.2-26 1-37.6-.3Z"
            fill="#d9b88f"
            stroke="#b8925f"
            strokeWidth="1"
          />
          <circle cx="39.5" cy="33" r="3.6" fill="#fdf7eb" stroke="#b8925f" strokeWidth="1" />
          <path d="M30 58h20M29 66h22" stroke="#b8925f" strokeWidth=".8" strokeDasharray="2 2.4" />
        </svg>
        <span className="absolute inset-x-0 top-[50%] flex -rotate-90 justify-center whitespace-nowrap font-hand text-[clamp(0.8rem,1.6vw,1.05rem)] leading-none text-[#6b4a2b]">
          made just for you
        </span>
      </motion.div>

      {/* margin note in pen, pointing at the work */}
      <div className="pointer-events-none absolute -top-[9%] right-[3%] z-50 hidden items-start gap-1 sm:flex">
        <span className="max-w-[150px] -rotate-3 text-right font-hand text-lg leading-[1.05] text-gold-dark">
          twisted, folded &amp; tied by hand
        </span>
        <svg viewBox="0 0 60 60" className="mt-2 h-11 w-11 text-gold-dark" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M6 8c22-4 40 6 42 30" />
          <path d="M39 31l9 9 6-12" />
        </svg>
      </div>
    </div>
  );
}

// ── Phones ──────────────────────────────────────────────────────────────────
// A length of twine with the photos pegged on it, like prints drying on a line
// in the studio. Swipe sideways; the next photo always peeks in from the edge.

const SWAY = [-3, 2.5, -2, 3.2];
const TWINE = "#a27a4f";

/** One scallop of twine; neighbours line up end to end into a sagging line. */
function TwineSpan() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 24"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 top-0 h-6 w-full"
    >
      <path
        d="M0 8Q50 22 100 8"
        fill="none"
        stroke={TWINE}
        strokeWidth="1.6"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Little wooden clothes-peg. */
function Peg() {
  return (
    <span
      aria-hidden
      className="absolute top-[7px] left-1/2 z-20 h-9 w-[11px] -translate-x-1/2 rounded-[3px] bg-gradient-to-r from-[#c79b6c] via-[#dcb88f] to-[#b98c5c] shadow-[0_2px_3px_rgba(36,31,26,.3)]"
    >
      <span className="absolute inset-x-[2px] top-[13px] h-[3px] rounded-full bg-[#7d5a36]/70" />
    </span>
  );
}

export function PhotoLine({ images, className }: { images: ShowcaseImage[]; className?: string }) {
  return (
    <div className={cn("relative -mx-4 sm:-mx-6", className)}>
      <div className="flex snap-x snap-mandatory scroll-px-4 overflow-x-auto overscroll-x-contain px-4 pt-1 pb-5 [scrollbar-width:none] sm:scroll-px-6 sm:px-6 [&::-webkit-scrollbar]:hidden">
        {/* the kraft tag, tied on first */}
        <div className="relative w-[88px] shrink-0 snap-start pt-3">
          <TwineSpan />
          <motion.div
            aria-hidden
            initial={{ rotate: -14 }}
            animate={{ rotate: [-14, 6, -6, -3] }}
            transition={{ duration: 1.8, delay: 0.5, ease: "easeOut" }}
            style={{ transformOrigin: "50% 4%" }}
            className="relative mx-auto mt-[-2px] w-[60px]"
          >
            <svg viewBox="0 0 80 150" className="w-full drop-shadow-[0_5px_6px_rgba(36,31,26,.22)]">
              <path d="M40 0v22" stroke={TWINE} strokeWidth="1.8" strokeLinecap="round" />
              <path d="M22 30 39 21l18 9.5 1 111c-12 1.2-26 1-37.6-.3Z" fill="#d9b88f" stroke="#b8925f" strokeWidth="1" />
              <circle cx="39.5" cy="33" r="3.6" fill="#fdf7eb" stroke="#b8925f" strokeWidth="1" />
            </svg>
            <span className="absolute inset-x-0 top-[56%] flex -rotate-90 justify-center font-hand text-[15px] leading-none whitespace-nowrap text-[#6b4a2b]">
              made just for you
            </span>
          </motion.div>
        </div>

        {SWAY.map((sway, i) => {
          const image = images[i] ?? null;
          const fallback = FALLBACK_FLOWERS[i % FALLBACK_FLOWERS.length];
          const label = image ? caption(image.alt) : fallback.alt.replace("Handmade pipe-cleaner ", "");
          return (
            <div key={i} className="relative w-[64vw] max-w-[260px] shrink-0 snap-start pt-4">
              <TwineSpan />
              <Peg />
              <motion.figure
                initial={{ opacity: 0, rotate: sway * 2.2, y: -10 }}
                whileInView={{ opacity: 1, rotate: sway, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ type: "spring", stiffness: 90, damping: 9, delay: i * 0.08 }}
                style={{ transformOrigin: "50% 0%" }}
                className="mx-2.5 bg-[#fffdf9] p-2 pb-0 shadow-[0_1px_1px_rgba(36,31,26,.08),0_16px_26px_-14px_rgba(36,31,26,.5)]"
              >
                <div
                  className="relative aspect-[4/5] w-full overflow-hidden"
                  style={image ? undefined : { background: fallback.bg }}
                >
                  <Image
                    src={image ? image.url : fallback.src}
                    alt={image ? image.alt : fallback.alt}
                    fill
                    loading={i === 0 ? "eager" : "lazy"}
                    sizes="64vw"
                    className={image ? "object-cover object-[50%_42%]" : "object-contain p-[12%]"}
                  />
                  <span aria-hidden className="absolute inset-0 shadow-[inset_0_0_0_1px_rgba(36,31,26,.06)]" />
                </div>
                <figcaption className="truncate py-2.5 text-center font-hand text-[1.3rem] leading-none text-ink/75">
                  {label}
                </figcaption>
              </motion.figure>
            </div>
          );
        })}

        {/* twine runs on a little past the last photo */}
        <div className="relative w-10 shrink-0">
          <TwineSpan />
        </div>
      </div>

      {/* pen note: there's more to see */}
      <p className="pointer-events-none flex items-center justify-end gap-1 pr-5 font-hand text-lg leading-none text-gold-dark">
        swipe for more
        <svg aria-hidden viewBox="0 0 34 14" className="h-3.5 w-8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M2 8c9-2 19-3 29-1" />
          <path d="M25 2.5c2.4 1.6 4.4 2.9 6 4.6-2 1.4-4 2.8-5.6 4.6" />
        </svg>
      </p>
    </div>
  );
}

"use client";

import Link from "next/link";
import { MotionConfig, motion } from "framer-motion";
import { Container } from "@/components/ui/Container";
import { BouquetShowcase, PhotoLine, type ShowcaseImage } from "@/components/home/BouquetShowcase";

// Paper fibre: fractal noise, tinted warm and multiplied over the ground.
const PAPER_GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .45  0 0 0 0 .36  0 0 0 0 .25  0 0 0 .5 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
)}")`;

const PROMISES = ["Handmade to order", "Personalized", "Packed with care"];

export function Hero({
  eyebrowText,
  headingLine,
  headingScript,
  description,
  primaryCtaLabel,
  primaryCtaHref,
  secondaryCtaLabel,
  secondaryCtaHref,
  showcaseImages,
}: {
  eyebrowText: string;
  headingLine: string;
  headingScript: string;
  description: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  showcaseImages: ShowcaseImage[];
}) {
  return (
    <MotionConfig reducedMotion="user">
      <section aria-label="Hero" className="relative overflow-hidden bg-[#f6eedf]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.28] mix-blend-multiply"
          style={{ backgroundImage: PAPER_GRAIN }}
        />
        {/* faint ruled lines on the left, like the page of a notebook */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 hidden w-1/2 opacity-[0.35] md:block"
          style={{
            backgroundImage:
              "repeating-linear-gradient(to bottom, transparent 0 35px, rgba(138,154,135,.35) 35px 36px)",
            maskImage: "linear-gradient(to right, black 40%, transparent)",
          }}
        />

        {/*
          Phones: heading → one line + the two buttons → the photo line, so the
          first screen has both an action and the work itself. Desktop: words on
          the left, collage on the right.
        */}
        <Container className="relative grid gap-6 pt-8 pb-12 [grid-template-areas:'intro'_'body'_'art'] sm:pt-12 md:grid-cols-[1fr_1.08fr] md:gap-x-10 md:gap-y-0 md:pt-16 md:pb-24 md:[grid-template-areas:'intro_art'_'body_art'] lg:gap-x-16 lg:pt-20 lg:pb-28">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="flex flex-col [grid-area:intro] md:self-end"
          >
            {/* rubber-stamp label */}
            {/* phones skip it: the headline already says "handmade", and the label would be tiny */}
            <span className="hidden w-fit max-w-full -rotate-[1.5deg] items-center gap-2 rounded-[3px] border-[1.5px] border-dashed border-gold/60 px-3 py-1 text-[11px] leading-snug font-semibold tracking-[0.2em] text-gold-dark uppercase sm:inline-flex">
              {eyebrowText}
            </span>

            <h1 className="font-display text-[2.15rem] leading-[1.06] text-navy sm:mt-6 sm:text-5xl lg:text-[3.6rem]">
              {headingLine}
              <br />
              <span className="relative inline-block pb-2 font-script text-[2.7rem] leading-tight text-gold-dark sm:text-6xl lg:text-[4.4rem]">
                {headingScript}
                {/* hand-drawn underline, drawn in as the page loads */}
                <svg
                  aria-hidden
                  viewBox="0 0 300 22"
                  preserveAspectRatio="none"
                  className="absolute -bottom-1 left-[2%] h-[0.32em] w-[96%] text-blush-dark"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                >
                  <motion.path
                    d="M3 14C48 6 104 4 158 8s96 6 138-3"
                    strokeWidth="3.2"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, delay: 0.55, ease: "easeInOut" }}
                  />
                  <motion.path
                    d="M22 19c50-6 120-7 190-4"
                    strokeWidth="1.8"
                    opacity=".6"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.6, delay: 1.25, ease: "easeInOut" }}
                  />
                </svg>
              </span>
            </h1>

          </motion.div>

          <div className="min-w-0 [grid-area:art] md:self-center">
            <PhotoLine images={showcaseImages} className="md:hidden" />
            <BouquetShowcase images={showcaseImages} className="hidden md:block" />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
            className="flex flex-col [grid-area:body] md:self-start"
          >
            {/* Phones get one short, readable line; the full story is for larger screens. */}
            <p className="-mt-1 text-[15.5px] leading-snug font-medium text-ink/85 sm:hidden">
              Handmade bouquets that never wilt, personalised for them.
            </p>
            <p className="hidden max-w-[30rem] text-base leading-relaxed text-ink/85 sm:block md:mt-6">
              {description}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 pr-1 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-x-7 sm:gap-y-4">
              {/* letterpress-style button: a hard offset shadow that "presses" on hover */}
              <Link
                href={primaryCtaHref}
                className="flex items-center justify-center rounded-[6px] border-[1.5px] border-navy bg-navy px-3 py-3 text-center text-[13.5px] sm:px-7 sm:py-3.5 sm:text-sm font-semibold tracking-wide text-cream shadow-[4px_4px_0_0_var(--color-gold)] transition-[transform,box-shadow] duration-150 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_var(--color-gold)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold active:translate-x-[4px] active:translate-y-[4px] active:shadow-none"
              >
                {primaryCtaLabel}
              </Link>
              <Link
                href={secondaryCtaHref}
                className="group relative inline-flex items-center justify-center gap-1.5 rounded-[6px] border-[1.5px] border-navy/70 bg-paper/60 px-3 py-3 text-center text-[13.5px] font-semibold text-navy sm:rounded-none sm:border-0 sm:bg-transparent sm:px-0 sm:py-1 sm:text-sm"
              >
                {secondaryCtaLabel}
                <svg
                  aria-hidden
                  viewBox="0 0 34 14"
                  className="hidden h-3.5 w-8 shrink-0 text-gold-dark transition-transform sm:block duration-200 group-hover:translate-x-1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                >
                  <path d="M2 8c9-2 19-3 29-1" />
                  <path d="M25 2.5c2.4 1.6 4.4 2.9 6 4.6-2 1.4-4 2.8-5.6 4.6" />
                </svg>
                <span
                  aria-hidden
                  className="absolute right-9 -bottom-0.5 left-0 hidden h-px origin-left scale-x-0 sm:block bg-gold-dark transition-transform duration-200 group-hover:scale-x-100"
                />
              </Link>
            </div>

            <ul className="mt-10 hidden flex-wrap items-center gap-x-3 gap-y-2 text-[11px] font-medium tracking-[0.14em] text-muted uppercase sm:flex">
              {PROMISES.map((promise, i) => (
                <li key={promise} className="flex items-center gap-3">
                  {i > 0 ? (
                    <svg aria-hidden viewBox="0 0 12 12" className="h-2.5 w-2.5 text-blush-dark">
                      <path
                        d="M6 1v10M1.5 3.5l9 5M10.5 3.5l-9 5"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : null}
                  {promise}
                </li>
              ))}
            </ul>
          </motion.div>
        </Container>

        {/* torn-paper bottom edge into the next section */}
        <svg
          aria-hidden
          viewBox="0 0 1440 28"
          preserveAspectRatio="none"
          className="absolute inset-x-0 -bottom-px h-4 w-full text-[#fefbf5] sm:h-6"
        >
          <path
            fill="currentColor"
            d="M0 14 32 9l29 7 41-9 23 6 38-4 27 8 46-10 31 7 22-3 44 6 35-8 29 4 51-5 18 7 40-6 33 5 27-9 49 8 24-3 37 5 31-7 45 6 21-4 39 7 34-9 26 5 48-4 30 6 22-6 43 8 36-7 28 4 47-6 25 7 33-5 41 4 24-6 38 8 29-5 44 4 23-6 36 7 30-3V28H0Z"
          />
        </svg>
      </section>
    </MotionConfig>
  );
}

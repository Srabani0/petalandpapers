import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The Petal & Papers logo, in the form each place needs. All files are
 * generated from one master artwork by `npm run brand:assets`.
 *
 *  - "mark"     the gift-tag icon alone (tight spaces, badges, favicons)
 *  - "lockup"   icon + name side by side (header, sidebars)
 *  - "wordmark" the name alone
 *  - "full"     the stacked logo with "Made just for you" (footer, sign-in, About)
 *
 * Size it with a height class (e.g. `className="h-10"`); width follows.
 */
export const BRAND_ASSETS = {
  mark: { src: "/brand/logo-icon.png", width: 367, height: 367 },
  wordmark: { src: "/brand/logo-wordmark.png", width: 909, height: 207 },
  full: { src: "/brand/logo-full.png", width: 929, height: 648 },
} as const;

type Variant = "mark" | "lockup" | "wordmark" | "full";

export function BrandLogo({
  variant = "lockup",
  className,
  priority = false,
  alt = "Petal & Papers",
}: {
  variant?: Variant;
  /** Height (and any other) classes for the whole logo. */
  className?: string;
  /** Above-the-fold logos (the header) should load eagerly. */
  priority?: boolean;
  alt?: string;
}) {
  if (variant === "lockup") {
    const { mark, wordmark } = BRAND_ASSETS;
    return (
      <span className={cn("inline-flex h-10 shrink-0 items-center gap-1", className)} role="img" aria-label={alt}>
        {/* The mark's leaves rise above the tag, so it sits a touch taller than the name. */}
        <Image src={mark.src} alt="" width={mark.width} height={mark.height} priority={priority} className="h-full w-auto" />
        <Image src={wordmark.src} alt="" width={wordmark.width} height={wordmark.height} priority={priority} className="h-[62%] w-auto" />
      </span>
    );
  }
  const a = BRAND_ASSETS[variant];
  return <Image src={a.src} alt={alt} width={a.width} height={a.height} priority={priority} className={cn("h-10 w-auto", className)} />;
}

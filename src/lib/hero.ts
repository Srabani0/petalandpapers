import { prisma } from "@/lib/prisma";

const heroInclude = {
  images: { orderBy: { sortOrder: "asc" as const } },
};

export type HeroContentWithImages = NonNullable<Awaited<ReturnType<typeof getHeroContent>>>;

export const MAX_HERO_IMAGES = 4;

/**
 * Singleton row, auto-created on first access so the admin panel and homepage
 * always have one to read/edit.
 *
 * Always read the SAME row: `findFirst` without an order returns whichever row
 * the database feels like, and a few simultaneous first visits used to create
 * several rows — so the admin uploaded photos to one copy while the homepage
 * showed another. Every caller now picks the most recently saved row (the one
 * the admin actually works on — saving text or adding photos touches it), and
 * a racing create that loses removes its own extra row.
 */
const canonical = {
  orderBy: [{ updatedAt: "desc" as const }, { id: "asc" as const }],
  include: heroInclude,
};

export async function getHeroContent() {
  const existing = await prisma.heroContent.findFirst(canonical);
  if (existing) return existing;

  const created = await prisma.heroContent.create({ data: {}, include: heroInclude });
  const winner = await prisma.heroContent.findFirst(canonical);
  if (winner && winner.id !== created.id) {
    await prisma.heroContent.delete({ where: { id: created.id } }).catch(() => {});
    return winner;
  }
  return created;
}

export async function updateHeroContent(input: {
  eyebrowText: string;
  headingLine: string;
  headingScript: string;
  description: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
}) {
  const content = await getHeroContent();
  return prisma.heroContent.update({
    where: { id: content.id },
    data: input,
    include: heroInclude,
  });
}

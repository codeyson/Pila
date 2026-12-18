import type { Db } from "@/db/db";

/**
 * Slug rules (see CONTEXT.md): the Business's name in its links. Lowercase
 * letters, digits and single dashes, 3 to 40 characters, starting and ending
 * with a letter or digit.
 */
export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9](?:[a-z0-9]|-(?!-)){1,38}[a-z0-9]$/.test(slug);
}

/** "Juan's Barbershop & Spa" → "juans-barbershop-spa". May be too short to be valid. */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

/** True if a Business uses the Slug now or used it before (old Slugs stay reserved). */
export async function slugInUse(db: Db, slug: string, exceptBusinessId?: string): Promise<boolean> {
  const rows = await db.query(
    `select 1 from business where slug = $1 and id is distinct from $2::uuid
     union all
     select 1 from slug_alias where slug = $1 and business_id is distinct from $2::uuid`,
    [slug, exceptBusinessId ?? null],
  );
  return rows.length > 0;
}

/** A free Slug made from the business name, adding -2, -3… when taken. */
export async function suggestSlug(db: Db, name: string): Promise<string> {
  let base = slugify(name);
  if (base.length < 3) base = `${base || "shop"}-pila`.replace(/^-/, "");
  base = base.slice(0, 36).replace(/-+$/g, "");
  if (!(await slugInUse(db, base))) return base;
  for (let n = 2; ; n++) {
    const candidate = `${base}-${n}`;
    if (!(await slugInUse(db, candidate))) return candidate;
  }
}

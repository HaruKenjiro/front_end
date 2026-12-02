/**
 * Daftar tahun unik untuk dropdown filter, hanya dari tahun yang ada di data
 * (urut terbaru dulu). Tahun yang sedang dipilih tetap disertakan agar filter
 * yang aktif tidak "hilang" dari daftar.
 */
export function uniqueYears(values: unknown[], selected?: string | number | null): number[] {
  const set = new Set<number>();
  const add = (v: unknown) => {
    const year = Number(v);
    if (Number.isInteger(year) && year >= 1900 && year <= 2100) set.add(year);
  };
  values.forEach(add);
  if (selected !== undefined && selected !== null && selected !== "" && selected !== "semua") add(selected);
  return Array.from(set).sort((a, b) => b - a);
}

/** Bentuk opsi dropdown { label, value } dari daftar tahun. */
export const yearOptions = (years: number[]) => years.map((y) => ({ label: String(y), value: String(y) }));

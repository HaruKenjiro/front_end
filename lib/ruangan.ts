/**
 * Gabungkan nama ruangan dari beberapa sumber (menu Ruangan + ruangan yang dipakai
 * di data), tanpa duplikat (tidak membedakan huruf besar/kecil), urut abjad.
 * Nilai kosong dan "-" dibuang.
 */
export function mergeRoomNames(...lists: (string | null | undefined)[][]): string[] {
  const byKey = new Map<string, string>();
  for (const list of lists) {
    for (const raw of list) {
      const name = (raw ?? "").trim();
      if (!name || name === "-") continue;
      const key = name.toLowerCase();
      if (!byKey.has(key)) byKey.set(key, name);
    }
  }
  return Array.from(byKey.values()).sort((a, b) => a.localeCompare(b, "id"));
}

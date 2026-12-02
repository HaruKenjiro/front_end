/**
 * Ambil array data dari response API yang bentuknya bisa berbeda-beda:
 * `[...]`, `{ data: [...] }`, atau `{ data: { data: [...] } }` (paginasi Laravel).
 */
export function extractList<T>(res: unknown): T[] {
  if (Array.isArray(res)) return res as T[];

  const data = (res as { data?: unknown } | null | undefined)?.data;
  if (Array.isArray(data)) return data as T[];

  const nested = (data as { data?: unknown } | null | undefined)?.data;
  if (Array.isArray(nested)) return nested as T[];

  return [];
}

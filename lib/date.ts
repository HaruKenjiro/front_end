/**
 * Tanggal hari ini (zona waktu perangkat) dalam format YYYY-MM-DD.
 *
 * Jangan pakai `new Date().toISOString().slice(0, 10)`: itu tanggal UTC, sehingga
 * di WIB (UTC+7) antara pukul 00.00–07.00 hasilnya masih tanggal kemarin.
 */
export function todayLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

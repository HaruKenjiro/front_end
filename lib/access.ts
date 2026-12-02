import type { TabType, UserAccount } from "@/types/user";

/** Modul default bila user belum punya daftar modul_akses. */
const DEFAULT_ADMIN_TABS: TabType[] = [
  "perencanaan",
  "data-inventaris",
  "persediaan",
  "aset-tidak-terpakai",
  "surat-bast",
  "pegawai",
];

const DEFAULT_PETUGAS_TABS: TabType[] = [
  "data-inventaris",
  "persediaan",
  "perencanaan",
  "aset-tidak-terpakai",
];

/** Urutan tab yang dibuka pertama kali setelah login. */
const TAB_PRIORITY: TabType[] = [
  "data-inventaris",
  "persediaan",
  "perencanaan",
  "aset-tidak-terpakai",
  "surat-bast",
  "pegawai",
  "kelola-akun",
];

export const canAccessTab = (user: UserAccount | null | undefined, tab: TabType): boolean => {
  if (!user) return false;
  if (tab === "kelola-akun") return user.role === "Super Admin";
  if (user.role === "Super Admin") return true;

  if (Array.isArray(user.modulAkses) && user.modulAkses.length > 0) {
    return user.modulAkses.includes(tab);
  }

  const defaults = user.role === "Admin" ? DEFAULT_ADMIN_TABS : DEFAULT_PETUGAS_TABS;
  return defaults.includes(tab);
};

export const getFirstAllowedTab = (user: UserAccount | null | undefined): TabType =>
  TAB_PRIORITY.find((tab) => canAccessTab(user, tab)) ?? "data-inventaris";

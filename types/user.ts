export type UserRole = "Super Admin" | "Admin" | "Petugas";

export type TabType =
  | "data-inventaris"
  | "perencanaan"
  | "persediaan"
  | "aset-tidak-terpakai"
  | "surat-bast"
  | "pegawai"
  | "kelola-akun";

/** User yang dipakai di seluruh aplikasi (frontend). */
export interface UserAccount {
  id: string;
  nama: string;
  email: string;
  role: UserRole;
  modulAkses?: TabType[] | null;
}

/** Bentuk data user yang dikirim oleh backend (UserResource). */
export interface ApiUser {
  id_user: string;
  nama: string;
  email: string;
  role: UserRole;
  modul_akses: TabType[] | null;
  dibuat_pada?: string | null;
}

export const mapApiUser = (u: ApiUser): UserAccount => ({
  id: u.id_user,
  nama: u.nama,
  email: u.email,
  role: u.role,
  modulAkses: Array.isArray(u.modul_akses) ? u.modul_akses : null,
});

export const isAdminRole = (role?: UserRole | null): boolean =>
  role === "Admin" || role === "Super Admin";

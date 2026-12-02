"use client";

import { FormSelect } from "@/components/ui/Select";
import { mapApiUser, type TabType, type UserAccount, type UserRole } from "@/types/user";
import React, { useState, useEffect } from "react";
import { useSubmitGuard } from "@/lib/useSubmitGuard";
import { createUser, deleteUser, fetchUsers, getApiErrorMessage, updateUser } from "@/services/api";
import { Eye, EyeOff, Pencil, Trash2, AlertTriangle } from "lucide-react";

export const AVAILABLE_MODULES: {
  id: TabType;
  label: string;
  description: string;
}[] = [
  {
    id: "perencanaan",
    label: "Perencanaan",
    description: "Perencanaan pengadaan aset & approval",
  },
  {
    id: "data-inventaris",
    label: "Data Inventaris",
    description: "Katalog & kelola aset barang & kendaraan",
  },
  {
    id: "persediaan",
    label: "Persediaan",
    description: "Kartu stok & data barang persediaan",
  },
  {
    id: "aset-tidak-terpakai",
    label: "Aset Non-Aktif",
    description: "Daftar aset usang, rusak, atau dilelang",
  },
  {
    id: "surat-bast",
    label: "Berita Acara (BAST)",
    description: "Berita acara serah terima penggunaan aset",
  },
  {
    id: "pegawai",
    label: "Data Pegawai",
    description: "Daftar pegawai pemakai & pemegang aset",
  },
];

const ROLE_OPTIONS: { label: string; value: UserRole }[] = [
  { label: "Petugas", value: "Petugas" },
  { label: "Admin", value: "Admin" },
  { label: "Super Admin", value: "Super Admin" },
];


interface KelolaAkunViewProps {
  currentUser: UserAccount;
  /** Dipanggil saat akun yang sedang login ikut diubah (role / modul akses). */
  onUpdateCurrentUser?: (updatedUser: UserAccount) => void;
}

export default function KelolaAkunView({ currentUser, onUpdateCurrentUser }: KelolaAkunViewProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Accounts state
  const [userList, setUserList] = useState<UserAccount[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Form password visibility in modal
  const [showFormPassword, setShowFormPassword] = useState<boolean>(false);

  // Create Form State
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [role, setRole] = useState<UserRole>("Petugas");
  const [selectedModules, setSelectedModules] = useState<TabType[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  // Edit Form State
  const [editRole, setEditRole] = useState<UserRole>("Petugas");
  const [editPassword, setEditPassword] = useState<string>("");
  const [editSelectedModules, setEditSelectedModules] = useState<TabType[]>([]);
  const [editFormError, setEditFormError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadUsersFromApi = async () => {
    setIsLoading(true);
    try {
      const res = await fetchUsers(searchQuery);
      if (res.success && Array.isArray(res.data)) {
        setUserList(res.data.map(mapApiUser));
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal memuat daftar akun."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsersFromApi();
  }, [searchQuery]);

  const handleOpenCreateModal = () => {
    setEmail("");
    setPassword("");
    setRole("Petugas");
    setSelectedModules([]);
    setFormError(null);
    setShowFormPassword(false);
    setIsCreateModalOpen(true);
  };

  const handleOpenEditModal = (acc: UserAccount) => {
    setEditingUser(acc);
    setEditRole(acc.role);
    setEditPassword("");
    setEditFormError(null);
    setShowFormPassword(false);

    if (Array.isArray(acc.modulAkses)) {
      setEditSelectedModules(acc.modulAkses);
    } else if (acc.role === "Super Admin") {
      setEditSelectedModules(AVAILABLE_MODULES.map((m) => m.id));
    } else if (acc.role === "Admin") {
      setEditSelectedModules(AVAILABLE_MODULES.map((m) => m.id));
    } else {
      setEditSelectedModules([]);
    }
    setIsEditModalOpen(true);
  };

  const toggleModuleSelection = (
    moduleId: TabType,
    list: TabType[],
    setter: React.Dispatch<React.SetStateAction<TabType[]>>
  ) => {
    if (list.includes(moduleId)) {
      setter(list.filter((id) => id !== moduleId));
    } else {
      setter([...list, moduleId]);
    }
  };

  const applyPreset = (
    preset: "inventaris-persediaan" | "full" | "petugas-standard",
    setter: React.Dispatch<React.SetStateAction<TabType[]>>
  ) => {
    if (preset === "inventaris-persediaan") {
      setter(["data-inventaris", "persediaan"]);
    } else if (preset === "full") {
      setter(AVAILABLE_MODULES.map((m) => m.id));
    } else if (preset === "petugas-standard") {
      setter(["data-inventaris", "persediaan", "aset-tidak-terpakai", "perencanaan"]);
    }
  };

  // Cegah klik/submit ganda yang bisa membuat data dobel
  const guardSubmit = useSubmitGuard();

  const handleCreateAccount = guardSubmit(async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!email.trim() || !password.trim()) {
      setFormError("Semua bidang wajib diisi.");
      return;
    }

    if (!email.includes("@") || !email.includes(".")) {
      setFormError("Format alamat email tidak valid.");
      return;
    }

    if (password.length < 6) {
      setFormError("Kata sandi minimal 6 karakter.");
      return;
    }

    if (role !== "Super Admin" && selectedModules.length === 0) {
      setFormError("Pilih minimal 1 modul hak akses untuk pengguna ini.");
      return;
    }

    const autoNama = email.split("@")[0] || "User";
    const cleanEmail = email.trim().toLowerCase();
    const plainPassword = password;
    const finalModules = role === "Super Admin" ? null : selectedModules;

    try {
      const res = await createUser({
        nama: autoNama,
        email: cleanEmail,
        password: plainPassword,
        role: role,
        modul_akses: finalModules,
      });

      if (res.success) {
        showToast(`Akun baru (${cleanEmail}) sebagai ${role} berhasil dibuat!`);
        setIsCreateModalOpen(false);
        loadUsersFromApi();
        return;
      }
    } catch (err: unknown) {
      setFormError(getApiErrorMessage(err, "Gagal membuat akun di server."));
    }
  });

  const handleUpdateAccount = guardSubmit(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditFormError(null);

    if (editPassword && editPassword.length < 6) {
      setEditFormError("Kata sandi baru minimal 6 karakter jika ingin diubah.");
      return;
    }

    if (editRole !== "Super Admin" && editSelectedModules.length === 0) {
      setEditFormError("Pilih minimal 1 modul hak akses untuk pengguna ini.");
      return;
    }

    const finalModules = editRole === "Super Admin" ? null : editSelectedModules;

    try {
      const payload: {
        role: UserRole;
        modul_akses: string[] | null;
        password?: string;
      } = {
        role: editRole,
        modul_akses: finalModules,
      };

      if (editPassword.trim()) {
        payload.password = editPassword.trim();
      }

      const res = await updateUser(editingUser.id, payload);

      if (res.success) {
        onUpdateCurrentUser?.({ ...editingUser, role: editRole, modulAkses: finalModules });
        showToast(`Hak akses akun ${editingUser.email} berhasil diperbarui!`);
        setIsEditModalOpen(false);
        setEditingUser(null);
        loadUsersFromApi();
      }
    } catch (err: unknown) {
      setEditFormError(getApiErrorMessage(err, "Gagal memperbarui data akun."));
    }
  });

  const handleDelete = async (id: string) => {
    try {
      await deleteUser(id);
      showToast("Akun berhasil dihapus.");
      loadUsersFromApi();
    } catch (err: unknown) {
      // Aturan hapus (akun sendiri / akun utama) dicek di server
      showToast(getApiErrorMessage(err, "Gagal menghapus akun."));
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await handleDelete(deleteTarget.id);
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const filteredAccounts = userList.filter(
    (acc) =>
      acc.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      acc.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      acc.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRoleBadgeStyle = (userRole: UserRole) => {
    switch (userRole) {
      case "Super Admin":
        return "bg-white text-slate-900 border-slate-300 font-bold shadow-2xs";
      case "Admin":
        return "bg-white text-slate-800 border-slate-300 font-semibold shadow-2xs";
      default:
        return "bg-white text-slate-700 border-slate-200 font-medium";
    }
  };

  // IF NOT SUPER ADMIN -> STRICTLY BLOCK & DISPLAY WARNING
  if (currentUser.role !== "Super Admin") {
    return (
      <div className="min-h-[400px] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-300 rounded-lg p-6 text-center shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900">Akses Khusus Super Admin</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Menu <strong>Kelola Akun</strong> dan pengaturan hak akses pengguna hanya dapat diakses oleh{" "}
            <strong>Super Admin</strong>.
          </p>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded text-xs text-slate-600 font-medium">
            Status Akun Anda: <span className="font-bold text-slate-800">{currentUser.role}</span> (
            {currentUser.email})
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 relative">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[60] bg-slate-900/95 backdrop-blur-sm text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-semibold animate-in slide-in-from-bottom-5 border border-slate-800">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Kelola Akun & Hak Akses
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Atur role dan modul yang dapat diakses oleh setiap akun pengguna InvenFlow
          </p>
        </div>

        {/* Super Admin Action Button */}
        <button
          onClick={handleOpenCreateModal}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-semibold shadow-xs transition-colors cursor-pointer self-end sm:self-auto"
        >
          Tambah Akun Baru
        </button>
      </div>

      {/* TABLE CONTAINER */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
        {/* CARD TOOLBAR */}
        <div className="p-3.5 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari email, nama, atau role..."
              className="w-full px-3.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition"
            />
          </div>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="text-xs text-slate-600 hover:text-slate-900 font-medium transition cursor-pointer px-2 py-1 rounded hover:bg-slate-100 border border-slate-200"
            >
              Reset
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse whitespace-nowrap">
            <thead className="bg-[#f8fafc] border-b border-slate-200 text-xs font-bold text-slate-700 select-none">
              <tr>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center w-12">No</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">EMAIL / PENGGUNA</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">ROLE</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">
                  HAK AKSES MODUL / FITUR
                </th>
                <th className="py-3 px-3.5 text-center min-w-[170px]">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-slate-500 bg-white">
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs font-semibold text-slate-600">
                        Memuat data akun...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-slate-400 bg-white">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <span className="text-sm font-semibold text-slate-700">
                        Tidak ada akun ditemukan
                      </span>
                      <p className="text-xs text-slate-400 max-w-sm">
                        Belum ada data akun yang cocok dengan filter atau kata kunci pencarian.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc, index) => (
                <tr
                  key={acc.id}
                  className="hover:bg-slate-50/60 transition-colors border-b border-slate-200 text-center"
                >
                  {/* NO */}
                  <td className="py-3.5 px-3 border-r border-slate-200 whitespace-nowrap font-medium text-slate-600 text-xs text-center w-12 tabular-nums">
                    {index + 1}
                  </td>

                  {/* EMAIL */}
                  <td className="py-3.5 px-4 border-r border-slate-200 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <span className="font-semibold text-slate-900 text-[13px] tracking-normal">
                        {acc.email}
                      </span>
                      {acc.id === currentUser.id && (
                        <span className="text-[10px] bg-slate-100 text-blue-700 border border-blue-200 font-bold px-1.5 py-0.5 rounded mt-0.5">
                          Akun Anda
                        </span>
                      )}
                    </div>
                  </td>

                  {/* ROLE HAK AKSES */}
                  <td className="py-3.5 px-4 whitespace-nowrap border-r border-slate-200 text-center">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-md text-xs font-semibold border ${getRoleBadgeStyle(
                        acc.role
                      )}`}
                    >
                      {acc.role}
                    </span>
                  </td>

                  {/* HAK AKSES MODUL / FITUR */}
                  <td className="py-3.5 px-4 border-r border-slate-200 text-center">
                    <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-md mx-auto">
                      {acc.role === "Super Admin" ? (
                        <span className="px-2.5 py-0.5 bg-slate-100 text-slate-800 border border-slate-300 rounded-md text-[11px] font-semibold">
                          Akses Penuh Seluruh Sistem
                        </span>
                      ) : Array.isArray(acc.modulAkses) && acc.modulAkses.length > 0 ? (
                        acc.modulAkses.map((modId) => {
                          const modInfo = AVAILABLE_MODULES.find((m) => m.id === modId);
                          return (
                            <span
                              key={modId}
                              className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-50 text-slate-700 border border-slate-200"
                            >
                              {modInfo ? modInfo.label : modId}
                            </span>
                          );
                        })
                      ) : acc.role === "Admin" ? (
                        <span className="px-2.5 py-0.5 bg-slate-50 text-slate-700 border border-slate-200 rounded text-[11px] font-medium">
                          Semua Modul Operasional (Tanpa Kelola Akun)
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 bg-slate-50 text-slate-600 border border-slate-200 rounded text-[11px] font-medium">
                          Inventaris & Persediaan
                        </span>
                      )}
                    </div>
                  </td>

                  {/* AKSI */}
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <div className="flex items-center justify-center gap-2">
                      {/* EDIT HAK AKSES */}
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(acc)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50/80 hover:bg-blue-100 hover:text-blue-800 rounded-lg border border-blue-200 transition-all cursor-pointer shadow-2xs"
                        title="Ubah Role & Hak Akses"
                      >
                        <Pencil className="w-3.5 h-3.5 text-blue-600" />
                        <span>Edit</span>
                      </button>

                      {/* HAPUS AKUN */}
                      {acc.id !== currentUser.id && acc.email !== "admin@inventaris.com" ? (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(acc)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50/80 hover:bg-rose-100 hover:text-rose-800 rounded-lg border border-rose-200 transition-all cursor-pointer shadow-2xs"
                          title="Hapus Akun Pengguna"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                          <span>Hapus</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-400 bg-slate-100/70 rounded-lg border border-slate-200/80 cursor-not-allowed select-none opacity-60"
                          title={
                            acc.id === currentUser.id
                              ? "Akun Anda sendiri tidak dapat dihapus"
                              : "Akun Super Admin utama tidak dapat dihapus"
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5 text-slate-400" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>

        {/* FOOTER */}
        <div className="p-3.5 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            Menampilkan <span className="font-semibold text-slate-800">{filteredAccounts.length}</span> akun pengguna
          </div>
          <div className="text-[11px] text-slate-400">
            Hanya Super Admin yang dapat mengubah konfigurasi ini.
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: TAMBAH AKUN BARU                                                 */}
      {/* ========================================================================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-lg border border-slate-300 shadow-xl w-full max-w-lg overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  Tambah Akun Pengguna Baru
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Konfigurasikan role dan modul yang diizinkan untuk akun ini
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-base font-bold px-2 py-1 rounded hover:bg-slate-200 cursor-pointer"
                title="Tutup"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded text-rose-700 text-xs font-semibold">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* EMAIL */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 text-xs">
                    Alamat Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@inventaris.com"
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs text-slate-800 focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-none bg-white"
                  />
                </div>

                {/* PASSWORD */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 text-xs">
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <input
                      type={showFormPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full pl-3 pr-9 py-2 border border-slate-300 rounded text-xs text-slate-800 focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-none bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowFormPassword(!showFormPassword)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                      title={showFormPassword ? "Sembunyikan Kata Sandi" : "Tampilkan Kata Sandi"}
                    >
                      {showFormPassword ? (
                        <EyeOff className="w-4 h-4 text-blue-600" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* ROLE SELECTION */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1 text-xs">
                  Role Akun
                </label>
                <FormSelect
                  value={role}
                  onChange={(newRole) => setRole(newRole)}
                  options={ROLE_OPTIONS}
                />
              </div>

              {/* MODUL HAK AKSES SECTION */}
              {role !== "Super Admin" ? (
                <div className="pt-3 border-t border-slate-200 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                    <div>
                      <label className="font-semibold text-slate-800 text-xs block">
                        Pilihan Hak Akses Modul / Menu
                      </label>
                      <p className="text-[11px] text-slate-500">
                        Pilih menu yang diizinkan untuk diakses oleh akun ini
                      </p>
                    </div>

                    {/* PRESET SHORTCUTS */}
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => applyPreset("full", setSelectedModules)}
                        className="px-2 py-0.5 bg-white hover:bg-slate-100 text-slate-700 font-medium rounded border border-slate-300 transition cursor-pointer"
                      >
                        Pilih Semua
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedModules([])}
                        className="px-2 py-0.5 bg-white hover:bg-slate-100 text-slate-500 font-medium rounded border border-slate-200 transition cursor-pointer"
                      >
                        Hapus Semua
                      </button>
                    </div>
                  </div>

                  {/* CLEAN CHECKBOX GRID */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 bg-slate-50 border border-slate-200 rounded">
                    {AVAILABLE_MODULES.map((mod) => {
                      const isChecked = selectedModules.includes(mod.id);
                      return (
                        <label
                          key={mod.id}
                          className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none py-1 hover:text-slate-900"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() =>
                              toggleModuleSelection(mod.id, selectedModules, setSelectedModules)
                            }
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />
                          <span className={isChecked ? "font-semibold text-slate-900" : "font-normal text-slate-700"}>
                            {mod.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded text-slate-700 text-xs">
                  Role <strong>Super Admin</strong> secara otomatis memiliki hak akses ke seluruh modul dan menu Kelola Akun.
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded hover:bg-slate-100 font-semibold cursor-pointer text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold text-xs shadow-xs cursor-pointer"
                >
                  Simpan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EDIT ROLE & HAK AKSES                                            */}
      {/* ========================================================================= */}
      {isEditModalOpen && editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-lg border border-slate-300 shadow-xl w-full max-w-lg overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  Ubah Role & Hak Akses Akun
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{editingUser.email}</p>
              </div>
              <button
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingUser(null);
                }}
                className="text-slate-400 hover:text-slate-700 text-base font-bold px-2 py-1 rounded hover:bg-slate-200 cursor-pointer"
                title="Tutup"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateAccount} className="p-6 space-y-4 text-xs">
              {editFormError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded text-rose-700 text-xs font-semibold">
                  {editFormError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* ROLE */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 text-xs">
                    Role Akun
                  </label>
                  <FormSelect
                    value={editRole}
                    onChange={(newRole) => setEditRole(newRole)}
                    options={ROLE_OPTIONS}
                  />
                </div>

                {/* OPTIONAL PASSWORD CHANGE */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 text-xs">
                    Ganti Kata Sandi (Opsional)
                  </label>
                  <div className="relative">
                    <input
                      type={showFormPassword ? "text" : "password"}
                      value={editPassword}
                      onChange={(e) => setEditPassword(e.target.value)}
                      placeholder="Kosongkan jika tidak diubah"
                      className="w-full pl-3 pr-9 py-2 border border-slate-300 rounded text-xs text-slate-800 focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:outline-none bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowFormPassword(!showFormPassword)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                      title={showFormPassword ? "Sembunyikan Kata Sandi" : "Tampilkan Kata Sandi"}
                    >
                      {showFormPassword ? (
                        <EyeOff className="w-4 h-4 text-blue-600" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* MODUL HAK AKSES SECTION */}
              {editRole !== "Super Admin" ? (
                <div className="pt-3 border-t border-slate-200 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                    <div>
                      <label className="font-semibold text-slate-800 text-xs block">
                        Atur Hak Akses Modul / Menu
                      </label>
                      <p className="text-[11px] text-slate-500">
                        Tentukan menu mana saja yang tampil di sidebar pengguna ini
                      </p>
                    </div>

                    {/* PRESET SHORTCUTS */}
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => applyPreset("full", setEditSelectedModules)}
                        className="px-2 py-0.5 bg-white hover:bg-slate-100 text-slate-700 font-medium rounded border border-slate-300 transition cursor-pointer"
                      >
                        Pilih Semua
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditSelectedModules([])}
                        className="px-2 py-0.5 bg-white hover:bg-slate-100 text-slate-500 font-medium rounded border border-slate-200 transition cursor-pointer"
                      >
                        Hapus Semua
                      </button>
                    </div>
                  </div>

                  {/* CLEAN CHECKBOX GRID */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 bg-slate-50 border border-slate-200 rounded">
                    {AVAILABLE_MODULES.map((mod) => {
                      const isChecked = editSelectedModules.includes(mod.id);
                      return (
                        <label
                          key={mod.id}
                          className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none py-1 hover:text-slate-900"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() =>
                              toggleModuleSelection(
                                mod.id,
                                editSelectedModules,
                                setEditSelectedModules
                              )
                            }
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />
                          <span className={isChecked ? "font-semibold text-slate-900" : "font-normal text-slate-700"}>
                            {mod.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded text-slate-700 text-xs">
                  Role <strong>Super Admin</strong> secara otomatis memiliki hak akses ke seluruh modul dan menu Kelola Akun.
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingUser(null);
                  }}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded hover:bg-slate-100 font-semibold cursor-pointer text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold text-xs shadow-xs cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: KONFIRMASI HAPUS AKUN                                            */}
      {/* ========================================================================= */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-300 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900">
                Hapus Akun Pengguna?
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Apakah Anda yakin ingin menghapus akun{" "}
                <strong className="text-slate-800 font-semibold">{deleteTarget.email}</strong>{" "}
                (Role: <span className="font-semibold text-slate-700">{deleteTarget.role}</span>)? Pengguna ini tidak akan dapat login atau mengakses sistem lagi.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Ya, Hapus Akun</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

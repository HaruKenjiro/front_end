"use client";

import { extractList } from "@/lib/apiData";
import { mergeRoomNames } from "@/lib/ruangan";
import { ComboboxInput, FilterSelect } from "@/components/ui/Select";
import { todayLocal } from "@/lib/date";
import type { UserAccount } from "@/types/user";
import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  Plus,
  Search,
  RotateCcw,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Save,
  FileSpreadsheet,
} from "lucide-react";
import {
  PegawaiItem,
  fetchPegawai,
  createPegawai,
  updatePegawai,
  deletePegawai,
  fetchRuangan,
  getApiErrorMessage,
} from "@/services/api";
import { exportToExcel } from "@/services/excelExportHelper";

interface PegawaiViewProps {
  currentUser: UserAccount;
}


const PRESET_JABATAN = [
  "Kepala Dinas",
  "Sekretaris Dinas",
  "Kasubag Keuangan & Aset",
  "Kasubag TU Umum",
  "Kasubag Kepegawaian",
  "Pranata Komputer / IT",
  "Staf Tata Usaha Umum",
  "Staf Keuangan",
  "Staf Kepegawaian",
  "Staf Perencanaan",
  "Pengadministrasi Umum",
  "Tenaga Teknis / Lapangan",
];

export default function PegawaiView({ currentUser }: PegawaiViewProps) {
  const isAdmin = currentUser.role === "Admin" || currentUser.role === "Super Admin";
  const [pegawaiList, setPegawaiList] = useState<PegawaiItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterRuangan, setFilterRuangan] = useState("semua");
  // Daftar ruangan dari menu Ruangan (untuk filter & isian form)
  const [ruanganNames, setRuanganNames] = useState<string[]>([]);

  // Modal State - Add/Edit
  const [showModal, setShowModal] = useState(false);
  const [editingPegawai, setEditingPegawai] = useState<PegawaiItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form Fields
  const [formData, setFormData] = useState<{
    kode_pegawai: string;
    nama_pegawai: string;
    nip: string;
    nik: string;
    jabatan: string;
    ruangan: string;
    pangkat: string;
    no_hp: string;
    ket: string;
  }>({
    kode_pegawai: "",
    nama_pegawai: "",
    nip: "",
    nik: "",
    jabatan: "",
    ruangan: "",
    pangkat: "",
    no_hp: "",
    ket: "",
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});

  // Delete confirmation modal
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; item: PegawaiItem | null }>({
    open: false,
    item: null,
  });

  // Toast
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };


  const loadData = useCallback(async () => {
    setIsLoading(true);
    fetchRuangan()
      .then((res) => setRuanganNames(extractList<{ nama_ruangan: string }>(res).map((r) => r.nama_ruangan)))
      .catch(() => undefined);
    try {
      const res = await fetchPegawai({
        search,
        ruangan: filterRuangan !== "semua" ? filterRuangan : undefined,
        per_page: "all",
      });
      const items = res?.data ?? (Array.isArray(res) ? res : []);
      setPegawaiList(items);
    } catch {
      setPegawaiList([]);
      showToast("Gagal memuat data pegawai dari server.", "error");
    } finally {
      setIsLoading(false);
    }
  }, [search, filterRuangan]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenAdd = () => {
    setEditingPegawai(null);
    setFormData({
      kode_pegawai: "",
      nama_pegawai: "",
      nip: "",
      nik: "",
      jabatan: "",
      ruangan: "",
      pangkat: "",
      no_hp: "",
      ket: "",
    });
    setFieldErrors({});
    setShowModal(true);
  };

  const handleOpenEdit = (item: PegawaiItem) => {
    setEditingPegawai(item);
    setFormData({
      kode_pegawai: item.kode_pegawai || "",
      nama_pegawai: item.nama_pegawai || "",
      nip: item.nip || "",
      nik: item.nik || "",
      jabatan: item.jabatan || "",
      ruangan: item.ruangan || "",
      pangkat: item.pangkat || "",
      no_hp: item.no_hp || "",
      ket: item.ket || "",
    });
    setFieldErrors({});
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, boolean> = {};
    if (!formData.nama_pegawai.trim()) errors.nama_pegawai = true;

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      showToast("Mohon lengkapi kolom nama pegawai yang wajib diisi.", "error");
      return;
    }

    setIsSaving(true);
    try {
      if (editingPegawai) {
        await updatePegawai(editingPegawai.kode_pegawai, formData);
        showToast(`Data pegawai "${formData.nama_pegawai}" berhasil diperbarui.`);
      } else {
        await createPegawai(formData);
        showToast(`Pegawai baru "${formData.nama_pegawai}" berhasil ditambahkan.`);
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal menyimpan data pegawai"), "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.item) return;
    try {
      await deletePegawai(deleteModal.item.kode_pegawai);
      showToast(`Data pegawai "${deleteModal.item.nama_pegawai}" berhasil dihapus.`);
      setDeleteModal({ open: false, item: null });
      loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal menghapus pegawai"), "error");
    }
  };

  // --- EXPORT EXCEL ---
  const handleExportExcel = () => {
    if (pegawaiList.length === 0) {
      showToast("Tidak ada data pegawai untuk diekspor.", "error");
      return;
    }

    const headers = [
      "NO",
      "KODE PEGAWAI",
      "NAMA PEGAWAI",
      "JABATAN",
      "NIP",
      "NIK",
      "PANGKAT / GOLONGAN",
      "RUANGAN / UNIT",
      "KONTAK (NO. HP)",
      "KETERANGAN",
    ];

    const rows: (string | number | null | undefined)[][] = pegawaiList.map((pgw, idx) => [
      idx + 1,
      pgw.kode_pegawai,
      pgw.nama_pegawai,
      pgw.jabatan || "-",
      pgw.nip || "-",
      pgw.nik || "-",
      pgw.pangkat || "-",
      pgw.ruangan || "-",
      pgw.no_hp || "-",
      pgw.ket || "-",
    ]);

    const dateStr = todayLocal();
    exportToExcel({
      filename: `Data_Pegawai_${dateStr}`,
      sheetName: "Data Pegawai",
      headers,
      rows,
    });

    showToast(`Berhasil mengunduh ${pegawaiList.length} data pegawai ke Excel (.xlsx)!`);
  };



  const uniqueRuangan = Array.from(
    new Set(pegawaiList.map((p) => p.ruangan).filter(Boolean))
  );

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center bg-white rounded-2xl border border-slate-200">
        <AlertCircle className="w-12 h-12 text-amber-500 mb-3" />
        <h3 className="text-lg font-bold text-slate-800">Akses Dibatasi</h3>
        <p className="text-sm text-slate-500 max-w-md mt-1">
          Halaman Data Pegawai hanya dapat diakses oleh Administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 min-h-full">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[9999] px-4 py-3 rounded-xl shadow-lg text-sm font-semibold flex items-center gap-2 transition-all ${
            toast.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-500" />
          )}
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100 shadow-2xs">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Data Pegawai &amp; Pemakai Aset
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                {pegawaiList.length} Pegawai
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Kelola daftar pemegang / pemakai aset barang &amp; armada kendaraan dinas
            </p>
          </div>
        </div>
        {isAdmin && (
          <div className="flex items-center gap-2 flex-wrap self-end sm:self-auto">
            {/* Export Excel */}
            <button
              onClick={handleExportExcel}
              disabled={pegawaiList.length === 0}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              title="Ekspor data pegawai ke Excel (.xlsx)"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Ekspor Excel</span>
            </button>



            {/* Tambah Pegawai */}
            <button
              onClick={handleOpenAdd}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Pegawai</span>
            </button>
          </div>
        )}
      </div>

      {/* FILTER & TABLE CONTAINER */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
        {/* FILTER TOOLBAR */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/50">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama pegawai, NIP, NIK, jabatan, atau ruangan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition shadow-2xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <FilterSelect
              value={filterRuangan}
              onChange={(val) => setFilterRuangan(val)}
              defaultLabel="Semua Ruangan / Unit"
              options={mergeRoomNames(ruanganNames, [filterRuangan === "semua" ? "" : filterRuangan]).map((r) => ({ label: r, value: r }))}
              searchable
              searchPlaceholder="Cari ruangan..."
            />
            <button
              onClick={() => {
                setSearch("");
                setFilterRuangan("semua");
              }}
              className="p-2 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition shadow-2xs cursor-pointer flex items-center justify-center"
              title="Reset Filter"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse whitespace-nowrap bg-white">
            <thead className="bg-[#f8fafc] border-b border-slate-200 text-xs font-bold text-slate-700 select-none">
              <tr>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center w-10">NO</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">KODE PEGAWAI</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-left">NAMA PEGAWAI</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-left">JABATAN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NIP</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-left">RUANGAN / UNIT</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">KONTAK</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-left">KETERANGAN</th>
                {isAdmin && <th className="py-3 px-3.5 text-center">AKSI</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} className="py-16 text-center text-slate-500 bg-white">
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs font-semibold text-slate-600">
                        Memuat data pegawai...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : pegawaiList.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} className="text-center py-20">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-200">
                        <Users className="w-8 h-8 text-slate-400" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-700 mb-1">
                          {search || filterRuangan !== "semua"
                            ? "Tidak ada data pegawai yang sesuai"
                            : "Belum ada data pegawai"}
                        </div>
                        <div className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                          {isAdmin
                            ? "Klik \"Tambah Pegawai\" untuk menambahkan data pegawai."
                            : "Belum ada data pegawai yang terdaftar."}
                        </div>
                        {(search || filterRuangan !== "semua") && (
                          <button
                            onClick={() => {
                              setSearch("");
                              setFilterRuangan("semua");
                            }}
                            className="mt-3 px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-semibold transition"
                          >
                            Reset Filter
                          </button>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                pegawaiList.map((pgw, index) => (
                  <tr
                    key={pgw.kode_pegawai}
                    className="hover:bg-blue-50/40 transition-colors border-b border-slate-200 bg-white"
                  >
                    {/* NO */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-600 text-xs text-center w-10 tabular-nums">
                      {index + 1}
                    </td>

                    {/* KODE PEGAWAI */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-800 text-xs text-center tabular-nums">
                      {pgw.kode_pegawai}
                    </td>

                    {/* NAMA PEGAWAI */}
                    <td className="py-3 px-3.5 border-r border-slate-200 text-left text-xs whitespace-nowrap">
                      <div className="font-bold text-slate-900">{pgw.nama_pegawai}</div>
                      {pgw.pangkat && (
                        <div className="text-[10px] text-slate-400 font-medium mt-0.5">{pgw.pangkat}</div>
                      )}
                    </td>

                    {/* JABATAN */}
                    <td className="py-3 px-3.5 border-r border-slate-200 text-left text-xs whitespace-nowrap">
                      <div className="font-medium text-slate-800">{pgw.jabatan || "-"}</div>
                    </td>

                    {/* NIP */}
                    <td className="py-3 px-3.5 border-r border-slate-200 text-center text-xs whitespace-nowrap text-slate-700 tabular-nums">
                      <div>{pgw.nip || "-"}</div>
                      {pgw.nik && (
                        <div className="text-[10px] text-slate-400 mt-0.5">NIK: {pgw.nik}</div>
                      )}
                    </td>

                    {/* RUANGAN / UNIT */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-left text-xs text-slate-800 font-medium">
                      {pgw.ruangan || "-"}
                    </td>

                    {/* KONTAK */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-center text-xs text-slate-800 tabular-nums">
                      {pgw.no_hp || "-"}
                    </td>

                    {/* KETERANGAN */}
                    <td className="py-3 px-3.5 border-r border-slate-200 text-left text-xs text-slate-600 max-w-[200px] truncate">
                      {pgw.ket || "-"}
                    </td>

                    {/* AKSI */}
                    {isAdmin && (
                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleOpenEdit(pgw)}
                            title="Edit Pegawai"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteModal({ open: true, item: pgw })}
                            title="Hapus Pegawai"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* FOOTER */}
        {pegawaiList.length > 0 && (
          <div className="p-4 border-t border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div>
              Menampilkan <span className="font-semibold text-slate-800">{pegawaiList.length}</span> data pegawai / pemakai
            </div>
            <div className="flex items-center gap-4">
              <span>
                Ruangan: <span className="font-semibold text-slate-700">{uniqueRuangan.length}</span> unit
              </span>
              <span>
                PNS: <span className="font-semibold text-slate-700">
                  {pegawaiList.filter((p) => p.nip && p.nip.trim() !== "" && p.nip !== "-").length}
                </span> orang
              </span>
            </div>
          </div>
        )}
      </div>

      {/* ============================================
          MODAL: ADD / EDIT PEGAWAI
          ============================================ */}
      {showModal && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[500] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModal(false);
          }}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]"
            style={{ animation: "modalPop 0.2s cubic-bezier(0.34,1.56,0.64,1)" }}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-indigo-50 to-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">
                    {editingPegawai ? "Edit Data Pegawai / Pemakai" : "Tambah Pegawai / Pemakai Baru"}
                  </h3>
                  <p className="text-[11px] text-slate-400 font-medium">
                    Sinkronisasi data pemegang dengan inventaris barang &amp; surat BAST
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg hover:bg-slate-200/60 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1 uppercase tracking-wider">
                    Kode Pegawai
                  </label>
                  <input
                    type="text"
                    value={formData.kode_pegawai}
                    onChange={(e) => setFormData({ ...formData, kode_pegawai: e.target.value })}
                    placeholder="Otomatis (PGW-xxx)"
                    disabled={!!editingPegawai}
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1 uppercase tracking-wider">
                    No. Handphone / Kontak
                  </label>
                  <input
                    type="text"
                    value={formData.no_hp}
                    onChange={(e) => setFormData({ ...formData, no_hp: e.target.value })}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1 uppercase tracking-wider">
                  Nama Lengkap &amp; Gelar <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.nama_pegawai}
                  onChange={(e) => {
                    setFormData({ ...formData, nama_pegawai: e.target.value });
                    if (fieldErrors.nama_pegawai) {
                      setFieldErrors({ ...fieldErrors, nama_pegawai: false });
                    }
                  }}
                  placeholder="Contoh: IRFAN SAYUTI S.Sos., M.Si"
                  className={`w-full px-3.5 py-2 text-xs border rounded-xl bg-slate-50 focus:outline-none focus:ring-2 ${
                    fieldErrors.nama_pegawai
                      ? "border-red-400 ring-2 ring-red-300"
                      : "border-slate-200 focus:ring-indigo-300"
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1 uppercase tracking-wider">
                    NIP (Nomor Induk Pegawai)
                  </label>
                  <input
                    type="text"
                    value={formData.nip}
                    onChange={(e) => setFormData({ ...formData, nip: e.target.value })}
                    placeholder="197203051998111001"
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1 uppercase tracking-wider">
                    NIK / KTP
                  </label>
                  <input
                    type="text"
                    value={formData.nik}
                    onChange={(e) => setFormData({ ...formData, nik: e.target.value })}
                    placeholder="6371xxxxxxxxxxxx"
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1 uppercase tracking-wider">
                    Jabatan
                  </label>
                  <input
                    type="text"
                    list="jabatan-suggestions"
                    value={formData.jabatan}
                    onChange={(e) => setFormData({ ...formData, jabatan: e.target.value })}
                    placeholder="Pilih atau ketik jabatan..."
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                  <datalist id="jabatan-suggestions">
                    {PRESET_JABATAN.map((j) => (
                      <option key={j} value={j} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1 uppercase tracking-wider">
                    Pangkat / Golongan
                  </label>
                  <input
                    type="text"
                    value={formData.pangkat}
                    onChange={(e) => setFormData({ ...formData, pangkat: e.target.value })}
                    placeholder="Contoh: Pembina (IV/a)"
                    className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1 uppercase tracking-wider">
                  Ruangan / Unit Kerja
                </label>
                <ComboboxInput
                  value={formData.ruangan}
                  onChange={(val) => setFormData({ ...formData, ruangan: val })}
                  options={ruanganNames}
                  placeholder="Pilih atau ketik ruangan..."
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1 uppercase tracking-wider">
                  Catatan / Keterangan Tambahan
                </label>
                <textarea
                  value={formData.ket}
                  onChange={(e) => setFormData({ ...formData, ket: e.target.value })}
                  rows={2}
                  placeholder="Keterangan tugas, status jabatan, dll."
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300 resize-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSaving ? "Menyimpan..." : "Simpan Data"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================
          MODAL: DELETE CONFIRMATION
          ============================================ */}
      {deleteModal.open && deleteModal.item && (
        <div
          className="fixed inset-0 z-[600] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteModal({ open: false, item: null });
          }}
        >
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
          <div
            className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200"
            style={{ animation: "modalPop 0.2s cubic-bezier(0.34,1.56,0.64,1)" }}
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-red-100 text-red-600">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-black text-slate-900 text-sm mb-1">
                  Hapus Data Pegawai?
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Apakah Anda yakin ingin menghapus data pegawai{" "}
                  <strong>{deleteModal.item.nama_pegawai}</strong> ({deleteModal.item.kode_pegawai})?
                  Tindakan ini tidak dapat dibatalkan.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => setDeleteModal({ open: false, item: null })}
                className="px-4 py-2 text-xs font-bold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}




      <style jsx>{`
        @keyframes modalPop {
          from {
            transform: scale(0.92);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}

"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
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
  AlertTriangle,
  FileSpreadsheet,
  Upload,
  Download,
  Eye,
} from "lucide-react";
import * as XLSX from "xlsx";
import {
  PegawaiItem,
  fetchPegawai,
  createPegawai,
  updatePegawai,
  deletePegawai,
} from "@/services/api";
import { exportToExcel } from "@/services/excelExportHelper";
import { UserAccount } from "./LoginView";

interface PegawaiViewProps {
  currentUser: UserAccount;
}

const PRESET_RUANGAN = [
  "Ruang Kepala Dinas",
  "Ruang Sekretaris",
  "Ruang Staf Kepala Dinas",
  "Ruang Kasubag Keuangan & Staf",
  "Ruang Kasubag TU Umum",
  "Ruang Staf TU Umum",
  "Ruang TU. Kepegawaian",
  "Ruang Perencanaan dan Program",
  "Ruang Server",
  "Ruang Tunggu Tamu",
  "Ruang Darma Wanita",
  "Koprasi Disnakertran",
  "Lobi",
];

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

  // --- IMPORT EXCEL STATE ---
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFileName, setImportFileName] = useState("");
  const [importParsing, setImportParsing] = useState(false);
  const [importSubmitting, setImportSubmitting] = useState(false);
  const [importPreviewData, setImportPreviewData] = useState<Partial<PegawaiItem>[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const importFileRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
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
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Gagal menyimpan data pegawai";
      showToast(msg, "error");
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
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Gagal menghapus pegawai";
      showToast(msg, "error");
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

    const dateStr = new Date().toISOString().split("T")[0];
    exportToExcel({
      filename: `Data_Pegawai_${dateStr}`,
      sheetName: "Data Pegawai",
      headers,
      rows,
    });

    showToast(`Berhasil mengunduh ${pegawaiList.length} data pegawai ke Excel (.xlsx)!`);
  };

  // --- DOWNLOAD TEMPLATE ---
  const handleDownloadTemplate = () => {
    const templateRows: (string | number)[][] = [
      ["PGW-001", "NAMA LENGKAP S.Pd", "Kepala Dinas", "197203051998111001", "6371021208750002", "Pembina Utama Muda (IV/c)", "Ruang Kepala Dinas", "0812500112", ""],
      ["PGW-002", "Contoh Pegawai S.Kom", "Pranata Komputer / IT", "198809202011011005", "6371042009880004", "Penata Muda Tingkat I (III/b)", "Ruang Perencanaan dan Program", "0852490011", "Staf IT"],
    ];

    exportToExcel({
      filename: "Template_Import_Data_Pegawai",
      sheetName: "Template Pegawai",
      headers: [
        "KODE PEGAWAI",
        "NAMA PEGAWAI",
        "JABATAN",
        "NIP",
        "NIK",
        "PANGKAT / GOLONGAN",
        "RUANGAN / UNIT",
        "KONTAK (NO. HP)",
        "KETERANGAN",
      ],
      rows: templateRows,
    });

    showToast("Template Excel berhasil diunduh!");
  };

  // --- IMPORT EXCEL: parse file ---
  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "xlsx" && ext !== "xls" && ext !== "csv") {
      showToast("Format file tidak didukung. Gunakan file .xlsx, .xls, atau .csv", "error");
      return;
    }

    setImportFileName(file.name);
    setImportParsing(true);
    setImportErrors([]);
    setImportPreviewData([]);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];

        const allRows: any[][] = XLSX.utils.sheet_to_json(sheet, {
          header: 1,
          defval: "",
        });

        if (!allRows || allRows.length === 0) {
          setImportErrors(["File Excel kosong atau tidak ada data."]);
          setImportParsing(false);
          return;
        }

        // Find header row
        let headerRowIdx = -1;
        const colMap: Record<string, number> = {
          kode_pegawai: -1,
          nama_pegawai: -1,
          jabatan: -1,
          nip: -1,
          nik: -1,
          pangkat: -1,
          ruangan: -1,
          no_hp: -1,
          ket: -1,
        };

        for (let r = 0; r < Math.min(allRows.length, 10); r++) {
          const row = allRows[r];
          const cols = row.map((c: any) => String(c ?? "").trim().toLowerCase());
          const hasNama = cols.some((c: string) => c.includes("nama"));
          if (hasNama) {
            headerRowIdx = r;
            cols.forEach((c: string, idx: number) => {
              if (c.includes("kode") && c.includes("pegawai")) colMap.kode_pegawai = idx;
              else if (c.includes("kode")) colMap.kode_pegawai = idx;
              else if (c.includes("nama")) colMap.nama_pegawai = idx;
              else if (c.includes("jabatan")) colMap.jabatan = idx;
              else if (c === "nip" || (c.includes("nip") && !c.includes("nik"))) colMap.nip = idx;
              else if (c.includes("nik") || c.includes("ktp")) colMap.nik = idx;
              else if (c.includes("pangkat") || c.includes("golongan")) colMap.pangkat = idx;
              else if (c.includes("ruangan") || c.includes("unit") || c.includes("divisi")) colMap.ruangan = idx;
              else if (c.includes("kontak") || c.includes("no. hp") || c.includes("no_hp") || (c.includes("hp") && !c.includes("no")) || c.includes("telp") || c.includes("telepon")) colMap.no_hp = idx;
              else if (c.includes("ket") || c.includes("catatan") || c.includes("keterangan")) colMap.ket = idx;
            });
            // Also map "kontak (no. hp)" style columns
            cols.forEach((c: string, idx: number) => {
              if ((c.includes("kontak") || c.includes("no. hp") || c.includes("no_hp") || c.includes("hp")) && colMap.no_hp === -1) colMap.no_hp = idx;
            });
            break;
          }
        }

        if (headerRowIdx === -1 || colMap.nama_pegawai === -1) {
          setImportErrors(["Tidak dapat mendeteksi kolom 'Nama Pegawai'. Pastikan file menggunakan template yang sesuai."]);
          setImportParsing(false);
          return;
        }

        const errors: string[] = [];
        const parsed: Partial<PegawaiItem>[] = [];

        for (let r = headerRowIdx + 1; r < allRows.length; r++) {
          const row = allRows[r];
          // Skip empty rows
          const nonBlank = row.filter((c: any) => c !== "" && c !== null && c !== undefined);
          if (nonBlank.length === 0) continue;

          const nama = colMap.nama_pegawai !== -1 ? String(row[colMap.nama_pegawai] ?? "").trim() : "";
          if (!nama || nama.toLowerCase() === "nama pegawai") continue;

          const item: Partial<PegawaiItem> = {
            kode_pegawai: colMap.kode_pegawai !== -1 ? String(row[colMap.kode_pegawai] ?? "").trim() : "",
            nama_pegawai: nama,
            jabatan: colMap.jabatan !== -1 ? String(row[colMap.jabatan] ?? "").trim() : "",
            nip: colMap.nip !== -1 ? String(row[colMap.nip] ?? "").trim() : "",
            nik: colMap.nik !== -1 ? String(row[colMap.nik] ?? "").trim() : "",
            pangkat: colMap.pangkat !== -1 ? String(row[colMap.pangkat] ?? "").trim() : "",
            ruangan: colMap.ruangan !== -1 ? String(row[colMap.ruangan] ?? "").trim() : "",
            no_hp: colMap.no_hp !== -1 ? String(row[colMap.no_hp] ?? "").trim() : "",
            ket: colMap.ket !== -1 ? String(row[colMap.ket] ?? "").trim() : "",
          };

          if (!item.nama_pegawai) {
            errors.push(`Baris ${r + 1}: Nama Pegawai kosong.`);
          }

          parsed.push(item);
        }

        setImportPreviewData(parsed);
        setImportErrors(errors);
      } catch (err) {
        setImportErrors(["Gagal membaca file Excel. Pastikan file tidak rusak dan formatnya benar."]);
      } finally {
        setImportParsing(false);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  // --- IMPORT EXCEL: submit ---
  const handleImportSubmit = async () => {
    const validRows = importPreviewData.filter((r) => r.nama_pegawai?.trim());
    if (validRows.length === 0) {
      showToast("Tidak ada data valid untuk diimpor.", "error");
      return;
    }

    setImportSubmitting(true);
    let successCount = 0;
    let failCount = 0;

    for (const row of validRows) {
      try {
        await createPegawai(row);
        successCount++;
      } catch {
        failCount++;
      }
    }

    setImportSubmitting(false);

    if (successCount > 0) {
      showToast(
        `${successCount} data pegawai berhasil diimpor${failCount > 0 ? `, ${failCount} gagal` : ""}!`
      );
    } else {
      showToast("Semua data gagal diimpor. Periksa kembali data Anda.", "error");
    }

    setIsImportModalOpen(false);
    setImportPreviewData([]);
    setImportErrors([]);
    setImportFileName("");
    loadData();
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

            {/* Import Excel */}
            <button
              onClick={() => {
                setIsImportModalOpen(true);
                setImportPreviewData([]);
                setImportErrors([]);
                setImportFileName("");
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
              title="Import data pegawai dari file Excel (.xlsx)"
            >
              <Upload className="w-4 h-4 text-blue-600" />
              <span>Import Excel</span>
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
            <select
              value={filterRuangan}
              onChange={(e) => setFilterRuangan(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs transition cursor-pointer"
            >
              <option value="semua">Semua Ruangan / Unit</option>
              {PRESET_RUANGAN.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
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
                            ? "Klik \"Tambah Pegawai\" atau \"Import Excel\" untuk menambahkan data pegawai."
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
                <input
                  type="text"
                  list="ruangan-suggestions"
                  value={formData.ruangan}
                  onChange={(e) => setFormData({ ...formData, ruangan: e.target.value })}
                  placeholder="Pilih atau ketik ruangan..."
                  className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
                <datalist id="ruangan-suggestions">
                  {PRESET_RUANGAN.map((r) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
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

      {/* ============================================
          MODAL: IMPORT EXCEL
          ============================================ */}
      {isImportModalOpen && (
        <div
          className="fixed inset-0 z-[700] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !importSubmitting) {
              setIsImportModalOpen(false);
            }
          }}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
            style={{ animation: "modalPop 0.2s cubic-bezier(0.34,1.56,0.64,1)" }}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between shrink-0 bg-gradient-to-r from-blue-50 to-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Import Data Pegawai dari Excel</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Upload file .xlsx / .xls / .csv — pratinjau data sebelum disimpan
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  if (!importSubmitting) setIsImportModalOpen(false);
                }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              {/* Upload Area */}
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wider">
                  Pilih File Excel
                </label>
                <div
                  className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-colors"
                  onClick={() => importFileRef.current?.click()}
                >
                  <input
                    ref={importFileRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleImportFileChange}
                    className="hidden"
                  />
                  {importParsing ? (
                    <div className="flex flex-col items-center gap-2.5">
                      <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs font-semibold text-slate-600">Membaca file Excel...</span>
                    </div>
                  ) : importFileName ? (
                    <div className="flex flex-col items-center gap-2">
                      <FileSpreadsheet className="w-8 h-8 text-emerald-600" />
                      <span className="text-xs font-bold text-slate-700">{importFileName}</span>
                      <span className="text-[11px] text-blue-500 font-medium">Klik untuk ganti file</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="w-8 h-8 text-slate-400" />
                      <span className="text-sm font-bold text-slate-600">Klik untuk pilih file</span>
                      <span className="text-xs text-slate-400">
                        Mendukung format <strong>.xlsx</strong>, <strong>.xls</strong>, dan <strong>.csv</strong>
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Download Template */}
              <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-amber-800">Belum punya template?</p>
                  <p className="text-[11px] text-amber-600 mt-0.5">
                    Unduh format Excel yang sudah sesuai agar data dapat diimpor dengan benar.
                  </p>
                </div>
                <button
                  onClick={handleDownloadTemplate}
                  className="shrink-0 px-3 py-1.5 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg text-xs font-bold text-amber-800 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-amber-600" />
                  Unduh Template
                </button>
              </div>

              {/* Errors */}
              {importErrors.length > 0 && (
                <div className="p-3.5 bg-red-50 rounded-xl border border-red-200">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                    <span className="text-xs font-bold text-red-700">
                      {importErrors.length} peringatan ditemukan
                    </span>
                  </div>
                  <ul className="space-y-0.5">
                    {importErrors.slice(0, 5).map((err, i) => (
                      <li key={i} className="text-[11px] text-red-600">• {err}</li>
                    ))}
                    {importErrors.length > 5 && (
                      <li className="text-[11px] text-red-400">
                        ... dan {importErrors.length - 5} peringatan lainnya
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {/* Preview Table */}
              {importPreviewData.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Eye className="w-4 h-4 text-slate-500" />
                    <span className="text-xs font-bold text-slate-700">
                      Pratinjau Data ({importPreviewData.length} baris)
                    </span>
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-64">
                    <table className="w-full text-xs whitespace-nowrap border-collapse">
                      <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0">
                        <tr>
                          <th className="py-2 px-3 text-center border-r border-slate-200 w-8">No</th>
                          <th className="py-2 px-3 text-left border-r border-slate-200">Kode</th>
                          <th className="py-2 px-3 text-left border-r border-slate-200">Nama Pegawai</th>
                          <th className="py-2 px-3 text-left border-r border-slate-200">Jabatan</th>
                          <th className="py-2 px-3 text-center border-r border-slate-200">NIP</th>
                          <th className="py-2 px-3 text-left border-r border-slate-200">Ruangan</th>
                          <th className="py-2 px-3 text-center">Kontak</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-100">
                        {importPreviewData.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="py-2 px-3 text-center border-r border-slate-100 text-slate-500">{idx + 1}</td>
                            <td className="py-2 px-3 border-r border-slate-100 font-mono text-slate-600">{row.kode_pegawai || "-"}</td>
                            <td className="py-2 px-3 border-r border-slate-100 font-bold text-slate-800">{row.nama_pegawai}</td>
                            <td className="py-2 px-3 border-r border-slate-100 text-slate-600">{row.jabatan || "-"}</td>
                            <td className="py-2 px-3 border-r border-slate-100 text-center text-slate-600 tabular-nums">{row.nip || "-"}</td>
                            <td className="py-2 px-3 border-r border-slate-100 text-slate-600">{row.ruangan || "-"}</td>
                            <td className="py-2 px-3 text-center text-slate-600 tabular-nums">{row.no_hp || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-5 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-slate-500">
                {importPreviewData.length > 0 ? (
                  <span>
                    <span className="font-bold text-slate-700">
                      {importPreviewData.filter((r) => r.nama_pegawai?.trim()).length}
                    </span>{" "}
                    data siap diimpor
                  </span>
                ) : (
                  <span>Upload file Excel terlebih dahulu</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (!importSubmitting) setIsImportModalOpen(false);
                  }}
                  className="px-4 py-2 text-xs font-bold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-100 transition cursor-pointer"
                  disabled={importSubmitting}
                >
                  Batal
                </button>
                <button
                  onClick={handleImportSubmit}
                  disabled={
                    importPreviewData.filter((r) => r.nama_pegawai?.trim()).length === 0 ||
                    importParsing ||
                    importSubmitting
                  }
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  {importSubmitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Mengimpor...
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      Simpan {importPreviewData.filter((r) => r.nama_pegawai?.trim()).length} Data
                    </>
                  )}
                </button>
              </div>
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

"use client";

import { uniqueYears } from "@/lib/years";
import { FilterSelect, FormSelect, ComboboxInput } from "@/components/ui/Select";
import { todayLocal } from "@/lib/date";
import { isAdminRole, type UserAccount } from "@/types/user";
import { getStoredUser } from "@/lib/session";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Package,
  Plus,
  Search,
  RotateCcw,
  FileSpreadsheet,
  Pencil,
  Trash2,
  AlertTriangle,
  X,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Layers,
  CheckCircle2,
} from "lucide-react";
import { exportToExcel } from "@/services/excelExportHelper";
import { getApiErrorMessage } from "@/services/api";
import { persediaanService } from "@/services/persediaanService";
import { PersediaanItem, PersediaanSummary, PersediaanFormData } from "@/types/persediaan";

interface PersediaanViewProps {
  currentUser?: UserAccount | null;
}

const COMMON_SATUAN = [
  "Rim",
  "Dus",
  "Kotak",
  "Buah",
  "Lembar",
  "Pcs",
  "Paket",
  "Pack",
  "Botol",
  "Roll",
  "Buku",
  "Unit",
  "Set",
  "Lusin",
  "Kodi",
  "Meter",
  "Kg",
  "Liter",
];

export const PRESET_KODE_PERSEDIAAN = [
  { kode: "ATK", label: "Alat Tulis", fullLabel: "ATK (Alat Tulis)" },
  { kode: "KDC", label: "Kertas dan Cover", fullLabel: "KDC (Kertas dan Cover)" },
  { kode: "KOM", label: "Bahan Komputer", fullLabel: "KOM (Bahan Komputer)" },
  {
    kode: "DMS",
    label: "Persediaan untuk Dijual/Diserahkan ke Masyarakat",
    fullLabel: "DMS (Persediaan untuk Dijual/Diserahkan ke Masyarakat)",
  },
  { kode: "AL", label: "Alat Listrik", fullLabel: "AL (Alat Listrik)" },
  { kode: "CET", label: "Bahan Cetak", fullLabel: "CET (Bahan Cetak)" },
  { kode: "BOT", label: "Perabot Kantor", fullLabel: "BOT (Perabot Kantor)" },
  {
    kode: "BBBL",
    label: "Belanja Bahan-Bahan Lainnya",
    fullLabel: "BBBL (Belanja Bahan-Bahan Lainnya)",
  },
  {
    kode: "BKK",
    label: "Belanja Bahan Kegiataan Kantor Lainya",
    fullLabel: "BKK (Belanja Bahan Kegiataan Kantor Lainya)",
  },
  { kode: "POS", label: "Benda POS", fullLabel: "POS (Benda POS)" },
  { kode: "SUV", label: "Suvenir", fullLabel: "SUV (Suvenir)" },
];




export default function PersediaanView({ currentUser }: PersediaanViewProps) {
  // Role dari props, fallback ke sesi tersimpan
  const activeRole = currentUser?.role ?? getStoredUser()?.role;
  const isAdmin = isAdminRole(activeRole);

  // Data States
  const [data, setData] = useState<PersediaanItem[]>([]);
  const [summary, setSummary] = useState<PersediaanSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Filter States
  const [selectedTahun, setSelectedTahun] = useState<string>("");
  // Tahun yang ada di seluruh data persediaan (dari server), untuk opsi filter tahun
  const [tahunList, setTahunList] = useState<number[]>([]);
  const [selectedTanggal, setSelectedTanggal] = useState<string>("");
  const [selectedKodeBarang, setSelectedKodeBarang] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");

  // Modal States
  const [isFormModalOpen, setIsFormModalOpen] = useState<boolean>(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingItem, setEditingItem] = useState<PersediaanItem | null>(null);
  const [formData, setFormData] = useState<PersediaanFormData>({
    tahun: new Date().getFullYear(),
    tanggal: todayLocal(),
    kode_barang: "",
    nama_barang: "",
    satuan: "Rim",
    saldo_awal_qty: "",
    saldo_awal_rp: "",
    tambah_qty: "",
    tambah_rp: "",
    kurang_qty: "",
    kurang_rp: "",
    saldo_akhir_qty: "",
    saldo_akhir_rp: "",
    keterangan: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Helper for numeric inputs in form so leading 0 is cleanly removed and user can delete/clear
  const handleNumericChange = (
    field:
      | "saldo_awal_qty"
      | "saldo_awal_rp"
      | "tambah_qty"
      | "tambah_rp"
      | "kurang_qty"
      | "kurang_rp"
      | "saldo_akhir_qty"
      | "saldo_akhir_rp",
    val: string
  ) => {
    if (val === "") {
      setFormData((prev) => ({ ...prev, [field]: "" }));
      return;
    }
    // Remove leading zeros if user typed over e.g. "07888" -> "7888"
    const clean = val.replace(/^0+(?=\d)/, "");
    setFormData((prev) => ({ ...prev, [field]: clean }));
  };

  // Delete Confirm Modal
  const [deleteTarget, setDeleteTarget] = useState<PersediaanItem | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Alert/Notification State
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const showNotification = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Format ke Rupiah (Sama dengan Aset Barang & Kendaraan)
  const formatRp = (val: number | string | null | undefined): string => {
    const num = typeof val === "string" ? Number(val) : val;
    if (!num || isNaN(num) || num === 0) return "Rp 0";
    return "Rp " + Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  // Format Angka Biasa
  const formatQty = (val: number | string | null | undefined): string => {
    const num = typeof val === "string" ? Number(val) : val;
    if (!num || isNaN(num) || num === 0) return "0";
    return Math.abs(Math.round(num)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  // Format Tanggal (Contoh: DD-MM-YYYY, sama dengan Aset Barang & Kendaraan)
  const formatTanggal = (val: string | null | undefined): string => {
    if (!val || val === "-" || val === "undefined") return "-";
    try {
      const clean = String(val).trim();
      const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (match) {
        const [, y, m, d] = match;
        return `${d}-${m}-${y}`;
      }
      const matchDD = clean.match(/^(\d{2})-(\d{2})-(\d{4})/);
      if (matchDD) {
        const [, d, m, y] = matchDD;
        return `${d}-${m}-${y}`;
      }
      const dt = new Date(clean);
      if (!isNaN(dt.getTime())) {
        const d = String(dt.getDate()).padStart(2, "0");
        const m = String(dt.getMonth() + 1).padStart(2, "0");
        const y = dt.getFullYear();
        return `${d}-${m}-${y}`;
      }
      return clean;
    } catch {
      return String(val);
    }
  };

  // Opsi filter tahun: hanya tahun yang ada di data
  const availableYears = useMemo(
    () => uniqueYears([...tahunList, ...data.map((d) => d.tahun)], selectedTahun),
    [tahunList, data, selectedTahun]
  );

  // Extract unique Kode Barang / Categories
  const availableKodeOptions = useMemo(() => {
    const list: { label: string; value: string }[] = PRESET_KODE_PERSEDIAAN.map((p) => ({
      label: p.fullLabel,
      value: p.kode,
    }));

    const presetCodes = new Set(PRESET_KODE_PERSEDIAAN.map((p) => p.kode.toUpperCase()));
    const extraCodes = new Set<string>();

    data.forEach((item) => {
      if (!item.kode_barang) return;
      const raw = item.kode_barang.trim();
      const prefixMatch = raw.match(/^([A-Za-z]+)[-_\\/]/);
      const prefix = prefixMatch ? prefixMatch[1].toUpperCase() : raw.toUpperCase();
      if (!presetCodes.has(prefix) && prefix && prefix !== "-") {
        extraCodes.add(prefix);
      }
    });

    extraCodes.forEach((extra) => {
      list.push({
        label: extra,
        value: extra,
      });
    });

    return list;
  }, [data]);

  // Filtered data based on selectedKodeBarang
  const filteredData = useMemo(() => {
    if (!selectedKodeBarang || selectedKodeBarang === "semua") return data;
    const target = selectedKodeBarang.toUpperCase().trim();
    return data.filter((item) => {
      if (!item.kode_barang) return false;
      const code = item.kode_barang.toUpperCase().trim();
      return (
        code === target ||
        code.startsWith(target + "-") ||
        code.startsWith(target + "/") ||
        code.startsWith(target + " ") ||
        code.startsWith(target + "_") ||
        code.includes(target)
      );
    });
  }, [data, selectedKodeBarang]);

  // Live recalculate summary when Kode Barang filter is applied
  const displayedSummary = useMemo(() => {
    if (!selectedKodeBarang || selectedKodeBarang === "semua") {
      return summary;
    }
    let awalQty = 0;
    let awalRp = 0;
    let tambahQty = 0;
    let tambahRp = 0;
    let kurangQty = 0;
    let kurangRp = 0;
    let akhirQty = 0;
    let akhirRp = 0;

    filteredData.forEach((item) => {
      awalQty += Number(item.saldo_awal_qty) || 0;
      awalRp += Number(item.saldo_awal_rp) || 0;
      tambahQty += Number(item.tambah_qty) || 0;
      tambahRp += Number(item.tambah_rp) || 0;
      kurangQty += Number(item.kurang_qty) || 0;
      kurangRp += Number(item.kurang_rp) || 0;
      akhirQty += Number(item.saldo_akhir_qty) || 0;
      akhirRp += Number(item.saldo_akhir_rp) || 0;
    });

    return {
      total_saldo_awal_qty: awalQty,
      total_saldo_awal_rp: awalRp,
      total_tambah_qty: tambahQty,
      total_tambah_rp: tambahRp,
      total_kurang_qty: kurangQty,
      total_kurang_rp: kurangRp,
      total_saldo_akhir_qty: akhirQty,
      total_saldo_akhir_rp: akhirRp,
    };
  }, [summary, filteredData, selectedKodeBarang]);

  // Muat data persediaan
  const loadData = useCallback(async () => {
    setLoading(true);
    persediaanService
      .getPeriodeList()
      .then((res) => setTahunList((res.data || []).map((p) => Number(p.tahun))))
      .catch(() => undefined);
    try {
      const res = await persediaanService.getMutasi({
        tahun: selectedTahun ? Number(selectedTahun) : undefined,
        tanggal: selectedTanggal || undefined,
        search: debouncedSearch.trim() || undefined,
      });

      if (res && res.success) {
        setData(res.data || []);
        setSummary(res.summary || null);
      } else {
        setData([]);
        setSummary(null);
      }
    } catch (err) {
      console.error("Gagal mengambil data persediaan:", err);
      // Fallback empty data if backend not yet seeded or error
      setData([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, [selectedTahun, selectedTanggal, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Reset Filters
  const handleResetFilter = () => {
    setSelectedKodeBarang("");
    setSelectedTahun("");
    setSelectedTanggal("");
    setSearchTerm("");
  };

  // Open Form Modal (Create)
  const handleOpenCreateModal = () => {
    setFormMode("create");
    setEditingItem(null);
    const today = todayLocal();
    setFormData({
      tahun: selectedTahun ? Number(selectedTahun) : new Date().getFullYear(),
      tanggal: today,
      kode_barang: "",
      nama_barang: "",
      satuan: "Rim",
      saldo_awal_qty: "",
      saldo_awal_rp: "",
      tambah_qty: "",
      tambah_rp: "",
      kurang_qty: "",
      kurang_rp: "",
      saldo_akhir_qty: "",
      saldo_akhir_rp: "",
      keterangan: "",
    });
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  // Open Form Modal (Edit)
  const handleOpenEditModal = (item: PersediaanItem) => {
    setFormMode("edit");
    setEditingItem(item);
    setFormData({
      id: item.id,
      tahun: item.tahun,
      tanggal: item.tanggal ? item.tanggal.split("T")[0] : (item.created_at ? item.created_at.split("T")[0] : todayLocal()),
      kode_barang: item.kode_barang,
      nama_barang: item.nama_barang,
      satuan: item.satuan,
      saldo_awal_qty: item.saldo_awal_qty === 0 ? "" : item.saldo_awal_qty,
      saldo_awal_rp: item.saldo_awal_rp === 0 ? "" : item.saldo_awal_rp,
      tambah_qty: item.tambah_qty === 0 ? "" : item.tambah_qty,
      tambah_rp: item.tambah_rp === 0 ? "" : item.tambah_rp,
      kurang_qty: item.kurang_qty === 0 ? "" : item.kurang_qty,
      kurang_rp: item.kurang_rp === 0 ? "" : item.kurang_rp,
      saldo_akhir_qty: item.saldo_akhir_qty === 0 ? "" : (item.saldo_akhir_qty ?? ""),
      saldo_akhir_rp: item.saldo_akhir_rp === 0 ? "" : (item.saldo_akhir_rp ?? ""),
      keterangan: item.keterangan || "",
    });
    setFormErrors({});
    setIsFormModalOpen(true);
  };

  // Live preview calculation for Saldo Akhir in form
  const previewSaldoAkhirQty = useMemo(() => {
    const awal = Number(formData.saldo_awal_qty) || 0;
    const tambah = Number(formData.tambah_qty) || 0;
    const kurang = Number(formData.kurang_qty) || 0;
    return awal + tambah - kurang;
  }, [formData.saldo_awal_qty, formData.tambah_qty, formData.kurang_qty]);

  const previewSaldoAkhirRp = useMemo(() => {
    const awal = Number(formData.saldo_awal_rp) || 0;
    const tambah = Number(formData.tambah_rp) || 0;
    const kurang = Number(formData.kurang_rp) || 0;
    return awal + tambah - kurang;
  }, [formData.saldo_awal_rp, formData.tambah_rp, formData.kurang_rp]);

  // Handle Form Submit
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!formData.kode_barang.trim()) errors.kode_barang = "Kode barang wajib diisi";
    if (!formData.nama_barang.trim()) errors.nama_barang = "Nama barang wajib diisi";
    if (!formData.satuan.trim()) errors.satuan = "Satuan wajib diisi";
    if (!formData.tanggal) errors.tanggal = "Tanggal wajib diisi";
    if (!formData.tahun) errors.tahun = "Tahun wajib diisi";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Partial<PersediaanFormData> = {
        ...formData,
        saldo_awal_qty: Number(formData.saldo_awal_qty) || 0,
        saldo_awal_rp: Number(formData.saldo_awal_rp) || 0,
        tambah_qty: Number(formData.tambah_qty) || 0,
        tambah_rp: Number(formData.tambah_rp) || 0,
        kurang_qty: Number(formData.kurang_qty) || 0,
        kurang_rp: Number(formData.kurang_rp) || 0,
        saldo_akhir_qty: Number(formData.saldo_akhir_qty) || 0,
        saldo_akhir_rp: Number(formData.saldo_akhir_rp) || 0,
      };

      if (formMode === "create") {
        await persediaanService.createMutasi(payload);
        showNotification("success", "Data barang persediaan berhasil ditambahkan!");
      } else if (editingItem) {
        await persediaanService.updateMutasi(editingItem.id, payload);
        showNotification("success", "Data barang persediaan berhasil diperbarui!");
      }
      setIsFormModalOpen(false);
      loadData();
    } catch (err) {
      console.error("Gagal menyimpan data persediaan:", err);
      showNotification("error", getApiErrorMessage(err, "Terjadi kesalahan saat menyimpan data."));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await persediaanService.deleteMutasi(deleteTarget.id);
      showNotification("success", `Data "${deleteTarget.nama_barang}" berhasil dihapus.`);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error("Gagal menghapus data persediaan:", err);
      showNotification("error", getApiErrorMessage(err, "Gagal menghapus data persediaan."));
    } finally {
      setIsDeleting(false);
    }
  };

  // Export to Excel
  const handleExportExcel = () => {
    if (!filteredData || filteredData.length === 0) {
      showNotification("error", "Tidak ada data untuk diekspor.");
      return;
    }

    const headers = [
      "NO",
      "TANGGAL",
      "KODE BARANG",
      "NAMA BARANG",
      "SATUAN",
      "SALDO AWAL (QTY)",
      "SALDO AWAL (RP)",
      "PENAMBAHAN (QTY)",
      "PENAMBAHAN (RP)",
      "PENGURANGAN (QTY)",
      "PENGURANGAN (RP)",
      "SALDO AKHIR (QTY)",
      "SALDO AKHIR (RP)",
      "KETERANGAN",
      "TAHUN",
    ];

    const rows: (string | number | null | undefined)[][] = filteredData.map((item, idx) => [
      idx + 1,
      item.tanggal ? formatTanggal(item.tanggal) : (item.created_at ? formatTanggal(item.created_at) : "-"),
      item.kode_barang,
      item.nama_barang,
      item.satuan,
      item.saldo_awal_qty,
      item.saldo_awal_rp,
      item.tambah_qty,
      item.tambah_rp,
      item.kurang_qty,
      item.kurang_rp,
      item.saldo_akhir_qty,
      item.saldo_akhir_rp,
      item.keterangan || "-",
      item.tahun,
    ]);

    // Add Grand Total row
    if (displayedSummary) {
      rows.push([
        "",
        "",
        "JUMLAH TOTAL",
        "",
        "",
        displayedSummary.total_saldo_awal_qty,
        displayedSummary.total_saldo_awal_rp,
        displayedSummary.total_tambah_qty,
        displayedSummary.total_tambah_rp,
        displayedSummary.total_kurang_qty,
        displayedSummary.total_kurang_rp,
        displayedSummary.total_saldo_akhir_qty,
        displayedSummary.total_saldo_akhir_rp,
        "",
        "",
      ]);
    }

    const dateStr = todayLocal();
    const periodLabel = selectedTahun || "Semua";
    const filename = `Laporan_Persediaan_${periodLabel}_${dateStr}`;

    exportToExcel({
      filename,
      sheetName: "Persediaan",
      headers,
      rows,
    });

    showNotification(
      "success",
      `Berhasil mengunduh ${data.length} data Persediaan ke Excel (.xlsx)!`
    );
  };



  return (
    <div className="space-y-6">
      {/* NOTIFICATION TOAST */}
      {notification && (
        <div
          className={`fixed top-5 right-5 z-[60] flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg transition-all animate-in fade-in slide-in-from-top-4 duration-200 ${
            notification.type === "success"
              ? "bg-white border-emerald-300 text-emerald-800"
              : "bg-white border-rose-300 text-rose-800"
          }`}
        >
          {notification.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="text-xs font-semibold">{notification.message}</span>
          <button
            onClick={() => setNotification(null)}
            className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100 shadow-2xs">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Persediaan
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                {selectedTanggal
                  ? `Tanggal: ${formatTanggal(selectedTanggal)}`
                  : selectedTahun
                  ? `Tahun ${selectedTahun}`
                  : `${data.length} Barang`}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Laporan penatausahaan saldo awal, penambahan, pengurangan, dan saldo akhir barang persediaan
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap self-end sm:self-auto">
          <button
            onClick={handleExportExcel}
            disabled={data.length === 0}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            title="Unduh format spreadsheet .xlsx"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Ekspor Excel</span>
          </button>

          {isAdmin && (
            <button
              onClick={handleOpenCreateModal}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Barang</span>
            </button>
          )}
        </div>
      </div>

      {/* SUMMARY CARDS */}
      {displayedSummary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Card 1: Saldo Awal */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Saldo Awal
              </span>
              <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                {formatQty(displayedSummary.total_saldo_awal_qty)} item
              </span>
            </div>
            <div className="text-base font-bold text-slate-900 mt-1.5 tabular-nums">
              {formatRp(displayedSummary.total_saldo_awal_rp)}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Nilai perolehan awal periode</div>
          </div>

          {/* Card 2: Penambahan */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                <span>Penambahan</span>
              </span>
              <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                +{formatQty(displayedSummary.total_tambah_qty)}
              </span>
            </div>
            <div className="text-base font-bold text-slate-900 mt-1.5 tabular-nums">
              {formatRp(displayedSummary.total_tambah_rp)}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Pengadaan & penerimaan baru</div>
          </div>

          {/* Card 3: Pengurangan */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5 text-rose-600" />
                <span>Pengurangan</span>
              </span>
              <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                -{formatQty(displayedSummary.total_kurang_qty)}
              </span>
            </div>
            <div className="text-base font-bold text-slate-900 mt-1.5 tabular-nums">
              {formatRp(displayedSummary.total_kurang_rp)}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Distribusi pemakaian barang</div>
          </div>

          {/* Card 4: Saldo Akhir */}
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-slate-700" />
                <span>Saldo Akhir</span>
              </span>
              <span className="text-[10px] font-bold text-slate-800 bg-slate-200 px-2 py-0.5 rounded">
                {formatQty(displayedSummary.total_saldo_akhir_qty)} item
              </span>
            </div>
            <div className="text-base font-black text-slate-900 mt-1.5 tabular-nums">
              {formatRp(displayedSummary.total_saldo_akhir_rp)}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Sisa stok persediaan siap pakai</div>
          </div>
        </div>
      )}

      {/* TABLE CARD CONTAINER */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
        {/* CARD TOOLBAR */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/50">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari kode atau nama barang persediaan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition shadow-2xs"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Kode Barang */}
            <FilterSelect
              value={selectedKodeBarang}
              onChange={(val) => setSelectedKodeBarang(val === "semua" ? "" : val)}
              options={availableKodeOptions}
              defaultLabel="Semua Kode Barang"
              searchable={true}
              searchPlaceholder="Cari kode barang..."
            />

            {/* Filter Tahun */}
            <FilterSelect
              value={selectedTahun}
              onChange={(val) => setSelectedTahun(val === "semua" ? "" : val)}
              options={availableYears.map((yr) => ({ label: `Tahun ${yr}`, value: String(yr) }))}
              defaultLabel="Semua Tahun"
              searchable={true}
              searchPlaceholder="Cari tahun..."
            />

            {/* Filter Tanggal */}
            <input
              type="date"
              value={selectedTanggal}
              onChange={(e) => setSelectedTanggal(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs transition cursor-pointer"
            />

            {/* Reset Button */}
            {(selectedKodeBarang || selectedTahun || selectedTanggal || searchTerm) && (
              <button
                onClick={handleResetFilter}
                className="text-xs text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1.5 transition cursor-pointer px-2"
                title="Reset semua filter"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}

            <button
              onClick={loadData}
              disabled={loading}
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition cursor-pointer shadow-2xs"
              title="Segarkan data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* 
          TABEL PERSEDIAAN
        */}
        <div className="overflow-x-auto min-h-[220px]">
          <table className="w-full text-center border-collapse whitespace-nowrap">
            <thead className="bg-[#f8fafc] border-b border-slate-200 text-xs font-bold text-slate-700 select-none">
              {/* BARIS HEADER 1: HEADER GRUP (ALL CAPS) */}
              <tr className="border-b border-slate-200 text-xs font-bold text-slate-700">
                <th
                  rowSpan={2}
                  className="py-3 px-3.5 border-r border-slate-200 text-center w-12"
                >
                  No
                </th>
                <th
                  rowSpan={2}
                  className="py-3 px-3.5 border-r border-slate-200 min-w-[105px] w-28 text-center"
                >
                  TANGGAL
                </th>
                <th
                  rowSpan={2}
                  className="py-3 px-3.5 border-r border-slate-200 min-w-[130px] w-36 text-center"
                >
                  KODE BARANG
                </th>
                <th
                  rowSpan={2}
                  className="py-3 px-3.5 border-r border-slate-200 min-w-[200px] text-center"
                >
                  NAMA BARANG
                </th>
                <th
                  rowSpan={2}
                  className="py-3 px-3.5 border-r border-slate-200 w-20 text-center"
                >
                  SATUAN
                </th>
                <th
                  colSpan={2}
                  className="py-2.5 px-3 border-r border-b border-slate-200 text-center"
                >
                  SALDO AWAL
                </th>
                <th
                  colSpan={2}
                  className="py-2.5 px-3 border-r border-b border-slate-200 text-center"
                >
                  PENAMBAHAN
                </th>
                <th
                  colSpan={2}
                  className="py-2.5 px-3 border-r border-b border-slate-200 text-center"
                >
                  PENGURANGAN
                </th>
                <th
                  colSpan={2}
                  className="py-2.5 px-3 border-r border-b border-slate-200 text-center"
                >
                  SALDO AKHIR
                </th>
                <th
                  rowSpan={2}
                  className="py-3 px-3.5 border-r border-slate-200 min-w-[150px] text-center"
                >
                  KETERANGAN
                </th>
                {isAdmin && (
                  <th rowSpan={2} className="py-3 px-3.5 text-center w-24">
                    AKSI
                  </th>
                )}
              </tr>

              {/* BARIS HEADER 2: SUB-KOLOM (QTY & TOTAL RP.) */}
              <tr className="bg-[#f8fafc] border-b border-slate-200 text-xs font-bold text-slate-700 text-center">
                {/* Saldo Awal */}
                <th className="py-2 px-2.5 border-r border-slate-200 w-16 text-center">QTY</th>
                <th className="py-2 px-3 border-r border-slate-200 min-w-[110px] text-center">TOTAL RP.</th>

                {/* Penambahan */}
                <th className="py-2 px-2.5 border-r border-slate-200 w-16 text-center">QTY</th>
                <th className="py-2 px-3 border-r border-slate-200 min-w-[110px] text-center">TOTAL RP.</th>

                {/* Pengurangan */}
                <th className="py-2 px-2.5 border-r border-slate-200 w-16 text-center">QTY</th>
                <th className="py-2 px-3 border-r border-slate-200 min-w-[110px] text-center">TOTAL RP.</th>

                {/* Saldo Akhir */}
                <th className="py-2 px-2.5 border-r border-slate-200 w-16 text-center">QTY</th>
                <th className="py-2 px-3 border-r border-slate-200 min-w-[110px] text-center">TOTAL RP.</th>
              </tr>
            </thead>

            {/* BODY TABEL */}
            <tbody className="divide-y divide-slate-200 text-xs">
              {loading ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 15 : 14}
                    className="py-16 text-center text-slate-500 bg-white"
                  >
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs font-semibold text-slate-600">
                        Memuat data rekapitulasi persediaan...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 15 : 14}
                    className="py-16 text-center text-slate-400 bg-white"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Package className="w-10 h-10 text-slate-300 stroke-1" />
                      <span className="text-sm font-semibold text-slate-700">
                        Tidak ada data persediaan
                      </span>
                      <p className="text-xs text-slate-400 max-w-sm">
                        Belum ada catatan persediaan untuk filter ini atau kueri pencarian tidak ditemukan.
                      </p>
                      {isAdmin && (
                        <button
                          onClick={handleOpenCreateModal}
                          className="mt-2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah Data Pertama</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredData.map((row, index) => (
                  <tr
                    key={row.id || index}
                    className="hover:bg-blue-50/40 transition-colors border-b border-slate-200 text-center"
                  >
                    {/* Nomor Urut */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-600 text-xs text-center w-12 tabular-nums">
                      {index + 1}
                    </td>

                    {/* Tanggal */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-700 text-xs text-center tabular-nums">
                      {formatTanggal(row.tanggal || row.created_at)}
                    </td>

                    {/* 1. Kode Barang */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-800 text-xs text-center tabular-nums">
                      {row.kode_barang}
                    </td>

                    {/* 2. Nama Barang */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 text-xs text-center">
                      {row.nama_barang}
                    </td>

                    {/* 3. Satuan */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">
                      {row.satuan || "-"}
                    </td>

                    {/* 4. Saldo Awal Qty */}
                    <td className="py-3 px-2.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-xs text-center tabular-nums">
                      {formatQty(row.saldo_awal_qty)}
                    </td>

                    {/* 5. Saldo Awal Rp */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-xs text-center tabular-nums">
                      {formatRp(row.saldo_awal_rp)}
                    </td>

                    {/* 6. Penambahan Qty */}
                    <td className="py-3 px-2.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-xs text-center tabular-nums">
                      {formatQty(row.tambah_qty)}
                    </td>

                    {/* 7. Penambahan Rp */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-xs text-center tabular-nums">
                      {formatRp(row.tambah_rp)}
                    </td>

                    {/* 8. Pengurangan Qty */}
                    <td className="py-3 px-2.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-xs text-center tabular-nums">
                      {formatQty(row.kurang_qty)}
                    </td>

                    {/* 9. Pengurangan Rp */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-xs text-center tabular-nums">
                      {formatRp(row.kurang_rp)}
                    </td>

                    {/* 10. Saldo Akhir Qty */}
                    <td className="py-3 px-2.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-xs text-center tabular-nums">
                      {formatQty(row.saldo_akhir_qty)}
                    </td>

                    {/* 11. Saldo Akhir Rp */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-xs text-center tabular-nums">
                      {formatRp(row.saldo_akhir_rp)}
                    </td>

                    {/* 12. Keterangan */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-700 text-xs text-center">
                      {row.keterangan || "-"}
                    </td>

                    {/* Aksi (Admin Only) */}
                    {isAdmin && (
                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEditModal(row)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                            title="Edit data barang"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(row)}
                            className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                            title="Hapus data barang"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>

            {/* FOOTER GRAND TOTAL DENGAN PEMBATAS KOLOM SEJAJAR */}
            {displayedSummary && filteredData.length > 0 && (
              <tfoot className="bg-[#f8fafc] font-bold border-t border-slate-200 text-slate-900">
                <tr className="border-b border-slate-200">
                  <td
                    colSpan={5}
                    className="py-3 px-3.5 border-r border-slate-200 text-center uppercase tracking-wider font-bold text-xs"
                  >
                    JUMLAH TOTAL
                  </td>

                  {/* Total Saldo Awal */}
                  <td className="py-3 px-2.5 border-r border-slate-200 text-center text-xs font-bold tabular-nums">
                    {formatQty(displayedSummary.total_saldo_awal_qty)}
                  </td>
                  <td className="py-3 px-3.5 border-r border-slate-200 text-center text-xs font-bold tabular-nums whitespace-nowrap">
                    {formatRp(displayedSummary.total_saldo_awal_rp)}
                  </td>

                  {/* Total Penambahan */}
                  <td className="py-3 px-2.5 border-r border-slate-200 text-center text-xs font-bold tabular-nums">
                    {formatQty(displayedSummary.total_tambah_qty)}
                  </td>
                  <td className="py-3 px-3.5 border-r border-slate-200 text-center text-xs font-bold tabular-nums whitespace-nowrap">
                    {formatRp(displayedSummary.total_tambah_rp)}
                  </td>

                  {/* Total Pengurangan */}
                  <td className="py-3 px-2.5 border-r border-slate-200 text-center text-xs font-bold tabular-nums">
                    {formatQty(displayedSummary.total_kurang_qty)}
                  </td>
                  <td className="py-3 px-3.5 border-r border-slate-200 text-center text-xs font-bold tabular-nums whitespace-nowrap">
                    {formatRp(displayedSummary.total_kurang_rp)}
                  </td>

                  {/* Total Saldo Akhir */}
                  <td className="py-3 px-2.5 border-r border-slate-200 text-center text-xs font-bold tabular-nums">
                    {formatQty(displayedSummary.total_saldo_akhir_qty)}
                  </td>
                  <td className="py-3 px-3.5 border-r border-slate-200 text-center text-xs font-bold tabular-nums whitespace-nowrap">
                    {formatRp(displayedSummary.total_saldo_akhir_rp)}
                  </td>

                  {/* Keterangan */}
                  <td className="py-3 px-3.5 border-r border-slate-200 text-center text-slate-400 text-xs">
                    -
                  </td>

                  {/* Aksi */}
                  {isAdmin && <td className="py-3 px-3.5 text-center text-slate-400 text-xs">-</td>}
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* FOOTER */}
        <div className="p-4 border-t border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            Menampilkan <span className="font-semibold text-slate-800">{data.length}</span> data barang persediaan
          </div>
        </div>
      </div>

      {/* MODAL FORM TAMBAH / EDIT DATA BARANG PERSEDIAAN */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            {/* Header - Fixed Top */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900 leading-snug">
                  {formMode === "create" ? "Tambah Barang Persediaan" : "Edit Barang Persediaan"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Isi informasi barang, saldo awal, transaksi persediaan, dan saldo akhir
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form with scrollable body and pinned footer */}
            <form onSubmit={handleFormSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs">
                {/* Row 1: Tanggal & Tahun */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tanggal <span className="text-rose-500">*</span>
                    </label>
                    {/* 3-part date picker: Hari / Bulan / Tahun */}
                    {(() => {
                      const parts = formData.tanggal ? formData.tanggal.split("-") : ["", "", ""];
                      const selYear  = parts[0] || "";
                      const selMonth = parts[1] || "";
                      const selDay   = parts[2] || "";

                      const daysInMonth = selYear && selMonth
                        ? new Date(Number(selYear), Number(selMonth), 0).getDate()
                        : 31;

                      const updateDate = (y: string, m: string, d: string) => {
                        if (y && m && d) {
                          const newDate = `${y}-${m.padStart(2,"0")}-${d.padStart(2,"0")}`;
                          const thn = Number(y);
                          setFormData({ ...formData, tanggal: newDate, tahun: thn });
                        } else {
                          setFormData({ ...formData, tanggal: "", tahun: formData.tahun });
                        }
                      };

                      const months = [
                        { v: "01", l: "Januari" }, { v: "02", l: "Februari" },
                        { v: "03", l: "Maret" },   { v: "04", l: "April" },
                        { v: "05", l: "Mei" },      { v: "06", l: "Juni" },
                        { v: "07", l: "Juli" },     { v: "08", l: "Agustus" },
                        { v: "09", l: "September" },{ v: "10", l: "Oktober" },
                        { v: "11", l: "November" }, { v: "12", l: "Desember" },
                      ];

                      const currentYear = new Date().getFullYear();
                      const years = Array.from({ length: 10 }, (_, i) => currentYear - 5 + i);


                      return (
                        <div className="grid grid-cols-3 gap-1.5">
                          {/* Hari */}
                          <FormSelect
                            value={selDay}
                            onChange={(val) => updateDate(selYear, selMonth, val)}
                            placeholder="Hari"
                            error={!!formErrors.tanggal}
                            options={Array.from({ length: daysInMonth }, (_, i) => { const d = String(i + 1).padStart(2, "0"); return { label: d, value: d }; })}
                          />

                          {/* Bulan */}
                          <FormSelect
                            value={selMonth}
                            onChange={(val) => {
                              const newDays = new Date(Number(selYear) || new Date().getFullYear(), Number(val), 0).getDate();
                              const safeDay = Number(selDay) > newDays ? "" : selDay;
                              updateDate(selYear, val, safeDay);
                            }}
                            placeholder="Bulan"
                            error={!!formErrors.tanggal}
                            options={months.map((m) => ({ label: m.l, value: m.v }))}
                          />

                          {/* Tahun */}
                          <FormSelect
                            value={selYear}
                            onChange={(val) => updateDate(val, selMonth, selDay)}
                            placeholder="Tahun"
                            error={!!formErrors.tanggal}
                            options={years.map((y) => ({ label: String(y), value: String(y) }))}
                          />
                        </div>
                      );
                    })()}
                    {formErrors.tanggal && (
                      <span className="text-[11px] text-rose-500 mt-0.5 block">{formErrors.tanggal}</span>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tahun Anggaran <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formData.tahun || new Date().getFullYear()}
                      onChange={(e) => setFormData({ ...formData, tahun: Number(e.target.value) })}
                      className={`w-full px-3 py-2 bg-white border rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 ${
                        formErrors.tahun ? "border-rose-400" : "border-slate-300"
                      }`}
                      required
                    />
                    {formErrors.tahun && (
                      <span className="text-[11px] text-rose-500 mt-0.5 block">{formErrors.tahun}</span>
                    )}
                  </div>
                </div>

                {/* Row 2: Kode Barang & Satuan */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kode Barang <span className="text-rose-500">*</span>
                    </label>
                    <ComboboxInput
                      value={formData.kode_barang}
                      onChange={(val) => {
                        setFormData({ ...formData, kode_barang: val });
                        if (formErrors.kode_barang) {
                          setFormErrors({ ...formErrors, kode_barang: "" });
                        }
                      }}
                      options={PRESET_KODE_PERSEDIAAN.map((item) => ({
                        label: item.fullLabel,
                        value: item.kode,
                        sublabel: item.label,
                      }))}
                      placeholder="Pilih atau ketik kode barang manual..."
                      error={!!formErrors.kode_barang}
                    />
                    {formErrors.kode_barang && (
                      <span className="text-[11px] text-rose-500 mt-0.5 block">
                        {formErrors.kode_barang}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Satuan <span className="text-rose-500">*</span>
                    </label>
                    <ComboboxInput
                      value={formData.satuan}
                      onChange={(val) => {
                        setFormData({ ...formData, satuan: val });
                        if (formErrors.satuan) {
                          setFormErrors({ ...formErrors, satuan: "" });
                        }
                      }}
                      options={COMMON_SATUAN.map((s) => ({
                        label: s,
                        value: s,
                      }))}
                      placeholder="Pilih atau ketik satuan..."
                      error={!!formErrors.satuan}
                    />
                    {formErrors.satuan && (
                      <span className="text-[11px] text-rose-500 mt-0.5 block">{formErrors.satuan}</span>
                    )}
                  </div>
                </div>

                {/* Row 3: Nama Barang */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Barang Persediaan <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.nama_barang}
                    onChange={(e) => setFormData({ ...formData, nama_barang: e.target.value })}
                    placeholder="Contoh: Kertas HVS A4 80gr Sinar Dunia"
                    className={`w-full px-3 py-2 bg-white border rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 ${
                      formErrors.nama_barang ? "border-rose-400" : "border-slate-300"
                    }`}
                    required
                  />
                  {formErrors.nama_barang && (
                    <span className="text-[11px] text-rose-500 mt-0.5 block">{formErrors.nama_barang}</span>
                  )}
                </div>

                {/* Section: Transaksi Mutasi (Saldo Awal, Tambah, Kurang) */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <span className="text-xs font-bold text-slate-800 block">
                    Nilai Transaksi Persediaan Barang
                  </span>

                  {/* Saldo Awal */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Saldo Awal (Qty)
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={formData.saldo_awal_qty}
                        onFocus={(e) => {
                          if (formData.saldo_awal_qty === 0 || formData.saldo_awal_qty === "0") {
                            setFormData((prev) => ({ ...prev, saldo_awal_qty: "" }));
                          } else {
                            e.target.select();
                          }
                        }}
                        onChange={(e) => handleNumericChange("saldo_awal_qty", e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Saldo Awal Total (Rp)
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={formData.saldo_awal_rp}
                        onFocus={(e) => {
                          if (formData.saldo_awal_rp === 0 || formData.saldo_awal_rp === "0") {
                            setFormData((prev) => ({ ...prev, saldo_awal_rp: "" }));
                          } else {
                            e.target.select();
                          }
                        }}
                        onChange={(e) => handleNumericChange("saldo_awal_rp", e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {/* Penambahan */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Penambahan (Qty)
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={formData.tambah_qty}
                        onFocus={(e) => {
                          if (formData.tambah_qty === 0 || formData.tambah_qty === "0") {
                            setFormData((prev) => ({ ...prev, tambah_qty: "" }));
                          } else {
                            e.target.select();
                          }
                        }}
                        onChange={(e) => handleNumericChange("tambah_qty", e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Penambahan Total (Rp)
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={formData.tambah_rp}
                        onFocus={(e) => {
                          if (formData.tambah_rp === 0 || formData.tambah_rp === "0") {
                            setFormData((prev) => ({ ...prev, tambah_rp: "" }));
                          } else {
                            e.target.select();
                          }
                        }}
                        onChange={(e) => handleNumericChange("tambah_rp", e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {/* Pengurangan */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Pengurangan (Qty)
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={formData.kurang_qty}
                        onFocus={(e) => {
                          if (formData.kurang_qty === 0 || formData.kurang_qty === "0") {
                            setFormData((prev) => ({ ...prev, kurang_qty: "" }));
                          } else {
                            e.target.select();
                          }
                        }}
                        onChange={(e) => handleNumericChange("kurang_qty", e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Pengurangan Total (Rp)
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={formData.kurang_rp}
                        onFocus={(e) => {
                          if (formData.kurang_rp === 0 || formData.kurang_rp === "0") {
                            setFormData((prev) => ({ ...prev, kurang_rp: "" }));
                          } else {
                            e.target.select();
                          }
                        }}
                        onChange={(e) => handleNumericChange("kurang_rp", e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {/* Saldo Akhir (Input Manual) */}
                  <div className="pt-2.5 border-t border-slate-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold text-slate-800">
                        Saldo Akhir (Isi Manual)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            saldo_akhir_qty: previewSaldoAkhirQty === 0 ? "" : previewSaldoAkhirQty,
                            saldo_akhir_rp: previewSaldoAkhirRp === 0 ? "" : previewSaldoAkhirRp,
                          });
                        }}
                        id="btn-hitung-rumus"
                        className="text-[10px] font-medium text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 cursor-pointer"
                        title="Hitung otomatis dari Awal + Penambahan - Pengurangan"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Hitung dari Rumus
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Saldo Akhir (Qty)
                        </label>
                        <input
                          id="input-saldo-akhir-qty"
                          type="number"
                          min="0"
                          placeholder="0"
                          value={formData.saldo_akhir_qty}
                          onFocus={(e) => {
                            if (formData.saldo_akhir_qty === 0 || formData.saldo_akhir_qty === "0") {
                              setFormData((prev) => ({ ...prev, saldo_akhir_qty: "" }));
                            } else {
                              e.target.select();
                            }
                          }}
                          onChange={(e) => handleNumericChange("saldo_akhir_qty", e.target.value)}
                          className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Saldo Akhir Total (Rp)
                        </label>
                        <input
                          id="input-saldo-akhir-rp"
                          type="number"
                          min="0"
                          placeholder="0"
                          value={formData.saldo_akhir_rp}
                          onFocus={(e) => {
                            if (formData.saldo_akhir_rp === 0 || formData.saldo_akhir_rp === "0") {
                              setFormData((prev) => ({ ...prev, saldo_akhir_rp: "" }));
                            } else {
                              e.target.select();
                            }
                          }}
                          onChange={(e) => handleNumericChange("saldo_akhir_rp", e.target.value)}
                          className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Keterangan */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Keterangan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.keterangan || ""}
                    onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
                    placeholder="Catatan pengadaan, sumber dana, atau peruntukan..."
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400 resize-none"
                  />
                </div>
              </div>

              {/* Pinned Bottom Footer Buttons */}
              <div className="p-4 border-t border-slate-100 flex items-center justify-end gap-2.5 bg-slate-50/50 shrink-0">
                <button
                  id="btn-batal-persediaan"
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-white transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  id="btn-simpan-persediaan"
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    formMode === "create" ? "Simpan Data" : "Perbarui Data"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-300 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900">
                Hapus Data Barang Persediaan?
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Apakah Anda yakin ingin menghapus data{" "}
                <strong className="text-slate-800 font-semibold">{deleteTarget.nama_barang}</strong>{" "}
                (Kode: <span className="font-semibold text-slate-700">{deleteTarget.kode_barang}</span>)? Data yang
                dihapus tidak dapat dipulihkan kembali.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Ya, Hapus Data</span>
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
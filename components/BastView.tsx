"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  ClipboardCheck,
  FileText,
  Plus,
  Search,
  RotateCcw,
  Printer,
  FileDown,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Package,
  Car,
  Hash,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import {
  SuratBast,
  fetchBastList,
  deleteBast,
  updateBast,
  updateAsetBarang,
  updateAsetKendaraan,
} from "@/services/api";
import { UserAccount } from "./LoginView";
import BastFormModal from "./BastFormModal";
import BastPrintModal from "./BastPrintModal";

interface BastViewProps {
  currentUser: UserAccount;
  bastQuickData?: any; // data aset dari tombol cepat di tabel inventaris
  onClearQuickData?: () => void;
}

const STATUS_CONFIG = {
  Draft: {
    label: "Draft",
    color: "bg-amber-100 text-amber-700 border-amber-200",
    icon: Clock,
  },
  Diserahkan: {
    label: "Aktif / Diserahkan",
    color: "bg-emerald-100 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  Dikembalikan: {
    label: "Dikembalikan",
    color: "bg-blue-100 text-blue-700 border-blue-200",
    icon: RotateCcw,
  },
  Dibatalkan: {
    label: "Dibatalkan",
    color: "bg-red-100 text-red-700 border-red-200",
    icon: XCircle,
  },
} as const;

const formatTanggal = (iso: string) => {
  if (!iso) return "-";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  } catch {
    return iso;
  }
};

// ─── Custom Confirm Modal ─────────────────────────────────────────────────────
interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "success";
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}

function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  variant = "danger",
  onConfirm,
  onCancel,
  children,
}: ConfirmModalProps) {
  if (!isOpen) return null;

  const variantConfig = {
    danger: {
      iconBg: "bg-red-100",
      iconColor: "text-red-600",
      btnClass: "bg-red-600 hover:bg-red-700 focus:ring-red-500",
      Icon: Trash2,
    },
    warning: {
      iconBg: "bg-amber-100",
      iconColor: "text-amber-600",
      btnClass: "bg-amber-600 hover:bg-amber-700 focus:ring-amber-500",
      Icon: AlertTriangle,
    },
    success: {
      iconBg: "bg-emerald-100",
      iconColor: "text-emerald-600",
      btnClass: "bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500",
      Icon: CheckCircle2,
    },
  }[variant];

  return (
    <div
      className="fixed inset-0 z-[500] flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
      {/* Dialog */}
      <div
        className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200/80"
        style={{ animation: "modalPop 0.2s cubic-bezier(0.34,1.56,0.64,1)" }}
      >
        <div className="flex items-start gap-4">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${variantConfig.iconBg}`}>
            <variantConfig.Icon className={`w-5 h-5 ${variantConfig.iconColor}`} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-black text-slate-900 text-sm mb-1">{title}</h3>
            <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
            {children && <div className="mt-3">{children}</div>}
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs font-bold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-bold text-white rounded-xl transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-1 ${variantConfig.btnClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
      <style jsx>{`
        @keyframes modalPop {
          from { transform: scale(0.92); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

// ─── Action Tooltip Wrapper ───────────────────────────────────────────────────
function ActionBtn({
  tooltip,
  onClick,
  className,
  children,
}: {
  tooltip: string;
  onClick: (e: React.MouseEvent) => void;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative group/tip">
      <button
        onClick={onClick}
        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${className}`}
      >
        {children}
      </button>
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 bg-slate-800 text-white text-[10px] font-semibold rounded-lg whitespace-nowrap pointer-events-none opacity-0 group-hover/tip:opacity-100 transition-opacity z-10 shadow-lg">
        {tooltip}
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800" />
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function BastView({ currentUser, bastQuickData, onClearQuickData }: BastViewProps) {
  const activeRole =
    currentUser?.role ||
    (typeof window !== "undefined"
      ? JSON.parse(sessionStorage.getItem("inventaris_current_user") || "{}")?.role
      : "Petugas");
  const isAdmin = activeRole === "Admin" || activeRole === "Super Admin";

  const [bastList, setBastList] = useState<SuratBast[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [showFormModal, setShowFormModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [editingBast, setEditingBast] = useState<SuratBast | null>(null);
  const [printingBast, setPrintingBast] = useState<SuratBast | null>(null);
  const [quickItemData, setQuickItemData] = useState<any>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  // ── Custom modal state ──
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; bast: SuratBast | null }>({ open: false, bast: null });
  const [finalizeModal, setFinalizeModal] = useState<{ open: boolean; bast: SuratBast | null; step: "confirm" | "sync" }>({ open: false, bast: null, step: "confirm" });
  const [statusModal, setStatusModal] = useState<{ open: boolean; bast: SuratBast | null; newStatus: SuratBast["status"] | null }>({ open: false, bast: null, newStatus: null });

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchBastList({ search, status: filterStatus });
      setBastList(data);
    } finally {
      setIsLoading(false);
    }
  }, [search, filterStatus]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Jika ada bastQuickData dari tombol cepat di inventaris
  useEffect(() => {
    if (bastQuickData) {
      if (!isAdmin) {
        showToast("Hanya Admin yang berwenang membuat Surat BAST.", "error");
        if (onClearQuickData) onClearQuickData();
        return;
      }
      setEditingBast(null);
      setQuickItemData(bastQuickData);
      setShowFormModal(true);
      if (onClearQuickData) onClearQuickData();
    }
  }, [bastQuickData, isAdmin, onClearQuickData]);

  // ── Delete handlers ──
  const handleDeleteClick = (bast: SuratBast, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAdmin) {
      showToast("Hanya Admin yang berwenang menghapus BAST.", "error");
      return;
    }
    setDeleteModal({ open: true, bast });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.bast) return;
    await deleteBast(deleteModal.bast.id_bast);
    setDeleteModal({ open: false, bast: null });
    showToast("Dokumen BAST berhasil dihapus.");
    loadData();
  };

  // ── Status change handlers ──
  const handleChangeStatusClick = (bast: SuratBast, newStatus: SuratBast["status"], e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAdmin) {
      showToast("Hanya Admin yang berwenang mengubah status BAST.", "error");
      return;
    }
    if (newStatus === "Diserahkan" && bast.status === "Draft") {
      setFinalizeModal({ open: true, bast, step: "confirm" });
    } else {
      setStatusModal({ open: true, bast, newStatus });
    }
  };

  const handleFinalizeConfirm = async () => {
    if (!finalizeModal.bast) return;
    await updateBast(finalizeModal.bast.id_bast, { status: "Diserahkan" });
    // Move to sync step
    setFinalizeModal((prev) => ({ ...prev, step: "sync" }));
  };

  const handleSyncInventaris = async (doSync: boolean) => {
    if (!finalizeModal.bast) return;
    const bast = finalizeModal.bast;
    if (doSync) {
      for (const item of bast.items) {
        try {
          if (item.jenis_aset === "Barang") {
            await updateAsetBarang(item.kode_aset, { pemegang: bast.pihak2_nama });
          } else {
            await updateAsetKendaraan(item.kode_aset, { pemegang: bast.pihak2_nama });
          }
        } catch {
          // skip if API error
        }
      }
      showToast("BAST difinalisasi dan data inventaris berhasil diperbarui.", "success");
    } else {
      showToast("BAST difinalisasi. Data inventaris tidak diubah.", "success");
    }
    setFinalizeModal({ open: false, bast: null, step: "confirm" });
    loadData();
  };

  const handleStatusConfirm = async () => {
    if (!statusModal.bast || !statusModal.newStatus) return;
    await updateBast(statusModal.bast.id_bast, { status: statusModal.newStatus });
    showToast(`Status BAST berhasil diubah ke "${statusModal.newStatus}".`);
    setStatusModal({ open: false, bast: null, newStatus: null });
    loadData();
  };



  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center bg-white rounded-2xl border border-slate-200">
        <AlertCircle className="w-12 h-12 text-amber-500 mb-3" />
        <h3 className="text-lg font-bold text-slate-800">Akses Dibatasi</h3>
        <p className="text-sm text-slate-500 max-w-md mt-1">
          Halaman Surat BAST hanya dapat diakses oleh Administrator.
        </p>
      </div>
    );
  }

  const hasActiveFilter = search.trim() !== "" || filterStatus !== "semua";

  return (
    <div className="space-y-6 relative">
      {/* Toast */}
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

      {/* ── Custom Modals ── */}

      {/* Delete Confirm */}
      <ConfirmModal
        isOpen={deleteModal.open}
        variant="danger"
        title={`Hapus BAST "${deleteModal.bast?.nomor_surat}"?`}
        description="Dokumen BAST akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Ya, Hapus"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal({ open: false, bast: null })}
      />

      {/* Finalize Step 1: Confirm */}
      <ConfirmModal
        isOpen={finalizeModal.open && finalizeModal.step === "confirm"}
        variant="success"
        title={`Finalisasi BAST "${finalizeModal.bast?.nomor_surat}"?`}
        description={`BAST akan ditandai sebagai "Diserahkan". Setelah ini Anda akan ditanya apakah data inventaris perlu diperbarui.`}
        confirmLabel="Lanjutkan Finalisasi"
        onConfirm={handleFinalizeConfirm}
        onCancel={() => setFinalizeModal({ open: false, bast: null, step: "confirm" })}
      />

      {/* Finalize Step 2: Sync Inventaris */}
      {finalizeModal.open && finalizeModal.step === "sync" && (
        <div
          className="fixed inset-0 z-[500] flex items-center justify-center p-4"
        >
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
          <div
            className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200/80"
            style={{ animation: "modalPop 0.2s cubic-bezier(0.34,1.56,0.64,1)" }}
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-blue-100">
                <RefreshCw className="w-5 h-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-black text-slate-900 text-sm mb-1">Perbarui Data Inventaris?</h3>
                <p className="text-xs text-slate-500 leading-relaxed mb-3">
                  Apakah Anda ingin memperbarui data <strong>Pemegang / Pemakai & Ruangan</strong> di master Data Inventaris sesuai Pihak II pada BAST ini?
                </p>
                <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-1 border border-slate-200">
                  <div className="flex gap-2">
                    <span className="text-slate-400 w-20 shrink-0">Pihak II</span>
                    <span className="font-bold text-slate-700">{finalizeModal.bast?.pihak2_nama}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-slate-400 w-20 shrink-0">Ruangan</span>
                    <span className="font-bold text-slate-700">{finalizeModal.bast?.pihak2_ruangan || "-"}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-slate-400 w-20 shrink-0">Aset</span>
                    <span className="font-bold text-slate-700">{finalizeModal.bast?.items.length} item</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => handleSyncInventaris(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Lewati
              </button>
              <button
                onClick={() => handleSyncInventaris(true)}
                className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors cursor-pointer"
              >
                Ya, Perbarui Inventaris
              </button>
            </div>
          </div>
          <style jsx>{`
            @keyframes modalPop {
              from { transform: scale(0.92); opacity: 0; }
              to { transform: scale(1); opacity: 1; }
            }
          `}</style>
        </div>
      )}

      {/* Simple Status Change */}
      <ConfirmModal
        isOpen={statusModal.open}
        variant="warning"
        title={`Ubah Status BAST?`}
        description={`BAST "${statusModal.bast?.nomor_surat}" akan ditandai sebagai "${statusModal.newStatus}".`}
        confirmLabel="Ubah Status"
        onConfirm={handleStatusConfirm}
        onCancel={() => setStatusModal({ open: false, bast: null, newStatus: null })}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100 shadow-2xs">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Surat BAST
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                {bastList.length} Dokumen
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Berita Acara Serah Terima Penggunaan / Pemakaian Barang &amp; Kendaraan
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={() => {
              setEditingBast(null);
              setShowFormModal(true);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Buat BAST Baru</span>
          </button>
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
              placeholder="Cari nomor surat, nama penerima, NIP, atau nama barang..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition shadow-2xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs transition cursor-pointer"
            >
              <option value="semua">Semua Status</option>
              <option value="Draft">Draft</option>
              <option value="Diserahkan">Aktif / Diserahkan</option>
              <option value="Dikembalikan">Dikembalikan</option>
              <option value="Dibatalkan">Dibatalkan</option>
            </select>
            <button
              onClick={() => { setSearch(""); setFilterStatus("semua"); }}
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
                <th className="py-3 px-3.5 border-r border-slate-200 text-center w-12">No</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-left">NO. SURAT</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">TANGGAL</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">JENIS PENGGUNAAN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-left">PENERIMA (PIHAK II)</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">RUANGAN / UNIT</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">JML. BARANG</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">STATUS</th>
                <th className="py-3 px-3.5 text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-slate-500 bg-white">
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs font-semibold text-slate-600">
                        Memuat data BAST...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : bastList.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-20">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-200">
                        <ClipboardCheck className="w-8 h-8 text-slate-400" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-700 mb-1">
                          {hasActiveFilter ? "Tidak ada hasil yang cocok" : "Belum ada dokumen BAST"}
                        </div>
                        <div className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                          {hasActiveFilter
                            ? "Coba ubah filter atau kata kunci pencarian, atau klik Reset untuk melihat semua dokumen."
                            : isAdmin
                              ? "Klik \"Buat BAST Baru\" di pojok kanan atas, atau gunakan tombol cepat di halaman Data Inventaris"
                              : "Belum ada dokumen BAST yang dibuat oleh Admin."}
                        </div>
                        {hasActiveFilter && (
                          <button
                            onClick={() => {
                              setSearch("");
                              setFilterStatus("semua");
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
                bastList.map((bast, index) => {
                  const isExpanded = expandedRow === bast.id_bast;
                  return (
                    <React.Fragment key={bast.id_bast}>
                      <tr
                        className={`hover:bg-blue-50/40 transition-colors border-b border-slate-200 bg-white cursor-pointer ${
                          isExpanded ? "bg-slate-50/70" : ""
                        }`}
                        onClick={() => setExpandedRow(isExpanded ? null : bast.id_bast)}
                      >
                        {/* NO */}
                        <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-600 text-xs text-center w-12 tabular-nums">
                          {index + 1}
                        </td>

                        {/* NO. SURAT */}
                        <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-800 text-xs text-left">
                          <div className="flex items-center gap-2">
                            <ChevronRight
                              className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                                isExpanded ? "rotate-90 text-slate-700" : ""
                              }`}
                            />
                            <span>{bast.nomor_surat}</span>
                          </div>
                        </td>

                        {/* TANGGAL */}
                        <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-xs text-slate-800 text-center font-medium">
                          {formatTanggal(bast.tanggal_bast)}
                        </td>

                        {/* JENIS PENGGUNAAN */}
                        <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-xs text-slate-800 text-center font-medium">
                          {bast.jenis_penggunaan}
                        </td>

                        {/* PENERIMA (PIHAK II) */}
                        <td className="py-3 px-3.5 border-r border-slate-200 text-left text-xs">
                          <div className="font-bold text-slate-900">{bast.pihak2_nama || "-"}</div>
                          {bast.pihak2_nip && (
                            <div className="text-slate-500 text-xs tabular-nums">NIP: {bast.pihak2_nip}</div>
                          )}
                        </td>

                        {/* RUANGAN / UNIT */}
                        <td className="py-3 px-3.5 border-r border-slate-200 text-center text-xs text-slate-800 font-medium">
                          {bast.pihak2_ruangan || "-"}
                        </td>

                        {/* JML. BARANG */}
                        <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-center text-xs font-bold text-slate-900">
                          {bast.items.length} Barang
                        </td>

                        {/* STATUS */}
                        <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-center text-xs font-semibold text-slate-800">
                          {bast.status === "Diserahkan" ? "Aktif / Diserahkan" : bast.status}
                        </td>

                        {/* AKSI */}
                        <td className="py-3 px-3.5 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1">
                            <ActionBtn
                              tooltip="Preview & Cetak"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPrintingBast(bast);
                                setShowPrintModal(true);
                              }}
                              className="text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                            >
                              <Printer className="w-4 h-4" />
                            </ActionBtn>
                            {isAdmin && (
                              <>
                                <ActionBtn
                                  tooltip="Edit BAST"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingBast(bast);
                                    setShowFormModal(true);
                                  }}
                                  className="text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                >
                                  <Pencil className="w-4 h-4" />
                                </ActionBtn>
                                {bast.status === "Draft" && (
                                  <ActionBtn
                                    tooltip="Finalisasi → Diserahkan"
                                    onClick={(e) => handleChangeStatusClick(bast, "Diserahkan", e)}
                                    className="text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                  >
                                    <CheckCircle2 className="w-4 h-4" />
                                  </ActionBtn>
                                )}
                                {bast.status === "Diserahkan" && (
                                  <ActionBtn
                                    tooltip="Tandai Dikembalikan"
                                    onClick={(e) => handleChangeStatusClick(bast, "Dikembalikan", e)}
                                    className="text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                  >
                                    <RotateCcw className="w-4 h-4" />
                                  </ActionBtn>
                                )}
                                <ActionBtn
                                  tooltip="Hapus BAST"
                                  onClick={(e) => handleDeleteClick(bast, e)}
                                  className="text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </ActionBtn>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                      {/* Expanded Row Detail */}
                      {isExpanded && (
                        <tr className="bg-slate-50/50 border-b border-slate-200">
                          <td colSpan={9} className="px-6 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                              {bast.items.map((item) => (
                                <div
                                  key={item.id || item.kode_aset}
                                  className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs"
                                >
                                  <div className="flex items-center gap-2 mb-2">
                                    <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-slate-100">
                                      {item.jenis_aset === "Kendaraan" ? (
                                        <Car className="w-3.5 h-3.5 text-slate-600" />
                                      ) : (
                                        <Package className="w-3.5 h-3.5 text-slate-600" />
                                      )}
                                    </div>
                                    <div className="min-w-0">
                                      <div className="font-bold text-xs text-slate-800 truncate">
                                        {item.nama_aset}
                                      </div>
                                      <div className="text-xs text-slate-500">
                                        {item.kode_aset}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="text-[11px] text-slate-600 space-y-0.5">
                                    {item.merk_type && item.merk_type !== "-" && (
                                      <div className="flex gap-1">
                                        <span className="text-slate-400">Merk:</span> {item.merk_type}
                                      </div>
                                    )}
                                    {item.tahun && item.tahun !== "-" && (
                                      <div className="flex gap-1">
                                        <span className="text-slate-400">Tahun:</span> {item.tahun}
                                      </div>
                                    )}
                                    {item.no_polisi && (
                                      <div className="flex gap-1">
                                        <span className="text-slate-400">No. Pol:</span>{" "}
                                        <span className="font-bold text-slate-800">{item.no_polisi}</span>
                                      </div>
                                    )}
                                    {item.kondisi_saat_serah && (
                                      <div className="flex gap-1">
                                        <span className="text-slate-400">Kondisi:</span>{" "}
                                        {item.kondisi_saat_serah}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                            {bast.items.length === 0 && (
                              <div className="text-xs text-slate-400 text-center py-3">Tidak ada item aset</div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* FOOTER */}
        {bastList.length > 0 && (
          <div className="p-4 border-t border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div>
              Menampilkan <span className="font-semibold text-slate-800">{bastList.length}</span> dokumen BAST
            </div>
          </div>
        )}
      </div>

      {/* Form Modal */}
      {showFormModal && (
        <BastFormModal
          currentUser={currentUser}
          editingBast={editingBast}
          quickItemData={quickItemData}
          onClose={() => {
            setShowFormModal(false);
            setEditingBast(null);
            setQuickItemData(null);
          }}
          onSaved={() => {
            setShowFormModal(false);
            setEditingBast(null);
            setQuickItemData(null);
            loadData();
            showToast(editingBast ? "BAST berhasil diperbarui." : "BAST baru berhasil dibuat.");
          }}
        />
      )}

      {/* Print Modal */}
      {showPrintModal && printingBast && (
        <BastPrintModal
          bast={printingBast}
          onClose={() => {
            setShowPrintModal(false);
            setPrintingBast(null);
          }}
        />
      )}
    </div>
  );
}

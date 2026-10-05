"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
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
  ChevronDown,
  Info,
  CheckCircle2,
  Upload,
  Table2,
  CircleX,
  Download,
  Check,
} from "lucide-react";
import * as XLSX from "xlsx";
import { exportToExcel } from "@/services/excelExportHelper";
import { persediaanService } from "@/services/persediaanService";
import { PersediaanItem, PersediaanSummary, PeriodeOption, PersediaanFormData } from "@/types/persediaan";
import { UserAccount } from "./LoginView";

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

function getNextKodeBarang(prefix: string, items: PersediaanItem[]): string {
  const cleanPrefix = prefix.toUpperCase().trim();
  const regex = new RegExp(`^${cleanPrefix}[-_\\s]*(\\d+)`, "i");
  let maxNum = 0;
  for (const item of items) {
    if (!item.kode_barang) continue;
    const match = item.kode_barang.trim().match(regex);
    if (match && match[1]) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }
  const nextNum = (maxNum + 1).toString().padStart(3, "0");
  return `${cleanPrefix}-${nextNum}`;
}

// SEARCHABLE COMBOBOX COMPONENT (DIRECT MANUAL TYPING + PRESET DROPDOWN SELECTION)
interface SearchableComboboxOption {
  label: string;
  value: string;
  sublabel?: string;
}

function SearchableCombobox({
  value,
  onChange,
  options,
  placeholder = "Ketik atau pilih...",
  error = false,
}: {
  value: string;
  onChange: (val: string) => void;
  options: (SearchableComboboxOption | string)[];
  placeholder?: string;
  searchPlaceholder?: string;
  allowCustom?: boolean;
  error?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Normalize options to object format
  const normalizedOptions: SearchableComboboxOption[] = useMemo(() => {
    return options.map((opt) => {
      if (typeof opt === "string") {
        return { label: opt, value: opt };
      }
      return opt;
    });
  }, [options]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const query = (value || "").toLowerCase().trim();

  // Filter options based on typed input
  const filteredOptions = useMemo(() => {
    if (!query) return normalizedOptions;
    return normalizedOptions.filter((opt) => {
      const matchVal = opt.value.toLowerCase().includes(query);
      const matchLabel = opt.label.toLowerCase().includes(query);
      const matchSub = opt.sublabel ? opt.sublabel.toLowerCase().includes(query) : false;
      return matchVal || matchLabel || matchSub;
    });
  }, [normalizedOptions, query]);

  // Check if current value matches an option exactly
  const exactMatch = normalizedOptions.some(
    (opt) =>
      opt.value.toLowerCase() === query ||
      opt.label.toLowerCase() === query
  );

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setIsOpen(false);
            } else if (e.key === "Enter") {
              setIsOpen(false);
            }
          }}
          placeholder={placeholder}
          className={`w-full h-9 pl-3 pr-14 bg-white border ${
            error
              ? "border-rose-400 focus:ring-rose-400"
              : "border-slate-300 hover:border-slate-400 focus:border-blue-500"
          } rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all shadow-2xs`}
        />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {value ? (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
                inputRef.current?.focus();
              }}
              title="Hapus / Kosongkan"
              className="p-1 text-slate-400 hover:text-rose-500 rounded-md transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              setIsOpen((prev) => !prev);
              inputRef.current?.focus();
            }}
            title="Buka pilihan"
            className="p-1 text-slate-400 hover:text-slate-600 rounded-md transition cursor-pointer"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-1.5 animate-in fade-in zoom-in-95 duration-100 flex flex-col max-h-56">
          <div className="overflow-y-auto max-h-52 space-y-0.5 pr-0.5">
            {/* If user typed custom text that doesn't match presets, acknowledge it */}
            {query && !exactMatch && (
              <div
                onClick={() => {
                  setIsOpen(false);
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs bg-blue-50 text-blue-700 font-semibold cursor-pointer hover:bg-blue-100 transition-colors flex items-center justify-between mb-1"
              >
                <div className="flex items-center gap-1.5 truncate">
                  <span className="text-[10px] bg-blue-200/70 text-blue-900 font-bold px-1.5 py-0.5 rounded shrink-0">Manual</span>
                  <span className="truncate">Gunakan kode manual: "{value}"</span>
                </div>
                <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 ml-1" />
              </div>
            )}

            {filteredOptions.length === 0 && (!query || exactMatch) ? (
              <div className="px-2.5 py-2 text-xs text-slate-400 text-center italic">
                Tidak ada pilihan yang cocok
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected =
                  opt.value.toLowerCase() === query ||
                  opt.label.toLowerCase() === query;
                return (
                  <div
                    key={opt.value}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors flex items-center justify-between ${
                      isSelected
                        ? "bg-blue-50 text-blue-700 font-bold"
                        : "text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="font-bold text-[11px] bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded border border-slate-200 shrink-0">
                        {opt.value}
                      </span>
                      <span className="truncate text-slate-700">
                        {opt.sublabel || opt.label}
                      </span>
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-blue-600 font-bold shrink-0 ml-1" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Backward-compatible alias
const SearchableDropdown = SearchableCombobox;

// FILTER SELECT DROPDOWN COMPONENT (FOR TOOLBAR FILTERS)
function FilterSelectDropdown({
  value,
  onChange,
  options,
  defaultLabel,
  searchPlaceholder = "Cari...",
  searchable = false,
}: {
  value: string;
  onChange: (val: string) => void;
  options: { label: string; value: string }[];
  defaultLabel: string;
  searchPlaceholder?: string;
  searchable?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedItem = options.find(
    (opt) => opt.value.toLowerCase() === (value || "").toLowerCase()
  );
  const displayLabel = selectedItem ? selectedItem.label : defaultLabel;
  const filtered = options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(search.toLowerCase()) ||
      opt.value.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          setSearch("");
        }}
        className="px-3 py-2 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer transition-all shadow-2xs flex items-center justify-between gap-2 max-w-[220px]"
        title={displayLabel}
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1 min-w-[200px] w-max max-w-[320px] bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-2 animate-in fade-in zoom-in-95 duration-100">
          {searchable && (
            <div className="relative mb-1.5">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                autoFocus
                className="w-full pl-7 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 transition-all"
              />
            </div>
          )}
          <div className="max-h-52 overflow-y-auto space-y-0.5 pr-0.5">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setIsOpen(false);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between cursor-pointer ${
                value === "semua" || !value
                  ? "bg-blue-50 text-blue-700 font-bold"
                  : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span>{defaultLabel}</span>
              {(value === "semua" || !value) && (
                <span className="text-blue-600 font-bold text-xs">✓</span>
              )}
            </button>
            <div className="my-1 border-t border-slate-100" />
            {filtered.length === 0 ? (
              <div className="px-2.5 py-2 text-xs text-slate-400 text-center italic">
                Tidak ditemukan
              </div>
            ) : (
              filtered.map((opt) => {
                const isSelected = (value || "").toLowerCase() === opt.value.toLowerCase();
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? "bg-blue-50 text-blue-700 font-bold"
                        : "text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <span className="text-blue-600 font-bold text-xs shrink-0 ml-1.5">✓</span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PersediaanView({ currentUser }: PersediaanViewProps) {
  // Role checks
  const activeRole =
    currentUser?.role ||
    (typeof window !== "undefined"
      ? (() => {
          try {
            return JSON.parse(sessionStorage.getItem("inventaris_current_user") || "{}")?.role;
          } catch {
            return undefined;
          }
        })()
      : undefined);
  const isAdmin = activeRole === "Admin" || activeRole === "Super Admin";

  // Data States
  const [data, setData] = useState<PersediaanItem[]>([]);
  const [summary, setSummary] = useState<PersediaanSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Filter States
  const [selectedTahun, setSelectedTahun] = useState<string>("");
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
    tanggal: new Date().toISOString().split("T")[0],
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

  // Import Excel States
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [importFileName, setImportFileName] = useState<string>("");
  const [importParsing, setImportParsing] = useState<boolean>(false);
  const [importSubmitting, setImportSubmitting] = useState<boolean>(false);
  const [importMode, setImportMode] = useState<"upsert" | "replace" | "append">("upsert");
  const [importPreviewData, setImportPreviewData] = useState<Partial<PersediaanFormData>[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importSkippedCategories, setImportSkippedCategories] = useState<number>(0);
  const importFileRef = useRef<HTMLInputElement>(null);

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

  // Extract unique years from data
  const availableYears = useMemo(() => {
    const yearsSet = new Set<number>();
    yearsSet.add(new Date().getFullYear());
    data.forEach((d) => {
      if (d.tahun) yearsSet.add(Number(d.tahun));
      if (d.tanggal) {
        const y = new Date(d.tanggal).getFullYear();
        if (!isNaN(y)) yearsSet.add(y);
      }
    });
    return Array.from(yearsSet).sort((a, b) => b - a);
  }, [data]);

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
    const today = new Date().toISOString().split("T")[0];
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
      tanggal: item.tanggal ? item.tanggal.split("T")[0] : (item.created_at ? item.created_at.split("T")[0] : new Date().toISOString().split("T")[0]),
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
    } catch (err: any) {
      console.error("Gagal menyimpan data mutasi:", err);
      const msg = err.response?.data?.message || "Terjadi kesalahan saat menyimpan data.";
      showNotification("error", msg);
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
    } catch (err: any) {
      console.error("Gagal menghapus data mutasi:", err);
      const msg = err.response?.data?.message || "Gagal menghapus data persediaan.";
      showNotification("error", msg);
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

    const dateStr = new Date().toISOString().split("T")[0];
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

  // --- IMPORT EXCEL ---

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "xlsx" && ext !== "xls" && ext !== "csv") {
      showNotification("error", "Format file tidak didukung. Gunakan file .xlsx, .xls, atau .csv");
      return;
    }

    setImportFileName(file.name);
    setImportParsing(true);
    setImportErrors([]);
    setImportPreviewData([]);
    setImportSkippedCategories(0);

    const cleanNum = (val: any): number => {
      if (typeof val === "number") return isNaN(val) ? 0 : val;
      if (!val) return 0;
      let s = String(val).trim();
      if (s.startsWith("#")) return 0;
      if (s.includes(",") && s.includes(".")) {
        s = s.replace(/\./g, "").replace(",", ".");
      } else if (s.includes(",")) {
        s = s.replace(",", ".");
      } else if (s.includes(".")) {
        const parts = s.split(".");
        if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3 && Number(parts[0]) > 0)) {
          s = s.replace(/\./g, "");
        }
      }
      const n = Number(s.replace(/[^0-9.-]/g, ""));
      return isNaN(n) ? 0 : n;
    };

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });

        // 1. Pilih sheet terbaik: jika ada sheet laporan/mutasi, prioritaskan itu
        let sheetName = workbook.SheetNames[0];
        for (const name of workbook.SheetNames) {
          if (/laporan.*persediaan|mutasi/i.test(name)) {
            sheetName = name;
            break;
          }
        }
        const sheet = workbook.Sheets[sheetName];

        const allRows: any[][] = XLSX.utils.sheet_to_json(sheet, {
          header: 1,
          defval: "",
        });

        if (!allRows || allRows.length === 0) {
          setImportErrors(["File Excel kosong atau tidak ada data di sheet yang dipilih."]);
          setImportParsing(false);
          return;
        }

        let colMap = {
          tanggal: -1,
          kode_barang: -1,
          nama_barang: -1,
          satuan: -1,
          tahun: -1,
          saldo_awal_qty: -1,
          saldo_awal_rp: -1,
          tambah_qty: -1,
          tambah_rp: -1,
          kurang_qty: -1,
          kurang_rp: -1,
          saldo_akhir_qty: -1,
          saldo_akhir_rp: -1,
          keterangan: -1,
        };
        let dataStartIdx = -1;

        // Pendekatan 1: Deteksi baris penomoran kolom standar pemerintah [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
        for (let r = 0; r < Math.min(allRows.length, 30); r++) {
          const row = allRows[r];
          const nums = row.map((c) => {
            const s = String(c ?? "").trim();
            const n = parseInt(s, 10);
            return !isNaN(n) && String(n) === s ? n : -1;
          });

          if (nums.includes(1) && nums.includes(2) && nums.includes(3) && nums.includes(4)) {
            colMap = {
              tanggal: -1,
              kode_barang: nums.indexOf(2),
              nama_barang: nums.indexOf(3),
              satuan: nums.indexOf(4),
              tahun: -1,
              saldo_awal_qty: nums.indexOf(5),
              saldo_awal_rp: nums.indexOf(6),
              tambah_qty: nums.indexOf(7),
              tambah_rp: nums.indexOf(8),
              kurang_qty: nums.indexOf(9),
              kurang_rp: nums.indexOf(10),
              saldo_akhir_qty: nums.indexOf(11),
              saldo_akhir_rp: nums.indexOf(12),
              keterangan: nums.indexOf(13),
            };
            dataStartIdx = r + 1;
            break;
          }
        }

        // Pendekatan 2: Deteksi berdasarkan teks nama kolom (header template standar atau multi-row)
        if (dataStartIdx === -1) {
          for (let r = 0; r < Math.min(allRows.length, 25); r++) {
            const row = allRows[r];
            const single = row.map((c) => String(c ?? "").trim().toLowerCase());
            const hasKode = single.some((c) => c.includes("kode"));
            const hasNama = single.some((c) => c.includes("nama") || c.includes("uraian"));

            if (hasKode && hasNama) {
              const singleHasQty = single.some((c) => c.includes("qty") || c.includes("kuantum"));
              let headers = single;
              dataStartIdx = r + 1;

              if (!singleHasQty) {
                const nextRow = r + 1 < allRows.length ? allRows[r + 1] : [];
                const combined = row.map((c, i) =>
                  (String(c ?? "").trim() + " " + String(nextRow[i] ?? "").trim()).toLowerCase()
                );
                const combinedHasQty = combined.some((c) => c.includes("qty") || c.includes("kuantum"));
                if (combinedHasQty) {
                  headers = combined;
                  dataStartIdx = r + 2;
                }
              }

              headers.forEach((c, idx) => {
                if (c.includes("tanggal") || c.includes("tgl") || c.includes("date")) colMap.tanggal = idx;
                else if (c.includes("kode")) colMap.kode_barang = idx;
                else if (c.includes("nama") || c.includes("uraian")) colMap.nama_barang = idx;
                else if (c.includes("satuan") || c.includes("unit")) colMap.satuan = idx;
                else if (c.includes("tahun")) colMap.tahun = idx;
                else if (c.includes("saldo awal") && (c.includes("qty") || c.includes("jumlah") || c.includes("kuantum"))) colMap.saldo_awal_qty = idx;
                else if (c.includes("saldo awal") && (c.includes("rp") || c.includes("total") || c.includes("harga") || c.includes("nilai"))) colMap.saldo_awal_rp = idx;
                else if ((c.includes("tambah") || c.includes("masuk") || c.includes("penambahan")) && (c.includes("qty") || c.includes("jumlah") || c.includes("kuantum"))) colMap.tambah_qty = idx;
                else if ((c.includes("tambah") || c.includes("masuk") || c.includes("penambahan")) && (c.includes("rp") || c.includes("total") || c.includes("harga") || c.includes("nilai"))) colMap.tambah_rp = idx;
                else if ((c.includes("kurang") || c.includes("keluar") || c.includes("pengurangan")) && (c.includes("qty") || c.includes("jumlah") || c.includes("kuantum"))) colMap.kurang_qty = idx;
                else if ((c.includes("kurang") || c.includes("keluar") || c.includes("pengurangan")) && (c.includes("rp") || c.includes("total") || c.includes("harga") || c.includes("nilai"))) colMap.kurang_rp = idx;
                else if (c.includes("saldo akhir") && (c.includes("qty") || c.includes("jumlah") || c.includes("kuantum"))) colMap.saldo_akhir_qty = idx;
                else if (c.includes("saldo akhir") && (c.includes("rp") || c.includes("total") || c.includes("harga") || c.includes("nilai"))) colMap.saldo_akhir_rp = idx;
                else if (c.includes("ket") || c.includes("catatan")) colMap.keterangan = idx;
              });
              break;
            }
          }
        }

        if (colMap.kode_barang === -1 || colMap.nama_barang === -1) {
          setImportErrors(["Tidak dapat mendeteksi kolom 'Kode Barang' atau 'Nama Barang' dalam file Excel. Silakan gunakan template yang sesuai."]);
          setImportParsing(false);
          return;
        }

        const errors: string[] = [];
        const parsed: Partial<PersediaanFormData>[] = [];
        let skippedCategories = 0;

        for (let r = dataStartIdx; r < allRows.length; r++) {
          const row = allRows[r];
          const kode = String(row[colMap.kode_barang] ?? "").trim();
          const nama = String(row[colMap.nama_barang] ?? "").trim();
          const satuan = colMap.satuan !== -1 ? String(row[colMap.satuan] ?? "").trim() : "";

          // Lewati baris kosong
          const nonBlankCount = row.filter((c: any) => c !== "" && c !== null && c !== undefined).length;
          if (nonBlankCount === 0) continue;

          // Lewati baris ringkasan / total / header berulang
          const lowerNama = nama.toLowerCase();
          if (lowerNama.startsWith("jumlah") || lowerNama.startsWith("total") || lowerNama === "nama barang") continue;
          if (kode.toLowerCase() === "kode barang" || kode === "2") continue;

          if (!kode && !nama) continue;

          // Lewati baris judul kategori laporan (seperti 'Alat Tulis Kantor' tanpa kode, tanpa satuan, tanpa angka)
          if (!kode && nama) {
            const hasNumbers = [colMap.saldo_awal_qty, colMap.tambah_qty, colMap.kurang_qty]
              .some((idx) => idx !== -1 && row[idx] !== "" && row[idx] !== null && !isNaN(Number(row[idx])));
            if (!hasNumbers && !satuan) {
              skippedCategories++;
              continue;
            }
          }

          let itemTanggal = colMap.tanggal !== -1 && row[colMap.tanggal]
            ? String(row[colMap.tanggal]).trim()
            : "";
          if (!itemTanggal) {
            itemTanggal = new Date().toISOString().split("T")[0];
          }

          const itemTahun = colMap.tahun !== -1 && row[colMap.tahun]
            ? cleanNum(row[colMap.tahun])
            : (selectedTahun ? Number(selectedTahun) : new Date(itemTanggal).getFullYear());

          const awalQty = colMap.saldo_awal_qty !== -1 ? cleanNum(row[colMap.saldo_awal_qty]) : 0;
          const awalRp  = colMap.saldo_awal_rp !== -1 ? cleanNum(row[colMap.saldo_awal_rp]) : 0;
          const tbQty   = colMap.tambah_qty !== -1 ? cleanNum(row[colMap.tambah_qty]) : 0;
          const tbRp    = colMap.tambah_rp !== -1 ? cleanNum(row[colMap.tambah_rp]) : 0;
          const krQty   = colMap.kurang_qty !== -1 ? cleanNum(row[colMap.kurang_qty]) : 0;
          const krRp    = colMap.kurang_rp !== -1 ? cleanNum(row[colMap.kurang_rp]) : 0;
          const akQty   = colMap.saldo_akhir_qty !== -1 ? cleanNum(row[colMap.saldo_akhir_qty]) : (awalQty + tbQty - krQty);
          const akRp    = colMap.saldo_akhir_rp !== -1 ? cleanNum(row[colMap.saldo_akhir_rp]) : (awalRp + tbRp - krRp);

          const item: Partial<PersediaanFormData> = {
            tanggal: itemTanggal,
            kode_barang: kode,
            nama_barang: nama,
            satuan: satuan || "Unit",
            tahun: itemTahun,
            saldo_awal_qty: awalQty,
            saldo_awal_rp:  awalRp,
            tambah_qty:     tbQty,
            tambah_rp:      tbRp,
            kurang_qty:     krQty,
            kurang_rp:      krRp,
            saldo_akhir_qty: akQty,
            saldo_akhir_rp:  akRp,
            keterangan:     colMap.keterangan !== -1 ? String(row[colMap.keterangan] ?? "").trim() : "",
          };

          const lineNo = r + 1;
          if (!item.kode_barang) errors.push("Baris " + lineNo + ": Kode Barang kosong.");
          if (!item.nama_barang) errors.push("Baris " + lineNo + ": Nama Barang kosong.");

          parsed.push(item);
        }

        setImportPreviewData(parsed);
        setImportErrors(errors);
        setImportSkippedCategories(skippedCategories);
      } catch (err) {
        setImportErrors(["Gagal membaca file Excel. Pastikan file tidak rusak dan formatnya benar."]);
      } finally {
        setImportParsing(false);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  const handleImportSubmit = async () => {
    const validRows = importPreviewData.filter(
      (r) => r.kode_barang && r.nama_barang && r.satuan
    );
    if (validRows.length === 0) {
      showNotification("error", "Tidak ada data valid untuk diimpor.");
      return;
    }

    setImportSubmitting(true);
    try {
      await persediaanService.createMutasiBatch(validRows, importMode);
      showNotification(
        "success",
        `${validRows.length} data barang persediaan berhasil diproses (${importMode === "replace" ? "Ganti Semua" : importMode === "upsert" ? "Perbarui / Anti-Duplikat" : "Tambah Baru"})!`
      );
      setIsImportModalOpen(false);
      setImportPreviewData([]);
      setImportErrors([]);
      setImportFileName("");
      setImportSkippedCategories(0);
      loadData();
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        "Gagal mengimpor data ke server. Periksa format data atau coba lagi.";
      showNotification("error", msg);
    } finally {
      setImportSubmitting(false);
    }
  };

  const handleDownloadTemplate = () => {
    const today = new Date().toISOString().split("T")[0];
    const thisYear = new Date().getFullYear();

    const headers = [
      "TANGGAL",
      "KODE BARANG",
      "NAMA BARANG",
      "SATUAN",
      "TAHUN",
      "SALDO AWAL (QTY)",
      "SALDO AWAL (TOTAL RP)",
      "PENAMBAHAN (QTY)",
      "PENAMBAHAN (TOTAL RP)",
      "PENGURANGAN (QTY)",
      "PENGURANGAN (TOTAL RP)",
      "SALDO AKHIR (QTY)",
      "SALDO AKHIR (TOTAL RP)",
      "KETERANGAN",
    ];

    const templateRows: (string | number)[][] = [
      [
        today,
        "ATK-001",
        "Kertas HVS A4 80gr Sinar Dunia",
        "Rim",
        thisYear,
        50,
        2750000,
        20,
        1100000,
        30,
        1650000,
        40,
        2200000,
        "Pengadaan APBD 2026",
      ],
      [
        today,
        "KOM-001",
        "Tinta Printer Epson Black 003",
        "Botol",
        thisYear,
        10,
        850000,
        5,
        425000,
        8,
        680000,
        7,
        595000,
        "Pemakaian Rutin Kantor",
      ],
      [
        today,
        "KDC-001",
        "Map Snelhechter Folio Plastik",
        "Buah",
        thisYear,
        100,
        350000,
        50,
        175000,
        40,
        140000,
        110,
        385000,
        "Stok Operasional",
      ],
      [
        today,
        "AL-001",
        "Baterai Alkaline AA Isi 2",
        "Pack",
        thisYear,
        25,
        375000,
        10,
        150000,
        15,
        225000,
        20,
        300000,
        "Kebutuhan Kantor",
      ],
    ];

    const colWidths = [
      { wch: 16 }, // TANGGAL
      { wch: 22 }, // KODE BARANG
      { wch: 38 }, // NAMA BARANG
      { wch: 14 }, // SATUAN
      { wch: 12 }, // TAHUN
      { wch: 20 }, // SALDO AWAL (QTY)
      { wch: 25 }, // SALDO AWAL (TOTAL RP)
      { wch: 20 }, // PENAMBAHAN (QTY)
      { wch: 25 }, // PENAMBAHAN (TOTAL RP)
      { wch: 20 }, // PENGURANGAN (QTY)
      { wch: 25 }, // PENGURANGAN (TOTAL RP)
      { wch: 20 }, // SALDO AKHIR (QTY)
      { wch: 25 }, // SALDO AKHIR (TOTAL RP)
      { wch: 30 }, // KETERANGAN
    ];

    exportToExcel({
      filename: "Template_Import_Persediaan",
      sheetName: "Template Persediaan",
      headers,
      rows: templateRows,
      colWidths,
    });

    showNotification(
      "success",
      "Template Excel Persediaan berhasil diunduh dengan format rapi dan lebar kolom otomatis!"
    );
  };

  // --- END IMPORT EXCEL ---


  return (
    <div className="space-y-6">
      {/* NOTIFICATION TOAST */}
      {notification && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg transition-all animate-in fade-in slide-in-from-top-4 duration-200 ${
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
            <>
              <button
                onClick={() => {
                  setIsImportModalOpen(true);
                  setImportPreviewData([]);
                  setImportErrors([]);
                  setImportFileName("");
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
                title="Import data dari file Excel (.xlsx)"
              >
                <Upload className="w-4 h-4 text-blue-600" />
                <span>Import Excel</span>
              </button>

              <button
                onClick={handleOpenCreateModal}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Barang</span>
              </button>
            </>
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
            <FilterSelectDropdown
              value={selectedKodeBarang}
              onChange={(val) => setSelectedKodeBarang(val === "semua" ? "" : val)}
              options={availableKodeOptions}
              defaultLabel="Semua Kode Barang"
              searchable={true}
              searchPlaceholder="Cari kode barang..."
            />

            {/* Filter Tahun */}
            <FilterSelectDropdown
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

                      const errBorder = formErrors.tanggal ? "border-rose-400" : "border-slate-300";
                      const selectClass = `w-full appearance-none bg-white border ${errBorder} rounded-xl text-xs text-slate-800 px-3 py-2 pr-7 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:border-slate-400 cursor-pointer`;

                      // Custom chevron icon inline via background-image
                      const chevronStyle: React.CSSProperties = {
                        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E")`,
                        backgroundRepeat: "no-repeat",
                        backgroundPosition: "right 10px center",
                        backgroundSize: "12px",
                      };

                      return (
                        <div className="grid grid-cols-3 gap-1.5">
                          {/* Hari */}
                          <select
                            value={selDay}
                            onChange={(e) => updateDate(selYear, selMonth, e.target.value)}
                            className={selectClass}
                            style={chevronStyle}
                            required
                          >
                            <option value="">Hari</option>
                            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
                              <option key={d} value={String(d).padStart(2, "0")}>
                                {String(d).padStart(2, "0")}
                              </option>
                            ))}
                          </select>

                          {/* Bulan */}
                          <select
                            value={selMonth}
                            onChange={(e) => {
                              const newDays = new Date(Number(selYear) || new Date().getFullYear(), Number(e.target.value), 0).getDate();
                              const safeDay = Number(selDay) > newDays ? "" : selDay;
                              updateDate(selYear, e.target.value, safeDay);
                            }}
                            className={selectClass}
                            style={chevronStyle}
                            required
                          >
                            <option value="">Bulan</option>
                            {months.map((m) => (
                              <option key={m.v} value={m.v}>{m.l}</option>
                            ))}
                          </select>

                          {/* Tahun */}
                          <select
                            value={selYear}
                            onChange={(e) => updateDate(e.target.value, selMonth, selDay)}
                            className={selectClass}
                            style={chevronStyle}
                            required
                          >
                            <option value="">Tahun</option>
                            {years.map((y) => (
                              <option key={y} value={String(y)}>{y}</option>
                            ))}
                          </select>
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
                    <SearchableCombobox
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
                    <SearchableCombobox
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

            {/* MODAL IMPORT EXCEL */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-300 animate-in fade-in zoom-in-95 duration-150 my-8">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
                  <Upload className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Import Data dari Excel</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload file .xlsx / .xls / .csv &mdash; data ditampilkan di pratinjau sebelum disimpan ke database
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsImportModalOpen(false);
                  setImportPreviewData([]);
                  setImportErrors([]);
                  setImportFileName("");
                }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Upload Area */}
              <div
                className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center hover:border-blue-400 hover:bg-blue-50/30 transition-colors cursor-pointer group"
                onClick={() => importFileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file && importFileRef.current) {
                    const dt = new DataTransfer();
                    dt.items.add(file);
                    importFileRef.current.files = dt.files;
                    importFileRef.current.dispatchEvent(new Event("change", { bubbles: true }));
                  }
                }}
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
                  <div className="flex flex-col items-center gap-2.5">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                      <FileSpreadsheet className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{importFileName}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        <strong className="text-emerald-700 font-semibold">{importPreviewData.length} baris data barang terbaca</strong>
                        {importSkippedCategories > 0 && (
                          <span className="text-slate-500 ml-1">
                            ({importSkippedCategories} baris judul kategori dilewati)
                          </span>
                        )}
                        {importErrors.length > 0 && (
                          <span className="text-amber-600 ml-1">
                            &middot; {importErrors.length} peringatan validasi
                          </span>
                        )}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setImportPreviewData([]);
                        setImportErrors([]);
                        setImportFileName("");
                        setImportSkippedCategories(0);
                      }}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 underline underline-offset-2"
                    >
                      Ganti file lain
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center group-hover:bg-blue-100 group-hover:border-blue-200 transition">
                      <Upload className="w-7 h-7 text-slate-500 group-hover:text-blue-600 transition" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Seret &amp; lepas file, atau klik untuk memilih
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Mendukung format <strong>.xlsx</strong>, <strong>.xls</strong>, dan <strong>.csv</strong>
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Download Template */}
              <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <Info className="w-4 h-4 text-slate-500 shrink-0" />
                <p className="text-xs text-slate-600 flex-1">
                  Belum punya template? Unduh format Excel yang sudah sesuai agar data dapat diimpor dengan benar.
                </p>
                <button
                  onClick={handleDownloadTemplate}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600" />
                  Unduh Template
                </button>
              </div>

              {/* Validation Errors */}
              {importErrors.length > 0 && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="text-xs font-bold text-amber-800">
                      {importErrors.length} Peringatan Validasi
                    </span>
                    <span className="text-[11px] text-amber-600">
                      (Baris dengan error tidak akan diimpor)
                    </span>
                  </div>
                  <ul className="space-y-0.5 max-h-32 overflow-y-auto">
                    {importErrors.map((err, idx) => (
                      <li key={idx} className="flex items-start gap-1.5 text-[11px] text-amber-700">
                        <CircleX className="w-3 h-3 mt-0.5 shrink-0 text-amber-500" />
                        <span>{err}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Pilihan Metode Import Data */}
              {importPreviewData.length > 0 && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-blue-600" />
                      <span className="text-xs font-bold text-slate-800">
                        Pilih Metode Import (Mencegah Bug Terdubel):
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium">
                      Pilihan penanganan jika data barang sudah ada di sistem
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {/* UPSERT */}
                    <label
                      className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
                        importMode === "upsert"
                          ? "bg-blue-50/90 border-blue-500 ring-1 ring-blue-500/20 shadow-xs"
                          : "bg-white border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="importMode"
                        value="upsert"
                        checked={importMode === "upsert"}
                        onChange={() => setImportMode("upsert")}
                        className="mt-0.5 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-slate-800">Perbarui / Sinkron</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-100 text-blue-700 font-bold">
                            Rekomendasi
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-tight">
                          Update data jika kode barang sudah ada; tambah baru jika belum. <strong>Tidak akan dobel</strong>.
                        </p>
                      </div>
                    </label>

                    {/* REPLACE */}
                    <label
                      className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
                        importMode === "replace"
                          ? "bg-amber-50/90 border-amber-500 ring-1 ring-amber-500/20 shadow-xs"
                          : "bg-white border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="importMode"
                        value="replace"
                        checked={importMode === "replace"}
                        onChange={() => setImportMode("replace")}
                        className="mt-0.5 text-amber-600 focus:ring-amber-500 cursor-pointer"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-slate-800">Ganti Semua (Replace)</span>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-tight">
                          Bersihkan data lama di sistem dan simpan murni hanya data dari file Excel ini.
                        </p>
                      </div>
                    </label>

                    {/* APPEND */}
                    <label
                      className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
                        importMode === "append"
                          ? "bg-slate-100 border-slate-400 ring-1 ring-slate-400/20 shadow-xs"
                          : "bg-white border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="importMode"
                        value="append"
                        checked={importMode === "append"}
                        onChange={() => setImportMode("append")}
                        className="mt-0.5 text-slate-600 focus:ring-slate-500 cursor-pointer"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-slate-800">Tambah Saja (Append)</span>
                        </div>
                        <p className="text-[11px] text-slate-500 leading-tight">
                          Tambahkan semua baris tanpa mengecek apakah kode barang sudah ada.
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {/* Data Preview Table */}
              {importPreviewData.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2.5">
                    <Table2 className="w-4 h-4 text-slate-600" />
                    <span className="text-xs font-bold text-slate-800">
                      Pratinjau Data ({importPreviewData.filter((r) => r.kode_barang && r.nama_barang && r.satuan).length} baris valid siap diimpor)
                    </span>
                  </div>
                  <div className="border border-slate-300 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto max-h-72 overflow-y-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead className="sticky top-0 bg-slate-50 z-10">
                          <tr className="border-b-2 border-slate-300 text-slate-700">
                            <th className="border-r border-slate-300 px-2 py-2 text-center w-8 font-bold">#</th>
                            <th className="border-r border-slate-300 px-3 py-2 text-left font-bold whitespace-nowrap">Status</th>
                            <th className="border-r border-slate-300 px-3 py-2 text-left font-bold whitespace-nowrap">Kode Barang</th>
                            <th className="border-r border-slate-300 px-3 py-2 text-left font-bold min-w-[180px]">Nama Barang</th>
                            <th className="border-r border-slate-300 px-2 py-2 text-center font-bold">Satuan</th>
                            <th className="border-r border-slate-300 px-2 py-2 text-center font-bold whitespace-nowrap">Tahun</th>
                            <th className="border-r border-slate-300 px-2 py-2 text-center font-bold whitespace-nowrap">Tanggal</th>
                            <th className="border-r border-slate-300 px-2 py-2 text-right font-bold whitespace-nowrap">Saldo Awal Qty</th>
                            <th className="border-r border-slate-300 px-2 py-2 text-right font-bold whitespace-nowrap">Tambah Qty</th>
                            <th className="border-r border-slate-300 px-2 py-2 text-right font-bold whitespace-nowrap">Kurang Qty</th>
                            <th className="px-2 py-2 text-left font-bold">Keterangan</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 bg-white">
                          {importPreviewData.map((row, idx) => {
                            const isValid = !!(row.kode_barang && row.nama_barang && row.satuan);
                            return (
                              <tr
                                key={idx}
                                className={`${isValid ? "hover:bg-slate-50/70" : "bg-amber-50/60"} transition-colors`}
                              >
                                <td className="border-r border-slate-200 px-2 py-1.5 text-center text-slate-500">{idx + 1}</td>
                                <td className="border-r border-slate-200 px-3 py-1.5 text-center">
                                  {isValid ? (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                      <CheckCircle2 className="w-2.5 h-2.5" />Valid
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                                      <AlertTriangle className="w-2.5 h-2.5" />Error
                                    </span>
                                  )}
                                </td>
                                <td className="border-r border-slate-200 px-3 py-1.5 text-slate-700 whitespace-nowrap">
                                  {row.kode_barang || <span className="text-rose-400 italic">kosong</span>}
                                </td>
                                <td className="border-r border-slate-200 px-3 py-1.5 text-slate-800 font-medium">
                                  {row.nama_barang || <span className="text-rose-400 italic">kosong</span>}
                                </td>
                                <td className="border-r border-slate-200 px-2 py-1.5 text-center">
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-xs">
                                    {row.satuan || "-"}
                                  </span>
                                </td>
                                <td className="border-r border-slate-200 px-2 py-1.5 text-center">{row.tahun || "-"}</td>
                                <td className="border-r border-slate-200 px-2 py-1.5 text-center text-slate-600 whitespace-nowrap text-xs">{formatTanggal(row.tanggal) || "-"}</td>
                                <td className="border-r border-slate-200 px-2 py-1.5 text-right text-slate-700 tabular-nums">{formatQty(row.saldo_awal_qty)}</td>
                                <td className="border-r border-slate-200 px-2 py-1.5 text-right text-slate-700 tabular-nums">{formatQty(row.tambah_qty)}</td>
                                <td className="border-r border-slate-200 px-2 py-1.5 text-right text-slate-700 tabular-nums">{formatQty(row.kurang_qty)}</td>
                                <td className="px-2 py-1.5 text-slate-500 text-xs">{row.keterangan || "-"}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-2xl">
              <div className="text-xs text-slate-500">
                {importPreviewData.length > 0 && (
                  <>
                    <strong className="text-emerald-700 font-bold">
                      {importPreviewData.filter((r) => r.kode_barang && r.nama_barang && r.satuan).length}
                    </strong>{" "}
                    baris valid siap diimpor
                    {importSkippedCategories > 0 && (
                      <span className="text-slate-500 ml-1">
                        &middot; {importSkippedCategories} baris kategori dilewati
                      </span>
                    )}
                    {importErrors.length > 0 && (
                      <>
                        {" \u00b7 "}
                        <strong className="text-amber-700">{importErrors.length}</strong> peringatan dilewati
                      </>
                    )}
                  </>
                )}
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setIsImportModalOpen(false);
                    setImportPreviewData([]);
                    setImportErrors([]);
                    setImportFileName("");
                    setImportSkippedCategories(0);
                  }}
                  disabled={importSubmitting}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-white transition cursor-pointer disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  onClick={handleImportSubmit}
                  disabled={
                    importSubmitting ||
                    importParsing ||
                    importPreviewData.filter((r) => r.kode_barang && r.nama_barang && r.satuan).length === 0
                  }
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {importSubmitting ? (
                    <><RefreshCw className="w-3.5 h-3.5 animate-spin" /><span>Mengimpor...</span></>
                  ) : (
                    <><Upload className="w-3.5 h-3.5" /><span>Import {importPreviewData.filter((r) => r.kode_barang && r.nama_barang && r.satuan).length} Data</span></>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
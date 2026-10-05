"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Car,
  Download,
  FileSpreadsheet,
  Plus,
  Search,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CheckSquare,
  AlertTriangle,
  X,
  MoreVertical,
  Pencil,
  Trash2,
  CheckCircle2,
  User,
} from "lucide-react";
import {
  fetchAsetKendaraan,
  fetchPegawai,
  PegawaiItem,
  createAsetKendaraan,
  updateAsetKendaraan,
  deleteAsetKendaraan,
  createAsetTidakTerpakai,
  getExportAsetKendaraanUrl,
} from "@/services/api";
import KeteranganDropdownCell from "./KeteranganDropdownCell";
import KeteranganFormInput from "./KeteranganFormInput";
import TablePemegangCombobox from "./TablePemegangCombobox";
import { getItemPemegang, saveItemPemegang, parseKet } from "@/services/photoHelper";
import { exportToExcel } from "@/services/excelExportHelper";

export interface AsetKendaraanItem {
  id: string;
  kodeAsetKendaraan: string; 
  namaKendaraan: string; 
  tahun: number; 
  register: string; 
  merkType: string; 
  kode_pegawai?: string;
  pemegang?: string; 
  pegawai?: any;
  noPolisi: string; 
  noMesin: string; 
  noBpkb: string; 
  pabrik: string; 
  noRangka: string; 
  bahan: string; 
  ukuran: string; 
  asal: string; 
  kondisi: "Baik" | "Rusak" | "Rusak Berat" | "Aset Tidak Terpakai";
  jumlah: number;
  nilai: number;
  ket: string; 
  createdAt?: string; 
}

const INITIAL_KENDARAAN: AsetKendaraanItem[] = [];

const formatWaktuInput = (rawDate?: string | null): string => {
  if (!rawDate || rawDate === "-" || rawDate === "undefined") return "-";
  try {
    const clean = rawDate.trim();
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
    return rawDate;
  } catch {
    return rawDate;
  }
};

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

  const selectedItem = options.find((opt) => opt.value.toLowerCase() === value.toLowerCase());
  const displayLabel = selectedItem ? selectedItem.label : defaultLabel;
  const filtered = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          setSearch("");
        }}
        className="px-3.5 py-2 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer transition-all shadow-2xs flex items-center gap-2 max-w-[200px]"
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 sm:left-0 top-full mt-1 min-w-[170px] bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-2 animate-in fade-in zoom-in-95 duration-100">
          {searchable && (
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              autoFocus
              className="w-full px-2.5 py-1.5 mb-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-blue-500"
            />
          )}
          <div className="max-h-48 overflow-y-auto space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onChange("semua");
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
                const isSelected = value.toLowerCase() === opt.value.toLowerCase();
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
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && (
                      <span className="text-blue-600 font-bold text-xs">✓</span>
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

function CustomSelect({
  value,
  onChange,
  options,
  placeholder = "Pilih...",
}: {
  value: string;
  onChange: (val: string) => void;
  options: { label: string; value: string }[];
  placeholder?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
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

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full h-9 pl-3 pr-7 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 text-left focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs cursor-pointer relative flex items-center"
      >
        <span className={`block truncate ${selectedOption ? "text-slate-800" : "text-slate-400"}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-50 max-h-48 overflow-y-auto p-1.5 animate-in fade-in zoom-in-95 duration-100">
          {options.map((opt) => {
            const isSelected = opt.value === value;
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
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span>{opt.label}</span>
                {isSelected && (
                  <span className="text-blue-600 font-bold text-xs">✓</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// SEARCHABLE DROPDOWN COMPONENT (SAME DESIGN AS CUSTOM SELECT WITH INTEGRATED SEARCH)
function SearchableDropdown({
  value,
  onChange,
  options,
  placeholder = "Pilih...",
  searchPlaceholder = "Cari...",
  allowCustom = false,
}: {
  value: string;
  onChange: (val: string) => void;
  options: { label: string; value: string; sublabel?: string }[];
  placeholder?: string;
  searchPlaceholder?: string;
  allowCustom?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const selectedOption = options.find((opt) => opt.value === value || opt.label === value);

  const filteredOptions = options.filter((opt) => {
    const term = searchTerm.toLowerCase();
    return (
      opt.label.toLowerCase().includes(term) ||
      (opt.sublabel && opt.sublabel.toLowerCase().includes(term))
    );
  });

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => {
          setIsOpen((prev) => !prev);
          setSearchTerm("");
        }}
        className="w-full h-9 pl-3 pr-7 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 text-left focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs cursor-pointer relative flex items-center"
      >
        <span className={`block truncate ${value && value !== "-" ? "text-slate-800" : "text-slate-400"}`}>
          {selectedOption ? selectedOption.label : (value && value !== "-" ? value : placeholder)}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-1.5 animate-in fade-in zoom-in-95 duration-100 flex flex-col max-h-56">
          <div className="relative mb-1 px-0.5">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full h-7 pl-7 pr-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
            />
          </div>

          <div className="overflow-y-auto max-h-40 space-y-0.5 pr-0.5">
            {value && value !== "-" && (
              <div
                onClick={() => {
                  onChange("-");
                  setIsOpen(false);
                  setSearchTerm("");
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs text-rose-600 hover:bg-rose-50 cursor-pointer font-medium transition-colors"
              >
                Hapus Pilihan (Kosongkan)
              </div>
            )}

            {allowCustom && searchTerm.trim() && !options.some((o) => o.value.toLowerCase() === searchTerm.trim().toLowerCase()) && (
              <div
                onClick={() => {
                  onChange(searchTerm.trim());
                  setIsOpen(false);
                  setSearchTerm("");
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs bg-blue-50 text-blue-700 font-bold hover:bg-blue-100 cursor-pointer transition-colors"
              >
                + Gunakan "{searchTerm.trim()}"
              </div>
            )}

            {filteredOptions.length === 0 && (!allowCustom || !searchTerm.trim()) ? (
              <div className="px-2.5 py-2 text-xs text-slate-400 text-center italic">
                Tidak ada pilihan
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value || opt.label === value;
                return (
                  <div
                    key={opt.value}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setSearchTerm("");
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors flex items-center justify-between ${
                      isSelected
                        ? "bg-blue-50 text-blue-700 font-bold"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="truncate">
                      <span>{opt.label}</span>
                      {opt.sublabel && (
                        <span className="text-[10px] text-slate-400 ml-1.5 font-normal">
                          ({opt.sublabel})
                        </span>
                      )}
                    </div>
                    {isSelected && <span className="text-blue-600 font-bold text-xs shrink-0 ml-1">✓</span>}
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

function TableKondisiDropdown({
  value,
  onChange,
}: {
  value: "Baik" | "Rusak" | "Rusak Berat" | "Aset Tidak Terpakai" | string;
  onChange: (val: "Baik" | "Rusak" | "Rusak Berat" | "Aset Tidak Terpakai") => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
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

  const options: { label: string; value: "Baik" | "Rusak" | "Rusak Berat" | "Aset Tidak Terpakai" }[] = [
    { label: "Baik", value: "Baik" },
    { label: "Rusak", value: "Rusak" },
    { label: "Rusak Berat", value: "Rusak Berat" },
    { label: "Aset Tidak Terpakai", value: "Aset Tidak Terpakai" },
  ];

  return (
    <div ref={containerRef} className="relative inline-block text-center mx-auto">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 font-semibold text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none cursor-pointer transition-all shadow-2xs flex items-center justify-between gap-1.5 min-w-[130px]"
      >
        <span className="truncate">{value || "Pilih Kondisi"}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1 min-w-[160px] bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-1.5 animate-in fade-in zoom-in-95 duration-100 text-left">
          <div className="space-y-0.5">
            {options.map((opt) => {
              const isSelected = value === opt.value;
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
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{opt.label}</span>
                  {isSelected && (
                    <span className="text-blue-600 font-bold text-xs">✓</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

import { UserAccount } from "./LoginView";

export default function AsetKendaraanView({
  currentUser,
  extraItems = [],
  onOpenImportModal,
}: {
  currentUser?: UserAccount | null;
  extraItems?: AsetKendaraanItem[];
  onOpenImportModal?: () => void;
}) {
  // Check Admin role (from prop or session storage fallback)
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

  const [kendaraanItems, setKendaraanItems] = useState<AsetKendaraanItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiPagination, setApiPagination] = useState<{ current_page: number; per_page: number; total_data: number; total_pages: number } | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedKondisi, setSelectedKondisi] = useState<string>("semua");
  const [selectedTahun, setSelectedTahun] = useState<string>("semua");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [perPage, setPerPage] = useState<number>(10);
  const [isModalKendaraanOpen, setIsModalKendaraanOpen] = useState<boolean>(false);
  const [pegawaiList, setPegawaiList] = useState<PegawaiItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Dynamic Year Options for Filter (Supports future years and any year from items)
  const availableYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const yearsSet = new Set<number>();

    // Standard generated range: from (currentYear + 5) down to 1990
    for (let y = currentYear + 5; y >= 1990; y--) {
      yearsSet.add(y);
    }

    // Include any distinct years from loaded backend items
    kendaraanItems.forEach((item) => {
      const yr = Number(item.tahun);
      if (!isNaN(yr) && yr > 1900 && yr < 2100) {
        yearsSet.add(yr);
      }
    });

    if (extraItems && extraItems.length > 0) {
      extraItems.forEach((item) => {
        const yr = Number(item.tahun);
        if (!isNaN(yr) && yr > 1900 && yr < 2100) {
          yearsSet.add(yr);
        }
      });
    }

    return Array.from(yearsSet)
      .sort((a, b) => b - a)
      .map((y) => ({ label: y.toString(), value: y.toString() }));
  }, [kendaraanItems, extraItems]);

  // ACTION MENU & MODAL STATES
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<(Omit<AsetKendaraanItem, "jumlah" | "nilai" | "tahun"> & { jumlah: number | string; nilai: number | string; tahun: number | string }) | null>(null);
  const [deletingItem, setDeletingItem] = useState<AsetKendaraanItem | null>(null);

  const [newKendaraan, setNewKendaraan] = useState({
    kodeAsetKendaraan: "",
    namaKendaraan: "",
    tahun: "" as number | string,
    register: "",
    merkType: "",
    pemegang: "",
    noPolisi: "",
    noMesin: "",
    noBpkb: "",
    pabrik: "",
    noRangka: "",
    bahan: "",
    ukuran: "",
    asal: "",
    kondisi: "Baik" as "Baik" | "Rusak" | "Rusak Berat" | "Aset Tidak Terpakai",
    jumlah: "" as number | string,
    nilai: "" as number | string,
    ket: "",
  });

  const resetNewKendaraanForm = () => {
    setNewKendaraan({
      kodeAsetKendaraan: "",
      namaKendaraan: "",
      tahun: "",
      register: "",
      merkType: "",
      pemegang: "",
      noPolisi: "",
      noMesin: "",
      noBpkb: "",
      pabrik: "",
      noRangka: "",
      bahan: "",
      ukuran: "",
      asal: "",
      kondisi: "Baik",
      jumlah: "",
      nilai: "",
      ket: "",
    });
  };

  const loadDataFromApi = async () => {
    setIsLoading(true);
    try {
      const [res, resPegawai] = await Promise.all([
        fetchAsetKendaraan({
          search: searchQuery,
          kondisi: selectedKondisi,
          tahun: selectedTahun === "semua" ? undefined : selectedTahun,
          page: currentPage,
          per_page: perPage,
        }),
        fetchPegawai({ per_page: "all" }).catch(() => null),
      ]);

      if (resPegawai) {
        const rawP = Array.isArray((resPegawai as any)?.data)
          ? (resPegawai as any).data
          : Array.isArray((resPegawai as any)?.data?.data)
          ? (resPegawai as any).data.data
          : Array.isArray(resPegawai)
          ? resPegawai
          : [];
        setPegawaiList(rawP);
      }

      const rawList = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.data)
        ? res.data.data
        : [];

      if (rawList.length > 0 || (res && res.success)) {
        const mapped: AsetKendaraanItem[] = rawList.map((item: any) => ({
          id: item.kode_aset_kendaraan,
          kodeAsetKendaraan: item.kode_aset_kendaraan,
          namaKendaraan: item.nama_kendaraan,
          tahun: Number(item.tahun) || 2024,
          register: item.register || "-",
          merkType: item.merk_type || "-",
          kode_pegawai: item.kode_pegawai || undefined,
          pemegang: item.pemegang || getItemPemegang(item.kode_aset_kendaraan, "-"),
          pegawai: item.pegawai || undefined,
          noPolisi: item.no_polisi || "-",
          noMesin: item.no_mesin || "-",
          noBpkb: item.no_bpkb || "-",
          pabrik: item.pabrik || "-",
          noRangka: item.no_rangka || "-",
          bahan: item.bahan || "-",
          ukuran: item.ukuran || "-",
          asal: item.asal || "-",
          kondisi: (item.kondisi || "Baik") as "Baik" | "Rusak" | "Rusak Berat" | "Aset Tidak Terpakai",
          jumlah: Number(item.jumlah) || 1,
          nilai: Number(item.nilai) || 0,
          ket: item.ket || "",
          createdAt: item.created_at || "-",
        }));

        if (extraItems.length > 0) {
          const existingIds = new Set(mapped.map((i) => i.id));
          const existingKodes = new Set(mapped.map((i) => i.kodeAsetKendaraan));
          const extraNew = extraItems.filter((i) => !existingIds.has(i.id) && !existingKodes.has(i.kodeAsetKendaraan));
          setKendaraanItems([...extraNew, ...mapped]);
        } else {
          setKendaraanItems(mapped);
        }

        if (res.pagination) {
          setApiPagination(res.pagination);
        }
      }
    } catch (err) {
      console.warn("Failed to load aset kendaraan from API, using local state", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDataFromApi();
  }, [searchQuery, selectedKondisi, selectedTahun, currentPage, perPage]);


  // Close floating menu on document click
  useEffect(() => {
    const handleGlobalClick = () => setOpenMenuId(null);
    window.addEventListener("click", handleGlobalClick);
    return () => window.removeEventListener("click", handleGlobalClick);
  }, []);

  const formatRupiah = (val: number) => {
    return "Rp " + val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const metricsKendaraan = useMemo(() => {
    const totalUnit = kendaraanItems.reduce((acc, curr) => acc + curr.jumlah, 0);
    const totalNilai = kendaraanItems.reduce(
      (acc, curr) => acc + curr.jumlah * curr.nilai,
      0
    );
    const totalJenis = new Set(kendaraanItems.map((i) => i.namaKendaraan)).size;
    let baikCount = 0;
    let perbaikanCount = 0;

    kendaraanItems.forEach((item) => {
      if (item.kondisi === "Baik") baikCount += item.jumlah;
      else perbaikanCount += item.jumlah;
    });

    return { totalUnit, totalNilai, totalJenis, baikCount, perbaikanCount };
  }, [kendaraanItems]);

  const filteredKendaraan = useMemo(() => {
    return kendaraanItems.filter((item) => {
      const matchSearch =
        searchQuery === "" ||
        item.namaKendaraan.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.kodeAsetKendaraan.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.noPolisi.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.merkType.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.pabrik.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.asal.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.pemegang && item.pemegang.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchKondisi =
        selectedKondisi === "semua" ||
        item.kondisi.toLowerCase() === selectedKondisi.toLowerCase();

      const matchTahun =
        selectedTahun === "semua" || item.tahun.toString() === selectedTahun;

      return matchSearch && matchKondisi && matchTahun;
    });
  }, [kendaraanItems, searchQuery, selectedKondisi, selectedTahun]);

  const itemsPerPage = perPage;
  const totalDataCount = apiPagination ? apiPagination.total_data : filteredKendaraan.length;
  const totalPages = apiPagination ? apiPagination.total_pages : (Math.ceil(totalDataCount / itemsPerPage) || 1);
  
  const paginatedList = useMemo(() => {
    if (apiPagination) return filteredKendaraan;
    const start = (currentPage - 1) * itemsPerPage;
    return filteredKendaraan.slice(start, start + itemsPerPage);
  }, [filteredKendaraan, currentPage, apiPagination, itemsPerPage]);


  const resetFilters = () => {
    setSearchQuery("");
    setSelectedKondisi("semua");
    setSelectedTahun("semua");
    setCurrentPage(1);
  };

  const handleAddKendaraanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const kodeNum = (kendaraanItems.length + 1).toString().padStart(3, "0");
    const autoKode = newKendaraan.kodeAsetKendaraan || `KND-${kodeNum}`;

    const payload = {
      kode_aset_kendaraan: autoKode,
      nama_kendaraan: newKendaraan.namaKendaraan || "Kendaraan Baru",
      tahun: Number(newKendaraan.tahun) || new Date().getFullYear(),
      register: newKendaraan.register || `REG-KND-2024-${kodeNum}`,
      merk_type: newKendaraan.merkType || "Standard",
      pemegang: newKendaraan.pemegang || "-",
      no_polisi: newKendaraan.noPolisi || "-",
      no_mesin: newKendaraan.noMesin || "-",
      no_bpkb: newKendaraan.noBpkb || "-",
      pabrik: newKendaraan.pabrik || "-",
      no_rangka: newKendaraan.noRangka || "-",
      bahan: newKendaraan.bahan || "-",
      ukuran: newKendaraan.ukuran || "-",
      asal: newKendaraan.asal || "Pembelian APBD",
      kondisi: newKendaraan.kondisi,
      jumlah: Number(newKendaraan.jumlah) || 1,
      nilai: Number(newKendaraan.nilai) || 0,
      ket: newKendaraan.ket || "",
    };

    saveItemPemegang(autoKode, newKendaraan.pemegang || "-");

    try {
      await createAsetKendaraan(payload);
      showToast(`Kendaraan (${payload.nama_kendaraan}) berhasil ditambahkan!`);
      setIsModalKendaraanOpen(false);
      resetNewKendaraanForm();
      loadDataFromApi();
    } catch (err) {
      console.warn("API create error, using local fallback", err);
      const itemToAdd: AsetKendaraanItem = {
        id: autoKode,
        kodeAsetKendaraan: autoKode,
        namaKendaraan: payload.nama_kendaraan,
        tahun: payload.tahun,
        register: payload.register,
        merkType: payload.merk_type,
        pemegang: newKendaraan.pemegang || "-",
        noPolisi: payload.no_polisi,
        noMesin: payload.no_mesin,
        noBpkb: payload.no_bpkb,
        pabrik: payload.pabrik,
        noRangka: payload.no_rangka,
        bahan: payload.bahan,
        ukuran: payload.ukuran,
        asal: payload.asal,
        kondisi: newKendaraan.kondisi,
        jumlah: payload.jumlah,
        nilai: payload.nilai,
        ket: payload.ket,
        createdAt: `${String(new Date().getDate()).padStart(2, '0')}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${new Date().getFullYear()}`,
      };
      setKendaraanItems([itemToAdd, ...kendaraanItems]);
      setIsModalKendaraanOpen(false);
      resetNewKendaraanForm();
      showToast(`Kendaraan (${itemToAdd.namaKendaraan}) berhasil ditambahkan!`);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    if (editingItem.kondisi === "Aset Tidak Terpakai") {
      try {
        await createAsetTidakTerpakai({
          jenis_aset: "Kendaraan",
          kode_aset: editingItem.kodeAsetKendaraan,
          nama_aset: editingItem.namaKendaraan,
          nomor_register: editingItem.register || "-",
          merk_type: editingItem.merkType || "-",
          ruangan_or_no_polisi: editingItem.noPolisi || editingItem.register || "-",
          no_polisi: editingItem.noPolisi || "-",
          no_mesin: editingItem.noMesin || "-",
          no_bpkb: editingItem.noBpkb || "-",
          pabrik: editingItem.pabrik || "-",
          no_rangka: editingItem.noRangka || "-",
          pemegang: editingItem.pemegang || "-",
          tahun: Number(editingItem.tahun),
          ukuran: editingItem.ukuran || "-",
          bahan: editingItem.bahan || "-",
          asal: editingItem.asal || "-",
          kondisi: "Aset Tidak Terpakai",
          jumlah: Number(editingItem.jumlah) || 1,
          alasan_penarikan: "Rusak Berat",
          tanggal_penarikan: new Date().toISOString().slice(0, 10),
          status: "Diarsipkan",
          nilai_aset: (Number(editingItem.nilai) || 0) * (Number(editingItem.jumlah) || 1),
          ket: editingItem.ket || "Dipindahkan dari Aset Kendaraan",
        });
        await deleteAsetKendaraan(editingItem.kodeAsetKendaraan).catch(() => null);
      } catch (err) {
        console.warn("API transfer error, doing local transfer", err);
      }

      setKendaraanItems((prev) => prev.filter((i) => i.id !== editingItem.id));
      showToast(`Aset Kendaraan (${editingItem.namaKendaraan}) berhasil dipindahkan ke Aset Tidak Terpakai!`);
      setEditingItem(null);
      return;
    }

    const payload = {
      kode_aset_kendaraan: editingItem.kodeAsetKendaraan,
      nama_kendaraan: editingItem.namaKendaraan,
      tahun: Number(editingItem.tahun),
      register: editingItem.register,
      merk_type: editingItem.merkType,
      pemegang: editingItem.pemegang || "-",
      no_polisi: editingItem.noPolisi,
      no_mesin: editingItem.noMesin,
      no_bpkb: editingItem.noBpkb,
      pabrik: editingItem.pabrik,
      no_rangka: editingItem.noRangka,
      bahan: editingItem.bahan,
      ukuran: editingItem.ukuran,
      asal: editingItem.asal,
      kondisi: editingItem.kondisi,
      jumlah: Number(editingItem.jumlah),
      nilai: Number(editingItem.nilai),
      ket: editingItem.ket,
    };

    saveItemPemegang(editingItem.id, editingItem.pemegang || "-");

    try {
      await updateAsetKendaraan(editingItem.kodeAsetKendaraan, payload);
      showToast(`Data kendaraan (${editingItem.namaKendaraan}) berhasil diperbarui!`);
      setEditingItem(null);
      loadDataFromApi();
    } catch (err) {
      console.warn("API update error, using local fallback", err);
      setKendaraanItems((prev) =>
        prev.map((i) =>
          i.id === editingItem.id
            ? {
                ...editingItem,
                jumlah: Math.max(1, Number(editingItem.jumlah) || 1),
                nilai: Number(editingItem.nilai) || 0,
                tahun: Number(editingItem.tahun) || 2024,
              }
            : i
        )
      );
      showToast(`Data kendaraan (${editingItem.namaKendaraan}) berhasil diperbarui!`);
      setEditingItem(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!isAdmin) {
      showToast("Hanya Admin yang memiliki hak akses untuk menghapus data aset.");
      setDeletingItem(null);
      return;
    }
    if (!deletingItem) return;

    try {
      await deleteAsetKendaraan(deletingItem.kodeAsetKendaraan);
      showToast(`Kendaraan (${deletingItem.namaKendaraan}) telah dihapus.`);
      setDeletingItem(null);
      loadDataFromApi();
    } catch (err) {
      console.warn("API delete error, using local fallback", err);
      setKendaraanItems((prev) => prev.filter((i) => i.id !== deletingItem.id));
      showToast(`Kendaraan (${deletingItem.namaKendaraan}) telah dihapus dari inventaris.`);
      setDeletingItem(null);
    }
  };

  const handleQuickChangePemegang = async (id: string, selectedPegawai: PegawaiItem | null) => {
    const newName = selectedPegawai ? selectedPegawai.nama_pegawai : "-";
    const newKode = selectedPegawai ? selectedPegawai.kode_pegawai : null;

    setKendaraanItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              pemegang: newName,
              kode_pegawai: newKode || undefined,
              pegawai: selectedPegawai || undefined,
            }
          : item
      )
    );

    const itemToUpdate = kendaraanItems.find((b) => b.id === id);
    const itemName = itemToUpdate?.namaKendaraan || "Aset Kendaraan";

    try {
      await updateAsetKendaraan(itemToUpdate?.kodeAsetKendaraan || id, { kode_pegawai: newKode });
      showToast(`Pemegang/Driver "${itemName}" berhasil diubah ke ${newName !== "-" ? newName : "Tidak ada pemegang"}`);
    } catch (err) {
      console.warn("Failed to update pemegang:", err);
      showToast("Gagal menyimpan perubahan pemegang ke server.");
    }
  };

  const handleQuickChangeKondisi = async (
    id: string,
    newKondisi: "Baik" | "Rusak" | "Rusak Berat" | "Aset Tidak Terpakai"
  ) => {
    const itemToUpdate = kendaraanItems.find((b) => b.id === id);
    if (!itemToUpdate) return;

    if (newKondisi === "Aset Tidak Terpakai") {
      try {
        await createAsetTidakTerpakai({
          jenis_aset: "Kendaraan",
          kode_aset: itemToUpdate.kodeAsetKendaraan,
          nama_aset: itemToUpdate.namaKendaraan,
          nomor_register: itemToUpdate.register || "-",
          merk_type: itemToUpdate.merkType || "-",
          ruangan_or_no_polisi: itemToUpdate.noPolisi || itemToUpdate.register || "-",
          no_polisi: itemToUpdate.noPolisi || "-",
          no_mesin: itemToUpdate.noMesin || "-",
          no_bpkb: itemToUpdate.noBpkb || "-",
          pabrik: itemToUpdate.pabrik || "-",
          no_rangka: itemToUpdate.noRangka || "-",
          pemegang: itemToUpdate.pemegang || "-",
          tahun: Number(itemToUpdate.tahun),
          ukuran: itemToUpdate.ukuran || "-",
          bahan: itemToUpdate.bahan || "-",
          asal: itemToUpdate.asal || "-",
          kondisi: "Aset Tidak Terpakai",
          jumlah: itemToUpdate.jumlah,
          alasan_penarikan: "Rusak Berat",
          tanggal_penarikan: new Date().toISOString().slice(0, 10),
          status: "Diarsipkan",
          nilai_aset: itemToUpdate.nilai * itemToUpdate.jumlah,
          ket: itemToUpdate.ket || "Dipindahkan dari Aset Kendaraan",
        });
        await deleteAsetKendaraan(itemToUpdate.kodeAsetKendaraan).catch(() => null);
      } catch (err) {
        console.warn("API transfer error, doing local transfer", err);
      }

      setKendaraanItems((prev) => prev.filter((item) => item.id !== id));
      showToast(`Aset Kendaraan (${itemToUpdate.namaKendaraan}) berhasil dipindahkan ke Aset Tidak Terpakai!`);
      return;
    }

    setKendaraanItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, kondisi: newKondisi } : item))
    );

    const payload = {
      kode_aset_kendaraan: itemToUpdate.kodeAsetKendaraan,
      nama_kendaraan: itemToUpdate.namaKendaraan,
      no_polisi: itemToUpdate.noPolisi,
      merk_type: itemToUpdate.merkType,
      tahun: Number(itemToUpdate.tahun),
      no_mesin: itemToUpdate.noMesin,
      no_bpkb: itemToUpdate.noBpkb,
      pabrik: itemToUpdate.pabrik,
      no_rangka: itemToUpdate.noRangka,
      bahan: itemToUpdate.bahan,
      ukuran: itemToUpdate.ukuran,
      asal: itemToUpdate.asal,
      kondisi: newKondisi,
      jumlah: Number(itemToUpdate.jumlah),
      nilai: Number(itemToUpdate.nilai),
      ket: itemToUpdate.ket,
    };
    await updateAsetKendaraan(itemToUpdate.kodeAsetKendaraan, payload).catch(() => null);
    showToast(`Kondisi kendaraan berhasil diubah menjadi "${newKondisi}"`);
  };

  const handleUpdateItemKet = async (id: string, newFormattedKet: string) => {
    setKendaraanItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ket: newFormattedKet } : item))
    );

    const itemToUpdate = kendaraanItems.find((b) => b.id === id);
    if (itemToUpdate) {
      const payload = {
        kode_aset_kendaraan: itemToUpdate.kodeAsetKendaraan,
        nama_kendaraan: itemToUpdate.namaKendaraan,
        tahun: Number(itemToUpdate.tahun),
        register: itemToUpdate.register,
        merk_type: itemToUpdate.merkType,
        no_polisi: itemToUpdate.noPolisi,
        no_mesin: itemToUpdate.noMesin,
        no_bpkb: itemToUpdate.noBpkb,
        pabrik: itemToUpdate.pabrik,
        no_rangka: itemToUpdate.noRangka,
        bahan: itemToUpdate.bahan,
        ukuran: itemToUpdate.ukuran,
        asal: itemToUpdate.asal,
        kondisi: itemToUpdate.kondisi,
        jumlah: Number(itemToUpdate.jumlah),
        nilai: Number(itemToUpdate.nilai),
        ket: newFormattedKet,
      };
      await updateAsetKendaraan(itemToUpdate.kodeAsetKendaraan, payload).catch(() => null);
    }
    showToast("Keterangan & foto berhasil diperbarui!");
  };

  const exportCSV = async () => {
    try {
      let allItems = kendaraanItems;
      try {
        const resAll = await fetchAsetKendaraan({
          search: searchQuery || undefined,
          kondisi: selectedKondisi === "semua" ? undefined : selectedKondisi,
          tahun: selectedTahun === "semua" ? undefined : selectedTahun,
          page: 1,
          per_page: 10000,
        });
        if (resAll && resAll.data && Array.isArray(resAll.data) && resAll.data.length > 0) {
          const mapped: AsetKendaraanItem[] = resAll.data.map((item: any) => ({
            id: item.kode_aset_kendaraan,
            kodeAsetKendaraan: item.kode_aset_kendaraan,
            namaKendaraan: item.nama_kendaraan,
            tahun: Number(item.tahun) || 2024,
            register: item.register || "-",
            merkType: item.merk_type || "-",
            pemegang: item.pemegang || getItemPemegang(item.kode_aset_kendaraan, "-"),
            noPolisi: item.no_polisi || "-",
            noMesin: item.no_mesin || "-",
            noBpkb: item.no_bpkb || "-",
            pabrik: item.pabrik || "-",
            noRangka: item.no_rangka || "-",
            bahan: item.bahan || "-",
            ukuran: item.ukuran || "-",
            asal: item.asal || "-",
            kondisi: (item.kondisi || "Baik") as "Baik" | "Rusak" | "Rusak Berat" | "Aset Tidak Terpakai",
            jumlah: Number(item.jumlah) || 1,
            nilai: Number(item.nilai) || 0,
            ket: item.ket || "",
            createdAt: item.created_at || "-",
          }));
          allItems = mapped;
        }
      } catch (err) {
        console.warn("API all-data fetch error, falling back to loaded state", err);
      }

      const finalItems = allItems.filter((item) => {
        const matchSearch =
          searchQuery === "" ||
          item.namaKendaraan.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.kodeAsetKendaraan.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.noPolisi.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.merkType.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.pabrik.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.asal.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (item.pemegang && item.pemegang.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchKondisi =
          selectedKondisi === "semua" ||
          item.kondisi.toLowerCase() === selectedKondisi.toLowerCase();

        const matchTahun =
          selectedTahun === "semua" || item.tahun.toString() === selectedTahun;

        return matchSearch && matchKondisi && matchTahun;
      });

      if (finalItems.length === 0) {
        showToast("Tidak ada data aset kendaraan yang sesuai filter untuk diekspor.");
        return;
      }

      const headers = [
        "NO",
        "KODE ASET KENDARAAN",
        "NAMA KENDARAAN",
        "TAHUN",
        "REGISTER",
        "MERK / TYPE",
        "PEMEGANG / DRIVER",
        "NO. POLISI",
        "NO. MESIN",
        "NO. BPKB",
        "PABRIK",
        "NO. RANGKA",
        "BAHAN",
        "UKURAN",
        "ASAL USUL",
        "KONDISI",
        "JUMLAH",
        "NILAI ASET (RP)",
        "TOTAL NILAI (RP)",
        "KETERANGAN",
        "WAKTU INPUT",
      ];

      const rows = finalItems.map((item, index) => [
        index + 1,
        item.kodeAsetKendaraan || "-",
        item.namaKendaraan || "-",
        item.tahun || "-",
        item.register || "-",
        item.merkType || "-",
        item.pemegang || "-",
        item.noPolisi || "-",
        item.noMesin || "-",
        item.noBpkb || "-",
        item.pabrik || "-",
        item.noRangka || "-",
        item.bahan || "-",
        item.ukuran || "-",
        item.asal || "-",
        item.kondisi || "Baik",
        Number(item.jumlah) || 1,
        Number(item.nilai) || 0,
        (Number(item.nilai) || 0) * (Number(item.jumlah) || 1),
        parseKet(item.ket).text || "-",
        item.createdAt || "-",
      ]);

      const filterSuffix = selectedTahun !== "semua" ? `_tahun_${selectedTahun}` : "";
      const filename = `aset_kendaraan${filterSuffix}_${new Date().toISOString().slice(0, 10)}`;

      exportToExcel({
        filename,
        sheetName: "Aset Kendaraan",
        headers,
        rows,
      });

      showToast(`Berhasil mengunduh ${finalItems.length} data Aset Kendaraan ke Excel (.xlsx)!`);
    } catch (err) {
      console.error("Export error", err);
      showToast("Gagal mengekspor data ke Excel.");
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900/95 backdrop-blur-sm text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-medium animate-in fade-in slide-in-from-bottom-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100 shadow-2xs">
            <Car className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Aset Kendaraan
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                {totalDataCount} Armada
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tata kelola dan pencatatan inventaris aset kendaraan dinas dan operasional
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          {onOpenImportModal && (
            <button
              onClick={onOpenImportModal}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Import Excel</span>
            </button>
          )}

          <button
            onClick={exportCSV}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Export Excel</span>
          </button>

          <button
            onClick={() => {
              resetNewKendaraanForm();
              setIsModalKendaraanOpen(true);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kendaraan</span>
          </button>
        </div>
      </div>

      {/* FILTER & TABLE CONTAINER */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
        {/* FILTER TOOLBAR */}
        <div className="p-4 border-b border-slate-100 space-y-3 bg-slate-50/50">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari Kode, Nama Kendaraan, No. Polisi, Merk, Pabrik, atau Asal"
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FilterSelectDropdown
                value={selectedKondisi}
                onChange={(val) => {
                  setSelectedKondisi(val);
                  setCurrentPage(1);
                }}
                defaultLabel="Semua Kondisi"
                options={[
                  { label: "Baik", value: "baik" },
                  { label: "Rusak", value: "rusak" },
                  { label: "Rusak Berat", value: "rusak berat" },
                  { label: "Aset Tidak Terpakai", value: "aset tidak terpakai" },
                ]}
              />

              <FilterSelectDropdown
                value={selectedTahun}
                onChange={(val) => {
                  setSelectedTahun(val);
                  setCurrentPage(1);
                }}
                defaultLabel="Semua Tahun"
                searchable={true}
                searchPlaceholder="Cari tahun..."
                options={availableYears}
              />
            </div>
          </div>

          <div className="flex items-center justify-end">
            <button
              onClick={resetFilters}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filter</span>
            </button>
          </div>
        </div>

        {/* ELEGANT TABLE MATCHING ALL 17 DATABASE ATTRIBUTES INDIVIDUALLY */}
        <div className="overflow-x-auto min-h-[220px] pb-16">
          <table className="w-full text-center border-collapse whitespace-nowrap">
            <thead className="bg-[#f8fafc] border-b border-slate-200 text-xs font-bold text-slate-700 select-none">
              <tr className="border-b border-slate-200 text-xs font-bold text-slate-700">
                <th className="py-3 px-3.5 border-r border-slate-200 text-center w-12">No</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">KODE ASET</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NAMA ASET</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">JENIS</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">TAHUN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">REGISTER</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">MERK / TYPE</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">PEMEGANG / DRIVER</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NO. POLISI</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NO. MESIN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">BPKB</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">PABRIK</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NO. RANGKA</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">BAHAN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">UKURAN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">ASAL</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">KONDISI</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">JUMLAH</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NILAI ASET</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">KET</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">WAKTU INPUT</th>
                <th className="py-3 px-3.5 text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={22}
                    className="py-16 text-center text-slate-500 bg-white"
                  >
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs font-semibold text-slate-600">
                        Memuat data aset kendaraan...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : paginatedList.length === 0 ? (
                <tr>
                  <td
                    colSpan={22}
                    className="py-10 text-center text-slate-500 font-medium"
                  >
                    Tidak ada kendaraan yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                paginatedList.map((item, index) => (
                  <tr
                    key={item.id}
                    className="hover:bg-blue-50/40 transition-colors border-b border-slate-200 text-center"
                  >
                    {/* NO */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-600 text-xs text-center w-12 tabular-nums">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>

                    {/* 1. KODE ASET */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-800 text-xs text-center tabular-nums">
                      {item.kodeAsetKendaraan}
                    </td>

                    {/* 2. NAMA ASET */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 text-xs text-center">
                      {item.namaKendaraan}
                    </td>

                    {/* 3. JENIS */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">
                      Kendaraan
                    </td>

                    {/* 3. TAHUN */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-800 text-center">
                      {item.tahun}
                    </td>

                    {/* 4. REGISTER */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-medium text-slate-700 text-xs text-center tabular-nums">
                      {item.register || "-"}
                    </td>

                    {/* 5. MERK / TYPE */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-medium text-slate-800 text-center">
                      {item.merkType || "-"}
                    </td>

                    {/* PEMEGANG / DRIVER: INLINE COMBOBOX */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-center">
                      <div className="flex justify-center">
                        <TablePemegangCombobox
                          value={item.pemegang || "-"}
                          kodePegawai={item.kode_pegawai}
                          pegawaiList={pegawaiList}
                          placeholder="Pilih driver / pemegang..."
                          onChange={(selectedPegawai) =>
                            handleQuickChangePemegang(item.id, selectedPegawai)
                          }
                        />
                      </div>
                    </td>

                    {/* 6. NO. POLISI */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-800 text-xs text-center tabular-nums">
                      {item.noPolisi || "-"}
                    </td>

                    {/* 7. NO. MESIN */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-medium text-slate-800 text-xs text-center">
                      {item.noMesin || "-"}
                    </td>

                    {/* 8. BPKB */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-medium text-slate-800 text-xs text-center">
                      {item.noBpkb || "-"}
                    </td>

                    {/* 9. PABRIK */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-medium text-slate-800 text-center">
                      {item.pabrik || "-"}
                    </td>

                    {/* 10. NO. RANGKA */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-medium text-slate-800 text-xs text-center">
                      {item.noRangka || "-"}
                    </td>

                    {/* 11. BAHAN */}
                    <td className="py-3 px-3.5 border-r border-slate-200 text-slate-800 font-medium text-center">
                      {item.bahan || "-"}
                    </td>

                    {/* 12. UKURAN */}
                    <td className="py-3 px-3.5 border-r border-slate-200 text-slate-800 font-medium text-center">
                      {item.ukuran || "-"}
                    </td>

                    {/* 13. ASAL */}
                    <td className="py-3 px-3.5 border-r border-slate-200 text-slate-800 font-medium text-center">
                      {item.asal || "-"}
                    </td>

                    {/* 14. KONDISI */}
                    <td className="py-3 px-3.5 border-r border-slate-200 text-center">
                      <TableKondisiDropdown
                        value={item.kondisi}
                        onChange={(newKondisi) => handleQuickChangeKondisi(item.id, newKondisi)}
                      />
                    </td>

                    {/* 15. JUMLAH */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 text-center">
                      {item.jumlah} Unit
                    </td>

                    {/* 16. NILAI ASET */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 text-center">
                      {formatRupiah(item.nilai)}
                    </td>

                    {/* 17. KET */}
                    <td className="py-3 px-3.5 border-r border-slate-200 min-w-[180px] text-center">
                      <div className="flex justify-center">
                        <KeteranganDropdownCell
                          itemId={item.id}
                          itemTitle={item.namaKendaraan}
                          rawKet={item.ket}
                          onSaveKet={(newKet) => handleUpdateItemKet(item.id, newKet)}
                        />
                      </div>
                    </td>

                    {/* WAKTU INPUT */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-700 text-xs text-center tabular-nums">
                      {formatWaktuInput(item.createdAt)}
                    </td>

                    {/* AKSI */}
                    <td className="py-3 px-3.5 text-center whitespace-nowrap">
                      <div className="relative inline-block text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId(openMenuId === item.id ? null : item.id);
                          }}
                          className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
                          title="Menu Aksi"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {openMenuId === item.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-0 top-full mt-1 w-40 bg-white rounded-xl border border-slate-200 shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setEditingItem(item);
                              }}
                              className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5 text-blue-600" />
                              <span>Edit Data</span>
                            </button>

                            {/* Buat BAST Kendaraan (Admin only) */}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  const event = new CustomEvent("bastQuickCreate", {
                                    detail: {
                                      jenis_aset: "Kendaraan",
                                      kode_aset: item.kodeAsetKendaraan,
                                      nama_aset: item.namaKendaraan,
                                      nomor_register: item.register,
                                      merk_type: item.merkType,
                                      tahun: item.tahun,
                                      kondisi_saat_serah: item.kondisi,
                                      kode_pegawai: item.kode_pegawai,
                                      pemegang: item.pemegang || "",
                                      pegawai: item.pegawai,
                                      ruangan: "",
                                      no_polisi: item.noPolisi,
                                      no_mesin: item.noMesin,
                                      no_rangka: item.noRangka,
                                      no_bpkb: item.noBpkb,
                                      pabrik: item.pabrik,
                                    },
                                  });
                                  window.dispatchEvent(event);
                                }}
                                className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-indigo-700 hover:bg-indigo-50 flex items-center gap-2 transition-colors cursor-pointer border-t border-slate-100"
                              >
                                <CheckSquare className="w-3.5 h-3.5 text-indigo-500" />
                                <span>Buat BAST</span>
                              </button>
                            )}

                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setDeletingItem(item);
                                }}
                                className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition-colors cursor-pointer border-t border-slate-100"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                                <span>Hapus Data</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* FOOTER */}
        <div className="p-4 border-t border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <div>
              Menampilkan{" "}
              <span className="font-semibold text-slate-800">
                {totalDataCount === 0
                  ? 0
                  : (currentPage - 1) * itemsPerPage + 1}
              </span>
              -
              <span className="font-semibold text-slate-800">
                {Math.min(currentPage * itemsPerPage, totalDataCount)}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-slate-800">
                {totalDataCount}
              </span>{" "}
              kendaraan
            </div>

            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
              <span className="text-slate-400">Tampilkan:</span>
              <select
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 cursor-pointer outline-hidden focus:border-blue-500"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={500}>500</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600 mr-1">
              Halaman {currentPage} dari {totalPages}
            </span>

            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              className="w-8 h-8 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              disabled={currentPage >= totalPages}
              onClick={() =>
                setCurrentPage((prev) => Math.min(prev + 1, totalPages))
              }
              className="w-8 h-8 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>

      {/* MODAL EDIT DATA KENDARAAN */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <Pencil className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Edit Data Aset Kendaraan ({editingItem.kodeAsetKendaraan})
                </h3>
              </div>
              <button
                onClick={() => setEditingItem(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-3.5 text-xs max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kode Kendaraan (`kode_aset_kendaraan`)
                  </label>
                  <input
                    type="text"
                    required
                    value={editingItem.kodeAsetKendaraan}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, kodeAsetKendaraan: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    No. Polisi (`no.polisi`)
                  </label>
                  <input
                    type="text"
                    required
                    value={editingItem.noPolisi}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, noPolisi: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Kendaraan (`nama_kendaraan`)
                </label>
                <input
                  type="text"
                  required
                  value={editingItem.namaKendaraan}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, namaKendaraan: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Merk / Type (`merk/type`)
                  </label>
                  <input
                    type="text"
                    value={editingItem.merkType}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, merkType: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Pemegang / Penanggung Jawab / Driver
                  </label>
                  <SearchableDropdown
                    value={editingItem.pemegang || ""}
                    onChange={(val) =>
                      setEditingItem({ ...editingItem, pemegang: val })
                    }
                    options={pegawaiList.map((p) => ({
                      label: p.nama_pegawai,
                      value: p.nama_pegawai,
                      sublabel: p.jabatan || (p.nip ? `NIP: ${p.nip}` : undefined),
                    }))}
                    placeholder="Pilih atau cari driver..."
                    searchPlaceholder="Cari nama driver..."
                    allowCustom={true}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Pabrik (`pabrik`)
                </label>
                <input
                  type="text"
                  value={editingItem.pabrik}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, pabrik: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Ukuran / Kapasitas (`ukuran`)
                  </label>
                  <input
                    type="text"
                    value={editingItem.ukuran}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, ukuran: e.target.value })
                    }
                    placeholder="2000 cc"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Bahan Bodi/Sasis (`bahan`)
                  </label>
                  <input
                    type="text"
                    value={editingItem.bahan}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, bahan: e.target.value })
                    }
                    placeholder="Baja Monocoque"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nomor Register (`register`)
                  </label>
                  <input
                    type="text"
                    value={editingItem.register}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, register: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Asal Perolehan (`asal`)
                  </label>
                  <input
                    type="text"
                    value={editingItem.asal}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, asal: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    No. Rangka (`no.rangka`)
                  </label>
                  <input
                    type="text"
                    value={editingItem.noRangka}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, noRangka: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    No. Mesin (`no.mesin`)
                  </label>
                  <input
                    type="text"
                    value={editingItem.noMesin}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, noMesin: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    No. BPKB (`no.bpkb`)
                  </label>
                  <input
                    type="text"
                    value={editingItem.noBpkb}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, noBpkb: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tahun (`tahun`)
                  </label>
                  <input
                    type="number"
                    value={editingItem.tahun}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        tahun: parseInt(e.target.value) || 2024,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Jumlah (`jumlah`)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editingItem.jumlah}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        jumlah: e.target.value === "" ? "" : isNaN(parseInt(e.target.value, 10)) ? "" : parseInt(e.target.value, 10),
                      })
                    }
                    placeholder="1"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nilai Aset (`nilai`)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingItem.nilai === 0 ? "" : (editingItem.nilai ?? "")}
                    placeholder="0"
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        nilai: e.target.value === "" ? 0 : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kondisi Armada (`kondisi`)
                  </label>
                  <CustomSelect
                    value={editingItem.kondisi}
                    onChange={(val) =>
                      setEditingItem({
                        ...editingItem,
                        kondisi: val as any,
                      })
                    }
                    options={[
                      { label: "Baik", value: "Baik" },
                      { label: "Rusak", value: "Rusak" },
                      { label: "Rusak Berat", value: "Rusak Berat" },
                      { label: "Aset Tidak Terpakai", value: "Aset Tidak Terpakai" },
                    ]}
                  />
                </div>
              </div>

              <div>
                <KeteranganFormInput
                  label="Keterangan (ket)"
                  value={editingItem.ket}
                  itemId={editingItem.id}
                  onChange={(newKet) =>
                    setEditingItem({ ...editingItem, ket: newKet })
                  }
                  placeholder="Catatan / keterangan kendaraan..."
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-lg text-slate-700 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-2xs cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS KENDARAAN */}
      {deletingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-tight">
                    Hapus Data Kendaraan
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Konfirmasi penghapusan armada kendaraan dari inventaris
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDeletingItem(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-600 text-xs">
                Apakah Anda yakin ingin menghapus armada kendaraan{" "}
                <span className="font-bold text-slate-900">"{deletingItem.namaKendaraan}"</span> ({deletingItem.noPolisi})? Data yang dihapus tidak dapat dikembalikan.
              </p>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeletingItem(null)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-lg text-slate-700 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold shadow-2xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Hapus Kendaraan</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH KENDARAAN */}
      {isModalKendaraanOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100/80 text-blue-600 flex items-center justify-center shadow-2xs shrink-0">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-snug">
                    Tambah Data Aset Kendaraan
                  </h3>
                  <p className="text-xs text-slate-500">
                    Lengkapi identitas kendaraan, dokumen, driver, dan spesifikasi
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalKendaraanOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleAddKendaraanSubmit}
              className="p-6 space-y-4 text-xs overflow-y-auto flex-1"
            >
              {/* SECTION 1: IDENTITAS KENDARAAN */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 pb-0.5">
                  <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
                    Identitas Utama
                  </span>
                  <div className="flex-1 h-px bg-slate-100" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Kode Aset Kendaraan <span className="text-rose-500 font-bold">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={newKendaraan.kodeAsetKendaraan}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, kodeAsetKendaraan: e.target.value })
                      }
                      placeholder="Masukkan kode kendaraan..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs placeholder:font-normal placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      No. Polisi (Plat)
                    </label>
                    <input
                      type="text"
                      value={newKendaraan.noPolisi}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, noPolisi: e.target.value })
                      }
                      placeholder="Contoh: DA 1234 AB (Opsional)"
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-800 uppercase focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs placeholder:font-normal placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Nama Kendaraan <span className="text-rose-500 font-bold">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={newKendaraan.namaKendaraan}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, namaKendaraan: e.target.value })
                      }
                      placeholder="Nama kendaraan..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Merk / Tipe
                    </label>
                    <input
                      type="text"
                      value={newKendaraan.merkType}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, merkType: e.target.value })
                      }
                      placeholder="Contoh: Toyota Avanza"
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      No. Register
                    </label>
                    <input
                      type="text"
                      value={newKendaraan.register}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, register: e.target.value })
                      }
                      placeholder="Nomor register..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Pabrik
                    </label>
                    <input
                      type="text"
                      value={newKendaraan.pabrik}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, pabrik: e.target.value })
                      }
                      placeholder="Nama pabrik/pabrikan..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: PENANGGUNG JAWAB & DOKUMEN */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-2 pb-0.5">
                  <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
                    Penanggung Jawab & Dokumen
                  </span>
                  <div className="flex-1 h-px bg-slate-100" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Pemegang / Driver
                    </label>
                    <SearchableDropdown
                      value={newKendaraan.pemegang}
                      onChange={(val) =>
                        setNewKendaraan({ ...newKendaraan, pemegang: val })
                      }
                      options={pegawaiList.map((p) => ({
                        label: p.nama_pegawai,
                        value: p.nama_pegawai,
                        sublabel: p.jabatan || (p.nip ? `NIP: ${p.nip}` : undefined),
                      }))}
                      placeholder="Pilih atau cari driver..."
                      searchPlaceholder="Cari nama driver..."
                      allowCustom={true}
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      No. BPKB
                    </label>
                    <input
                      type="text"
                      value={newKendaraan.noBpkb}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, noBpkb: e.target.value })
                      }
                      placeholder="Nomor BPKB..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      No. Mesin
                    </label>
                    <input
                      type="text"
                      value={newKendaraan.noMesin}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, noMesin: e.target.value })
                      }
                      placeholder="Nomor mesin..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      No. Rangka
                    </label>
                    <input
                      type="text"
                      value={newKendaraan.noRangka}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, noRangka: e.target.value })
                      }
                      placeholder="Nomor rangka..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: KONDISI & NILAI ASET */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-2 pb-0.5">
                  <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
                    Kondisi & Nilai Aset
                  </span>
                  <div className="flex-1 h-px bg-slate-100" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Tahun Perolehan
                    </label>
                    <input
                      type="number"
                      value={newKendaraan.tahun}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, tahun: e.target.value })
                      }
                      placeholder=""
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Kondisi Kendaraan
                    </label>
                    <CustomSelect
                      value={newKendaraan.kondisi}
                      onChange={(val) =>
                        setNewKendaraan({ ...newKendaraan, kondisi: val as any })
                      }
                      options={[
                        { label: "Baik", value: "Baik" },
                        { label: "Rusak", value: "Rusak" },
                        { label: "Rusak Berat", value: "Rusak Berat" },
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Jumlah Unit
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={newKendaraan.jumlah}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, jumlah: e.target.value })
                      }
                      placeholder=""
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Nilai Aset (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newKendaraan.nilai}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, nilai: e.target.value })
                      }
                      placeholder=""
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Asal Perolehan
                    </label>
                    <input
                      type="text"
                      value={newKendaraan.asal}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, asal: e.target.value })
                      }
                      placeholder="Contoh: APBD / Hibah"
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Bahan
                    </label>
                    <input
                      type="text"
                      value={newKendaraan.bahan}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, bahan: e.target.value })
                      }
                      placeholder="Contoh: Besi, Aluminium..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Ukuran / CC
                    </label>
                    <input
                      type="text"
                      value={newKendaraan.ukuran}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, ukuran: e.target.value })
                      }
                      placeholder="Contoh: 1500 CC, Truk Besar..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 4: FOTO & KETERANGAN ASET */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-2 pb-0.5">
                  <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
                    Foto & Keterangan Aset
                  </span>
                  <div className="flex-1 h-px bg-slate-100" />
                </div>

                <KeteranganFormInput
                  label="Catatan / Keterangan Tambahan"
                  value={newKendaraan.ket}
                  onChange={(newKet) => setNewKendaraan({ ...newKendaraan, ket: newKet })}
                  placeholder="Keterangan kondisi fisik, kelengkapan, catatan operasional..."
                />
              </div>

              <div className="p-4 -mx-6 -mb-6 mt-4 border-t border-slate-100 flex items-center justify-end gap-2.5 bg-slate-50/50 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalKendaraanOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-slate-600 font-semibold text-xs cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Simpan Aset Kendaraan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* DATALIST OPTIONS FOR PEGAWAI SELECTION */}
      <datalist id="pegawai-datalist-options">
        {pegawaiList.map((p) => (
          <option key={p.kode_pegawai} value={p.nama_pegawai}>
            {p.nama_pegawai} ({p.jabatan || "Pegawai"}{p.nip ? ` - NIP: ${p.nip}` : ""})
          </option>
        ))}
      </datalist>
    </div>
  );
}

"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Layers,
  Boxes,
  Car,
  Search,
  RotateCcw,
  Download,
  FileSpreadsheet,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  RefreshCcw,
  Eye,
  Pencil,
  Trash2,
  MoreVertical,
  X,
  Calendar,
  Building,
  CheckCircle2,
  CheckSquare,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import {
  fetchAsetBarang,
  fetchAsetKendaraan,
  fetchRuangan,
  fetchPegawai,
  PegawaiItem,
  createAsetBarang,
  updateAsetBarang,
  deleteAsetBarang,
  createAsetKendaraan,
  updateAsetKendaraan,
  deleteAsetKendaraan,
  createAsetTidakTerpakai,
} from "@/services/api";
import KeteranganDropdownCell from "./KeteranganDropdownCell";
import KeteranganFormInput from "./KeteranganFormInput";
import TablePemegangCombobox from "./TablePemegangCombobox";
import { getItemPemegang, saveItemPemegang, parseKet } from "@/services/photoHelper";
import { exportToExcel } from "@/services/excelExportHelper";

export interface UnifiedInventarisItem {
  id: string;
  jenis: "Barang" | "Kendaraan";
  kodeAset: string;
  namaAset: string;
  nomorRegister: string;
  merkType: string;
  ruangan: string;
  noPolisi: string;
  kode_pegawai?: string;
  pemegang: string;
  pegawai?: any;
  tahun: number | string;
  ukuran: string;
  bahan: string;
  asal: string;
  kondisi: "Baik" | "Rusak" | "Rusak Berat" | "Aset Tidak Terpakai";
  jumlah: number;
  nilai: number;
  ket: string;
  createdAt: string;
  // Specific vehicle details
  noMesin: string;
  noBpkb: string;
  pabrik: string;
  noRangka: string;
}

import { UserAccount } from "./LoginView";

interface SemuaInventarisViewProps {
  currentUser?: UserAccount | null;
  onOpenImportModal?: () => void;
}

const PRESET_RUANGAN = [
  "Ruang Perencanaan dan Program",
  "Koprasi Disnakertran",
  "Ruang TU. Kepegawaian",
  "Ruang Kepala Dinas",
  "Ruang Sekretaris",
  "Ruang Staf Kepala Dinas",
  "Ruang Tunggu Tamu",
  "Ruang Darma Wanita",
  "Ruang Kasubag TU Umum",
  "Ruang Kasubag Keuangan & Staf",
  "Ruang Staf TU Umum",
  "Lobi",
  "Ruang Unit Layanan Disabilitas (ULD)",
  "Mushola",
  "Ruang Kasi Transmigrasi",
  "Ruang Kabid Transmigrasi",
  "Ruang Kerja Staf Transmigrasi",
  "Ruang Kabid P4 TK",
  "Ruang Kasi & Staf P4 TK",
  "Nursery Room",
];

// FILTER SELECT DROPDOWN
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
          setIsOpen(!isOpen);
          setSearch("");
        }}
        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 min-w-[140px] transition-all cursor-pointer ${
          value && value !== "semua"
            ? "bg-blue-50/80 border-blue-300 text-blue-800 shadow-2xs"
            : "bg-slate-50/80 border-slate-200 text-slate-700 hover:bg-slate-100/80"
        }`}
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform duration-150 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1 w-52 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-1.5 animate-in fade-in zoom-in-95 duration-100">
          {searchable && (
            <div className="mb-1 pb-1 border-b border-slate-100">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full px-2 py-1 text-xs bg-slate-50 rounded-md border border-slate-200 focus:outline-none focus:border-blue-500"
                autoFocus
              />
            </div>
          )}

          <div className="max-h-52 overflow-y-auto space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onChange("semua");
                setIsOpen(false);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                !value || value === "semua"
                  ? "bg-blue-50 text-blue-700 font-bold"
                  : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              {defaultLabel}
            </button>

            {filtered.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                  opt.value.toLowerCase() === value.toLowerCase()
                    ? "bg-blue-50 text-blue-700 font-bold"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// INLINE TABLE ROOM COMBOBOX
function TableRoomCombobox({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (val: string) => void;
  options: string[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(value && value !== "-" ? value : "");
  const [isEditing, setIsEditing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setInputValue(value && value !== "-" ? value : "");
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        if (isOpen) setIsOpen(false);
        if (isEditing) {
          setIsEditing(false);
          const trimmed = inputValue.trim();
          const currentVal = value && value !== "-" ? value : "";
          if (trimmed !== currentVal) {
            onChange(trimmed);
          }
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [inputValue, isEditing, isOpen, onChange, value]);

  const filtered = options.filter((opt) =>
    opt.toLowerCase().includes(inputValue.toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative inline-block text-center w-full min-w-[170px] max-w-[220px]">
      <div className="relative flex items-center">
        <input
          type="text"
          value={inputValue}
          placeholder="Pilih / ketik ruangan..."
          onFocus={() => {
            setIsOpen(true);
            setIsEditing(true);
          }}
          onChange={(e) => {
            setInputValue(e.target.value);
            setIsOpen(true);
            setIsEditing(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              setIsOpen(false);
              setIsEditing(false);
              const trimmed = inputValue.trim();
              if (trimmed !== (value && value !== "-" ? value : "")) {
                onChange(trimmed);
              }
            }
          }}
          className="w-full px-2.5 py-1.5 pr-7 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 font-semibold text-xs focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none transition-all shadow-2xs text-center placeholder:font-normal placeholder:text-slate-400"
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setIsOpen((prev) => !prev)}
          className="absolute right-1.5 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
        </button>
      </div>

      {isOpen && (
        <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1 w-64 bg-white border border-slate-200 rounded-xl shadow-xl z-50 max-h-52 overflow-y-auto p-1.5 text-left animate-in fade-in zoom-in-95 duration-100">
          <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1">
            Pilih Ruangan atau Ketik Baru
          </div>
          {inputValue.trim() && !options.some((o) => o.toLowerCase() === inputValue.trim().toLowerCase()) && (
            <button
              type="button"
              onClick={() => {
                const trimmed = inputValue.trim();
                onChange(trimmed);
                setIsOpen(false);
                setIsEditing(false);
              }}
              className="w-full text-left px-2.5 py-2 text-xs rounded-lg bg-blue-50 text-blue-700 font-bold hover:bg-blue-100 transition-colors mb-1 cursor-pointer"
            >
              + Gunakan Ruangan "{inputValue.trim()}"
            </button>
          )}
          {filtered.length === 0 ? (
            <div className="px-2.5 py-1.5 text-xs text-slate-400 italic">
              Tekan Enter untuk menyimpan "{inputValue}".
            </div>
          ) : (
            filtered.map((opt) => {
              const isSelected = opt === inputValue;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setInputValue(opt);
                    onChange(opt);
                    setIsOpen(false);
                    setIsEditing(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? "bg-blue-50 text-blue-700 font-bold"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span>{opt}</span>
                  {isSelected && <span className="text-blue-600 font-bold text-xs">✓</span>}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

// INLINE TABLE KONDISI DROPDOWN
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

// CUSTOM SELECT DROPDOWN COMPONENT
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
                {isSelected && <span className="text-blue-600 font-bold text-xs">✓</span>}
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

export default function SemuaInventarisView({
  currentUser,
  onOpenImportModal,
}: SemuaInventarisViewProps) {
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

  const [items, setItems] = useState<UnifiedInventarisItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedJenis, setSelectedJenis] = useState("semua");
  const [selectedKondisi, setSelectedKondisi] = useState("semua");
  const [selectedTahun, setSelectedTahun] = useState("semua");
  const [selectedRuangan, setSelectedRuangan] = useState("semua");
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState<number>(10);
  const [ruanganList, setRuanganList] = useState<{ id_ruangan: string; nama_ruangan: string }[]>([]);
  
  // Modals & Action Menu State
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [isAddBarangModalOpen, setIsAddBarangModalOpen] = useState(false);
  const [isAddKendaraanModalOpen, setIsAddKendaraanModalOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<UnifiedInventarisItem | null>(null);
  const [editingItem, setEditingItem] = useState<UnifiedInventarisItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<UnifiedInventarisItem | null>(null);
  const [pegawaiList, setPegawaiList] = useState<PegawaiItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New item form states
  const [newBarang, setNewBarang] = useState({
    kodeBarang: "",
    namaBarang: "",
    nomorRegister: "",
    merkType: "",
    ruangan: "",
    pemegang: "",
    tahun: "",
    bahan: "",
    ukuran: "",
    asal: "",
    kondisi: "Baik" as "Baik" | "Rusak" | "Rusak Berat",
    jumlah: "",
    nilai: "" as number | string,
    ket: "",
  });

  const resetNewBarangForm = () => {
    setNewBarang({
      kodeBarang: "",
      namaBarang: "",
      nomorRegister: "",
      merkType: "",
      ruangan: "",
      pemegang: "",
      tahun: "",
      bahan: "",
      ukuran: "",
      asal: "",
      kondisi: "Baik",
      jumlah: "",
      nilai: "",
      ket: "",
    });
  };

  const [newKendaraan, setNewKendaraan] = useState({
    kodeAset: "",
    namaKendaraan: "",
    register: "",
    merkType: "",
    noPolisi: "",
    pemegang: "",
    tahun: "",
    noMesin: "",
    noBpkb: "",
    pabrik: "",
    noRangka: "",
    bahan: "",
    ukuran: "",
    asal: "",
    kondisi: "Baik" as "Baik" | "Rusak" | "Rusak Berat",
    jumlah: "",
    nilai: "" as number | string,
    ket: "",
  });

  const resetNewKendaraanForm = () => {
    setNewKendaraan({
      kodeAset: "",
      namaKendaraan: "",
      register: "",
      merkType: "",
      noPolisi: "",
      pemegang: "",
      tahun: "",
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

  // Close dropdown action popovers when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setOpenMenuId(null);
      setIsAddMenuOpen(false);
    };
    window.addEventListener("click", handleClickOutside);
    return () => window.removeEventListener("click", handleClickOutside);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Load all assets
  const loadAllData = async () => {
    setIsLoading(true);
    try {
      const [resBarang, resKendaraan, resRuangan, resPegawai] = await Promise.all([
        fetchAsetBarang({ per_page: 5000 }).catch(() => ({ data: [] })),
        fetchAsetKendaraan({ per_page: 5000 }).catch(() => ({ data: [] })),
        fetchRuangan().catch(() => ({ data: [] })),
        fetchPegawai({ per_page: "all" }).catch(() => ({ data: [] })),
      ]);

      if (resRuangan && resRuangan.success && Array.isArray(resRuangan.data)) {
        setRuanganList(resRuangan.data);
      }

      if (resPegawai) {
        const rawPegawai = (resPegawai as any)?.data ?? resPegawai ?? [];
        setPegawaiList(Array.isArray(rawPegawai) ? rawPegawai : []);
      }

      const rawBarangList = Array.isArray(resBarang?.data)
        ? resBarang.data
        : Array.isArray(resBarang?.data?.data)
        ? resBarang.data.data
        : [];

      const rawKendaraanList = Array.isArray(resKendaraan?.data)
        ? resKendaraan.data
        : Array.isArray(resKendaraan?.data?.data)
        ? resKendaraan.data.data
        : [];

      const barangMapped: UnifiedInventarisItem[] = rawBarangList.map((item: any) => ({
        id: item.kode_barang || String(Math.random()),
        jenis: "Barang",
        kodeAset: item.kode_barang || "-",
        namaAset: item.nama_barang || "-",
        nomorRegister: item.nomor_register || "-",
        merkType: item.merk_type || item.merk || "-",
        ruangan: item.ruangan?.nama_ruangan || item.nama_ruangan || (typeof item.ruangan === "string" ? item.ruangan : item.id_ruangan) || "-",
        noPolisi: "-",
        kode_pegawai: item.kode_pegawai || undefined,
        pemegang: item.pegawai?.nama_pegawai || item.pemegang || item.pemakai || getItemPemegang(item.kode_barang, "-"),
        pegawai: item.pegawai || undefined,
        tahun: item.tahun ? Number(item.tahun) : "-",
        ukuran: item.ukuran || "-",
        bahan: item.bahan || "-",
        asal: item.asal || "-",
        kondisi: item.kondisi || "Baik",
        jumlah: Number(item.jumlah) || 1,
        nilai: Number(item.harga || item.nilai) || 0,
        ket: item.ket || "",
        createdAt: item.created_at || "-",
        noMesin: "-",
        noBpkb: "-",
        pabrik: "-",
        noRangka: "-",
      }));

      const kendaraanMapped: UnifiedInventarisItem[] = rawKendaraanList.map((item: any) => ({
        id: item.kode_aset_kendaraan || String(Math.random()),
        jenis: "Kendaraan",
        kodeAset: item.kode_aset_kendaraan || "-",
        namaAset: item.nama_kendaraan || "-",
        nomorRegister: item.register || "-",
        merkType: item.merk_type || "-",
        ruangan: "-",
        noPolisi: item.no_polisi || item.register || "-",
        kode_pegawai: item.kode_pegawai || undefined,
        pemegang: item.pegawai?.nama_pegawai || item.pemegang || item.pemakai || getItemPemegang(item.kode_aset_kendaraan, "-"),
        pegawai: item.pegawai || undefined,
        tahun: item.tahun ? Number(item.tahun) : "-",
        ukuran: item.ukuran || "-",
        bahan: item.bahan || "-",
        asal: item.asal_usul || item.asal || "-",
        kondisi: item.kondisi || "Baik",
        jumlah: Number(item.jumlah) || 1,
        nilai: Number(item.nilai) || 0,
        ket: item.ket || "",
        createdAt: item.created_at || "-",
        noMesin: item.no_mesin || "-",
        noBpkb: item.no_bpkb || "-",
        pabrik: item.pabrik || "-",
        noRangka: item.no_rangka || "-",
      }));

      setItems([...barangMapped, ...kendaraanMapped]);
    } catch (err) {
      console.error("Gagal memuat seluruh data inventaris:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const formatRupiah = (val: number) => {
    return "Rp " + val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const formatWaktuInput = (timestamp?: string) => {
    if (!timestamp || timestamp === "-") return "-";
    try {
      const d = new Date(timestamp);
      if (isNaN(d.getTime())) return timestamp;
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      const hours = String(d.getHours()).padStart(2, "0");
      const mins = String(d.getMinutes()).padStart(2, "0");
      return `${day}-${month}-${year} ${hours}:${mins}`;
    } catch {
      return timestamp;
    }
  };

  // Quick Inline Change: Ruangan
  const handleQuickChangeRuangan = async (id: string, newRuangan: string) => {
    const itemToUpdate = items.find((b) => b.id === id);
    if (!itemToUpdate || itemToUpdate.jenis !== "Barang") return;

    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ruangan: newRuangan } : item))
    );

    const matchedRoom = ruanganList.find((r) => r.nama_ruangan === newRuangan);
    const payload = {
      kode_barang: itemToUpdate.kodeAset,
      nama_barang: itemToUpdate.namaAset,
      nomor_register: itemToUpdate.nomorRegister,
      merk_type: itemToUpdate.merkType,
      ruangan: newRuangan,
      id_ruangan: matchedRoom ? matchedRoom.id_ruangan : undefined,
      tahun: Number(itemToUpdate.tahun),
      ukuran: itemToUpdate.ukuran,
      asal: itemToUpdate.asal,
      kondisi: itemToUpdate.kondisi,
      jumlah: Number(itemToUpdate.jumlah),
      nilai: Number(itemToUpdate.nilai),
      ket: itemToUpdate.ket,
    };
    await updateAsetBarang(itemToUpdate.kodeAset, payload).catch(() => null);
    showToast(`Ruangan berhasil diubah menjadi "${newRuangan}"`);
  };

  // Quick Inline Change: Pemegang / Pemakai (Dropdown selection)
  const handleQuickChangePemegang = async (
    id: string,
    jenis: "Barang" | "Kendaraan",
    selectedPegawai: PegawaiItem | null
  ) => {
    const newName = selectedPegawai ? selectedPegawai.nama_pegawai : "-";
    const newKode = selectedPegawai ? selectedPegawai.kode_pegawai : null;

    setItems((prev) =>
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

    const itemToUpdate = items.find((b) => b.id === id);
    const itemName = itemToUpdate?.namaAset || "Aset";

    try {
      if (jenis === "Barang") {
        await updateAsetBarang(itemToUpdate?.kodeAset || id, { kode_pegawai: newKode });
      } else {
        await updateAsetKendaraan(itemToUpdate?.kodeAset || id, { kode_pegawai: newKode });
      }
      showToast(`Pemegang "${itemName}" berhasil diubah ke ${newName !== "-" ? newName : "Tidak ada pemegang"}`);
    } catch (err) {
      console.warn("Failed to update pemegang:", err);
      showToast("Gagal menyimpan perubahan pemegang ke server.");
    }
  };

  // Quick Inline Change: Kondisi
  const handleQuickChangeKondisi = async (
    id: string,
    newKondisi: "Baik" | "Rusak" | "Rusak Berat" | "Aset Tidak Terpakai"
  ) => {
    const itemToUpdate = items.find((b) => b.id === id);
    if (!itemToUpdate) return;

    if (newKondisi === "Aset Tidak Terpakai") {
      try {
        await createAsetTidakTerpakai({
          jenis_aset: itemToUpdate.jenis,
          kode_aset: itemToUpdate.kodeAset,
          nama_aset: itemToUpdate.namaAset,
          nomor_register: itemToUpdate.nomorRegister || "-",
          merk_type: itemToUpdate.merkType || "-",
          ruangan_or_no_polisi: itemToUpdate.jenis === "Barang" ? itemToUpdate.ruangan : itemToUpdate.noPolisi,
          pemegang: itemToUpdate.pemegang || "-",
          tahun: Number(itemToUpdate.tahun) || undefined,
          ukuran: itemToUpdate.ukuran || "-",
          bahan: itemToUpdate.bahan || "-",
          asal: itemToUpdate.asal || "-",
          kondisi: "Aset Tidak Terpakai",
          jumlah: itemToUpdate.jumlah,
          alasan_penarikan: "Rusak Berat",
          tanggal_penarikan: new Date().toISOString().slice(0, 10),
          status: "Diarsipkan",
          nilai_aset: itemToUpdate.nilai * itemToUpdate.jumlah,
          ket: itemToUpdate.ket || `Dipindahkan dari ${itemToUpdate.jenis}`,
        });

        if (itemToUpdate.jenis === "Barang") {
          await deleteAsetBarang(itemToUpdate.kodeAset).catch(() => null);
        } else {
          await deleteAsetKendaraan(itemToUpdate.kodeAset).catch(() => null);
        }
      } catch (err) {
        console.warn("API transfer error, doing local transfer", err);
      }

      setItems((prev) => prev.filter((item) => item.id !== id));
      showToast(`${itemToUpdate.jenis} (${itemToUpdate.namaAset}) berhasil dipindahkan ke Aset Tidak Terpakai!`);
      return;
    }

    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, kondisi: newKondisi } : item))
    );

    if (itemToUpdate.jenis === "Barang") {
      const matchedRoom = ruanganList.find((r) => r.nama_ruangan === itemToUpdate.ruangan);
      await updateAsetBarang(itemToUpdate.kodeAset, {
        nama_barang: itemToUpdate.namaAset,
        nomor_register: itemToUpdate.nomorRegister,
        merk_type: itemToUpdate.merkType,
        ruangan: itemToUpdate.ruangan,
        id_ruangan: matchedRoom ? matchedRoom.id_ruangan : undefined,
        pemegang: itemToUpdate.pemegang,
        kode_pegawai: itemToUpdate.kode_pegawai || undefined,
        tahun: Number(itemToUpdate.tahun) || 0,
        ukuran: itemToUpdate.ukuran,
        bahan: itemToUpdate.bahan,
        asal: itemToUpdate.asal,
        kondisi: newKondisi,
        jumlah: Number(itemToUpdate.jumlah) || 1,
        nilai: Number(itemToUpdate.nilai) || 0,
        ket: itemToUpdate.ket,
      }).catch(() => null);
    } else {
      await updateAsetKendaraan(itemToUpdate.kodeAset, {
        nama_kendaraan: itemToUpdate.namaAset,
        tahun: Number(itemToUpdate.tahun) || 0,
        register: itemToUpdate.nomorRegister,
        merk_type: itemToUpdate.merkType,
        pemegang: itemToUpdate.pemegang,
        kode_pegawai: itemToUpdate.kode_pegawai || undefined,
        no_polisi: itemToUpdate.noPolisi,
        no_mesin: itemToUpdate.noMesin || "-",
        no_bpkb: itemToUpdate.noBpkb || "-",
        pabrik: itemToUpdate.pabrik || "-",
        no_rangka: itemToUpdate.noRangka || "-",
        bahan: itemToUpdate.bahan,
        ukuran: itemToUpdate.ukuran,
        asal: itemToUpdate.asal,
        kondisi: newKondisi,
        jumlah: Number(itemToUpdate.jumlah) || 1,
        nilai: Number(itemToUpdate.nilai) || 0,
        ket: itemToUpdate.ket,
      }).catch(() => null);
    }
    showToast(`Kondisi ${itemToUpdate.namaAset} diubah menjadi "${newKondisi}"`);
  };

  // Quick Inline Change: Keterangan
  const handleUpdateItemKet = async (id: string, newFormattedKet: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ket: newFormattedKet } : item))
    );

    const itemToUpdate = items.find((b) => b.id === id);
    if (itemToUpdate) {
      if (itemToUpdate.jenis === "Barang") {
        const matchedRoom = ruanganList.find((r) => r.nama_ruangan === itemToUpdate.ruangan);
        await updateAsetBarang(itemToUpdate.kodeAset, {
          nama_barang: itemToUpdate.namaAset,
          nomor_register: itemToUpdate.nomorRegister,
          merk_type: itemToUpdate.merkType,
          ruangan: itemToUpdate.ruangan,
          id_ruangan: matchedRoom ? matchedRoom.id_ruangan : undefined,
          pemegang: itemToUpdate.pemegang,
          kode_pegawai: itemToUpdate.kode_pegawai || undefined,
          tahun: Number(itemToUpdate.tahun),
          ukuran: itemToUpdate.ukuran,
          bahan: itemToUpdate.bahan,
          asal: itemToUpdate.asal,
          kondisi: itemToUpdate.kondisi,
          jumlah: Number(itemToUpdate.jumlah),
          nilai: Number(itemToUpdate.nilai),
          ket: newFormattedKet,
        }).catch(() => null);
      } else {
        await updateAsetKendaraan(itemToUpdate.kodeAset, {
          nama_kendaraan: itemToUpdate.namaAset,
          tahun: Number(itemToUpdate.tahun) || 0,
          register: itemToUpdate.nomorRegister,
          merk_type: itemToUpdate.merkType,
          pemegang: itemToUpdate.pemegang,
          kode_pegawai: itemToUpdate.kode_pegawai || undefined,
          no_polisi: itemToUpdate.noPolisi,
          no_mesin: itemToUpdate.noMesin || "-",
          no_bpkb: itemToUpdate.noBpkb || "-",
          pabrik: itemToUpdate.pabrik || "-",
          no_rangka: itemToUpdate.noRangka || "-",
          bahan: itemToUpdate.bahan,
          ukuran: itemToUpdate.ukuran,
          asal: itemToUpdate.asal,
          kondisi: itemToUpdate.kondisi,
          jumlah: Number(itemToUpdate.jumlah) || 1,
          nilai: Number(itemToUpdate.nilai) || 0,
          ket: newFormattedKet,
        }).catch(() => null);
      }
    }
    showToast("Keterangan & foto berhasil diperbarui!");
  };

  // Handle Save Edit Modal
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    if (editingItem.kondisi === "Aset Tidak Terpakai") {
      try {
        await createAsetTidakTerpakai({
          jenis_aset: editingItem.jenis,
          kode_aset: editingItem.kodeAset,
          nama_aset: editingItem.namaAset,
          nomor_register: editingItem.nomorRegister,
          merk_type: editingItem.merkType,
          ruangan_or_no_polisi: editingItem.jenis === "Barang" ? editingItem.ruangan : editingItem.noPolisi,
          pemegang: editingItem.pemegang,
          tahun: Number(editingItem.tahun) || undefined,
          ukuran: editingItem.ukuran,
          bahan: editingItem.bahan,
          asal: editingItem.asal,
          kondisi: "Aset Tidak Terpakai",
          jumlah: editingItem.jumlah,
          alasan_penarikan: "Rusak Berat",
          tanggal_penarikan: new Date().toISOString().slice(0, 10),
          status: "Diarsipkan",
          nilai_aset: editingItem.nilai * editingItem.jumlah,
          ket: editingItem.ket || `Dipindahkan dari ${editingItem.jenis}`,
        });

        if (editingItem.jenis === "Barang") {
          await deleteAsetBarang(editingItem.kodeAset).catch(() => null);
        } else {
          await deleteAsetKendaraan(editingItem.kodeAset).catch(() => null);
        }
      } catch (err) {
        console.warn("Transfer error", err);
      }

      setItems((prev) => prev.filter((i) => i.id !== editingItem.id));
      showToast(`${editingItem.jenis} (${editingItem.namaAset}) berhasil dipindahkan ke Aset Tidak Terpakai!`);
      setEditingItem(null);
      return;
    }

    try {
      if (editingItem.jenis === "Barang") {
        const matchedRoom = ruanganList.find((r) => r.nama_ruangan === editingItem.ruangan);
        await updateAsetBarang(editingItem.kodeAset, {
          nama_barang: editingItem.namaAset,
          nomor_register: editingItem.nomorRegister,
          merk_type: editingItem.merkType,
          ruangan: editingItem.ruangan,
          id_ruangan: matchedRoom ? matchedRoom.id_ruangan : editingItem.ruangan,
          pemegang: editingItem.pemegang,
          kode_pegawai: editingItem.kode_pegawai || undefined,
          tahun: Number(editingItem.tahun) || 0,
          ukuran: editingItem.ukuran,
          bahan: editingItem.bahan,
          asal: editingItem.asal,
          kondisi: editingItem.kondisi,
          jumlah: Number(editingItem.jumlah) || 1,
          nilai: Number(editingItem.nilai) || 0,
          ket: editingItem.ket,
        });
      } else {
        await updateAsetKendaraan(editingItem.kodeAset, {
          nama_kendaraan: editingItem.namaAset,
          tahun: Number(editingItem.tahun) || 0,
          register: editingItem.nomorRegister,
          merk_type: editingItem.merkType,
          pemegang: editingItem.pemegang,
          kode_pegawai: editingItem.kode_pegawai || undefined,
          no_polisi: editingItem.noPolisi,
          no_mesin: editingItem.noMesin || "-",
          no_bpkb: editingItem.noBpkb || "-",
          pabrik: editingItem.pabrik || "-",
          no_rangka: editingItem.noRangka || "-",
          bahan: editingItem.bahan,
          ukuran: editingItem.ukuran,
          asal: editingItem.asal,
          kondisi: editingItem.kondisi,
          jumlah: Number(editingItem.jumlah) || 1,
          nilai: Number(editingItem.nilai) || 0,
          ket: editingItem.ket,
        });
      }

      saveItemPemegang(editingItem.kodeAset, editingItem.pemegang || "-");
      setItems((prev) =>
        prev.map((item) => (item.id === editingItem.id ? editingItem : item))
      );
      showToast(`Data ${editingItem.jenis} (${editingItem.namaAset}) berhasil diperbarui!`);
      setEditingItem(null);
    } catch (err) {
      console.warn("API update error, using local fallback", err);
      setItems((prev) =>
        prev.map((item) => (item.id === editingItem.id ? editingItem : item))
      );
      showToast(`Data ${editingItem.jenis} (${editingItem.namaAset}) berhasil diperbarui!`);
      setEditingItem(null);
    }
  };

  // Handle Confirm Delete Modal
  const handleConfirmDelete = async () => {
    if (!isAdmin) {
      showToast("Hanya Admin yang memiliki hak akses untuk menghapus data aset.");
      setDeletingItem(null);
      return;
    }
    if (!deletingItem) return;

    try {
      if (deletingItem.jenis === "Barang") {
        await deleteAsetBarang(deletingItem.kodeAset);
      } else {
        await deleteAsetKendaraan(deletingItem.kodeAset);
      }
      setItems((prev) => prev.filter((i) => i.id !== deletingItem.id));
      showToast(`${deletingItem.jenis} (${deletingItem.namaAset}) berhasil dihapus.`);
      setDeletingItem(null);
    } catch (err) {
      console.warn("API delete error, using local fallback", err);
      setItems((prev) => prev.filter((i) => i.id !== deletingItem.id));
      showToast(`${deletingItem.jenis} (${deletingItem.namaAset}) berhasil dihapus.`);
      setDeletingItem(null);
    }
  };

  // Handle Submit New Barang
  const handleCreateBarang = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const matchedRoom = ruanganList.find((r) => r.nama_ruangan === newBarang.ruangan);
      const payload = {
        kode_barang: newBarang.kodeBarang,
        nama_barang: newBarang.namaBarang,
        nomor_register: newBarang.nomorRegister || "-",
        merk_type: newBarang.merkType || "-",
        ruangan: newBarang.ruangan || (matchedRoom ? matchedRoom.nama_ruangan : "-"),
        id_ruangan: matchedRoom ? matchedRoom.id_ruangan : undefined,
        pemegang: newBarang.pemegang || "-",
        tahun: Number(newBarang.tahun) || new Date().getFullYear(),
        bahan: newBarang.bahan || "-",
        ukuran: newBarang.ukuran || "-",
        asal: newBarang.asal || "-",
        kondisi: newBarang.kondisi || "Baik",
        jumlah: Number(newBarang.jumlah) || 1,
        nilai: Number(newBarang.nilai) || 0,
        ket: newBarang.ket || "",
      };

      await createAsetBarang(payload);

      saveItemPemegang(newBarang.kodeBarang, newBarang.pemegang || "-");
      showToast(`Aset Barang (${newBarang.namaBarang}) berhasil ditambahkan!`);
      setIsAddBarangModalOpen(false);
      resetNewBarangForm();
      loadAllData();
    } catch (err: any) {
      console.error("Gagal menambah barang:", err);
      const errMsg = err?.response?.data?.message || "Gagal menambahkan aset barang ke database.";
      showToast(errMsg);
    }
  };

  // Handle Submit New Kendaraan
  const handleCreateKendaraan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        kode_aset_kendaraan: newKendaraan.kodeAset,
        nama_kendaraan: newKendaraan.namaKendaraan,
        register: newKendaraan.register || "-",
        merk_type: newKendaraan.merkType || "-",
        no_polisi: newKendaraan.noPolisi || "-",
        pemegang: newKendaraan.pemegang || "-",
        tahun: Number(newKendaraan.tahun) || new Date().getFullYear(),
        no_mesin: newKendaraan.noMesin || "-",
        no_bpkb: newKendaraan.noBpkb || "-",
        pabrik: newKendaraan.pabrik || "-",
        no_rangka: newKendaraan.noRangka || "-",
        bahan: newKendaraan.bahan || "-",
        ukuran: newKendaraan.ukuran || "-",
        asal_usul: newKendaraan.asal || "APBD",
        kondisi: newKendaraan.kondisi || "Baik",
        jumlah: Number(newKendaraan.jumlah) || 1,
        nilai: Number(newKendaraan.nilai) || 0,
        ket: newKendaraan.ket || "",
      };

      await createAsetKendaraan(payload);

      saveItemPemegang(newKendaraan.kodeAset, newKendaraan.pemegang || "-");
      showToast(`Aset Kendaraan (${newKendaraan.namaKendaraan}) berhasil ditambahkan!`);
      setIsAddKendaraanModalOpen(false);
      resetNewKendaraanForm();
      loadAllData();
    } catch (err: any) {
      console.error("Gagal menambah kendaraan:", err);
      const errMsg = err?.response?.data?.message || "Gagal menambahkan aset kendaraan ke database.";
      showToast(errMsg);
    }
  };

  // Available room options list
  const availableRoomOptions = useMemo(() => {
    const combined = new Set<string>();
    PRESET_RUANGAN.forEach((r) => combined.add(r));
    ruanganList.forEach((r) => combined.add(r.nama_ruangan));
    items.forEach((i) => {
      if (i.jenis === "Barang" && i.ruangan && i.ruangan !== "-") {
        combined.add(i.ruangan);
      }
    });
    return Array.from(combined);
  }, [ruanganList, items]);

  // Dynamic available years
  const availableYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const yearsSet = new Set<number>();
    for (let y = currentYear + 5; y >= 1990; y--) {
      yearsSet.add(y);
    }
    items.forEach((item) => {
      const parsed = Number(item.tahun);
      if (!isNaN(parsed) && parsed >= 1900 && parsed <= 2100) {
        yearsSet.add(parsed);
      }
    });
    return Array.from(yearsSet)
      .sort((a, b) => b - a)
      .map((year) => ({ label: String(year), value: String(year) }));
  }, [items]);

  // Filtered List
  const filteredList = useMemo(() => {
    return items.filter((item) => {
      // Search
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        q === "" ||
        item.kodeAset.toLowerCase().includes(q) ||
        item.namaAset.toLowerCase().includes(q) ||
        item.ruangan.toLowerCase().includes(q) ||
        item.noPolisi.toLowerCase().includes(q) ||
        item.noMesin.toLowerCase().includes(q) ||
        item.noBpkb.toLowerCase().includes(q) ||
        item.pemegang.toLowerCase().includes(q) ||
        item.nomorRegister.toLowerCase().includes(q) ||
        item.merkType.toLowerCase().includes(q);

      // Filter Jenis
      const matchJenis =
        selectedJenis === "semua" ||
        item.jenis.toLowerCase() === selectedJenis.toLowerCase();

      // Filter Kondisi
      const matchKondisi =
        selectedKondisi === "semua" ||
        item.kondisi.toLowerCase() === selectedKondisi.toLowerCase();

      // Filter Tahun
      const matchTahun =
        selectedTahun === "semua" ||
        String(item.tahun) === selectedTahun;

      // Filter Ruangan
      const matchRuangan =
        selectedRuangan === "semua" ||
        item.ruangan.toLowerCase() === selectedRuangan.toLowerCase();

      return matchSearch && matchJenis && matchKondisi && matchTahun && matchRuangan;
    });
  }, [items, searchQuery, selectedJenis, selectedKondisi, selectedTahun, selectedRuangan]);

  // Pagination
  const itemsPerPage = perPage;
  const totalPages = Math.ceil(filteredList.length / itemsPerPage) || 1;
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredList.slice(start, start + itemsPerPage);
  }, [filteredList, currentPage, itemsPerPage]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedJenis("semua");
    setSelectedKondisi("semua");
    setSelectedTahun("semua");
    setSelectedRuangan("semua");
    setCurrentPage(1);
  };

  const handleExportExcel = () => {
    if (filteredList.length === 0) {
      showToast("Tidak ada data inventaris yang sesuai filter untuk diekspor.");
      return;
    }

    const headers = [
      "NO",
      "JENIS ASET",
      "KODE ASET",
      "NAMA ASET",
      "TAHUN",
      "NO. REGISTER",
      "MERK / TYPE",
      "PEMEGANG / PEMAKAI",
      "RUANGAN",
      "NO. POLISI",
      "NO. MESIN",
      "BPKB",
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

    const rows = filteredList.map((item, idx) => [
      idx + 1,
      item.jenis,
      item.kodeAset || "-",
      item.namaAset || "-",
      item.tahun || "-",
      item.nomorRegister || "-",
      item.merkType || "-",
      item.pemegang || "-",
      item.ruangan || "-",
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

    const filterSuffix = selectedJenis !== "semua" ? `_${selectedJenis.toLowerCase()}` : "";
    const filename = `semua_data_inventaris${filterSuffix}_${new Date().toISOString().slice(0, 10)}`;

    exportToExcel({
      filename,
      sheetName: "Semua Data Inventaris",
      headers,
      rows,
    });

    showToast(`Berhasil mengunduh ${filteredList.length} data Inventaris ke Excel (.xlsx)!`);
  };

  return (
    <div className="space-y-6">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-semibold animate-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100 shadow-2xs">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Semua Data Inventaris
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                {items.length} Aset
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tata kelola &amp; penatausahaan seluruh aset inventaris Barang &amp; Kendaraan dinas
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-end sm:self-auto">
          {onOpenImportModal && (
            <button
              onClick={onOpenImportModal}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Import Excel</span>
            </button>
          )}

          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Export Excel</span>
          </button>

          {/* SPLIT / DROPDOWN TAMBAH ASET */}
          <div className="relative inline-block text-left">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsAddMenuOpen(!isAddMenuOpen);
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Aset</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {isAddMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-full mt-1 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100"
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsAddMenuOpen(false);
                    resetNewBarangForm();
                    setIsAddBarangModalOpen(true);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Boxes className="w-4 h-4 text-sky-600" />
                  <span>+ Tambah Barang</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsAddMenuOpen(false);
                    resetNewKendaraanForm();
                    setIsAddKendaraanModalOpen(true);
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition-colors cursor-pointer border-t border-slate-100"
                >
                  <Car className="w-4 h-4 text-purple-600" />
                  <span>+ Tambah Kendaraan</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FILTER & TABLE CONTAINER */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
        {/* FILTER TOOLBAR */}
        <div className="p-4 border-b border-slate-100 space-y-3 bg-slate-50/50">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari Kode, Nama Aset, Register, Merk, atau Asal"
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition shadow-2xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Filter Ruangan */}
              <FilterSelectDropdown
                value={selectedRuangan}
                onChange={(val) => {
                  setSelectedRuangan(val);
                  setCurrentPage(1);
                }}
                defaultLabel="Semua Ruangan"
                searchable={true}
                searchPlaceholder="Cari ruangan..."
                options={availableRoomOptions.map((r) => ({
                  label: r,
                  value: r,
                }))}
              />

              {/* Filter Jenis */}
              <FilterSelectDropdown
                value={selectedJenis}
                onChange={(val) => {
                  setSelectedJenis(val);
                  setCurrentPage(1);
                }}
                defaultLabel="Semua Jenis"
                options={[
                  { label: "Barang", value: "Barang" },
                  { label: "Kendaraan", value: "Kendaraan" },
                ]}
              />

              {/* Filter Kondisi */}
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

              {/* Filter Tahun */}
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

        {/* TABLE */}
        <div className="overflow-x-auto min-h-[220px]">
          <table className="w-full text-center border-collapse whitespace-nowrap">
            <thead className="bg-[#f8fafc] border-b border-slate-200 text-xs font-bold text-slate-700 select-none">
              <tr>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center w-12">No</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">KODE ASET</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NAMA ASET</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">JENIS</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">TAHUN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NO. REGISTER</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">MERK / TYPE</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">PEMEGANG / PEMAKAI</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">RUANGAN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NO. POLISI</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NO. MESIN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">BPKB</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">PABRIK</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NO. RANGKA</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">BAHAN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">UKURAN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">ASAL USUL</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">KONDISI</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">JUMLAH</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NILAI ASET</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">KETERANGAN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">WAKTU INPUT</th>
                <th className="py-3 px-3.5 text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={23}
                    className="py-16 text-center text-slate-500 bg-white"
                  >
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs font-semibold text-slate-600">
                        Memuat data inventaris...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : paginatedList.length === 0 ? (
                <tr>
                  <td
                    colSpan={23}
                    className="py-10 text-center text-slate-500 font-medium"
                  >
                    Tidak ada data yang sesuai dengan filter.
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

                    {/* KODE ASET */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-800 text-xs text-center">
                      {item.kodeAset}
                    </td>

                    {/* NAMA ASET */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 text-xs text-center">
                      {item.namaAset}
                    </td>

                    {/* JENIS */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">
                      {item.jenis}
                    </td>

                    {/* TAHUN */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-800 text-center">
                      {item.tahun}
                    </td>

                    {/* NO. REGISTER */}
                    <td className="py-3 px-3.5 border-r border-slate-200 text-slate-800 font-bold text-xs whitespace-nowrap text-center">
                      {item.nomorRegister}
                    </td>

                    {/* MERK / TYPE */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-center">
                      {item.merkType}
                    </td>

                    {/* PEMEGANG / PEMAKAI: INLINE COMBOBOX */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-center">
                      <div className="flex justify-center">
                        <TablePemegangCombobox
                          value={item.pemegang}
                          kodePegawai={item.kode_pegawai}
                          pegawaiList={pegawaiList}
                          onChange={(selectedPegawai) =>
                            handleQuickChangePemegang(item.id, item.jenis, selectedPegawai)
                          }
                        />
                      </div>
                    </td>

                    {/* RUANGAN: INLINE COMBOBOX IF BARANG, TEXT IF KENDARAAN */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-center">
                      {item.jenis === "Barang" ? (
                        <div className="flex justify-center">
                          <TableRoomCombobox
                            value={item.ruangan}
                            onChange={(newRoom) => handleQuickChangeRuangan(item.id, newRoom)}
                            options={availableRoomOptions}
                          />
                        </div>
                      ) : (
                        <span className="text-slate-400 font-normal">-</span>
                      )}
                    </td>

                    {/* NO. POLISI */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-xs text-center">
                      {item.noPolisi}
                    </td>

                    {/* NO. MESIN */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-slate-700 text-xs text-center">
                      {item.noMesin}
                    </td>

                    {/* BPKB */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-slate-700 text-xs text-center">
                      {item.noBpkb}
                    </td>

                    {/* PABRIK */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">
                      {item.pabrik}
                    </td>

                    {/* NO. RANGKA */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-slate-700 text-xs text-center">
                      {item.noRangka}
                    </td>

                    {/* BAHAN */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">
                      {item.bahan}
                    </td>

                    {/* UKURAN */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">
                      {item.ukuran}
                    </td>

                    {/* ASAL USUL */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">
                      {item.asal}
                    </td>

                    {/* KONDISI: INLINE AUTO-SAVE DROPDOWN */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-center">
                      <div className="flex justify-center">
                        <TableKondisiDropdown
                          value={item.kondisi}
                          onChange={(newKondisi) => handleQuickChangeKondisi(item.id, newKondisi)}
                        />
                      </div>
                    </td>

                    {/* JUMLAH */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-center">
                      {item.jumlah} Unit
                    </td>

                    {/* NILAI ASET */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-center">
                      {formatRupiah(item.nilai)}
                    </td>

                    {/* KETERANGAN: INLINE AUTO-SAVE DROPDOWN */}
                    <td className="py-3 px-3.5 border-r border-slate-200 min-w-[180px] text-center">
                      <div className="flex justify-center">
                        <KeteranganDropdownCell
                          itemId={item.id}
                          itemTitle={item.namaAset}
                          rawKet={item.ket}
                          onSaveKet={(newKet) => handleUpdateItemKet(item.id, newKet)}
                        />
                      </div>
                    </td>

                    {/* WAKTU INPUT */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-700 text-xs text-center">
                      {formatWaktuInput(item.createdAt)}
                    </td>

                    {/* AKSI: EXACT 3-DOTS ACTION POPOVER MATCHING ASET BARANG & KENDARAAN */}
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
                                setDetailItem(item);
                              }}
                              className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-blue-600" />
                              <span>Detail Aset</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setEditingItem(item);
                              }}
                              className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition-colors cursor-pointer border-t border-slate-100"
                            >
                              <Pencil className="w-3.5 h-3.5 text-blue-600" />
                              <span>Edit Data</span>
                            </button>

                            {/* Buat BAST (Admin only) */}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  const event = new CustomEvent("bastQuickCreate", {
                                    detail: {
                                      jenis_aset: item.jenis,
                                      kode_aset: item.kodeAset,
                                      nama_aset: item.namaAset,
                                      nomor_register: item.nomorRegister,
                                      merk_type: item.merkType,
                                      tahun: item.tahun,
                                      kondisi_saat_serah: item.kondisi,
                                      kode_pegawai: item.kode_pegawai,
                                      pemegang: item.pemegang || "",
                                      pegawai: item.pegawai,
                                      ruangan: item.ruangan || "",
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
          <div className="flex flex-wrap items-center gap-3">
            <div>
              Menampilkan{" "}
              <span className="font-semibold text-slate-800">
                {filteredList.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}
              </span>
              -
              <span className="font-semibold text-slate-800">
                {Math.min(currentPage * itemsPerPage, filteredList.length)}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-slate-800">
                {filteredList.length}
              </span>{" "}
              total data
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-500 pl-3 border-l border-slate-200">
              <span>Tampilkan:</span>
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
              className="w-8 h-8 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              disabled={currentPage >= totalPages || totalPages === 0}
              onClick={() =>
                setCurrentPage((prev) => Math.min(prev + 1, totalPages))
              }
              className="w-8 h-8 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* DETAIL MODAL */}
      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                  {detailItem.jenis === "Barang" ? "Aset Barang" : "Aset Kendaraan"}
                </span>
                <h3 className="text-base font-bold text-slate-900">{detailItem.namaAset}</h3>
              </div>
              <button
                onClick={() => setDetailItem(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                <span className="text-[10px] text-slate-500 font-medium block">Kode Aset</span>
                <span className="font-bold text-slate-900">{detailItem.kodeAset}</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                <span className="text-[10px] text-slate-500 font-medium block">No. Register</span>
                <span className="font-bold text-slate-900">{detailItem.nomorRegister}</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                <span className="text-[10px] text-slate-500 font-medium block">Merk / Type</span>
                <span className="font-semibold text-slate-900">{detailItem.merkType}</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                <span className="text-[10px] text-slate-500 font-medium block">Pemegang / Driver</span>
                <span className="font-semibold text-slate-900">{detailItem.pemegang || "-"}</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                <span className="text-[10px] text-slate-500 font-medium block">Ruangan</span>
                <span className="font-semibold text-slate-900">{detailItem.ruangan}</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                <span className="text-[10px] text-slate-500 font-medium block">No. Polisi</span>
                <span className="font-semibold text-slate-900">{detailItem.noPolisi}</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                <span className="text-[10px] text-slate-500 font-medium block">Tahun Perolehan</span>
                <span className="font-bold text-slate-900">{detailItem.tahun}</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                <span className="text-[10px] text-slate-500 font-medium block">Ukuran</span>
                <span className="font-medium text-slate-900">{detailItem.ukuran}</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                <span className="text-[10px] text-slate-500 font-medium block">Bahan & Asal Usul</span>
                <span className="font-medium text-slate-900">
                  {detailItem.bahan} {detailItem.asal ? `(${detailItem.asal})` : ""}
                </span>
              </div>

              {detailItem.jenis === "Kendaraan" && (
                <>
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                    <span className="text-[10px] text-slate-500 font-medium block">No. Mesin</span>
                    <span className="text-slate-900 font-medium">{detailItem.noMesin || "-"}</span>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                    <span className="text-[10px] text-slate-500 font-medium block">No. BPKB</span>
                    <span className="text-slate-900 font-medium">{detailItem.noBpkb || "-"}</span>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                    <span className="text-[10px] text-slate-500 font-medium block">Pabrik</span>
                    <span className="text-slate-900 font-medium">{detailItem.pabrik || "-"}</span>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                    <span className="text-[10px] text-slate-500 font-medium block">No. Rangka</span>
                    <span className="text-slate-900 font-medium">{detailItem.noRangka || "-"}</span>
                  </div>
                </>
              )}

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                <span className="text-[10px] text-slate-500 font-medium block">Kondisi & Jumlah</span>
                <span className="font-bold text-slate-900">
                  {detailItem.kondisi} ({detailItem.jumlah} Unit)
                </span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                <span className="text-[10px] text-slate-500 font-medium block">Nilai Aset</span>
                <span className="font-bold text-blue-700">{formatRupiah(detailItem.nilai)}</span>
              </div>
            </div>

            {detailItem.ket && (
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60 text-xs">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-1">
                  Keterangan
                </span>
                <p className="text-slate-700 whitespace-pre-wrap">{detailItem.ket}</p>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setDetailItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-xl w-full shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                  Edit Data {editingItem.jenis}
                </span>
                <h3 className="text-base font-bold text-slate-900">{editingItem.namaAset}</h3>
              </div>
              <button
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nama Aset <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editingItem.namaAset}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, namaAset: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Merk / Type
                  </label>
                  <input
                    type="text"
                    value={editingItem.merkType}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, merkType: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                {editingItem.jenis === "Barang" ? (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Ruangan
                    </label>
                    <SearchableDropdown
                      value={editingItem.ruangan}
                      onChange={(val) =>
                        setEditingItem({ ...editingItem, ruangan: val })
                      }
                      options={availableRoomOptions.map((r) => ({
                        label: r,
                        value: r,
                      }))}
                      placeholder="Pilih atau cari ruangan..."
                      searchPlaceholder="Cari nama ruangan..."
                      allowCustom={true}
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      No. Polisi
                    </label>
                    <input
                      type="text"
                      value={editingItem.noPolisi}
                      onChange={(e) =>
                        setEditingItem({ ...editingItem, noPolisi: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-blue-500 focus:bg-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Pemegang / Driver
                  </label>
                  <SearchableDropdown
                    value={editingItem.pemegang}
                    onChange={(val) =>
                      setEditingItem({ ...editingItem, pemegang: val })
                    }
                    options={pegawaiList.map((p) => ({
                      label: p.nama_pegawai,
                      value: p.nama_pegawai,
                      sublabel: p.jabatan || (p.nip ? `NIP: ${p.nip}` : undefined),
                    }))}
                    placeholder="Pilih atau cari pegawai / driver..."
                    searchPlaceholder="Cari nama atau jabatan..."
                    allowCustom={true}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Tahun
                  </label>
                  <input
                    type="number"
                    value={editingItem.tahun}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, tahun: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Kondisi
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

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Jumlah
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editingItem.jumlah}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, jumlah: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nilai Aset (Rp)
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
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Bahan
                  </label>
                  <input
                    type="text"
                    value={editingItem.bahan}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, bahan: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Ukuran
                  </label>
                  <input
                    type="text"
                    value={editingItem.ukuran}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, ukuran: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Asal Usul
                  </label>
                  <input
                    type="text"
                    value={editingItem.asal}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, asal: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="pt-1">
                <KeteranganFormInput
                  label="Foto & Keterangan Aset"
                  value={editingItem.ket}
                  itemId={editingItem.id}
                  onChange={(newKet) =>
                    setEditingItem({ ...editingItem, ket: newKet })
                  }
                  placeholder="Keterangan kondisi fisik, kelengkapan, catatan operasional..."
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition-colors cursor-pointer shadow-xs"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deletingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900">
                Hapus Data {deletingItem.jenis}?
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Apakah Anda yakin ingin menghapus data <strong>{deletingItem.namaAset}</strong> ({deletingItem.kodeAset})? Data yang dihapus tidak dapat dikembalikan.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <Trash2 className="w-4 h-4" />
                <span>Ya, Hapus Data</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH BARANG */}
      {isAddBarangModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100/80 text-blue-600 flex items-center justify-center shadow-2xs shrink-0">
                  <Boxes className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-snug">
                    Tambah Data Aset Barang
                  </h3>
                  <p className="text-xs text-slate-500">
                    Lengkapi identitas, penempatan, dan spesifikasi aset barang baru
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddBarangModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateBarang}
              className="p-6 space-y-4 text-xs overflow-y-auto flex-1"
            >
              {/* SECTION 1: IDENTITAS BARANG */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 pb-0.5">
                  <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
                    Identitas Barang
                  </span>
                  <div className="flex-1 h-px bg-slate-100" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Kode Barang <span className="text-rose-500 font-bold">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={newBarang.kodeBarang}
                      onChange={(e) =>
                        setNewBarang({ ...newBarang, kodeBarang: e.target.value })
                      }
                      placeholder="Masukkan kode barang..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs placeholder:font-normal placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      No. Register
                    </label>
                    <input
                      type="text"
                      value={newBarang.nomorRegister}
                      onChange={(e) =>
                        setNewBarang({ ...newBarang, nomorRegister: e.target.value })
                      }
                      placeholder="Contoh: 000001"
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs placeholder:font-normal placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Nama Barang <span className="text-rose-500 font-bold">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={newBarang.namaBarang}
                      onChange={(e) =>
                        setNewBarang({ ...newBarang, namaBarang: e.target.value })
                      }
                      placeholder="Nama spesifik barang..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Merk / Type
                    </label>
                    <input
                      type="text"
                      value={newBarang.merkType}
                      onChange={(e) =>
                        setNewBarang({ ...newBarang, merkType: e.target.value })
                      }
                      placeholder="Merk atau tipe barang..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: PENEMPATAN & PEMAKAI */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center gap-2 pb-0.5">
                  <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
                    Penempatan & Pemakai
                  </span>
                  <div className="flex-1 h-px bg-slate-100" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Ruangan
                    </label>
                    <SearchableDropdown
                      value={newBarang.ruangan}
                      onChange={(val) =>
                        setNewBarang({ ...newBarang, ruangan: val })
                      }
                      options={availableRoomOptions.map((r) => ({
                        label: r,
                        value: r,
                      }))}
                      placeholder="Pilih atau cari ruangan..."
                      searchPlaceholder="Cari nama ruangan..."
                      allowCustom={true}
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Pemegang / Pemakai Barang
                    </label>
                    <SearchableDropdown
                      value={newBarang.pemegang}
                      onChange={(val) =>
                        setNewBarang({ ...newBarang, pemegang: val })
                      }
                      options={pegawaiList.map((p) => ({
                        label: p.nama_pegawai,
                        value: p.nama_pegawai,
                        sublabel: p.jabatan || (p.nip ? `NIP: ${p.nip}` : undefined),
                      }))}
                      placeholder="Pilih atau cari pegawai..."
                      searchPlaceholder="Cari nama atau jabatan..."
                      allowCustom={true}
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
                      value={newBarang.tahun}
                      onChange={(e) =>
                        setNewBarang({ ...newBarang, tahun: e.target.value })
                      }
                      placeholder=""
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Kondisi Barang
                    </label>
                    <CustomSelect
                      value={newBarang.kondisi}
                      onChange={(val) =>
                        setNewBarang({ ...newBarang, kondisi: val as any })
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
                      value={newBarang.jumlah}
                      onChange={(e) =>
                        setNewBarang({ ...newBarang, jumlah: e.target.value })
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
                      value={newBarang.nilai}
                      onChange={(e) =>
                        setNewBarang({ ...newBarang, nilai: e.target.value })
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
                      value={newBarang.asal}
                      onChange={(e) =>
                        setNewBarang({ ...newBarang, asal: e.target.value })
                      }
                      placeholder="Contoh: APBD / Hibah"
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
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
                      value={newBarang.bahan}
                      onChange={(e) =>
                        setNewBarang({ ...newBarang, bahan: e.target.value })
                      }
                      placeholder="Contoh: Besi, Kayu, Plastik..."
                      className="w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Ukuran
                    </label>
                    <input
                      type="text"
                      value={newBarang.ukuran}
                      onChange={(e) =>
                        setNewBarang({ ...newBarang, ukuran: e.target.value })
                      }
                      placeholder="Contoh: 120x60 cm, A4, 1.5 m..."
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
                  value={newBarang.ket}
                  onChange={(newKet) => setNewBarang({ ...newBarang, ket: newKet })}
                  placeholder="Keterangan kondisi fisik, kelengkapan, catatan operasional..."
                />
              </div>

              <div className="p-4 -mx-6 -mb-6 mt-4 border-t border-slate-100 flex items-center justify-end gap-2.5 bg-slate-50/50 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAddBarangModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-slate-600 font-semibold text-xs cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Simpan Aset Barang</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH KENDARAAN */}
      {isAddKendaraanModalOpen && (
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
                onClick={() => setIsAddKendaraanModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateKendaraan}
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
                      value={newKendaraan.kodeAset}
                      onChange={(e) =>
                        setNewKendaraan({ ...newKendaraan, kodeAset: e.target.value })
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
                  onClick={() => setIsAddKendaraanModalOpen(false)}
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
      <datalist id="pegawai-datalist-options-semua">
        {pegawaiList.map((p) => (
          <option key={p.kode_pegawai} value={p.nama_pegawai}>
            {p.nama_pegawai} ({p.jabatan || "Pegawai"}{p.nip ? ` - NIP: ${p.nip}` : ""})
          </option>
        ))}
      </datalist>
    </div>
  );
}

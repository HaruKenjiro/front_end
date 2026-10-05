"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  FileText,
  Boxes,
  Car,
  Plus,
  Search,
  Wallet,
  ClipboardList,
  X,
  TrendingUp,
  MoreVertical,
  CheckCircle2,
  Check,
  ShieldCheck,
  Pencil,
  Trash2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Inbox,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  RotateCcw,
} from "lucide-react";
import { AsetBarangItem } from "./AsetBarangView";
import { AsetKendaraanItem } from "./AsetKendaraanView";
import {
  fetchPerencanaan,
  createPerencanaan,
  updatePerencanaan,
  deletePerencanaan,
  validasiPerencanaan,
  importPerencanaanBarang,
  importPerencanaanKendaraan,
} from "@/services/api";

export interface RencanaBarangItem {
  id: string;
  jenis: "Barang";
  namaBarang: string;
  estimasiHarga: number;
  jumlah: number;
  prioritas: "Urgent" | "Medium" | "Low";
  status: "Disetujui" | "Menunggu Persetujuan";
  kategori: string;
  ruanganAlokasi: string;
}

export interface RencanaKendaraanItem {
  id: string;
  jenis: "Kendaraan";
  namaKendaraan: string;
  estimasiHarga: number;
  jumlah: number;
  prioritas: "Urgent" | "Medium" | "Low";
  status: "Disetujui" | "Menunggu Persetujuan";
  merkType: string;
  pabrik: string;
  kegunaanDinas: string;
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

const INITIAL_BARANG_PLANS: RencanaBarangItem[] = [];
const INITIAL_KENDARAAN_PLANS: RencanaKendaraanItem[] = [];

import { UserAccount } from "./LoginView";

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
                const isSelected = opt.value.toLowerCase() === value.toLowerCase();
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

function FormSelectDropdown<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (val: T) => void;
  options: { label: string; value: T }[];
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

  const selectedOpt =
    options.find((o) => o.value.toLowerCase() === (value || "").toLowerCase()) ||
    options[0];

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-3 py-2 bg-white border border-slate-300 hover:border-slate-400 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer transition-all flex items-center justify-between shadow-2xs"
      >
        <span className="truncate">{selectedOpt ? selectedOpt.label : value}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-50 p-1.5 animate-in fade-in zoom-in-95 duration-100">
          <div className="space-y-0.5">
            {options.map((opt) => {
              const isSelected =
                opt.value.toLowerCase() === (value || "").toLowerCase();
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
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const PRIORITAS_FORM_OPTIONS: { label: string; value: "Urgent" | "Medium" | "Low" }[] = [
  { label: "Urgent", value: "Urgent" },
  { label: "Medium", value: "Medium" },
  { label: "Low", value: "Low" },
];

const STATUS_FORM_OPTIONS: { label: string; value: "Disetujui" | "Menunggu Persetujuan" }[] = [
  { label: "Menunggu Persetujuan", value: "Menunggu Persetujuan" },
  { label: "Disetujui", value: "Disetujui" },
];

interface PerencanaanPembelianViewProps {
  currentUser?: UserAccount | null;
  onImportBarangToInventory?: (barang: AsetBarangItem) => void;
  onImportKendaraanToInventory?: (kendaraan: AsetKendaraanItem) => void;
}

export default function PerencanaanPembelianView({
  currentUser,
  onImportBarangToInventory,
  onImportKendaraanToInventory,
}: PerencanaanPembelianViewProps) {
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
  const isAdmin = !currentUser || activeRole === "Admin" || activeRole === "Super Admin";

  const [activeSubTab, setActiveSubTab] = useState<"barang" | "kendaraan">("barang");
  const [barangPlans, setBarangPlans] = useState<RencanaBarangItem[]>([]);
  const [kendaraanPlans, setKendaraanPlans] = useState<RencanaKendaraanItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmittingPlan, setIsSubmittingPlan] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedPrioritas, setSelectedPrioritas] = useState<string>("semua");
  const [selectedStatus, setSelectedStatus] = useState<string>("semua");
  const [perPage, setPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // FLOATING MENU & ACTION STATES
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [editingBarangItem, setEditingBarangItem] = useState<(Omit<RencanaBarangItem, "jumlah" | "estimasiHarga"> & { jumlah: number | string; estimasiHarga: number | string }) | null>(null);
  const [editingKendaraanItem, setEditingKendaraanItem] = useState<(Omit<RencanaKendaraanItem, "jumlah" | "estimasiHarga"> & { jumlah: number | string; estimasiHarga: number | string }) | null>(null);
  const [deletingItem, setDeletingItem] = useState<{
    id: string;
    nama: string;
    jenis: "Barang" | "Kendaraan";
  } | null>(null);

  // VALIDATED STAGING QUEUE MODALS
  const [isValidatedQueueModalOpen, setIsValidatedQueueModalOpen] = useState<boolean>(false);
  const [completingBarangPlan, setCompletingBarangPlan] = useState<RencanaBarangItem | null>(null);
  const [completingKendaraanPlan, setCompletingKendaraanPlan] = useState<RencanaKendaraanItem | null>(null);

  // Complete data form states
  const [completeBarangForm, setCompleteBarangForm] = useState({
    kodeBarang: "",
    namaBarang: "",
    ruangan: "",
    qty: 1 as number | string,
    nomorRegister: "",
    merkType: "",
    ukuran: "Standard",
    bahan: "Alumunium Alloy",
    asal: "Pembelian APBD",
    tahun: 2024 as number | string,
    kondisi: "Baik" as "Baik" | "Rusak" | "Rusak Berat" | "Aset Tidak Terpakai",
    hargaSatuan: 0 as number | string,
    ket: "Hasil pengadaan yang divalidasi",
  });

  const [completeKendaraanForm, setCompleteKendaraanForm] = useState({
    kodeAsetKendaraan: "",
    namaKendaraan: "",
    tahun: 2024 as number | string,
    register: "",
    merkType: "",
    noPolisi: "",
    noMesin: "",
    noBpkb: "",
    pabrik: "",
    noRangka: "",
    asalUsul: "Pembelian APBD 2024",
    kondisi: "Baik" as "Baik" | "Rusak" | "Rusak Berat" | "Aset Tidak Terpakai",
    jumlah: 1 as number | string,
    nilai: 0 as number | string,
    ket: "Hasil pengadaan armada divalidasi",
  });

  // Validation confirmation state
  const [validatingItem, setValidatingItem] = useState<{
    id: string;
    nama: string;
    harga: number;
    jumlah: number;
    prioritas: string;
  } | null>(null);

  // Form New Barang Plan
  const [newBarangPlan, setNewBarangPlan] = useState({
    namaBarang: "",
    estimasiHarga: "" as number | string,
    jumlah: 1 as number | string,
    prioritas: "Medium" as "Urgent" | "Medium" | "Low",
    status: "Menunggu Persetujuan" as "Disetujui" | "Menunggu Persetujuan",
    kategori: "",
    ruanganAlokasi: "",
  });

  // Form New Kendaraan Plan
  const [newKendaraanPlan, setNewKendaraanPlan] = useState({
    namaKendaraan: "",
    estimasiHarga: "" as number | string,
    jumlah: 1 as number | string,
    prioritas: "Medium" as "Urgent" | "Medium" | "Low",
    status: "Menunggu Persetujuan" as "Disetujui" | "Menunggu Persetujuan",
    merkType: "",
    pabrik: "",
    kegunaanDinas: "",
  });

  const resetNewBarangPlan = () => {
    setNewBarangPlan({
      namaBarang: "",
      estimasiHarga: "",
      jumlah: 1,
      prioritas: "Medium",
      status: "Menunggu Persetujuan",
      kategori: "",
      ruanganAlokasi: "",
    });
  };

  const resetNewKendaraanPlan = () => {
    setNewKendaraanPlan({
      namaKendaraan: "",
      estimasiHarga: "",
      jumlah: 1,
      prioritas: "Medium",
      status: "Menunggu Persetujuan",
      merkType: "",
      pabrik: "",
      kegunaanDinas: "",
    });
  };

  const loadDataFromApi = async () => {
    setIsLoading(true);
    try {

      const res = await fetchPerencanaan({ search: searchQuery });

      if (res && res.success && res.data) {
        if (Array.isArray(res.data.barang)) {
          const mappedBarang: RencanaBarangItem[] = res.data.barang.map((b: any) => ({
            id: b.id_rencana,
            jenis: "Barang",
            namaBarang: b.nama_barang,
            estimasiHarga: Number(b.estimasi_harga) || 0,
            jumlah: Number(b.jumlah) || 1,
            prioritas: b.prioritas as "Urgent" | "Medium" | "Low",
            status: (b.status === "Draft" ? "Menunggu Persetujuan" : b.status) as "Disetujui" | "Menunggu Persetujuan",
            kategori: b.kategori || "Infrastruktur IT",
            ruanganAlokasi: b.ruangan_alokasi || "RUANG STAF UTAMA",
          }));
          setBarangPlans(mappedBarang);
        }

        if (Array.isArray(res.data.kendaraan)) {
          const mappedKendaraan: RencanaKendaraanItem[] = res.data.kendaraan.map((k: any) => ({
            id: k.id_rencana,
            jenis: "Kendaraan",
            namaKendaraan: k.nama_kendaraan || k.nama_barang,
            estimasiHarga: Number(k.estimasi_harga) || 0,
            jumlah: Number(k.jumlah) || 1,
            prioritas: k.prioritas as "Urgent" | "Medium" | "Low",
            status: (k.status === "Draft" ? "Menunggu Persetujuan" : k.status) as "Disetujui" | "Menunggu Persetujuan",
            merkType: k.merk_type || "Toyota / SUV",
            pabrik: k.pabrik || "PT Toyota Astra Motor",
            kegunaanDinas: k.kegunaan_dinas || "Mobilitas dinas",
          }));
          setKendaraanPlans(mappedKendaraan);
        }
      }
    } catch (err) {
      console.warn("Failed to load perencanaan from API, using local fallback", err);
      setBarangPlans(INITIAL_BARANG_PLANS);
      setKendaraanPlans(INITIAL_KENDARAAN_PLANS);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDataFromApi();
  }, [searchQuery]);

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

  // Validated items in staging queue
  const validatedBarangQueue = useMemo(
    () => barangPlans.filter((p) => p.status === "Disetujui"),
    [barangPlans]
  );
  const validatedKendaraanQueue = useMemo(
    () => kendaraanPlans.filter((p) => p.status === "Disetujui"),
    [kendaraanPlans]
  );
  const totalValidatedQueueCount =
    validatedBarangQueue.length + validatedKendaraanQueue.length;

  // Active planning table lists (EXCLUDES DISERTUJUI ITEMS UNLESS SPECIFICALLY FILTERED BY STATUS)
  const activeBarangPlanningList = useMemo(() => {
    if (selectedStatus === "disetujui") {
      return barangPlans.filter((p) => p.status === "Disetujui");
    }
    return barangPlans.filter((p) => p.status !== "Disetujui");
  }, [barangPlans, selectedStatus]);

  const activeKendaraanPlanningList = useMemo(() => {
    if (selectedStatus === "disetujui") {
      return kendaraanPlans.filter((p) => p.status === "Disetujui");
    }
    return kendaraanPlans.filter((p) => p.status !== "Disetujui");
  }, [kendaraanPlans, selectedStatus]);

  // Metrics calculation
  const metricsBarang = useMemo(() => {
    const totalAnggaran = barangPlans.reduce(
      (acc, curr) => acc + curr.estimasiHarga * curr.jumlah,
      0
    );
    const totalItem = barangPlans.reduce((acc, curr) => acc + curr.jumlah, 0);

    let disetujui = barangPlans.filter((p) => p.status === "Disetujui").length;
    let menunggu = barangPlans.filter((p) => p.status === "Menunggu Persetujuan").length;

    return { totalAnggaran, totalItem, disetujui, menunggu };
  }, [barangPlans]);

  const metricsKendaraan = useMemo(() => {
    const totalAnggaran = kendaraanPlans.reduce(
      (acc, curr) => acc + curr.estimasiHarga * curr.jumlah,
      0
    );
    const totalItem = kendaraanPlans.reduce((acc, curr) => acc + curr.jumlah, 0);

    let disetujui = kendaraanPlans.filter((p) => p.status === "Disetujui").length;
    let menunggu = kendaraanPlans.filter((p) => p.status === "Menunggu Persetujuan").length;

    return { totalAnggaran, totalItem, disetujui, menunggu };
  }, [kendaraanPlans]);

  // Filtered list for active planning table
  const filteredBarangPlans = useMemo(() => {
    return activeBarangPlanningList.filter((p) => {
      const matchSearch =
        searchQuery === "" ||
        p.namaBarang.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.kategori.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.ruanganAlokasi.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.prioritas.toLowerCase().includes(searchQuery.toLowerCase());
      const matchPrioritas =
        selectedPrioritas === "semua" ||
        p.prioritas.toLowerCase() === selectedPrioritas.toLowerCase();
      const matchStatus =
        selectedStatus === "semua" ||
        p.status.toLowerCase() === selectedStatus.toLowerCase();
      return matchSearch && matchPrioritas && matchStatus;
    });
  }, [activeBarangPlanningList, searchQuery, selectedPrioritas, selectedStatus]);

  const filteredKendaraanPlans = useMemo(() => {
    return activeKendaraanPlanningList.filter((p) => {
      const matchSearch =
        searchQuery === "" ||
        p.namaKendaraan.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.merkType.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.pabrik.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.prioritas.toLowerCase().includes(searchQuery.toLowerCase());
      const matchPrioritas =
        selectedPrioritas === "semua" ||
        p.prioritas.toLowerCase() === selectedPrioritas.toLowerCase();
      const matchStatus =
        selectedStatus === "semua" ||
        p.status.toLowerCase() === selectedStatus.toLowerCase();
      return matchSearch && matchPrioritas && matchStatus;
    });
  }, [activeKendaraanPlanningList, searchQuery, selectedPrioritas, selectedStatus]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedPrioritas("semua");
    setSelectedStatus("semua");
    setCurrentPage(1);
  };

  // Pagination
  const itemsPerPage = perPage;
  const currentList =
    activeSubTab === "barang" ? filteredBarangPlans : filteredKendaraanPlans;
  const totalPages = Math.ceil(currentList.length / itemsPerPage) || 1;
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return currentList.slice(start, start + itemsPerPage);
  }, [currentList, currentPage, itemsPerPage]);

  // Handle Validation
  const handleValidateItem = async () => {
    if (!validatingItem) return;

    try {
      await validasiPerencanaan(validatingItem.id, "Disetujui");

      if (activeSubTab === "barang") {
        setBarangPlans((prev) =>
          prev.map((item) =>
            item.id === validatingItem.id ? { ...item, status: "Disetujui" } : item
          )
        );
      } else {
        setKendaraanPlans((prev) =>
          prev.map((item) =>
            item.id === validatingItem.id ? { ...item, status: "Disetujui" } : item
          )
        );
      }
      showToast(`Rencana "${validatingItem.nama}" divalidasi!`);
      setValidatingItem(null);
      loadDataFromApi();
    } catch (err) {
      console.warn("API validate error, using fallback", err);
      if (activeSubTab === "barang") {
        setBarangPlans((prev) =>
          prev.map((item) =>
            item.id === validatingItem.id ? { ...item, status: "Disetujui" } : item
          )
        );
      } else {
        setKendaraanPlans((prev) =>
          prev.map((item) =>
            item.id === validatingItem.id ? { ...item, status: "Disetujui" } : item
          )
        );
      }
      showToast(`Rencana "${validatingItem.nama}" divalidasi!`);
      setValidatingItem(null);
    }
  };

  // Handle Revert Validation (Batal Validasi / Kembalikan ke Menunggu Persetujuan)
  const handleRevertValidation = async (
    id: string,
    nama: string,
    jenis: "Barang" | "Kendaraan"
  ) => {
    try {
      await validasiPerencanaan(id, "Menunggu Persetujuan");
    } catch (err) {
      console.warn("API revert validation error, using fallback", err);
    }

    if (jenis === "Barang") {
      setBarangPlans((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: "Menunggu Persetujuan" } : item
        )
      );
    } else {
      setKendaraanPlans((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: "Menunggu Persetujuan" } : item
        )
      );
    }
    showToast(`Status "${nama}" dikembalikan ke Menunggu Persetujuan.`);
    loadDataFromApi();
  };

  // Open complete data modal for Barang plan
  const handleStartCompleteBarang = (item: RencanaBarangItem) => {
    setCompletingBarangPlan(item);
    setCompleteBarangForm({
      kodeBarang: `BRG-00${Math.floor(Math.random() * 80 + 10)}`,
      namaBarang: item.namaBarang,
      ruangan: item.ruanganAlokasi || "Ruang Perencanaan dan Program",
      qty: item.jumlah,
      nomorRegister: `REG-2024-00${Math.floor(Math.random() * 90 + 10)}`,
      merkType: item.kategori || "Infrastruktur IT",
      ukuran: "Standard",
      bahan: "Alumunium Alloy",
      asal: "Pembelian APBD",
      tahun: 2024,
      kondisi: "Baik",
      hargaSatuan: item.estimasiHarga,
      ket: `Hasil pengadaan perencanaan divalidasi`,
    });
  };

  // Open complete data modal for Kendaraan plan
  const handleStartCompleteKendaraan = (item: RencanaKendaraanItem) => {
    setCompletingKendaraanPlan(item);
    setCompleteKendaraanForm({
      kodeAsetKendaraan: `KND-00${Math.floor(Math.random() * 80 + 10)}`,
      namaKendaraan: item.namaKendaraan,
      tahun: 2024,
      register: `REG-KND-2024-0${Math.floor(Math.random() * 9 + 1)}`,
      merkType: item.merkType || "Toyota / SUV",
      noPolisi: `B ${Math.floor(Math.random() * 8999 + 1000)} SKR`,
      noMesin: `ENG-${Math.floor(Math.random() * 899999 + 100000)}`,
      noBpkb: `BPKB-2024-00${Math.floor(Math.random() * 90 + 10)}`,
      pabrik: item.pabrik || "PT Toyota Astra Motor",
      noRangka: `MHFK${Math.floor(Math.random() * 89999999 + 10000000)}`,
      asalUsul: "Pembelian APBD 2024",
      kondisi: "Baik",
      jumlah: item.jumlah,
      nilai: item.estimasiHarga,
      ket: item.kegunaanDinas || "Operasional dinas",
    });
  };

  // Submit complete data and import Barang into active inventory
  const handleFinalImportBarang = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingBarangPlan) return;

    const payload = {
      kode_barang: completeBarangForm.kodeBarang,
      nama_barang: completeBarangForm.namaBarang,
      nomor_register: completeBarangForm.nomorRegister,
      merk_type: completeBarangForm.merkType,
      ruangan: completeBarangForm.ruangan || "Ruang Perencanaan dan Program",
      id_ruangan: "RNG-008",
      tahun: Number(completeBarangForm.tahun) || 2024,
      ukuran: completeBarangForm.ukuran,
      bahan: completeBarangForm.bahan || "Standard",
      asal: completeBarangForm.asal || "Pembelian APBD",
      kondisi: completeBarangForm.kondisi,
      jumlah: Number(completeBarangForm.qty) || 1,
      nilai: Number(completeBarangForm.hargaSatuan) || 0,
      ket: completeBarangForm.ket,
    };

    try {
      await importPerencanaanBarang(completingBarangPlan.id, payload);
    } catch (err) {
      console.warn("API import barang error, using fallback", err);
    }

    const newInventoryItem: AsetBarangItem = {
      id: completeBarangForm.kodeBarang,
      kodeBarang: completeBarangForm.kodeBarang,
      namaBarang: completeBarangForm.namaBarang,
      ruangan: completeBarangForm.ruangan,
      jumlah: Number(completeBarangForm.qty) || 1,
      nomorRegister: completeBarangForm.nomorRegister,
      merkType: completeBarangForm.merkType,
      ukuran: completeBarangForm.ukuran,
      bahan: completeBarangForm.bahan || "Standard",
      asal: completeBarangForm.asal || "Pembelian APBD",
      tahun: Number(completeBarangForm.tahun) || 2024,
      kondisi: completeBarangForm.kondisi,
      nilai: Number(completeBarangForm.hargaSatuan) || 0,
      ket: completeBarangForm.ket,
    };

    if (onImportBarangToInventory) {
      onImportBarangToInventory(newInventoryItem);
    }

    setBarangPlans((prev) => prev.filter((p) => p.id !== completingBarangPlan.id));
    setCompletingBarangPlan(null);
    setIsValidatedQueueModalOpen(false);
    showToast(
      `🎉 Barang "${newInventoryItem.namaBarang}" (${newInventoryItem.jumlah} Unit) resmi dimasukkan ke Data Inventaris!`
    );
    loadDataFromApi();
  };

  // Submit complete data and import Kendaraan into active inventory
  const handleFinalImportKendaraan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingKendaraanPlan) return;

    const payload = {
      kode_aset_kendaraan: completeKendaraanForm.kodeAsetKendaraan,
      nama_kendaraan: completeKendaraanForm.namaKendaraan,
      tahun: Number(completeKendaraanForm.tahun) || 2024,
      register: completeKendaraanForm.register,
      merk_type: completeKendaraanForm.merkType,
      no_polisi: completeKendaraanForm.noPolisi,
      no_mesin: completeKendaraanForm.noMesin,
      no_bpkb: completeKendaraanForm.noBpkb,
      pabrik: completeKendaraanForm.pabrik,
      no_rangka: completeKendaraanForm.noRangka,
      bahan: "Baja Monocoque",
      ukuran: "2000 cc",
      asal: completeKendaraanForm.asalUsul || "Pembelian APBD",
      kondisi: completeKendaraanForm.kondisi,
      jumlah: Number(completeKendaraanForm.jumlah) || 1,
      nilai: Number(completeKendaraanForm.nilai) || 0,
      ket: completeKendaraanForm.ket,
    };

    try {
      await importPerencanaanKendaraan(completingKendaraanPlan.id, payload);
    } catch (err) {
      console.warn("API import kendaraan error, using fallback", err);
    }

    const newInventoryItem: AsetKendaraanItem = {
      id: completeKendaraanForm.kodeAsetKendaraan,
      kodeAsetKendaraan: completeKendaraanForm.kodeAsetKendaraan,
      namaKendaraan: completeKendaraanForm.namaKendaraan,
      tahun: Number(completeKendaraanForm.tahun) || 2024,
      register: completeKendaraanForm.register,
      merkType: completeKendaraanForm.merkType,
      noPolisi: completeKendaraanForm.noPolisi,
      noMesin: completeKendaraanForm.noMesin,
      noBpkb: completeKendaraanForm.noBpkb,
      pabrik: completeKendaraanForm.pabrik,
      noRangka: completeKendaraanForm.noRangka,
      bahan: "Baja Monocoque",
      ukuran: "2000 cc",
      asal: completeKendaraanForm.asalUsul || "Pembelian APBD",
      kondisi: completeKendaraanForm.kondisi,
      jumlah: Number(completeKendaraanForm.jumlah) || 1,
      nilai: Number(completeKendaraanForm.nilai) || 0,
      ket: completeKendaraanForm.ket,
    };

    if (onImportKendaraanToInventory) {
      onImportKendaraanToInventory(newInventoryItem);
    }

    setKendaraanPlans((prev) => prev.filter((p) => p.id !== completingKendaraanPlan.id));
    setCompletingKendaraanPlan(null);
    setIsValidatedQueueModalOpen(false);
    showToast(
      `🎉 Armada Kendaraan "${newInventoryItem.namaKendaraan}" (${newInventoryItem.noPolisi}) resmi dimasukkan ke Data Inventaris!`
    );
    loadDataFromApi();
  };

  // Handle Delete Confirmation
  const handleConfirmDelete = async () => {
    if (!isAdmin) {
      showToast("Hanya Admin yang memiliki hak akses untuk menghapus rencana pengadaan.");
      setDeletingItem(null);
      return;
    }
    if (!deletingItem) return;

    try {
      await deletePerencanaan(deletingItem.id);
    } catch (err) {
      console.warn("API delete error", err);
    }

    if (deletingItem.jenis === "Barang") {
      setBarangPlans((prev) => prev.filter((i) => i.id !== deletingItem.id));
    } else {
      setKendaraanPlans((prev) => prev.filter((i) => i.id !== deletingItem.id));
    }

    showToast(`Data rencana "${deletingItem.nama}" telah berhasil dihapus.`);
    setDeletingItem(null);
    loadDataFromApi();
  };

  // Save Edited Barang Item
  const handleSaveEditBarang = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBarangItem) return;

    const sanitizedItem: RencanaBarangItem = {
      id: editingBarangItem.id,
      jenis: "Barang",
      namaBarang: editingBarangItem.namaBarang,
      estimasiHarga: Number(editingBarangItem.estimasiHarga) || 0,
      jumlah: Math.max(1, Number(editingBarangItem.jumlah) || 1),
      prioritas: editingBarangItem.prioritas,
      status: editingBarangItem.status,
      kategori: editingBarangItem.kategori,
      ruanganAlokasi: editingBarangItem.ruanganAlokasi,
    };

    try {
      await updatePerencanaan(editingBarangItem.id, {
        jenis: "Barang",
        nama_barang: sanitizedItem.namaBarang,
        estimasi_harga: sanitizedItem.estimasiHarga,
        jumlah: sanitizedItem.jumlah,
        prioritas: sanitizedItem.prioritas,
        status: sanitizedItem.status,
        kategori: sanitizedItem.kategori,
      });
    } catch (err) {
      console.warn("API update error", err);
    }

    setBarangPlans((prev) =>
      prev.map((i) => (i.id === sanitizedItem.id ? sanitizedItem : i))
    );
    showToast(`Rencana barang "${sanitizedItem.namaBarang}" berhasil diperbarui!`);
    setEditingBarangItem(null);
    loadDataFromApi();
  };

  // Save Edited Kendaraan Item
  const handleSaveEditKendaraan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingKendaraanItem) return;

    const sanitizedItem: RencanaKendaraanItem = {
      id: editingKendaraanItem.id,
      jenis: "Kendaraan",
      namaKendaraan: editingKendaraanItem.namaKendaraan,
      estimasiHarga: Number(editingKendaraanItem.estimasiHarga) || 0,
      jumlah: Math.max(1, Number(editingKendaraanItem.jumlah) || 1),
      prioritas: editingKendaraanItem.prioritas,
      status: editingKendaraanItem.status,
      merkType: editingKendaraanItem.merkType,
      pabrik: editingKendaraanItem.pabrik,
      kegunaanDinas: editingKendaraanItem.kegunaanDinas,
    };

    try {
      await updatePerencanaan(editingKendaraanItem.id, {
        jenis: "Kendaraan",
        nama_kendaraan: sanitizedItem.namaKendaraan,
        estimasi_harga: sanitizedItem.estimasiHarga,
        jumlah: sanitizedItem.jumlah,
        prioritas: sanitizedItem.prioritas,
        status: sanitizedItem.status,
        merk_type: sanitizedItem.merkType,
        pabrik: sanitizedItem.pabrik,
        kegunaan_dinas: sanitizedItem.kegunaanDinas,
      });
    } catch (err) {
      console.warn("API update error", err);
    }

    setKendaraanPlans((prev) =>
      prev.map((i) => (i.id === sanitizedItem.id ? sanitizedItem : i))
    );
    showToast(`Rencana kendaraan "${sanitizedItem.namaKendaraan}" berhasil diperbarui!`);
    setEditingKendaraanItem(null);
    loadDataFromApi();
  };

  // Add Plan Handlers
  const handleAddPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingPlan) return;
    setIsSubmittingPlan(true);

    try {
      if (activeSubTab === "barang") {
        const payload = {
          jenis: "Barang",
          nama_barang: newBarangPlan.namaBarang || "Barang Rencana Baru",
          estimasi_harga: Number(newBarangPlan.estimasiHarga) || 1000000,
          jumlah: Number(newBarangPlan.jumlah) || 1,
          prioritas: newBarangPlan.prioritas,
          status: newBarangPlan.status,
          kategori: newBarangPlan.kategori || "Infrastruktur IT",
          id_ruangan: "RNG-001",
        };

        await createPerencanaan(payload);
        showToast(`Rencana pengadaan barang "${payload.nama_barang}" berhasil dibuat!`);
        setNewBarangPlan({
          namaBarang: "",
          estimasiHarga: "",
          jumlah: 1,
          prioritas: "Medium",
          status: "Menunggu Persetujuan",
          kategori: "",
          ruanganAlokasi: "",
        });
      } else {
        const payload = {
          jenis: "Kendaraan",
          nama_kendaraan: newKendaraanPlan.namaKendaraan || "Kendaraan Rencana Baru",
          estimasi_harga: Number(newKendaraanPlan.estimasiHarga) || 150000000,
          jumlah: Number(newKendaraanPlan.jumlah) || 1,
          prioritas: newKendaraanPlan.prioritas,
          status: newKendaraanPlan.status,
          merk_type: newKendaraanPlan.merkType || "Toyota / SUV",
          pabrik: newKendaraanPlan.pabrik || "PT Toyota Astra Motor",
          kegunaan_dinas: newKendaraanPlan.kegunaanDinas || "Operasional Dinas",
        };

        await createPerencanaan(payload);
        showToast(`Rencana pengadaan kendaraan "${payload.nama_kendaraan}" berhasil dibuat!`);
        setNewKendaraanPlan({
          namaKendaraan: "",
          estimasiHarga: "",
          jumlah: 1,
          prioritas: "Medium",
          status: "Menunggu Persetujuan",
          merkType: "",
          pabrik: "",
          kegunaanDinas: "",
        });
      }

      setIsModalOpen(false);
      await loadDataFromApi();
    } catch (err) {
      console.warn("API add plan error", err);
    } finally {
      setIsSubmittingPlan(false);
    }
  };

  const activeMetrics = activeSubTab === "barang" ? metricsBarang : metricsKendaraan;

  return (
    <div className="space-y-6 relative">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-700 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-200" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* DUAL SUB-TAB TOGGLE SWITCH (MIRIP PERSIS DATA INVENTARIS) */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div className="flex items-center bg-[#ebf0f8] p-1.5 rounded-2xl border border-[#d6e0ed] shadow-2xs">
          <button
            onClick={() => {
              setActiveSubTab("barang");
              setCurrentPage(1);
            }}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === "barang"
                ? "bg-white text-blue-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Boxes
              className={`w-3.5 h-3.5 ${
                activeSubTab === "barang" ? "text-blue-600" : "text-slate-500"
              }`}
            />
            <span>Aset Barang</span>
          </button>

          <button
            onClick={() => {
              setActiveSubTab("kendaraan");
              setCurrentPage(1);
            }}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === "kendaraan"
                ? "bg-white text-blue-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Car
              className={`w-3.5 h-3.5 ${
                activeSubTab === "kendaraan" ? "text-blue-600" : "text-slate-500"
              }`}
            />
            <span>Aset Kendaraan</span>
          </button>
        </div>
      </div>

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100 shadow-2xs">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                {activeSubTab === "barang"
                  ? "Perencanaan Aset Barang"
                  : "Perencanaan Aset Kendaraan"}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                {currentList.length} Rencana
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Kelola, tinjau, dan validasi usulan rencana pengadaan{" "}
              {activeSubTab === "barang"
                ? "barang & peralatan kantor"
                : "armada kendaraan dinas"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          {/* Antrean Tervalidasi Badge Button di samping Tambah Rencana */}
          <button
            onClick={() => setIsValidatedQueueModalOpen(true)}
            className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-800 text-xs font-bold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>Rencana Tervalidasi</span>
            {totalValidatedQueueCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                {totalValidatedQueueCount} Siap Impor
              </span>
            )}
          </button>

          <button
            onClick={() => {
              if (activeSubTab === "barang") {
                resetNewBarangPlan();
              } else {
                resetNewKendaraanPlan();
              }
              setIsModalOpen(true);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {activeSubTab === "barang"
                ? "Tambah Rencana Barang"
                : "Tambah Rencana Kendaraan"}
            </span>
          </button>
        </div>
      </div>

      {/* BANNER NOTIFIKASI JIKA ADA RENCANA TERVALIDASI YANG SIAP LENGKAPI DATA */}
      {totalValidatedQueueCount > 0 && (
        <div className="p-4 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-100/60 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
              <Inbox className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-emerald-950 text-xs sm:text-sm">
                Terdapat {totalValidatedQueueCount} Pengadaan Tervalidasi yang Siap Dimasukkan ke Data Inventaris!
              </h4>
              <p className="text-[11px] text-emerald-700 font-medium">
                Klik tombol di samping untuk melengkapi nomor register / plat polisi agar otomatis tercatat di Data Inventaris.
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsValidatedQueueModalOpen(true)}
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
          >
            <span>Lengkapi Data Sekarang</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TABLE CARD FOR ACTIVE UN-APPROVED PLANNING ITEMS */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
        {/* FILTER TOOLBAR (IDENTIK PERSIS DENGAN DATA INVENTARIS) */}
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
                placeholder={
                  activeSubTab === "barang"
                    ? "Cari nama barang, kategori, alokasi..."
                    : "Cari nama kendaraan, merk, pabrik..."
                }
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition shadow-2xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FilterSelectDropdown
                value={selectedPrioritas}
                onChange={(val) => {
                  setSelectedPrioritas(val);
                  setCurrentPage(1);
                }}
                defaultLabel="Semua Prioritas"
                options={[
                  { label: "Low", value: "low" },
                  { label: "Medium", value: "medium" },
                  { label: "High", value: "high" },
                  { label: "Urgent", value: "urgent" },
                ]}
              />

              <FilterSelectDropdown
                value={selectedStatus}
                onChange={(val) => {
                  setSelectedStatus(val);
                  setCurrentPage(1);
                }}
                defaultLabel="Semua Status"
                options={[
                  { label: "Menunggu Persetujuan", value: "menunggu persetujuan" },
                  { label: "Disetujui", value: "disetujui" },
                ]}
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

        {/* TABEL RENCANA BARANG (AKTIF MENUNGGU VALIDASI) */}
        {activeSubTab === "barang" && (
          <div className="overflow-x-auto min-h-[220px]">
            <table className="w-full text-center border-collapse whitespace-nowrap">
              <thead className="bg-[#f8fafc] border-b border-slate-200 text-xs font-bold text-slate-700 select-none">
                <tr>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center w-12">No</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">NAMA BARANG</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">ESTIMASI HARGA SATUAN</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">JUMLAH</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">TOTAL ESTIMASI</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">PRIORITAS</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">STATUS</th>
                  <th className="py-3 px-3.5 text-center">AKSI / VALIDASI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {isLoading ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-16 text-center text-slate-500 bg-white"
                    >
                      <div className="flex flex-col items-center justify-center gap-2.5">
                        <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs font-semibold text-slate-600">
                          Memuat data rencana pengadaan barang...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-10 text-center text-slate-400 font-medium"
                    >
                      Tidak ada usulan rencana pembelian barang aktif.
                    </td>
                  </tr>
                ) : (
                  (paginatedList as RencanaBarangItem[]).map((item, index) => (
                    <tr
                      key={item.id}
                      className="hover:bg-blue-50/40 transition-colors border-b border-slate-200 text-center"
                    >
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-600 text-xs text-center w-12 tabular-nums">
                        {(currentPage - 1) * itemsPerPage + index + 1}
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 text-xs text-center">
                        {item.namaBarang}
                        <span className="block text-[10px] font-normal text-slate-500">
                          {item.kategori} • Alokasi: {item.ruanganAlokasi}
                        </span>
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 font-medium text-slate-800 text-center">
                        {formatRupiah(item.estimasiHarga)}
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 text-center">
                        {item.jumlah} Unit
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 text-center">
                        {formatRupiah(item.estimasiHarga * item.jumlah)}
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">
                        {item.prioritas}
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">
                        {item.status}
                      </td>

                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2 relative">
                          {item.status === "Disetujui" ? (
                            <button
                              onClick={() => handleStartCompleteBarang(item)}
                              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Lengkapi Data</span>
                            </button>
                          ) : (
                            <button
                              onClick={() =>
                                setValidatingItem({
                                  id: item.id,
                                  nama: item.namaBarang,
                                  harga: item.estimasiHarga * item.jumlah,
                                  jumlah: item.jumlah,
                                  prioritas: item.prioritas,
                                })
                              }
                              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-emerald-700 border border-slate-200 hover:border-slate-300 font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Validasi</span>
                            </button>
                          )}

                          {/* 3-DOTS BUTTON & FLOATING ACTION POPOVER MENU */}
                          <div className="relative inline-block text-left">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenMenuId(openMenuId === item.id ? null : item.id);
                              }}
                              className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
                              title="Pilihan Aksi"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {openMenuId === item.id && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-0 top-full mt-1 w-36 bg-white rounded-xl border border-slate-200 shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setEditingBarangItem(item);
                                  }}
                                  className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5 text-blue-600" />
                                  <span>Edit Data</span>
                                </button>

                                {item.status === "Disetujui" && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      handleRevertValidation(item.id, item.namaBarang, "Barang");
                                    }}
                                    className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-amber-700 hover:bg-amber-50 flex items-center gap-2 transition-colors cursor-pointer border-t border-slate-100"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                                    <span>Batal Validasi</span>
                                  </button>
                                )}

                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setDeletingItem({
                                        id: item.id,
                                        nama: item.namaBarang,
                                        jenis: "Barang",
                                      });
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
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TABEL RENCANA KENDARAAN (AKTIF MENUNGGU VALIDASI) */}
        {activeSubTab === "kendaraan" && (
          <div className="overflow-x-auto min-h-[220px]">
            <table className="w-full text-center border-collapse whitespace-nowrap">
              <thead className="bg-[#f8fafc] border-b border-slate-200 text-xs font-bold text-slate-700 select-none">
                <tr>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center w-12">No</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">NAMA KENDARAAN</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">MERK / TYPE</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">PABRIK</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">ESTIMASI HARGA UNIT</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">JUMLAH</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">TOTAL ESTIMASI</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">PRIORITAS</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">STATUS</th>
                  <th className="py-3 px-3.5 text-center">AKSI / VALIDASI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {isLoading ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="py-16 text-center text-slate-500 bg-white"
                    >
                      <div className="flex flex-col items-center justify-center gap-2.5">
                        <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs font-semibold text-slate-600">
                          Memuat data rencana pengadaan kendaraan...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="py-10 text-center text-slate-400 font-medium"
                    >
                      Tidak ada usulan rencana pengadaan kendaraan aktif.
                    </td>
                  </tr>
                ) : (
                  (paginatedList as RencanaKendaraanItem[]).map((item, index) => (
                    <tr
                      key={item.id}
                      className="hover:bg-blue-50/40 transition-colors border-b border-slate-200 text-center"
                    >
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-600 text-xs text-center w-12 tabular-nums">
                        {(currentPage - 1) * itemsPerPage + index + 1}
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 text-xs text-center">
                        {item.namaKendaraan}
                        <span className="block text-[10px] font-normal text-slate-500">
                          Kegunaan: {item.kegunaanDinas}
                        </span>
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 font-medium text-slate-800 whitespace-nowrap text-center">
                        {item.merkType}
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 font-medium text-slate-800 whitespace-nowrap text-center">
                        {item.pabrik}
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 whitespace-nowrap text-center">
                        {formatRupiah(item.estimasiHarga)}
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 whitespace-nowrap text-center">
                        {item.jumlah} Unit
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 whitespace-nowrap text-center">
                        {formatRupiah(item.estimasiHarga * item.jumlah)}
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">
                        {item.prioritas}
                      </td>

                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">
                        {item.status}
                      </td>

                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2 relative">
                          {item.status === "Disetujui" ? (
                            <button
                              onClick={() => handleStartCompleteKendaraan(item)}
                              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Lengkapi Data</span>
                            </button>
                          ) : (
                            <button
                              onClick={() =>
                                setValidatingItem({
                                  id: item.id,
                                  nama: item.namaKendaraan,
                                  harga: item.estimasiHarga * item.jumlah,
                                  jumlah: item.jumlah,
                                  prioritas: item.prioritas,
                                })
                              }
                              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-emerald-700 border border-slate-200 hover:border-slate-300 font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Validasi</span>
                            </button>
                          )}

                          {/* 3-DOTS BUTTON & FLOATING ACTION POPOVER MENU */}
                          <div className="relative inline-block text-left">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenMenuId(openMenuId === item.id ? null : item.id);
                              }}
                              className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
                              title="Pilihan Aksi"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {openMenuId === item.id && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-0 top-full mt-1 w-36 bg-white rounded-xl border border-slate-200 shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setEditingKendaraanItem(item);
                                  }}
                                  className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5 text-blue-600" />
                                  <span>Edit Data</span>
                                </button>

                                {item.status === "Disetujui" && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      handleRevertValidation(item.id, item.namaKendaraan, "Kendaraan");
                                    }}
                                    className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-amber-700 hover:bg-amber-50 flex items-center gap-2 transition-colors cursor-pointer border-t border-slate-100"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                                    <span>Batal Validasi</span>
                                  </button>
                                )}

                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setDeletingItem({
                                        id: item.id,
                                        nama: item.namaKendaraan,
                                        jenis: "Kendaraan",
                                      });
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
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Footer (IDENTIK PERSIS DATA INVENTARIS) */}
        <div className="p-4 border-t border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <div>
              Menampilkan{" "}
              <span className="font-semibold text-slate-800">
                {currentList.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}
              </span>
              -
              <span className="font-semibold text-slate-800">
                {Math.min(currentPage * itemsPerPage, currentList.length)}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-slate-800">{currentList.length}</span>{" "}
              rencana aktif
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
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              className="w-8 h-8 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* MODAL ANTREAN TERVALIDASI (SIAP MASUK INVENTARIS) */}
      {isValidatedQueueModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-emerald-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-tight">
                    Rencana Tervalidasi (Siap Masuk Inventaris)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Lengkapi data aset secara semi-otomatis untuk diimpor ke Data Inventaris.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsValidatedQueueModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs max-h-[70vh] overflow-y-auto">
              {totalValidatedQueueCount === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <CheckCircle2 className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <p className="font-bold text-slate-700 text-sm">
                    Tidak ada rencana tervalidasi yang menggantung.
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Semua pengadaan aset tervalidasi sudah resmi diimpor ke Data Inventaris.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* BARANG QUEUE */}
                  {validatedBarangQueue.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50 hover:border-slate-300 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">
                            Aset Barang
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            ✓ Tervalidasi
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm truncate">
                          {item.namaBarang}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {item.jumlah} Unit • Estimasi Total: {formatRupiah(item.estimasiHarga * item.jumlah)} • Alokasi: {item.ruanganAlokasi}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-auto">
                        <button
                          type="button"
                          onClick={() => handleRevertValidation(item.id, item.namaBarang, "Barang")}
                          className="px-2.5 py-2 text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                          title="Kembalikan ke Usulan Aktif (Batal Validasi)"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                          <span>Batal Validasi</span>
                        </button>

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeletingItem({
                                id: item.id,
                                nama: item.namaBarang,
                                jenis: "Barang",
                              })
                            }
                            className="px-2.5 py-2 text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                            title="Hapus Rencana Pengadaan"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                            <span>Hapus</span>
                          </button>
                        )}

                        <button
                          onClick={() => handleStartCompleteBarang(item)}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>⚡ Lengkapi Data</span>
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* KENDARAAN QUEUE */}
                  {validatedKendaraanQueue.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50 hover:border-slate-300 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 text-[10px] font-bold">
                            Aset Kendaraan
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            ✓ Tervalidasi
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm truncate">
                          {item.namaKendaraan}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {item.jumlah} Unit • Total: {formatRupiah(item.estimasiHarga * item.jumlah)} • {item.merkType}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-auto">
                        <button
                          type="button"
                          onClick={() => handleRevertValidation(item.id, item.namaKendaraan, "Kendaraan")}
                          className="px-2.5 py-2 text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                          title="Kembalikan ke Usulan Aktif (Batal Validasi)"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                          <span>Batal Validasi</span>
                        </button>

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() =>
                              setDeletingItem({
                                id: item.id,
                                nama: item.namaKendaraan,
                                jenis: "Kendaraan",
                              })
                            }
                            className="px-2.5 py-2 text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                            title="Hapus Rencana Pengadaan"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                            <span>Hapus</span>
                          </button>
                        )}

                        <button
                          onClick={() => handleStartCompleteKendaraan(item)}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>⚡ Lengkapi Data</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FORM MODAL SEMI-OTOMATIS: LENGKAPI DATA BARANG */}
      {completingBarangPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-blue-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold">
                  <Boxes className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Lengkapi Data Barang (Semi-Otomatis)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Data pengadaan telah diisi otomatis. Lengkapi kode & register barang.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCompletingBarangPlan(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFinalImportBarang} className="p-5 space-y-3.5 text-xs max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kode Barang (`kode_barang`)
                  </label>
                  <input
                    type="text"
                    required
                    value={completeBarangForm.kodeBarang}
                    onChange={(e) =>
                      setCompleteBarangForm({ ...completeBarangForm, kodeBarang: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nomor Register
                  </label>
                  <input
                    type="text"
                    required
                    value={completeBarangForm.nomorRegister}
                    onChange={(e) =>
                      setCompleteBarangForm({ ...completeBarangForm, nomorRegister: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Barang
                </label>
                <input
                  type="text"
                  required
                  value={completeBarangForm.namaBarang}
                  onChange={(e) =>
                    setCompleteBarangForm({ ...completeBarangForm, namaBarang: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Lokasi Ruangan (`id_ruangan`)
                  </label>
                  <input
                    type="text"
                    required
                    value={completeBarangForm.ruangan}
                    onChange={(e) =>
                      setCompleteBarangForm({ ...completeBarangForm, ruangan: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Jumlah Unit (QTY)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={completeBarangForm.qty}
                    onChange={(e) =>
                      setCompleteBarangForm({
                        ...completeBarangForm,
                        qty: e.target.value === "" ? "" : isNaN(parseInt(e.target.value, 10)) ? "" : parseInt(e.target.value, 10),
                      })
                    }
                    placeholder="1"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Merk / Type
                  </label>
                  <input
                    type="text"
                    value={completeBarangForm.merkType}
                    onChange={(e) =>
                      setCompleteBarangForm({ ...completeBarangForm, merkType: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Ukuran
                  </label>
                  <input
                    type="text"
                    value={completeBarangForm.ukuran}
                    onChange={(e) =>
                      setCompleteBarangForm({ ...completeBarangForm, ukuran: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Bahan
                  </label>
                  <input
                    type="text"
                    value={completeBarangForm.bahan}
                    onChange={(e) =>
                      setCompleteBarangForm({ ...completeBarangForm, bahan: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tahun Pembelian
                  </label>
                  <input
                    type="number"
                    value={completeBarangForm.tahun}
                    onChange={(e) =>
                      setCompleteBarangForm({
                        ...completeBarangForm,
                        tahun: parseInt(e.target.value) || 2024,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Harga Satuan (Rp)
                  </label>
                  <input
                    type="number"
                    value={completeBarangForm.hargaSatuan}
                    onChange={(e) =>
                      setCompleteBarangForm({
                        ...completeBarangForm,
                        hargaSatuan: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCompletingBarangPlan(null)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-lg text-slate-700 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-2xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Simpan ke Data Inventaris</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FORM MODAL SEMI-OTOMATIS: LENGKAPI DATA KENDARAAN */}
      {completingKendaraanPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-purple-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center font-bold">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Lengkapi Data Kendaraan (Semi-Otomatis)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Data pengadaan armada telah diisi otomatis. Lengkapi No. Polisi, Rangka & Mesin.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCompletingKendaraanPlan(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFinalImportKendaraan} className="p-5 space-y-3.5 text-xs max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kode Kendaraan (`kode_aset_kendaraan`)
                  </label>
                  <input
                    type="text"
                    required
                    value={completeKendaraanForm.kodeAsetKendaraan}
                    onChange={(e) =>
                      setCompleteKendaraanForm({ ...completeKendaraanForm, kodeAsetKendaraan: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold focus:ring-1 focus:ring-purple-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    No. Polisi (Plat)
                  </label>
                  <input
                    type="text"
                    required
                    value={completeKendaraanForm.noPolisi}
                    onChange={(e) =>
                      setCompleteKendaraanForm({ ...completeKendaraanForm, noPolisi: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold focus:ring-1 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Armada Kendaraan
                </label>
                <input
                  type="text"
                  required
                  value={completeKendaraanForm.namaKendaraan}
                  onChange={(e) =>
                    setCompleteKendaraanForm({ ...completeKendaraanForm, namaKendaraan: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-purple-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Merk / Type
                  </label>
                  <input
                    type="text"
                    value={completeKendaraanForm.merkType}
                    onChange={(e) =>
                      setCompleteKendaraanForm({ ...completeKendaraanForm, merkType: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-purple-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Pabrik Produsen
                  </label>
                  <input
                    type="text"
                    value={completeKendaraanForm.pabrik}
                    onChange={(e) =>
                      setCompleteKendaraanForm({ ...completeKendaraanForm, pabrik: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    No. Rangka
                  </label>
                  <input
                    type="text"
                    value={completeKendaraanForm.noRangka}
                    onChange={(e) =>
                      setCompleteKendaraanForm({ ...completeKendaraanForm, noRangka: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-purple-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    No. Mesin
                  </label>
                  <input
                    type="text"
                    value={completeKendaraanForm.noMesin}
                    onChange={(e) =>
                      setCompleteKendaraanForm({ ...completeKendaraanForm, noMesin: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-purple-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    No. BPKB
                  </label>
                  <input
                    type="text"
                    value={completeKendaraanForm.noBpkb}
                    onChange={(e) =>
                      setCompleteKendaraanForm({ ...completeKendaraanForm, noBpkb: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Jumlah Unit
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={completeKendaraanForm.jumlah}
                    onChange={(e) =>
                      setCompleteKendaraanForm({
                        ...completeKendaraanForm,
                        jumlah: e.target.value === "" ? "" : isNaN(parseInt(e.target.value, 10)) ? "" : parseInt(e.target.value, 10),
                      })
                    }
                    placeholder="1"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-purple-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nilai Aset Unit (Rp)
                  </label>
                  <input
                    type="number"
                    value={completeKendaraanForm.nilai}
                    onChange={(e) =>
                      setCompleteKendaraanForm({
                        ...completeKendaraanForm,
                        nilai: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCompletingKendaraanPlan(null)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-lg text-slate-700 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-2xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Simpan ke Data Inventaris</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT DATA RENCANA BARANG */}
      {editingBarangItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <Pencil className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Edit Rencana Pembelian Barang
                </h3>
              </div>
              <button
                onClick={() => setEditingBarangItem(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditBarang} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Barang Rencana
                </label>
                <input
                  type="text"
                  required
                  value={editingBarangItem.namaBarang}
                  onChange={(e) =>
                    setEditingBarangItem({
                      ...editingBarangItem,
                      namaBarang: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Estimasi Harga Satuan (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    value={editingBarangItem.estimasiHarga}
                    onChange={(e) =>
                      setEditingBarangItem({
                        ...editingBarangItem,
                        estimasiHarga: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Jumlah (Unit)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={editingBarangItem.jumlah}
                    onChange={(e) =>
                      setEditingBarangItem({
                        ...editingBarangItem,
                        jumlah: e.target.value === "" ? "" : isNaN(parseInt(e.target.value, 10)) ? "" : parseInt(e.target.value, 10),
                      })
                    }
                    placeholder="1"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Prioritas
                  </label>
                  <FormSelectDropdown
                    value={editingBarangItem.prioritas}
                    onChange={(val) =>
                      setEditingBarangItem({
                        ...editingBarangItem,
                        prioritas: val,
                      })
                    }
                    options={PRIORITAS_FORM_OPTIONS}
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Status
                  </label>
                  <FormSelectDropdown
                    value={editingBarangItem.status}
                    onChange={(val) =>
                      setEditingBarangItem({
                        ...editingBarangItem,
                        status: val,
                      })
                    }
                    options={STATUS_FORM_OPTIONS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={editingBarangItem.kategori}
                    onChange={(e) =>
                      setEditingBarangItem({
                        ...editingBarangItem,
                        kategori: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Alokasi Ruangan
                  </label>
                  <input
                    type="text"
                    value={editingBarangItem.ruanganAlokasi}
                    onChange={(e) =>
                      setEditingBarangItem({
                        ...editingBarangItem,
                        ruanganAlokasi: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingBarangItem(null)}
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

      {/* MODAL EDIT DATA RENCANA KENDARAAN */}
      {editingKendaraanItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <Pencil className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Edit Rencana Pembelian Kendaraan
                </h3>
              </div>
              <button
                onClick={() => setEditingKendaraanItem(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditKendaraan} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Armada Kendaraan
                </label>
                <input
                  type="text"
                  required
                  value={editingKendaraanItem.namaKendaraan}
                  onChange={(e) =>
                    setEditingKendaraanItem({
                      ...editingKendaraanItem,
                      namaKendaraan: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Estimasi Harga Unit (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    value={editingKendaraanItem.estimasiHarga}
                    onChange={(e) =>
                      setEditingKendaraanItem({
                        ...editingKendaraanItem,
                        estimasiHarga: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Jumlah Unit
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={editingKendaraanItem.jumlah}
                    onChange={(e) =>
                      setEditingKendaraanItem({
                        ...editingKendaraanItem,
                        jumlah: e.target.value === "" ? "" : isNaN(parseInt(e.target.value, 10)) ? "" : parseInt(e.target.value, 10),
                      })
                    }
                    placeholder="1"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Merk / Type
                  </label>
                  <input
                    type="text"
                    value={editingKendaraanItem.merkType}
                    onChange={(e) =>
                      setEditingKendaraanItem({
                        ...editingKendaraanItem,
                        merkType: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Pabrik
                  </label>
                  <input
                    type="text"
                    value={editingKendaraanItem.pabrik}
                    onChange={(e) =>
                      setEditingKendaraanItem({
                        ...editingKendaraanItem,
                        pabrik: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Prioritas
                  </label>
                  <FormSelectDropdown
                    value={editingKendaraanItem.prioritas}
                    onChange={(val) =>
                      setEditingKendaraanItem({
                        ...editingKendaraanItem,
                        prioritas: val,
                      })
                    }
                    options={PRIORITAS_FORM_OPTIONS}
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Status
                  </label>
                  <FormSelectDropdown
                    value={editingKendaraanItem.status}
                    onChange={(val) =>
                      setEditingKendaraanItem({
                        ...editingKendaraanItem,
                        status: val,
                      })
                    }
                    options={STATUS_FORM_OPTIONS}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Kegunaan Dinas / Operasional
                </label>
                <textarea
                  rows={2}
                  value={editingKendaraanItem.kegunaanDinas}
                  onChange={(e) =>
                    setEditingKendaraanItem({
                      ...editingKendaraanItem,
                      kegunaanDinas: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingKendaraanItem(null)}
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

      {/* MODAL HAPUS DATA CONFIRMATION */}
      {deletingItem && (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-tight">
                    Hapus Rencana Pembelian
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Konfirmasi penghapusan data rencana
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
                Apakah Anda yakin ingin menghapus data rencana pengadaan{" "}
                <span className="font-bold text-slate-900">"{deletingItem.nama}"</span>? Data yang dihapus tidak dapat dikembalikan.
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
                  <span>Hapus Data</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONFIRMATION VALIDASI */}
      {validatingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-tight">
                    Validasi Rencana Pembelian
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Konfirmasi persetujuan pengadaan aset
                  </p>
                </div>
              </div>
              <button
                onClick={() => setValidatingItem(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Aset Rencana:</span>
                  <span className="font-bold text-slate-900">{validatingItem.nama}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Total Anggaran:</span>
                  <span className="font-bold text-slate-900">{formatRupiah(validatingItem.harga)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Jumlah Unit:</span>
                  <span className="font-bold text-slate-900">{validatingItem.jumlah} Unit</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Prioritas:</span>
                  <span className="font-bold text-rose-600">{validatingItem.prioritas}</span>
                </div>
              </div>

              <p className="text-slate-600 text-xs">
                Apakah Anda yakin ingin memvalidasi pengadaan aset ini? Rencana ini akan otomatis <span className="font-bold text-emerald-700">dipindahkan ke antreanSiap Masuk Inventaris</span>.
              </p>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setValidatingItem(null)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-lg text-slate-700 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleValidateItem}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold shadow-2xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Validasi & Setujui</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL BUAT PERENCANAAN BARU */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <Plus className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Buat Rencana Pembelian{" "}
                  {activeSubTab === "barang" ? "Aset Barang" : "Aset Kendaraan"}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddPlan} className="p-5 space-y-4 text-xs">
              {activeSubTab === "barang" ? (
                <>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Nama Barang Rencana
                    </label>
                    <input
                      type="text"
                      required
                      value={newBarangPlan.namaBarang}
                      onChange={(e) =>
                        setNewBarangPlan({ ...newBarangPlan, namaBarang: e.target.value })
                      }
                      placeholder="Masukkan nama barang yang direncanakan..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Estimasi Harga Satuan (Rp)
                      </label>
                      <input
                        type="number"
                        required
                        value={newBarangPlan.estimasiHarga}
                        onChange={(e) =>
                          setNewBarangPlan({
                            ...newBarangPlan,
                            estimasiHarga: e.target.value === "" ? "" : parseInt(e.target.value) || 0,
                          })
                        }
                        placeholder="Masukkan estimasi harga satuan..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Jumlah (Unit)
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={newBarangPlan.jumlah}
                        onChange={(e) =>
                          setNewBarangPlan({
                            ...newBarangPlan,
                            jumlah: e.target.value === "" ? "" : isNaN(parseInt(e.target.value, 10)) ? "" : parseInt(e.target.value, 10),
                          })
                        }
                        placeholder="1"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Prioritas
                      </label>
                      <FormSelectDropdown
                        value={newBarangPlan.prioritas}
                        onChange={(val) =>
                          setNewBarangPlan({
                            ...newBarangPlan,
                            prioritas: val,
                          })
                        }
                        options={PRIORITAS_FORM_OPTIONS}
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Status Awal
                      </label>
                      <FormSelectDropdown
                        value={newBarangPlan.status}
                        onChange={(val) =>
                          setNewBarangPlan({
                            ...newBarangPlan,
                            status: val,
                          })
                        }
                        options={STATUS_FORM_OPTIONS}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Kategori Aset
                      </label>
                      <input
                        type="text"
                        value={newBarangPlan.kategori}
                        onChange={(e) =>
                          setNewBarangPlan({ ...newBarangPlan, kategori: e.target.value })
                        }
                        placeholder="Masukkan kategori aset (misal: IT, Mebel)..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Alokasi Ruangan
                      </label>
                      <input
                        type="text"
                        value={newBarangPlan.ruanganAlokasi}
                        onChange={(e) =>
                          setNewBarangPlan({ ...newBarangPlan, ruanganAlokasi: e.target.value })
                        }
                        placeholder="Masukkan alokasi ruangan tujuan..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Nama Armada Kendaraan
                    </label>
                    <input
                      type="text"
                      required
                      value={newKendaraanPlan.namaKendaraan}
                      onChange={(e) =>
                        setNewKendaraanPlan({
                          ...newKendaraanPlan,
                          namaKendaraan: e.target.value,
                        })
                      }
                      placeholder="Masukkan nama armada kendaraan..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Estimasi Harga Unit (Rp)
                      </label>
                      <input
                        type="number"
                        required
                        value={newKendaraanPlan.estimasiHarga}
                        onChange={(e) =>
                          setNewKendaraanPlan({
                            ...newKendaraanPlan,
                            estimasiHarga: e.target.value === "" ? "" : parseInt(e.target.value) || 0,
                          })
                        }
                        placeholder="Masukkan estimasi harga unit..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Jumlah Unit
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={newKendaraanPlan.jumlah}
                        onChange={(e) =>
                          setNewKendaraanPlan({
                            ...newKendaraanPlan,
                            jumlah: e.target.value === "" ? "" : isNaN(parseInt(e.target.value, 10)) ? "" : parseInt(e.target.value, 10),
                          })
                        }
                        placeholder="1"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Merk / Type
                      </label>
                      <input
                        type="text"
                        value={newKendaraanPlan.merkType}
                        onChange={(e) =>
                          setNewKendaraanPlan({
                            ...newKendaraanPlan,
                            merkType: e.target.value,
                          })
                        }
                        placeholder="Masukkan merk dan tipe kendaraan..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Pabrik
                      </label>
                      <input
                        type="text"
                        value={newKendaraanPlan.pabrik}
                        onChange={(e) =>
                          setNewKendaraanPlan({
                            ...newKendaraanPlan,
                            pabrik: e.target.value,
                          })
                        }
                        placeholder="Masukkan nama pabrik / manufaktur..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Prioritas
                      </label>
                      <FormSelectDropdown
                        value={newKendaraanPlan.prioritas}
                        onChange={(val) =>
                          setNewKendaraanPlan({
                            ...newKendaraanPlan,
                            prioritas: val,
                          })
                        }
                        options={PRIORITAS_FORM_OPTIONS}
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Status Awal
                      </label>
                      <FormSelectDropdown
                        value={newKendaraanPlan.status}
                        onChange={(val) =>
                          setNewKendaraanPlan({
                            ...newKendaraanPlan,
                            status: val,
                          })
                        }
                        options={STATUS_FORM_OPTIONS}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Kegunaan Dinas / Operasional
                    </label>
                    <textarea
                      rows={2}
                      value={newKendaraanPlan.kegunaanDinas}
                      onChange={(e) =>
                        setNewKendaraanPlan({
                          ...newKendaraanPlan,
                          kegunaanDinas: e.target.value,
                        })
                      }
                      placeholder="Masukkan penjelasan kegunaan dinas atau operasional..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-50 rounded-lg text-slate-700 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPlan}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg font-semibold shadow-2xs cursor-pointer"
                >
                  {isSubmittingPlan ? "Menyimpan..." : "Simpan Rencana"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

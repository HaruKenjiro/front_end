"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Trash2,
  Boxes,
  Car,
  Download,
  Plus,
  Search,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  AlertTriangle,
  X,
  RefreshCcw,
  CheckCircle2,
  FileSpreadsheet,
  User,
} from "lucide-react";
import {
  fetchAsetTidakTerpakai,
  createAsetTidakTerpakai,
  deleteAsetTidakTerpakai,
  getExportAsetTidakTerpakaiUrl,
} from "@/services/api";
import KeteranganDropdownCell from "./KeteranganDropdownCell";
import KeteranganFormInput from "./KeteranganFormInput";
import { getItemPemegang, saveItemPemegang, parseKet } from "@/services/photoHelper";
import { exportToExcel } from "@/services/excelExportHelper";

export interface AsetTidakTerpakaiItem {
  id: string;
  jenisAset: "Barang" | "Kendaraan";
  kodeAset: string;
  namaAset: string;
  nomorRegister?: string;
  merkType?: string;
  ruanganOrNoPolisi: string; // Ruangan for barang, No. Polisi for kendaraan
  noPolisi?: string;
  pemegang?: string; // pemegang / pemakai terakhir
  tahun?: number;
  noMesin?: string;
  noBpkb?: string;
  pabrik?: string;
  noRangka?: string;
  bahan?: string;
  ukuran?: string;
  asal?: string;
  kondisi?: string;
  jumlah: number;
  alasanPenarikan: string;
  tanggalPenarikan: string;
  status: string;
  nilaiAset: number;
  ket: string;
  createdAt?: string;
}

const INITIAL_UNUSED: AsetTidakTerpakaiItem[] = [];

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

import { UserAccount } from "./LoginView";

export default function AsetTidakTerpakaiView({
  currentUser,
}: {
  currentUser?: UserAccount | null;
} = {}) {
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

  const [items, setItems] = useState<AsetTidakTerpakaiItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [activeSubTab, setActiveSubTab] = useState<"semua" | "Barang" | "Kendaraan">("semua");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedAlasan, setSelectedAlasan] = useState<string>("semua");
  const [selectedStatus, setSelectedStatus] = useState<string>("semua");
  const [perPage, setPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New Record Form State
  const [newRecord, setNewRecord] = useState({
    jenisAset: "Barang" as "Barang" | "Kendaraan",
    kodeAset: "",
    namaAset: "",
    ruanganOrNoPolisi: "",
    pemegang: "",
    jumlah: "" as number | string,
    alasanPenarikan: "Rusak Berat" as
      | "Rusak Berat"
      | "Usia Pakai Habis"
      | "Kadaluarsa"
      | "Afkir / Hilang",
    tanggalPenarikan: new Date().toISOString().slice(0, 10),
    status: "Diarsipkan" as "Dihapuskan" | "Diarsipkan" | "Dalam Lelang",
    nilaiAset: "" as number | string,
    ket: "",
  });

  const resetNewRecordForm = () => {
    setNewRecord({
      jenisAset: "Barang",
      kodeAset: "",
      namaAset: "",
      ruanganOrNoPolisi: "",
      pemegang: "",
      jumlah: "",
      alasanPenarikan: "Rusak Berat",
      tanggalPenarikan: new Date().toISOString().slice(0, 10),
      status: "Diarsipkan",
      nilaiAset: "",
      ket: "",
    });
  };

  const loadDataFromApi = async () => {
    setIsLoading(true);
    try {
      const res = await fetchAsetTidakTerpakai({
        search: searchQuery,
        jenis: activeSubTab === "semua" ? undefined : activeSubTab,
        alasan: selectedAlasan === "semua" ? undefined : selectedAlasan,
      });

      if (res && res.success && Array.isArray(res.data)) {
        const mapped: AsetTidakTerpakaiItem[] = res.data.map((item: any) => ({
          id: item.id_pengalihan || String(item.id || item.kode_aset || Math.random()),
          jenisAset: (item.jenis_aset || (item.kode_aset?.startsWith("KND") ? "Kendaraan" : "Barang")) as "Barang" | "Kendaraan",
          kodeAset: item.kode_aset || item.kode_barang || item.kode_aset_kendaraan || "-",
          namaAset: item.nama_aset || item.nama_barang || item.nama_kendaraan || item.kode_aset || "-",
          nomorRegister: item.nomor_register || item.register || "-",
          merkType: item.merk_type || item.merk || "-",
          ruanganOrNoPolisi: item.ruangan_or_no_polisi || item.ruangan || item.no_polisi || "-",
          noPolisi: item.no_polisi || (item.jenis_aset === "Kendaraan" ? item.ruangan_or_no_polisi : "-") || "-",
          pemegang: item.pemegang || item.pemakai || getItemPemegang(item.kode_aset || item.kode_barang || item.id, "-"),
          tahun: item.tahun ? Number(item.tahun) : undefined,
          noMesin: item.no_mesin || "-",
          noBpkb: item.no_bpkb || "-",
          pabrik: item.pabrik || "-",
          noRangka: item.no_rangka || "-",
          bahan: item.bahan || "-",
          ukuran: item.ukuran || "-",
          asal: item.asal || item.asal_usul || "-",
          kondisi: item.kondisi || "Aset Tidak Terpakai",
          jumlah: Number(item.jumlah) || 1,
          alasanPenarikan: item.alasan_penarikan || "Rusak Berat",
          tanggalPenarikan: item.tanggal_penarikan || new Date().toISOString().slice(0, 10),
          status: item.status || "Diarsipkan",
          nilaiAset: Number(item.nilai_aset || item.nilai || item.harga) || 0,
          ket: item.ket || "",
          createdAt: item.created_at || "-",
        }));
        setItems(mapped);
      }
    } catch (err) {
      console.warn("Failed to load aset tidak terpakai from API, using local state", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDataFromApi();
  }, [searchQuery, activeSubTab, selectedAlasan, selectedStatus]);

  const formatRupiah = (val: number) => {
    return "Rp " + val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Metrics
  const metrics = useMemo(() => {
    const totalUnitBarang = items
      .filter((i) => i.jenisAset === "Barang")
      .reduce((acc, curr) => acc + curr.jumlah, 0);

    const totalUnitKendaraan = items
      .filter((i) => i.jenisAset === "Kendaraan")
      .reduce((acc, curr) => acc + curr.jumlah, 0);

    const totalNilaiAset = items.reduce((acc, curr) => acc + curr.nilaiAset, 0);
    const totalDiarsipkan = items.filter((i) => i.status === "Diarsipkan").length;
    const totalDalamLelang = items.filter((i) => i.status === "Dalam Lelang").length;

    return {
      totalUnitBarang,
      totalUnitKendaraan,
      totalNilaiAset,
      totalDiarsipkan,
      totalDalamLelang,
    };
  }, [items]);

  // Filtered List
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchTab = activeSubTab === "semua" || item.jenisAset === activeSubTab;
      const matchSearch =
        searchQuery === "" ||
        item.kodeAset.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.namaAset.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.ruanganOrNoPolisi.toLowerCase().includes(searchQuery.toLowerCase());

      const matchAlasan =
        selectedAlasan === "semua" ||
        item.alasanPenarikan.toLowerCase() === selectedAlasan.toLowerCase();

      const matchStatus =
        selectedStatus === "semua" ||
        item.status.toLowerCase() === selectedStatus.toLowerCase();

      return matchTab && matchSearch && matchAlasan && matchStatus;
    });
  }, [items, activeSubTab, searchQuery, selectedAlasan, selectedStatus]);

  // Pagination
  const itemsPerPage = perPage;
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage) || 1;
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredItems.slice(start, start + itemsPerPage);
  }, [filteredItems, currentPage, itemsPerPage]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedAlasan("semua");
    setSelectedStatus("semua");
    setCurrentPage(1);
  };

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const kodePrefix = newRecord.jenisAset === "Barang" ? "BRG" : "KND";
    const kodeNum = (items.length + 100).toString();
    const autoKode = newRecord.kodeAset || `${kodePrefix}-${kodeNum}`;

    const payload = {
      jenis_aset: newRecord.jenisAset,
      kode_aset: autoKode,
      nama_aset: newRecord.namaAset || "Aset Non-Aktif",
      ruangan_or_no_polisi: newRecord.ruanganOrNoPolisi || "-",
      pemegang: newRecord.pemegang || "-",
      jumlah: Number(newRecord.jumlah) || 1,
      alasan_penarikan: newRecord.alasanPenarikan,
      tanggal_penarikan: newRecord.tanggalPenarikan,
      status: newRecord.status,
      nilai_aset: Number(newRecord.nilaiAset) || 0,
      ket: newRecord.ket || "-",
    };

    try {
      await createAsetTidakTerpakai(payload);
      showToast(
        `Penarikan aset ${newRecord.jenisAset} (${payload.nama_aset}) berhasil dicatat!`
      );
      setIsModalOpen(false);
      loadDataFromApi();
    } catch (err) {
      console.warn("API create error, using local fallback", err);
      const itemToAdd: AsetTidakTerpakaiItem = {
        id: Date.now().toString(),
        jenisAset: newRecord.jenisAset,
        kodeAset: autoKode,
        namaAset: payload.nama_aset,
        ruanganOrNoPolisi: payload.ruangan_or_no_polisi,
        pemegang: payload.pemegang,
        jumlah: payload.jumlah,
        alasanPenarikan: newRecord.alasanPenarikan,
        tanggalPenarikan: newRecord.tanggalPenarikan,
        status: newRecord.status,
        nilaiAset: payload.nilai_aset,
        ket: payload.ket,
      };

      setItems([itemToAdd, ...items]);
      setIsModalOpen(false);
      showToast(
        `Penarikan aset ${newRecord.jenisAset} (${itemToAdd.namaAset}) berhasil dicatat!`
      );
    }

    resetNewRecordForm();
  };

  const handleRestoreItem = async (id: string) => {
    if (!isAdmin) {
      showToast("Hanya Admin yang memiliki hak akses untuk memulihkan atau menghapus data.");
      return;
    }
    const target = items.find((i) => i.id === id);
    if (
      target &&
      confirm(
        `Apakah Anda yakin ingin memulihkan / menghapus catatan aset (${target.namaAset})?`
      )
    ) {
      try {
        await deleteAsetTidakTerpakai(id);
      } catch (err) {
        console.warn("API delete error", err);
      }
      setItems((prev) => prev.filter((i) => i.id !== id));
      showToast(`Aset (${target.namaAset}) berhasil diproses.`);
      loadDataFromApi();
    }
  };

  const handleUpdateItemKet = (id: string, newFormattedKet: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ket: newFormattedKet } : item))
    );
    showToast("Keterangan & foto berhasil diperbarui!");
  };

  const exportExcel = () => {
    if (filteredItems.length === 0) {
      showToast("Tidak ada data aset tidak terpakai yang sesuai filter untuk diekspor.");
      return;
    }

    const headers = [
      "NO",
      "JENIS ASET",
      "KODE ASET",
      "NAMA ASET",
      "NO. REGISTER",
      "RUANGAN / NO. POLISI",
      "PEMEGANG TERAKHIR",
      "KONDISI",
      "JUMLAH",
      "NILAI ASET (RP)",
      "TOTAL NILAI (RP)",
      "ALASAN PENARIKAN",
      "TANGGAL PENARIKAN",
      "STATUS",
      "KETERANGAN",
    ];

    const rows = filteredItems.map((item, index) => [
      index + 1,
      item.jenisAset || "-",
      item.kodeAset || "-",
      item.namaAset || "-",
      item.nomorRegister || "-",
      item.ruanganOrNoPolisi || "-",
      item.pemegang || "-",
      item.kondisi || "Aset Tidak Terpakai",
      Number(item.jumlah) || 1,
      Number(item.nilaiAset) || 0,
      (Number(item.nilaiAset) || 0) * (Number(item.jumlah) || 1),
      item.alasanPenarikan || "-",
      item.tanggalPenarikan || "-",
      item.status || "-",
      parseKet(item.ket).text || "-",
    ]);

    const filename = `aset_tidak_terpakai_${new Date().toISOString().slice(0, 10)}`;

    exportToExcel({
      filename,
      sheetName: "Aset Tidak Terpakai",
      headers,
      rows,
    });

    showToast(`Berhasil mengunduh ${filteredItems.length} data Aset Tidak Terpakai ke Excel (.xlsx)!`);
  };

  return (
    <div className="space-y-6 relative">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-700 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-200" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP ROW: SUB-TABS (Semua Aset, Aset Barang, Aset Kendaraan) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div className="flex items-center bg-[#ebf0f8] p-1.5 rounded-2xl border border-[#d6e0ed] shadow-2xs w-fit">
          <button
            onClick={() => {
              setActiveSubTab("semua");
              setCurrentPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === "semua"
                ? "bg-white text-rose-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Semua Aset ({items.length})
          </button>

          <button
            onClick={() => {
              setActiveSubTab("Barang");
              setCurrentPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === "Barang"
                ? "bg-white text-rose-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Boxes className="w-3.5 h-3.5" />
            <span>Aset Barang</span>
          </button>

          <button
            onClick={() => {
              setActiveSubTab("Kendaraan");
              setCurrentPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === "Kendaraan"
                ? "bg-white text-rose-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Car className="w-3.5 h-3.5" />
            <span>Aset Kendaraan</span>
          </button>
        </div>
      </div>

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl border border-rose-100 shadow-2xs">
            <Trash2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                {activeSubTab === "semua"
                  ? "Aset Tidak Terpakai"
                  : activeSubTab === "Barang"
                  ? "Aset Tidak Terpakai Barang"
                  : "Aset Tidak Terpakai Kendaraan"}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                {filteredItems.length} Aset
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Daftar penarikan, pengalihan, dan penghapusan aset Barang &amp; Kendaraan
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <button
            onClick={exportExcel}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Export Excel</span>
          </button>
          <button
            onClick={() => {
              resetNewRecordForm();
              setIsModalOpen(true);
            }}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Penarikan</span>
          </button>
        </div>
      </div>

      {/* TABLE CARD CONTAINER */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
        {/* CARD TOOLBAR */}
        <div className="p-4 border-b border-slate-100 space-y-3 bg-slate-50/50">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* SEARCH INPUT */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari Kode, Nama Aset, Ruangan, Plat..."
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition shadow-2xs"
              />
            </div>

            {/* SECONDARY FILTER SELECTS */}
            <div className="flex flex-wrap items-center gap-2">
              <FilterSelectDropdown
                value={selectedAlasan}
                onChange={(val) => {
                  setSelectedAlasan(val);
                  setCurrentPage(1);
                }}
                defaultLabel="Semua Alasan Penarikan"
                options={[
                  { label: "Rusak Berat", value: "rusak berat" },
                  { label: "Usia Pakai Habis", value: "usia pakai habis" },
                  { label: "Kadaluarsa", value: "kadaluarsa" },
                  { label: "Afkir / Hilang", value: "afkir / hilang" },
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
                  { label: "Dihapuskan", value: "dihapuskan" },
                  { label: "Diarsipkan", value: "diarsipkan" },
                  { label: "Dalam Lelang", value: "dalam lelang" },
                ]}
              />
            </div>
          </div>

          {(searchQuery || selectedAlasan !== "semua" || selectedStatus !== "semua") && (
            <div className="flex items-center justify-end pt-1">
              <button
                onClick={resetFilters}
                className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1.5 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filter</span>
              </button>
            </div>
          )}
        </div>

        {/* TABLE VIEW MATCHING EXACT DATA INVENTARIS COLUMNS */}
        <div className="overflow-x-auto min-h-[220px] pb-16">
          {activeSubTab === "Barang" ? (
            /* TABEL KHUSUS ASET BARANG */
            <table className="w-full text-center border-collapse whitespace-nowrap">
              <thead className="bg-[#f8fafc] border-b border-slate-200 text-xs font-bold text-slate-700 select-none">
                <tr>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center w-12">No</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">KODE BARANG</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">NAMA BARANG</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">NO. REGISTER</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">MERK / TYPE</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">RUANGAN</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">PEMEGANG TERAKHIR</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">TAHUN</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">UKURAN & ASAL</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">KONDISI</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">JUMLAH</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">NILAI ASET</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">ALASAN PENARIKAN</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">TGL PENARIKAN</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">STATUS</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">KETERANGAN</th>
                  {isAdmin && <th className="py-3 px-3.5 text-center">AKSI</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {isLoading ? (
                  <tr>
                    <td colSpan={isAdmin ? 17 : 16} className="py-16 text-center text-slate-500 bg-white">
                      <div className="flex flex-col items-center justify-center gap-2.5">
                        <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs font-semibold text-slate-600">
                          Memuat data aset barang tidak terpakai...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 17 : 16} className="py-10 text-center text-slate-500 font-medium">
                      Tidak ada aset barang tidak terpakai yang sesuai dengan filter.
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item, index) => (
                    <tr key={item.id} className="hover:bg-blue-50/40 transition-colors border-b border-slate-200 text-center">
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-600 text-xs text-center w-12 tabular-nums">
                        {(currentPage - 1) * itemsPerPage + index + 1}
                      </td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-800 text-xs text-center tabular-nums">{item.kodeAset}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 text-xs text-center">{item.namaAset}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-800 text-xs text-center tabular-nums">{item.nomorRegister || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-slate-800 font-medium text-center">{item.merkType || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.ruanganOrNoPolisi || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-semibold text-slate-800 text-center">
                        {item.pemegang && item.pemegang !== "-" ? (
                          <span className="text-slate-900 font-semibold">{item.pemegang}</span>
                        ) : (
                          <span className="text-slate-400 font-normal">-</span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-center">{item.tahun || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-slate-700 text-xs text-center">
                        <span className="font-semibold text-slate-800">{item.ukuran || "-"}</span>
                        {item.asal && item.asal !== "-" && (
                          <span className="block text-[10px] text-slate-500">Asal: {item.asal}</span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.kondisi || "Aset Tidak Terpakai"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-center">{item.jumlah} Unit</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-center">{formatRupiah(item.nilaiAset)}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.alasanPenarikan}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-700 text-xs text-center tabular-nums">{item.tanggalPenarikan}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.status}</td>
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
                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        <div className="flex justify-center">
                          {isAdmin && (
                            <button
                              onClick={() => handleRestoreItem(item.id)}
                              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-blue-700 border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                              title="Pulihkan ke Inventaris Aktif"
                            >
                              <RefreshCcw className="w-3.5 h-3.5" />
                              <span>Pulihkan</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : activeSubTab === "Kendaraan" ? (
            /* TABEL KHUSUS ASET KENDARAAN */
            <table className="w-full text-center border-collapse whitespace-nowrap">
              <thead className="bg-[#f8fafc] border-b border-slate-200 text-xs font-bold text-slate-700 select-none">
                <tr>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center w-12">No</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">KODE ASET</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">NAMA KENDARAAN</th>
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
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">ALASAN PENARIKAN</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">TGL PENARIKAN</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">STATUS</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">KETERANGAN</th>
                  {isAdmin && <th className="py-3 px-3.5 text-center">AKSI</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {isLoading ? (
                  <tr>
                    <td colSpan={isAdmin ? 23 : 22} className="py-16 text-center text-slate-500 bg-white">
                      <div className="flex flex-col items-center justify-center gap-2.5">
                        <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs font-semibold text-slate-600">
                          Memuat data aset kendaraan tidak terpakai...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 23 : 22} className="py-10 text-center text-slate-500 font-medium">
                      Tidak ada aset kendaraan tidak terpakai yang sesuai dengan filter.
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item, index) => (
                    <tr key={item.id} className="hover:bg-blue-50/40 transition-colors border-b border-slate-200 text-center">
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-600 text-xs text-center w-12 tabular-nums">
                        {(currentPage - 1) * itemsPerPage + index + 1}
                      </td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-800 text-xs text-center tabular-nums">{item.kodeAset}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 text-xs text-center">{item.namaAset}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-center">{item.tahun || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-800 text-xs text-center tabular-nums">{item.nomorRegister || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-slate-800 font-medium text-center">{item.merkType || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-semibold text-slate-800 text-center">
                        {item.pemegang && item.pemegang !== "-" ? (
                          <span className="text-slate-900 font-semibold">{item.pemegang}</span>
                        ) : (
                          <span className="text-slate-400 font-normal">-</span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-xs text-center">{item.noPolisi || item.ruanganOrNoPolisi || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-slate-700 text-xs text-center">{item.noMesin || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-slate-700 text-xs text-center">{item.noBpkb || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.pabrik || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-slate-700 text-xs text-center">{item.noRangka || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.bahan || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.ukuran || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.asal || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.kondisi || "Aset Tidak Terpakai"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-center">{item.jumlah} Unit</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-center">{formatRupiah(item.nilaiAset)}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.alasanPenarikan}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-700 text-xs text-center tabular-nums">{item.tanggalPenarikan}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.status}</td>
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
                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        <div className="flex justify-center">
                          {isAdmin && (
                            <button
                              onClick={() => handleRestoreItem(item.id)}
                              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-blue-700 border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                              title="Pulihkan ke Inventaris Aktif"
                            >
                              <RefreshCcw className="w-3.5 h-3.5" />
                              <span>Pulihkan</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            /* TABEL GABUNGAN (SEMUA ASET) */
            <table className="w-full text-center border-collapse whitespace-nowrap">
              <thead className="bg-[#f8fafc] border-b border-slate-200 text-xs font-bold text-slate-700 select-none">
                <tr>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center w-12">No</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">JENIS</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">KODE ASET</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">NAMA ASET</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">NO. REGISTER</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">MERK / TYPE</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">LOKASI / NO. POLISI</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">PEMEGANG TERAKHIR</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">TAHUN</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">UKURAN & ASAL</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">KONDISI</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">JUMLAH</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">NILAI ASET</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">ALASAN PENARIKAN</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">TGL PENARIKAN</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">STATUS</th>
                  <th className="py-3 px-3.5 border-r border-slate-200 text-center">KETERANGAN</th>
                  {isAdmin && <th className="py-3 px-3.5 text-center">AKSI</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {isLoading ? (
                  <tr>
                    <td colSpan={isAdmin ? 18 : 17} className="py-16 text-center text-slate-500 bg-white">
                      <div className="flex flex-col items-center justify-center gap-2.5">
                        <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs font-semibold text-slate-600">
                          Memuat data aset tidak terpakai...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 18 : 17} className="py-10 text-center text-slate-500 font-medium">
                      Tidak ada aset tidak terpakai yang sesuai dengan filter.
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item, index) => (
                    <tr key={item.id} className="hover:bg-blue-50/40 transition-colors border-b border-slate-200 text-center">
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-600 text-xs text-center w-12 tabular-nums">
                        {(currentPage - 1) * itemsPerPage + index + 1}
                      </td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.jenisAset === "Kendaraan" ? "bg-purple-100 text-purple-800" : "bg-blue-100 text-blue-800"
                        }`}>
                          {item.jenisAset}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-800 text-xs text-center tabular-nums">{item.kodeAset}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 text-xs text-center">{item.namaAset}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-800 text-xs text-center tabular-nums">{item.nomorRegister || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-slate-800 font-medium text-center">{item.merkType || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.noPolisi || item.ruanganOrNoPolisi || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-semibold text-slate-800 text-center">
                        {item.pemegang && item.pemegang !== "-" ? (
                          <span className="text-slate-900 font-semibold">{item.pemegang}</span>
                        ) : (
                          <span className="text-slate-400 font-normal">-</span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-center">{item.tahun || "-"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-slate-700 text-xs text-center">
                        <span className="font-semibold text-slate-800">{item.ukuran || "-"}</span>
                        {item.asal && item.asal !== "-" && (
                          <span className="block text-[10px] text-slate-500">Asal: {item.asal}</span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.kondisi || "Aset Tidak Terpakai"}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-center">{item.jumlah} Unit</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-center">{formatRupiah(item.nilaiAset)}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.alasanPenarikan}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-700 text-xs text-center tabular-nums">{item.tanggalPenarikan}</td>
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.status}</td>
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
                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        <div className="flex justify-center">
                          {isAdmin && (
                            <button
                              onClick={() => handleRestoreItem(item.id)}
                              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-blue-700 border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                              title="Pulihkan ke Inventaris Aktif"
                            >
                              <RefreshCcw className="w-3.5 h-3.5" />
                              <span>Pulihkan</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* FOOTER */}
        <div className="p-4 border-t border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-4 flex-wrap">
            <div>
              Menampilkan{" "}
              <span className="font-semibold text-slate-800">
                {filteredItems.length === 0
                  ? 0
                  : (currentPage - 1) * itemsPerPage + 1}
              </span>
              -
              <span className="font-semibold text-slate-800">
                {Math.min(currentPage * itemsPerPage, filteredItems.length)}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-slate-800">
                {filteredItems.length}
              </span>{" "}
              total data
            </div>

            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-4">
              <span>Tampilkan:</span>
              <select
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                aria-label="Jumlah item per halaman"
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:border-rose-500"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-600 font-medium">
              Halaman {currentPage} dari {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                aria-label="Halaman sebelumnya"
                className="w-8 h-8 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
                aria-label="Halaman selanjutnya"
                className="w-8 h-8 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL CATAT PENARIKAN ASET BARU */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                  <Trash2 className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Catat Penarikan Aset Tidak Terpakai
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleAddRecord}
              className="p-5 space-y-3.5 text-xs max-h-[80vh] overflow-y-auto"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kategori Jenis Aset
                  </label>
                  <select
                    value={newRecord.jenisAset}
                    onChange={(e) =>
                      setNewRecord({
                        ...newRecord,
                        jenisAset: e.target.value as "Barang" | "Kendaraan",
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none bg-white font-semibold"
                  >
                    <option value="Barang">Aset Barang</option>
                    <option value="Kendaraan">Aset Kendaraan</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kode Aset
                  </label>
                  <input
                    type="text"
                    value={newRecord.kodeAset}
                    onChange={(e) =>
                      setNewRecord({ ...newRecord, kodeAset: e.target.value })
                    }
                    placeholder={
                      newRecord.jenisAset === "Barang" ? "Contoh: BRG-001 (Otomatis jika kosong)" : "Contoh: KND-001 (Otomatis jika kosong)"
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-bold focus:ring-1 focus:ring-rose-500 focus:outline-none placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Aset <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newRecord.namaAset}
                  onChange={(e) =>
                    setNewRecord({ ...newRecord, namaAset: e.target.value })
                  }
                  placeholder="Contoh: Printer Canon PIXMA IP2770 / Suzuki Carry Pick Up..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none placeholder:text-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {newRecord.jenisAset === "Barang"
                      ? "Ruangan Asal Terakhir"
                      : "No. Polisi (Plat Asal)"}
                  </label>
                  <input
                    type="text"
                    value={newRecord.ruanganOrNoPolisi}
                    onChange={(e) =>
                      setNewRecord({
                        ...newRecord,
                        ruanganOrNoPolisi: e.target.value,
                      })
                    }
                    placeholder={
                      newRecord.jenisAset === "Barang"
                        ? "Contoh: RUANG STAF UTAMA"
                        : "Contoh: B 1234 SKR"
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Pemegang / Pemakai Terakhir
                  </label>
                  <input
                    type="text"
                    value={newRecord.pemegang || ""}
                    onChange={(e) =>
                      setNewRecord({
                        ...newRecord,
                        pemegang: e.target.value,
                      })
                    }
                    placeholder="Contoh: Budi Santoso (Staf IT)..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Jumlah Unit
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newRecord.jumlah}
                    onChange={(e) =>
                      setNewRecord({
                        ...newRecord,
                        jumlah: e.target.value,
                      })
                    }
                    placeholder="Contoh: 1"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Alasan Penarikan
                  </label>
                  <select
                    value={newRecord.alasanPenarikan}
                    onChange={(e) =>
                      setNewRecord({
                        ...newRecord,
                        alasanPenarikan: e.target.value as any,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none bg-white font-semibold"
                  >
                    <option value="Rusak Berat">Rusak Berat</option>
                    <option value="Usia Pakai Habis">Usia Pakai Habis</option>
                    <option value="Kadaluarsa">Kadaluarsa</option>
                    <option value="Afkir / Hilang">Afkir / Hilang</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Status Pengalihan
                  </label>
                  <select
                    value={newRecord.status}
                    onChange={(e) =>
                      setNewRecord({
                        ...newRecord,
                        status: e.target.value as any,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none bg-white font-semibold"
                  >
                    <option value="Diarsipkan">Diarsipkan</option>
                    <option value="Dalam Lelang">Dalam Lelang</option>
                    <option value="Dihapuskan">Dihapuskan</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tanggal Penarikan
                  </label>
                  <input
                    type="date"
                    required
                    value={newRecord.tanggalPenarikan}
                    onChange={(e) =>
                      setNewRecord({
                        ...newRecord,
                        tanggalPenarikan: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Estimasi Nilai Sisa (Rp)
                  </label>
                  <input
                    type="number"
                    value={newRecord.nilaiAset}
                    onChange={(e) =>
                      setNewRecord({
                        ...newRecord,
                        nilaiAset: e.target.value,
                      })
                    }
                    placeholder="Contoh: 850000"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <KeteranganFormInput
                  label="Keterangan Penyebab Penarikan"
                  value={newRecord.ket}
                  onChange={(newKet) =>
                    setNewRecord({ ...newRecord, ket: newKet })
                  }
                  placeholder="Contoh: Komponen motherboard mati total, sasis patah, tidak layak pakai..."
                />
              </div>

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
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold shadow-2xs cursor-pointer"
                >
                  Simpan Penarikan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

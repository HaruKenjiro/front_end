"use client";

import { mergeRoomNames } from "@/lib/ruangan";
import { uniqueYears, yearOptions } from "@/lib/years";
import { FilterSelect, FormSelect } from "@/components/ui/Select";
import { todayLocal } from "@/lib/date";
import { isAdminRole, type UserAccount } from "@/types/user";
import { getStoredUser } from "@/lib/session";
import { useSubmitGuard } from "@/lib/useSubmitGuard";
import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Boxes,
  Download,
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
} from "lucide-react";
import {
  fetchAsetBarang,
  fetchRuangan,
  fetchPegawai,
  PegawaiItem,
  createAsetBarang,
  updateAsetBarang,
  deleteAsetBarang,
  createAsetTidakTerpakai,
  getApiErrorMessage,
} from "@/services/api";
import KeteranganDropdownCell from "./KeteranganDropdownCell";
import KeteranganFormInput from "./KeteranganFormInput";
import TablePemegangCombobox from "./TablePemegangCombobox";
import { getItemPemegang, saveItemPemegang, parseKet } from "@/services/photoHelper";
import { exportToExcel } from "@/services/excelExportHelper";
import { extractList } from "@/lib/apiData";
import type { ApiAsetBarang } from "@/types/api";

export interface AsetBarangItem {
  id: string;
  kodeBarang: string; 
  namaBarang: string; 
  nomorRegister: string; 
  merkType: string; 
  ruangan: string;
  kode_pegawai?: string; 
  pemegang?: string; 
  pegawai?: PegawaiItem | null;
  tahun: number; 
  bahan?: string; 
  ukuran: string; 
  asal: string;
  kondisi: "Baik" | "Rusak" | "Rusak Berat" | "Aset Non-Aktif";
  jumlah: number;
  nilai: number;
  ket: string;
  createdAt?: string;
}

/** Ubah data mentah API (snake_case) menjadi item tabel. */
const mapApiBarang = (item: ApiAsetBarang): AsetBarangItem => ({
  id: item.kode_barang,
  kodeBarang: item.kode_barang,
  namaBarang: item.nama_barang,
  nomorRegister: item.nomor_register || "-",
  merkType: item.merk_type || "-",
  ruangan: item.ruangan || "-",
  kode_pegawai: item.kode_pegawai || undefined,
  pemegang: item.pemegang || getItemPemegang(item.kode_barang, "-"),
  pegawai: item.pegawai || undefined,
  tahun: Number(item.tahun) || 2024,
  bahan: item.bahan || "-",
  ukuran: item.ukuran || "-",
  asal: item.asal || "-",
  kondisi: (item.kondisi || "Baik") as AsetBarangItem["kondisi"],
  jumlah: Number(item.jumlah) || 1,
  nilai: Number(item.nilai) || 0,
  ket: item.ket || "",
  createdAt: item.created_at || "-",
});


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
        if (isOpen) {
          setIsOpen(false);
        }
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
              + Gunakan Ruangan &quot;{inputValue.trim()}&quot;
            </button>
          )}
          {filtered.length === 0 ? (
            <div className="px-2.5 py-1.5 text-xs text-slate-400 italic">
              Tekan Enter untuk menyimpan &quot;{inputValue}&quot;.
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

function TableKondisiDropdown({
  value,
  onChange,
}: {
  value: "Baik" | "Rusak" | "Rusak Berat" | "Aset Non-Aktif" | string;
  onChange: (val: "Baik" | "Rusak" | "Rusak Berat" | "Aset Non-Aktif") => void;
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

  const options: { label: string; value: "Baik" | "Rusak" | "Rusak Berat" | "Aset Non-Aktif" }[] = [
    { label: "Baik", value: "Baik" },
    { label: "Rusak", value: "Rusak" },
    { label: "Rusak Berat", value: "Rusak Berat" },
    { label: "Aset Non-Aktif", value: "Aset Non-Aktif" },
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






export default function AsetBarangView({
  currentUser,
  extraItems = [],
}: {
  currentUser?: UserAccount | null;
  extraItems?: AsetBarangItem[];
}) {
  // Role dari props, fallback ke sesi tersimpan
  const activeRole = currentUser?.role ?? getStoredUser()?.role;
  const isAdmin = isAdminRole(activeRole);

  const [barangItems, setBarangItems] = useState<AsetBarangItem[]>([]);
  const [ruanganList, setRuanganList] = useState<{ id_ruangan: string; nama_ruangan: string }[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  // Tahun yang ada di seluruh data (dari server), untuk opsi filter tahun
  const [tahunList, setTahunList] = useState<number[]>([]);
  const [apiPagination, setApiPagination] = useState<{ current_page: number; per_page: number; total_data: number; total_pages: number } | null>(null);

  // Ruangan dari menu Ruangan + ruangan yang dipakai di data aset
  const availableRooms = useMemo(
    () => mergeRoomNames(ruanganList.map((r) => r.nama_ruangan), barangItems.map((i) => i.ruangan)),
    [ruanganList, barangItems]
  );

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedRuangan, setSelectedRuangan] = useState<string>("semua");
  const [selectedKondisi, setSelectedKondisi] = useState<string>("semua");
  const [selectedTahun, setSelectedTahun] = useState<string>("semua");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [perPage, setPerPage] = useState<number>(10);
  const [isModalBarangOpen, setIsModalBarangOpen] = useState<boolean>(false);
  const [pegawaiList, setPegawaiList] = useState<PegawaiItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Opsi filter tahun: hanya tahun yang ada di data
  const availableYears = useMemo(
    () => yearOptions(uniqueYears([...tahunList, ...extraItems.map((i) => i.tahun)], selectedTahun)),
    [tahunList, extraItems, selectedTahun]
  );

  // ACTION MENU & MODAL STATES
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<(Omit<AsetBarangItem, "jumlah" | "nilai" | "tahun"> & { jumlah: number | string; nilai: number | string; tahun: number | string }) | null>(null);
  const [deletingItem, setDeletingItem] = useState<AsetBarangItem | null>(null);

  const [newBarang, setNewBarang] = useState({
    kodeBarang: "",
    namaBarang: "",
    nomorRegister: "",
    merkType: "",
    ruangan: "",
    pemegang: "",
    tahun: "" as number | string,
    bahan: "",
    ukuran: "",
    asal: "",
    kondisi: "Baik" as "Baik" | "Rusak" | "Rusak Berat" | "Aset Non-Aktif",
    jumlah: "" as number | string,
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

  const loadDataFromApi = async () => {
    setIsLoading(true);
    try {
      const [resBarang, resRuangan, resPegawai] = await Promise.all([
        fetchAsetBarang({
          search: searchQuery,
          kondisi: selectedKondisi,
          tahun: selectedTahun === "semua" ? undefined : selectedTahun,
          page: currentPage,
          per_page: perPage,
        }),
        fetchRuangan().catch(() => null),
        fetchPegawai({ per_page: "all" }).catch(() => null),
      ]);

      if (resRuangan && resRuangan.success && Array.isArray(resRuangan.data)) {
        setRuanganList(resRuangan.data);
      }

      if (resPegawai) {
        setPegawaiList(extractList<PegawaiItem>(resPegawai));
      }

      const rawList = extractList<ApiAsetBarang>(resBarang);

      if (rawList.length > 0 || (resBarang && resBarang.success)) {
        const mapped = rawList.map(mapApiBarang);

        if (extraItems.length > 0) {
          const existingIds = new Set(mapped.map((i) => i.id));
          const existingKodes = new Set(mapped.map((i) => i.kodeBarang));
          const extraNew = extraItems.filter((i) => !existingIds.has(i.id) && !existingKodes.has(i.kodeBarang));
          setBarangItems([...extraNew, ...mapped]);
        } else {
          setBarangItems(mapped);
        }

        if (Array.isArray(resBarang.tahun_list)) {
          setTahunList(resBarang.tahun_list);
        }
        if (resBarang.pagination) {
          setApiPagination(resBarang.pagination);
        }
      }
    } catch (err) {
      console.warn("Failed to load aset barang from API, using local state", err);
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

  const filteredBarang = useMemo(() => {
    return barangItems.filter((item) => {
      const matchSearch =
        searchQuery === "" ||
        item.namaBarang.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.kodeBarang.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.nomorRegister.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.merkType.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.asal.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.pemegang && item.pemegang.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchRuangan =
        selectedRuangan === "semua" ||
        item.ruangan.toLowerCase() === selectedRuangan.toLowerCase();

      const matchKondisi =
        selectedKondisi === "semua" ||
        item.kondisi.toLowerCase() === selectedKondisi.toLowerCase();

      const matchTahun =
        selectedTahun === "semua" || item.tahun.toString() === selectedTahun;

      return matchSearch && matchRuangan && matchKondisi && matchTahun;
    });
  }, [barangItems, searchQuery, selectedRuangan, selectedKondisi, selectedTahun]);

  const itemsPerPage = perPage;
  const totalDataCount = apiPagination ? apiPagination.total_data : filteredBarang.length;
  const totalPages = apiPagination ? apiPagination.total_pages : (Math.ceil(totalDataCount / itemsPerPage) || 1);
  
  const paginatedList = useMemo(() => {
    if (apiPagination) return filteredBarang;
    const start = (currentPage - 1) * itemsPerPage;
    return filteredBarang.slice(start, start + itemsPerPage);
  }, [filteredBarang, currentPage, apiPagination, itemsPerPage]);


  const resetFilters = () => {
    setSearchQuery("");
    setSelectedRuangan("semua");
    setSelectedKondisi("semua");
    setSelectedTahun("semua");
    setCurrentPage(1);
  };

  // Cegah klik/submit ganda yang bisa membuat data dobel
  const guardSubmit = useSubmitGuard();

  const handleAddBarangSubmit = guardSubmit(async (e: React.FormEvent) => {
    e.preventDefault();

    // Find id_ruangan from ruanganList if selected
    const matchedRoom = ruanganList.find((r) => r.nama_ruangan === newBarang.ruangan);

    const payload = {
      // Kosong = kode dibuat otomatis oleh server (BRG-xxx)
      kode_barang: newBarang.kodeBarang.trim(),
      nama_barang: newBarang.namaBarang || "Barang Baru",
      nomor_register: newBarang.nomorRegister || "-",
      merk_type: newBarang.merkType || "-",
      ruangan: newBarang.ruangan || (matchedRoom ? matchedRoom.nama_ruangan : "-"),
      id_ruangan: matchedRoom ? matchedRoom.id_ruangan : undefined,
      pemegang: newBarang.pemegang || "-",
      tahun: Number(newBarang.tahun) || new Date().getFullYear(),
      bahan: newBarang.bahan || "-",
      ukuran: newBarang.ukuran || "-",
      asal: newBarang.asal || "APBD",
      kondisi: newBarang.kondisi || "Baik",
      jumlah: Number(newBarang.jumlah) || 1,
      nilai: Number(newBarang.nilai) || 0,
      ket: newBarang.ket || "",
    };

    try {
      const res = await createAsetBarang(payload);
      saveItemPemegang(res?.data?.kode_barang || payload.kode_barang, newBarang.pemegang || "-");
      showToast(`Barang (${payload.nama_barang}) berhasil ditambahkan!`);
      setIsModalBarangOpen(false);
      resetNewBarangForm();
      loadDataFromApi();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal menambahkan aset barang."));
    }
  });

  const handleSaveEdit = guardSubmit(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    if (editingItem.kondisi === "Aset Non-Aktif") {
      try {
        await createAsetTidakTerpakai({
          jenis_aset: "Barang",
          kode_aset: editingItem.kodeBarang,
          nama_aset: editingItem.namaBarang,
          nomor_register: editingItem.nomorRegister || "-",
          merk_type: editingItem.merkType || "-",
          ruangan_or_no_polisi: editingItem.ruangan || "-",
          pemegang: editingItem.pemegang || "-",
          tahun: editingItem.tahun,
          ukuran: editingItem.ukuran || "-",
          bahan: editingItem.bahan || "-",
          asal: editingItem.asal || "-",
          kondisi: "Aset Non-Aktif",
          jumlah: Number(editingItem.jumlah) || 1,
          alasan_penarikan: "Rusak Berat",
          tanggal_penarikan: todayLocal(),
          status: "Diarsipkan",
          nilai_aset: (Number(editingItem.nilai) || 0) * (Number(editingItem.jumlah) || 1),
          ket: editingItem.ket || "Dipindahkan dari Aset Barang",
        });
      } catch (err) {
        showToast(getApiErrorMessage(err, "Gagal memindahkan aset ke Aset Non-Aktif."));
        return;
      }

      setBarangItems((prev) => prev.filter((i) => i.id !== editingItem.id));
      showToast(`Aset Barang (${editingItem.namaBarang}) berhasil dipindahkan ke Aset Non-Aktif!`);
      loadDataFromApi(); // perbarui jumlah & daftar dari server
      setEditingItem(null);
      return;
    }

    const matchedRoom = ruanganList.find((r) => r.nama_ruangan === editingItem.ruangan);

    const payload = {
      kode_barang: editingItem.kodeBarang,
      nama_barang: editingItem.namaBarang,
      nomor_register: editingItem.nomorRegister,
      merk_type: editingItem.merkType,
      ruangan: editingItem.ruangan,
      id_ruangan: matchedRoom ? matchedRoom.id_ruangan : undefined,
      pemegang: editingItem.pemegang || "-",
      kode_pegawai: editingItem.kode_pegawai || undefined,
      tahun: Number(editingItem.tahun),
      bahan: editingItem.bahan || "-",
      ukuran: editingItem.ukuran,
      asal: editingItem.asal,
      kondisi: editingItem.kondisi,
      jumlah: Number(editingItem.jumlah),
      nilai: Number(editingItem.nilai),
      ket: editingItem.ket,
    };

    saveItemPemegang(editingItem.id, editingItem.pemegang || "-");

    try {
      await updateAsetBarang(editingItem.kodeBarang, payload);
      showToast(`Data barang (${editingItem.namaBarang}) berhasil diperbarui!`);
      setEditingItem(null);
      loadDataFromApi();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal memperbarui data barang."));
    }
  });

  const handleConfirmDelete = async () => {
    if (!isAdmin) {
      showToast("Hanya Admin yang memiliki hak akses untuk menghapus data aset.");
      setDeletingItem(null);
      return;
    }
    if (!deletingItem) return;

    try {
      await deleteAsetBarang(deletingItem.kodeBarang);
      showToast(`Barang (${deletingItem.namaBarang}) telah dihapus.`);
      setDeletingItem(null);
      loadDataFromApi();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal menghapus barang."));
      setDeletingItem(null);
    }
  };

  const handleUpdateItemKet = async (id: string, newFormattedKet: string) => {
    setBarangItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ket: newFormattedKet } : item))
    );

    const itemToUpdate = barangItems.find((b) => b.id === id);
    if (itemToUpdate) {
      const matchedRoom = ruanganList.find((r) => r.nama_ruangan === itemToUpdate.ruangan);
      const payload = {
        kode_barang: itemToUpdate.kodeBarang,
        nama_barang: itemToUpdate.namaBarang,
        nomor_register: itemToUpdate.nomorRegister,
        merk_type: itemToUpdate.merkType,
        ruangan: itemToUpdate.ruangan,
        id_ruangan: matchedRoom ? matchedRoom.id_ruangan : undefined,
        pemegang: itemToUpdate.pemegang || "-",
        kode_pegawai: itemToUpdate.kode_pegawai || undefined,
        tahun: Number(itemToUpdate.tahun),
        bahan: itemToUpdate.bahan || "-",
        ukuran: itemToUpdate.ukuran,
        asal: itemToUpdate.asal,
        kondisi: itemToUpdate.kondisi,
        jumlah: Number(itemToUpdate.jumlah),
        nilai: Number(itemToUpdate.nilai),
        ket: newFormattedKet,
      };
      try {
        await updateAsetBarang(itemToUpdate.kodeBarang, payload);
      } catch (err) {
        // Gagal di server: tampilkan error & kembalikan tampilan ke data sebenarnya
        showToast(getApiErrorMessage(err, "Gagal menyimpan perubahan ke server."));
        loadDataFromApi();
        return;
      }
    }
    showToast("Keterangan & foto berhasil diperbarui!");
  };

  const handleQuickChangePemegang = async (id: string, selectedPegawai: PegawaiItem | null) => {
    const newName = selectedPegawai ? selectedPegawai.nama_pegawai : "-";
    const newKode = selectedPegawai ? selectedPegawai.kode_pegawai : null;

    setBarangItems((prev) =>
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

    const itemToUpdate = barangItems.find((b) => b.id === id);
    const itemName = itemToUpdate?.namaBarang || "Aset Barang";

    try {
      await updateAsetBarang(itemToUpdate?.kodeBarang || id, { kode_pegawai: newKode });
      showToast(`Pemegang "${itemName}" berhasil diubah ke ${newName !== "-" ? newName : "Tidak ada pemegang"}`);
    } catch (err) {
      console.warn("Failed to update pemegang:", err);
      showToast("Gagal menyimpan perubahan pemegang ke server.");
    }
  };

  const handleQuickChangeRuangan = async (id: string, newRuangan: string) => {
    setBarangItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ruangan: newRuangan } : item))
    );

    const itemToUpdate = barangItems.find((b) => b.id === id);
    if (itemToUpdate) {
      const matchedRoom = ruanganList.find((r) => r.nama_ruangan === newRuangan);
      const payload = {
        kode_barang: itemToUpdate.kodeBarang,
        nama_barang: itemToUpdate.namaBarang,
        nomor_register: itemToUpdate.nomorRegister,
        merk_type: itemToUpdate.merkType,
        id_ruangan: matchedRoom ? matchedRoom.id_ruangan : undefined,
        tahun: Number(itemToUpdate.tahun),
        ukuran: itemToUpdate.ukuran,
        asal: itemToUpdate.asal,
        kondisi: itemToUpdate.kondisi,
        jumlah: Number(itemToUpdate.jumlah),
        nilai: Number(itemToUpdate.nilai),
        ket: itemToUpdate.ket,
      };
      try {
        await updateAsetBarang(itemToUpdate.kodeBarang, payload);
      } catch (err) {
        // Gagal di server: tampilkan error & kembalikan tampilan ke data sebenarnya
        showToast(getApiErrorMessage(err, "Gagal menyimpan perubahan ke server."));
        loadDataFromApi();
        return;
      }
    }
    showToast(`Ruangan berhasil diubah menjadi "${newRuangan}"`);
  };

  const handleQuickChangeKondisi = async (
    id: string,
    newKondisi: "Baik" | "Rusak" | "Rusak Berat" | "Aset Non-Aktif"
  ) => {
    const itemToUpdate = barangItems.find((b) => b.id === id);
    if (!itemToUpdate) return;

    if (newKondisi === "Aset Non-Aktif") {
      try {
        await createAsetTidakTerpakai({
          jenis_aset: "Barang",
          kode_aset: itemToUpdate.kodeBarang,
          nama_aset: itemToUpdate.namaBarang,
          nomor_register: itemToUpdate.nomorRegister || "-",
          merk_type: itemToUpdate.merkType || "-",
          ruangan_or_no_polisi: itemToUpdate.ruangan || "-",
          pemegang: itemToUpdate.pemegang || "-",
          tahun: itemToUpdate.tahun,
          ukuran: itemToUpdate.ukuran || "-",
          bahan: itemToUpdate.bahan || "-",
          asal: itemToUpdate.asal || "-",
          kondisi: "Aset Non-Aktif",
          jumlah: itemToUpdate.jumlah,
          alasan_penarikan: "Rusak Berat",
          tanggal_penarikan: todayLocal(),
          status: "Diarsipkan",
          nilai_aset: itemToUpdate.nilai * itemToUpdate.jumlah,
          ket: itemToUpdate.ket || "Dipindahkan dari Aset Barang",
        });
      } catch (err) {
        showToast(getApiErrorMessage(err, "Gagal memindahkan aset ke Aset Non-Aktif."));
        return;
      }

      setBarangItems((prev) => prev.filter((item) => item.id !== id));
      showToast(`Aset Barang (${itemToUpdate.namaBarang}) berhasil dipindahkan ke Aset Non-Aktif!`);
      loadDataFromApi(); // perbarui jumlah & daftar dari server
      return;
    }

    setBarangItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, kondisi: newKondisi } : item))
    );

    const matchedRoom = ruanganList.find((r) => r.nama_ruangan === itemToUpdate.ruangan);
    const payload = {
      kode_barang: itemToUpdate.kodeBarang,
      nama_barang: itemToUpdate.namaBarang,
      nomor_register: itemToUpdate.nomorRegister,
      merk_type: itemToUpdate.merkType,
      id_ruangan: matchedRoom ? matchedRoom.id_ruangan : undefined,
      tahun: Number(itemToUpdate.tahun),
      ukuran: itemToUpdate.ukuran,
      asal: itemToUpdate.asal,
      kondisi: newKondisi,
      jumlah: Number(itemToUpdate.jumlah),
      nilai: Number(itemToUpdate.nilai),
      ket: itemToUpdate.ket,
    };
    try {
      await updateAsetBarang(itemToUpdate.kodeBarang, payload);
    } catch (err) {
      // Gagal di server: tampilkan error & kembalikan tampilan ke data sebenarnya
      showToast(getApiErrorMessage(err, "Gagal menyimpan perubahan ke server."));
      loadDataFromApi();
      return;
    }
    showToast(`Kondisi berhasil diubah menjadi "${newKondisi}"`);
  };

  const exportCSV = async () => {
    try {
      let allItems = barangItems;
      try {
        const resAll = await fetchAsetBarang({
          search: searchQuery || undefined,
          kondisi: selectedKondisi === "semua" ? undefined : selectedKondisi,
          tahun: selectedTahun === "semua" ? undefined : selectedTahun,
          page: 1,
          per_page: 10000,
        });
        if (resAll && resAll.data && Array.isArray(resAll.data) && resAll.data.length > 0) {
          allItems = extractList<ApiAsetBarang>(resAll).map(mapApiBarang);
        }
      } catch (err) {
        console.warn("API all-data fetch error, falling back to loaded state", err);
      }

      const finalItems = allItems.filter((item) => {
        const matchSearch =
          searchQuery === "" ||
          item.namaBarang.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.kodeBarang.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.nomorRegister.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.merkType.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.asal.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (item.pemegang && item.pemegang.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchRuangan =
          selectedRuangan === "semua" ||
          item.ruangan.toLowerCase() === selectedRuangan.toLowerCase();

        const matchKondisi =
          selectedKondisi === "semua" ||
          item.kondisi.toLowerCase() === selectedKondisi.toLowerCase();

        const matchTahun =
          selectedTahun === "semua" || item.tahun.toString() === selectedTahun;

        return matchSearch && matchRuangan && matchKondisi && matchTahun;
      });

      if (finalItems.length === 0) {
        showToast("Tidak ada data aset barang yang sesuai filter untuk diekspor.");
        return;
      }

      const headers = [
        "NO",
        "KODE BARANG",
        "NAMA BARANG",
        "NO. REGISTER",
        "MERK / TYPE",
        "RUANGAN",
        "PEMEGANG / PEMAKAI",
        "TAHUN",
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
        item.kodeBarang || "-",
        item.namaBarang || "-",
        item.nomorRegister || "-",
        item.merkType || "-",
        item.ruangan || "-",
        item.pemegang || "-",
        item.tahun || "-",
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
      const filename = `aset_barang${filterSuffix}_${todayLocal()}`;

      exportToExcel({
        filename,
        sheetName: "Aset Barang",
        headers,
        rows,
      });

      showToast(`Berhasil mengunduh ${finalItems.length} data Aset Barang ke Excel (.xlsx)!`);
    } catch (err) {
      console.error("Export error", err);
      showToast("Gagal mengekspor data ke Excel.");
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[60] bg-slate-900/95 backdrop-blur-sm text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-medium animate-in fade-in slide-in-from-bottom-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100 shadow-2xs">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Aset Barang
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                {totalDataCount} Barang
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tata kelola dan pencatatan inventaris aset barang, peralatan, dan mesin kantor
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">


          <button
            onClick={exportCSV}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Export Excel</span>
          </button>

          <button
            onClick={() => {
              resetNewBarangForm();
              setIsModalBarangOpen(true);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Barang</span>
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
                placeholder="Cari Kode, Nama Barang, Register, Merk, atau Asal"
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FilterSelect
                value={selectedRuangan}
                onChange={(val) => {
                  setSelectedRuangan(val);
                  setCurrentPage(1);
                }}
                defaultLabel="Semua Ruangan"
                options={availableRooms.map((r) => ({ label: r, value: r }))}
                searchable
                searchPlaceholder="Cari ruangan..."
              />

              <FilterSelect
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
                  { label: "Aset Non-Aktif", value: "aset non-aktif" },
                ]}
              />

              <FilterSelect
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

        {/* TABLE EXACTLY MATCHING THE 12 DATABASE ATTRIBUTES OF aset_barang */}
        <div className="overflow-x-auto min-h-[220px] pb-16">
          <table className="w-full text-center border-collapse whitespace-nowrap">
            <thead className="bg-[#f8fafc] border-b border-slate-200 text-xs font-bold text-slate-700 select-none">
              <tr className="border-b border-slate-200 text-xs font-bold text-slate-700">
                <th className="py-3 px-3.5 border-r border-slate-200 text-center w-12">No</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">KODE BARANG</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NAMA BARANG</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">JENIS</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">NO. REGISTER</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">MERK / TYPE</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">RUANGAN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">PEMEGANG / PEMAKAI</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">TAHUN</th>
                <th className="py-3 px-3.5 border-r border-slate-200 text-center">UKURAN & ASAL</th>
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
                    colSpan={16}
                    className="py-16 text-center text-slate-500 bg-white"
                  >
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs font-semibold text-slate-600">
                        Memuat data aset barang...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : paginatedList.length === 0 ? (
                <tr>
                  <td
                    colSpan={16}
                    className="py-10 text-center text-slate-500 font-medium"
                  >
                    Tidak ada barang yang sesuai dengan filter.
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

                    {/* kode_barang */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-800 text-xs text-center tabular-nums">
                      {item.kodeBarang}
                    </td>

                    {/* nama_barang */}
                    <td className="py-3 px-3.5 border-r border-slate-200 font-bold text-slate-900 text-xs text-center">
                      {item.namaBarang}
                    </td>

                    {/* jenis */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">
                      Barang
                    </td>

                    {/* nomor_register */}
                    <td className="py-3 px-3.5 border-r border-slate-200 text-slate-800 font-bold text-xs whitespace-nowrap text-center tabular-nums">
                      {item.nomorRegister}
                    </td>

                    {/* merk/type */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-center">
                      {item.merkType}
                    </td>

                    {/* ruangan */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-center">
                      <TableRoomCombobox
                        value={item.ruangan}
                        onChange={(val) => handleQuickChangeRuangan(item.id, val)}
                        options={availableRooms}
                      />
                    </td>

                    {/* pemegang / pemakai: inline combobox */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-center">
                      <div className="flex justify-center">
                        <TablePemegangCombobox
                          value={item.pemegang || "-"}
                          kodePegawai={item.kode_pegawai}
                          pegawaiList={pegawaiList}
                          onChange={(selectedPegawai) =>
                            handleQuickChangePemegang(item.id, selectedPegawai)
                          }
                        />
                      </div>
                    </td>

                    {/* tahun */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-800 text-center">
                      {item.tahun}
                    </td>

                    {/* ukuran & asal */}
                    <td className="py-3 px-3.5 border-r border-slate-200 text-slate-800 text-center">
                      <span className="font-semibold block text-slate-900">{item.ukuran}</span>
                      <span className="text-[11px] text-slate-600 block">Asal: {item.asal}</span>
                    </td>

                    {/* kondisi */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap text-center">
                      <TableKondisiDropdown
                        value={item.kondisi}
                        onChange={(newKondisi) => handleQuickChangeKondisi(item.id, newKondisi)}
                      />
                    </td>

                    {/* jumlah */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-center">
                      {item.jumlah} Unit
                    </td>

                    {/* nilai aset */}
                    <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-bold text-slate-900 text-center">
                      {formatRupiah(item.nilai)}
                    </td>

                    {/* ket */}
                    <td className="py-3 px-3.5 border-r border-slate-200 min-w-[180px] text-center">
                      <div className="flex justify-center">
                        <KeteranganDropdownCell
                          itemId={item.id}
                          itemTitle={item.namaBarang}
                          rawKet={item.ket}
                          onSaveKet={(newKet) => handleUpdateItemKet(item.id, newKet)}
                        />
                      </div>
                    </td>

                    {/* waktu input */}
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

                            {/* Buat BAST (Admin only) */}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  const event = new CustomEvent("bastQuickCreate", {
                                    detail: {
                                      jenis_aset: "Barang",
                                      kode_aset: item.kodeBarang,
                                      nama_aset: item.namaBarang,
                                      nomor_register: item.nomorRegister,
                                      merk_type: item.merkType,
                                      tahun: item.tahun,
                                      kondisi_saat_serah: item.kondisi,
                                      kode_pegawai: item.kode_pegawai,
                                      pemegang: item.pemegang || "",
                                      pegawai: item.pegawai,
                                      ruangan: item.ruangan || "",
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
              barang
            </div>

            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
              <span className="text-slate-400">Tampilkan:</span>
              <FormSelect
                size="sm"
                placement="top"
                className="w-20"
                value={String(perPage)}
                onChange={(val) => {
                  setPerPage(Number(val));
                  setCurrentPage(1);
                }}
                options={[{ label: "10", value: "10" }, { label: "25", value: "25" }, { label: "50", value: "50" }, { label: "100", value: "100" }, { label: "500", value: "500" }]}
              />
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

      {/* MODAL EDIT DATA BARANG */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <Pencil className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Edit Data Aset Barang ({editingItem.kodeBarang})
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
                    Kode Barang
                  </label>
                  <input
                    type="text"
                    required
                    value={editingItem.kodeBarang}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, kodeBarang: e.target.value })
                    }
                    className="w-full h-8.5 px-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nomor Register
                  </label>
                  <input
                    type="text"
                    required
                    value={editingItem.nomorRegister}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        nomorRegister: e.target.value,
                      })
                    }
                    className="w-full h-8.5 px-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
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
                  value={editingItem.namaBarang}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, namaBarang: e.target.value })
                  }
                  className="w-full h-8.5 px-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Merk / Type
                  </label>
                  <input
                    type="text"
                    value={editingItem.merkType}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, merkType: e.target.value })
                    }
                    className="w-full h-8.5 px-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Ruangan
                  </label>
                  <FormSelect searchable clearValue="-"
                    value={editingItem.ruangan}
                    onChange={(val) =>
                      setEditingItem({ ...editingItem, ruangan: val })
                    }
                    options={availableRooms.map((r) => ({
                      label: r,
                      value: r,
                    }))}
                    placeholder="Pilih atau ketik ruangan..."
                    allowCustom
                    customLabel={(t) => `Gunakan ruangan baru "${t}"`}
                    searchPlaceholder="Cari atau ketik ruangan baru..."
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1 text-xs">
                    Pemegang / Pemakai Barang
                  </label>
                  <FormSelect searchable clearValue="-"
                    value={editingItem.pemegang || ""}
                    onChange={(val) =>
                      setEditingItem({ ...editingItem, pemegang: val })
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

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tahun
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
                    className="w-full h-8.5 px-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Ukuran
                  </label>
                  <input
                    type="text"
                    value={editingItem.ukuran}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, ukuran: e.target.value })
                    }
                    className="w-full h-8.5 px-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Asal Perolehan
                  </label>
                  <input
                    type="text"
                    value={editingItem.asal}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, asal: e.target.value })
                    }
                    className="w-full h-8.5 px-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kondisi
                  </label>
                  <FormSelect
                    value={editingItem.kondisi}
                    onChange={(val) =>
                      setEditingItem({
                        ...editingItem,
                        kondisi: val as AsetBarangItem["kondisi"],
                      })
                    }
                    options={[
                      { label: "Baik", value: "Baik" },
                      { label: "Rusak", value: "Rusak" },
                      { label: "Rusak Berat", value: "Rusak Berat" },
                      { label: "Aset Non-Aktif", value: "Aset Non-Aktif" },
                    ]}
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Jumlah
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
                    className="w-full h-8.5 px-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nilai Aset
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
                    className="w-full h-8.5 px-2.5 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <KeteranganFormInput
                  label="Keterangan"
                  value={editingItem.ket}
                  itemId={editingItem.id}
                  onChange={(newKet) =>
                    setEditingItem({ ...editingItem, ket: newKet })
                  }
                  placeholder="Kondisi operasional / catatan khusus..."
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

      {/* MODAL KONFIRMASI HAPUS BARANG */}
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
                    Hapus Data Barang
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Konfirmasi penghapusan barang dari inventaris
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
                Apakah Anda yakin ingin menghapus barang{" "}
                <span className="font-bold text-slate-900">&quot;{deletingItem.namaBarang}&quot;</span> ({deletingItem.kodeBarang})? Data yang dihapus tidak dapat dikembalikan.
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
                  <span>Hapus Barang</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH BARANG */}
      {isModalBarangOpen && (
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
                    Lengkapi identitas barang, penempatan, dan spesifikasi
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalBarangOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleAddBarangSubmit}
              className="p-6 space-y-4 text-xs overflow-y-auto flex-1"
            >
              {/* SECTION 1: IDENTITAS UTAMA */}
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
                    <FormSelect searchable clearValue="-"
                      value={newBarang.ruangan}
                      onChange={(val) =>
                        setNewBarang({ ...newBarang, ruangan: val })
                      }
                      options={availableRooms.map((r) => ({
                        label: r,
                        value: r,
                      }))}
                      placeholder="Pilih atau ketik ruangan..."
                      allowCustom
                      customLabel={(t) => `Gunakan ruangan baru "${t}"`}
                      searchPlaceholder="Cari atau ketik ruangan baru..."
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
                      Pemegang / Pemakai Barang
                    </label>
                    <FormSelect searchable clearValue="-"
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
                    <FormSelect
                      value={newBarang.kondisi}
                      onChange={(val) =>
                        setNewBarang({ ...newBarang, kondisi: val as AsetBarangItem["kondisi"] })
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
                      placeholder="Contoh: Pembelian APBD"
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

              {/* FOOTER ACTIONS */}
              <div className="p-4 -mx-6 -mb-6 mt-4 border-t border-slate-100 flex items-center justify-end gap-2.5 bg-slate-50/50 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalBarangOpen(false)}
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

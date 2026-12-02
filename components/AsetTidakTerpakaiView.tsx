"use client";

import { FilterSelect, FormSelect } from "@/components/ui/Select";
import { todayLocal } from "@/lib/date";
import { isAdminRole, type UserAccount } from "@/types/user";
import { getStoredUser } from "@/lib/session";
import { useSubmitGuard } from "@/lib/useSubmitGuard";
import React, { useState, useMemo, useEffect } from "react";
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
  X,
  RefreshCcw,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import {
  fetchAsetTidakTerpakai,
  createAsetTidakTerpakai,
  deleteAsetTidakTerpakai,
  updateAsetTidakTerpakai,
  getApiErrorMessage,
} from "@/services/api";
import KeteranganDropdownCell from "./KeteranganDropdownCell";
import KeteranganFormInput from "./KeteranganFormInput";
import { getItemPemegang, parseKet } from "@/services/photoHelper";
import { exportToExcel } from "@/services/excelExportHelper";
import type { ApiAsetTidakTerpakai } from "@/types/api";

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



export default function AsetTidakTerpakaiView({
  currentUser,
}: {
  currentUser?: UserAccount | null;
} = {}) {
  // Role dari props, fallback ke sesi tersimpan
  const activeRole = currentUser?.role ?? getStoredUser()?.role;
  const isAdmin = isAdminRole(activeRole);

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
  const [toastTone, setToastTone] = useState<"success" | "error">("success");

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
    tanggalPenarikan: todayLocal(),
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
      tanggalPenarikan: todayLocal(),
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
        const mapped: AsetTidakTerpakaiItem[] = res.data.map((item: ApiAsetTidakTerpakai) => ({
          id: item.id_pengalihan || String(item.id || item.kode_aset || Math.random()),
          jenisAset: (item.jenis_aset || (item.kode_aset?.startsWith("KND") ? "Kendaraan" : "Barang")) as "Barang" | "Kendaraan",
          kodeAset: item.kode_aset || item.kode_barang || item.kode_aset_kendaraan || "-",
          namaAset: item.nama_aset || item.nama_barang || item.nama_kendaraan || item.kode_aset || "-",
          nomorRegister: item.nomor_register || item.register || "-",
          merkType: item.merk_type || item.merk || "-",
          ruanganOrNoPolisi: item.ruangan_or_no_polisi || item.ruangan || item.no_polisi || "-",
          noPolisi: item.no_polisi || (item.jenis_aset === "Kendaraan" ? item.ruangan_or_no_polisi : "-") || "-",
          pemegang: item.pemegang || item.pemakai || getItemPemegang(String(item.kode_aset || item.kode_barang || item.id || ""), "-"),
          tahun: item.tahun ? Number(item.tahun) : undefined,
          noMesin: item.no_mesin || "-",
          noBpkb: item.no_bpkb || "-",
          pabrik: item.pabrik || "-",
          noRangka: item.no_rangka || "-",
          bahan: item.bahan || "-",
          ukuran: item.ukuran || "-",
          asal: item.asal || item.asal_usul || "-",
          kondisi: item.kondisi || "Aset Non-Aktif",
          jumlah: Number(item.jumlah) || 1,
          alasanPenarikan: item.alasan_penarikan || "Rusak Berat",
          tanggalPenarikan: item.tanggal_penarikan || todayLocal(),
          status: item.status || "Diarsipkan",
          nilaiAset: Number(item.nilai_aset || item.nilai || item.harga) || 0,
          ket: item.ket || "",
          createdAt: item.created_at || "-",
        }));
        setItems(mapped);
      }
    } catch (err) {
      console.warn("Failed to load aset non-aktif from API, using local state", err);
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

  const showToast = (msg: string, tone: "success" | "error" = "success") => {
    setToastTone(tone);
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Metrics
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

  // Cegah klik/submit ganda yang bisa membuat data dobel
  const guardSubmit = useSubmitGuard();

  const handleAddRecord = guardSubmit(async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      jenis_aset: newRecord.jenisAset,
      // Kosong = kode catatan dibuat server (TT-xxx), tidak pernah menimpa aset aktif
      kode_aset: newRecord.kodeAset.trim(),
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
      resetNewRecordForm();
      loadDataFromApi();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal mencatat aset non-aktif."), "error");
    }
  });

  const handleRestoreItem = async (id: string) => {
    if (!isAdmin) {
      showToast("Hanya Admin yang memiliki hak akses untuk memulihkan atau menghapus data.", "error");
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
        showToast(getApiErrorMessage(err, "Gagal memproses data aset."), "error");
        return;
      }
      setItems((prev) => prev.filter((i) => i.id !== id));
      showToast(`Aset (${target.namaAset}) berhasil diproses.`);
      loadDataFromApi();
    }
  };

  const handleUpdateItemKet = async (id: string, newFormattedKet: string) => {
    try {
      await updateAsetTidakTerpakai(id, { ket: newFormattedKet });
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal menyimpan keterangan & foto."), "error");
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ket: newFormattedKet } : item))
    );
    showToast("Keterangan & foto berhasil diperbarui!");
  };

  const exportExcel = () => {
    if (filteredItems.length === 0) {
      showToast("Tidak ada data aset non-aktif yang sesuai filter untuk diekspor.");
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
      item.kondisi || "Aset Non-Aktif",
      Number(item.jumlah) || 1,
      Number(item.nilaiAset) || 0,
      (Number(item.nilaiAset) || 0) * (Number(item.jumlah) || 1),
      item.alasanPenarikan || "-",
      item.tanggalPenarikan || "-",
      item.status || "-",
      parseKet(item.ket).text || "-",
    ]);

    const filename = `aset_non_aktif_${todayLocal()}`;

    exportToExcel({
      filename,
      sheetName: "Aset Non-Aktif",
      headers,
      rows,
    });

    showToast(`Berhasil mengunduh ${filteredItems.length} data Aset Non-Aktif ke Excel (.xlsx)!`);
  };

  return (
    <div className="space-y-6 relative">
      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div
          role={toastTone === "error" ? "alert" : "status"}
          className={`fixed top-5 right-5 z-[60] max-w-sm text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-top-4 duration-200 ${
            toastTone === "error" ? "bg-rose-600" : "bg-emerald-700"
          }`}
        >
          {toastTone === "error" ? (
            <AlertTriangle className="w-5 h-5 text-rose-100 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
          )}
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
                  ? "Aset Non-Aktif"
                  : activeSubTab === "Barang"
                  ? "Aset Non-Aktif Barang"
                  : "Aset Non-Aktif Kendaraan"}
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
              <FilterSelect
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

              <FilterSelect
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
                          Memuat data aset barang non-aktif...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 17 : 16} className="py-10 text-center text-slate-500 font-medium">
                      Tidak ada aset barang non-aktif yang sesuai dengan filter.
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
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.kondisi || "Aset Non-Aktif"}</td>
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
                          Memuat data aset kendaraan non-aktif...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 23 : 22} className="py-10 text-center text-slate-500 font-medium">
                      Tidak ada aset kendaraan non-aktif yang sesuai dengan filter.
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
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.kondisi || "Aset Non-Aktif"}</td>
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
                          Memuat data aset non-aktif...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 18 : 17} className="py-10 text-center text-slate-500 font-medium">
                      Tidak ada aset non-aktif yang sesuai dengan filter.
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
                      <td className="py-3 px-3.5 border-r border-slate-200 whitespace-nowrap font-medium text-slate-800 text-xs text-center">{item.kondisi || "Aset Non-Aktif"}</td>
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
              <FormSelect
                size="sm"
                placement="top"
                className="w-20"
                value={String(perPage)}
                onChange={(val) => {
                  setPerPage(Number(val));
                  setCurrentPage(1);
                }}
                options={[{ label: "10", value: "10" }, { label: "25", value: "25" }, { label: "50", value: "50" }, { label: "100", value: "100" }]}
              />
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
                  Catat Penarikan Aset Non-Aktif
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
                  <FormSelect
                    value={newRecord.jenisAset}
                    onChange={(val) =>
                      setNewRecord({
                        ...newRecord,
                        jenisAset: val as "Barang" | "Kendaraan",
                      })}
                    options={[{ label: "Aset Barang", value: "Barang" }, { label: "Aset Kendaraan", value: "Kendaraan" }]}
                  />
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
                      newRecord.jenisAset === "Barang" ? "Contoh: BRG-001 (kosongkan untuk catatan manual)" : "Contoh: KND-001 (kosongkan untuk catatan manual)"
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
                  <FormSelect
                    value={newRecord.alasanPenarikan}
                    onChange={(val) =>
                      setNewRecord({
                        ...newRecord,
                        alasanPenarikan: val as typeof newRecord.alasanPenarikan,
                      })}
                    options={[{ label: "Rusak Berat", value: "Rusak Berat" }, { label: "Usia Pakai Habis", value: "Usia Pakai Habis" }, { label: "Kadaluarsa", value: "Kadaluarsa" }, { label: "Afkir / Hilang", value: "Afkir / Hilang" }]}
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Status Pengalihan
                  </label>
                  <FormSelect
                    value={newRecord.status}
                    onChange={(val) =>
                      setNewRecord({
                        ...newRecord,
                        status: val as typeof newRecord.status,
                      })}
                    options={[{ label: "Diarsipkan", value: "Diarsipkan" }, { label: "Dalam Lelang", value: "Dalam Lelang" }, { label: "Dihapuskan", value: "Dihapuskan" }]}
                  />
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

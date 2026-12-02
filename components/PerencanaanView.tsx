"use client";

import { isAdminRole, type UserAccount } from "@/types/user";
import { getStoredUser } from "@/lib/session";
import { useSubmitGuard } from "@/lib/useSubmitGuard";
import React, { useState, useMemo, useEffect } from "react";
import {
  Boxes,
  Car,
  Plus,
  Search,
  ClipboardList,
  X,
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
  RotateCcw,
  XCircle,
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
  fetchRuangan,
  getApiErrorMessage,
} from "@/services/api";
import type { ApiRencana } from "@/types/api";
import { extractList } from "@/lib/apiData";
import { FilterSelect, FormSelect, INPUT_CLASS, type SelectOption } from "@/components/ui/Select";

export interface RencanaBarangItem {
  id: string;
  jenis: "Barang";
  namaBarang: string;
  estimasiHarga: number;
  jumlah: number;
  prioritas: "Urgent" | "Medium" | "Low";
  status: RencanaStatus;
  kategori: string;
  ruanganAlokasi: string;
}

export type RencanaStatus = "Disetujui" | "Menunggu Persetujuan" | "Ditolak";

export interface RencanaKendaraanItem {
  id: string;
  jenis: "Kendaraan";
  namaKendaraan: string;
  estimasiHarga: number;
  jumlah: number;
  prioritas: "Urgent" | "Medium" | "Low";
  status: RencanaStatus;
  merkType: string;
  pabrik: string;
  kegunaanDinas: string;
}

type KondisiAset = "Baik" | "Rusak" | "Rusak Berat" | "Aset Non-Aktif";

const KONDISI_OPTIONS: SelectOption<KondisiAset>[] = [
  { label: "Baik", value: "Baik" },
  { label: "Rusak", value: "Rusak" },
  { label: "Rusak Berat", value: "Rusak Berat" },
];

/** Identitas yang diisi untuk setiap unit saat rencana dimasukkan ke inventaris. */
interface UnitBarang {
  kodeBarang: string;
  nomorRegister: string;
}

interface UnitKendaraan {
  kodeAsetKendaraan: string;
  register: string;
  noPolisi: string;
  noRangka: string;
  noMesin: string;
  noBpkb: string;
}

const emptyUnitBarang = (): UnitBarang => ({ kodeBarang: "", nomorRegister: "" });
const emptyUnitKendaraan = (): UnitKendaraan => ({
  kodeAsetKendaraan: "",
  register: "",
  noPolisi: "",
  noRangka: "",
  noMesin: "",
  noBpkb: "",
});

const INITIAL_BARANG_PLANS: RencanaBarangItem[] = [];
const INITIAL_KENDARAAN_PLANS: RencanaKendaraanItem[] = [];




const PRIORITAS_FORM_OPTIONS: { label: string; value: "Urgent" | "Medium" | "Low" }[] = [
  { label: "Urgent", value: "Urgent" },
  { label: "Medium", value: "Medium" },
  { label: "Low", value: "Low" },
];

const STATUS_FORM_OPTIONS: { label: string; value: RencanaStatus }[] = [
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
  // Role dari props, fallback ke sesi tersimpan
  const activeRole = currentUser?.role ?? getStoredUser()?.role;
  const isAdmin = !currentUser || isAdminRole(activeRole);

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
  const [toastTone, setToastTone] = useState<"success" | "error">("success");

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
    namaBarang: "",
    ruangan: "",
    merkType: "",
    ukuran: "",
    bahan: "",
    asal: "Pembelian APBD",
    tahun: new Date().getFullYear() as number | string,
    kondisi: "Baik" as KondisiAset,
    hargaSatuan: 0 as number | string,
    ket: "",
    units: [] as UnitBarang[],
  });

  const [completeKendaraanForm, setCompleteKendaraanForm] = useState({
    namaKendaraan: "",
    merkType: "",
    pabrik: "",
    tahun: new Date().getFullYear() as number | string,
    asal: "Pembelian APBD",
    kondisi: "Baik" as KondisiAset,
    nilai: 0 as number | string,
    ket: "",
    units: [] as UnitKendaraan[],
  });

  const updateBarangUnit = (index: number, patch: Partial<UnitBarang>) =>
    setCompleteBarangForm((f) => ({ ...f, units: f.units.map((u, i) => (i === index ? { ...u, ...patch } : u)) }));
  const updateKendaraanUnit = (index: number, patch: Partial<UnitKendaraan>) =>
    setCompleteKendaraanForm((f) => ({ ...f, units: f.units.map((u, i) => (i === index ? { ...u, ...patch } : u)) }));

  // Daftar ruangan untuk dropdown Alokasi / Lokasi Ruangan
  const [ruanganList, setRuanganList] = useState<{ id_ruangan: string; nama_ruangan: string }[]>([]);
  // Dimuat ulang bersama data rencana, agar ruangan baru yang diketik ikut muncul
  const loadRuangan = () =>
    fetchRuangan()
      .then((res) => setRuanganList(extractList(res)))
      .catch(() => undefined);
  const ruanganOptions: SelectOption[] = useMemo(
    () => ruanganList.map((r) => ({ label: r.nama_ruangan, value: r.nama_ruangan })),
    [ruanganList]
  );
  /** Data lama menyimpan kode ruangan (mis. RNG-001): tampilkan nama ruangannya. */
  const namaRuangan = (value?: string) =>
    ruanganList.find((r) => r.id_ruangan === value)?.nama_ruangan ?? value ?? "";

  // Daftar rencana yang ditolak (ditampilkan lewat tombol "Rencana Ditolak")
  const [isRejectedModalOpen, setIsRejectedModalOpen] = useState<boolean>(false);

  // Validation confirmation state
  const [validatingItem, setValidatingItem] = useState<{
    id: string;
    nama: string;
    harga: number;
    hargaSatuan: number;
    jumlah: number;
    /** Jumlah unit yang disetujui; sisanya ditolak */
    jumlahDisetujui: number | string;
    prioritas: string;
  } | null>(null);

  // Form New Barang Plan
  const [newBarangPlan, setNewBarangPlan] = useState({
    namaBarang: "",
    estimasiHarga: "" as number | string,
    jumlah: 1 as number | string,
    prioritas: "Medium" as "Urgent" | "Medium" | "Low",
    status: "Menunggu Persetujuan" as RencanaStatus,
    kategori: "",
    ruanganAlokasi: "",
  });

  // Form New Kendaraan Plan
  const [newKendaraanPlan, setNewKendaraanPlan] = useState({
    namaKendaraan: "",
    estimasiHarga: "" as number | string,
    jumlah: 1 as number | string,
    prioritas: "Medium" as "Urgent" | "Medium" | "Low",
    status: "Menunggu Persetujuan" as RencanaStatus,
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
    loadRuangan();
    try {

      const res = await fetchPerencanaan({ search: searchQuery });

      if (res && res.success && res.data) {
        if (Array.isArray(res.data.barang)) {
          const mappedBarang: RencanaBarangItem[] = res.data.barang.map((b: ApiRencana) => ({
            id: b.id_rencana,
            jenis: "Barang",
            namaBarang: b.nama_barang,
            estimasiHarga: Number(b.estimasi_harga) || 0,
            jumlah: Number(b.jumlah) || 1,
            prioritas: b.prioritas as "Urgent" | "Medium" | "Low",
            status: (b.status === "Draft" ? "Menunggu Persetujuan" : b.status) as RencanaStatus,
            kategori: b.kategori || "",
            ruanganAlokasi: b.ruangan_alokasi || "",
          }));
          setBarangPlans(mappedBarang);
        }

        if (Array.isArray(res.data.kendaraan)) {
          const mappedKendaraan: RencanaKendaraanItem[] = res.data.kendaraan.map((k: ApiRencana) => ({
            id: k.id_rencana,
            jenis: "Kendaraan",
            namaKendaraan: k.nama_kendaraan || k.nama_barang,
            estimasiHarga: Number(k.estimasi_harga) || 0,
            jumlah: Number(k.jumlah) || 1,
            prioritas: k.prioritas as "Urgent" | "Medium" | "Low",
            status: (k.status === "Draft" ? "Menunggu Persetujuan" : k.status) as RencanaStatus,
            merkType: k.merk_type || "",
            pabrik: k.pabrik || "",
            kegunaanDinas: k.kegunaan_dinas || "",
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

  const showToast = (msg: string, tone: "success" | "error" = "success") => {
    setToastTone(tone);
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
  const rejectedPlans = useMemo(
    () => [
      ...barangPlans
        .filter((p) => p.status === "Ditolak")
        .map((p) => ({ ...p, nama: p.namaBarang, keterangan: [p.kategori, namaRuangan(p.ruanganAlokasi)].filter(Boolean).join(" • ") })),
      ...kendaraanPlans
        .filter((p) => p.status === "Ditolak")
        .map((p) => ({ ...p, nama: p.namaKendaraan, keterangan: [p.merkType, p.pabrik].filter(Boolean).join(" • ") })),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [barangPlans, kendaraanPlans, ruanganList]
  );

  const totalValidatedQueueCount =
    validatedBarangQueue.length + validatedKendaraanQueue.length;

  // Active planning table lists (EXCLUDES DISERTUJUI ITEMS UNLESS SPECIFICALLY FILTERED BY STATUS)
  const activeBarangPlanningList = useMemo(() => {
    if (selectedStatus === "disetujui") {
      return barangPlans.filter((p) => p.status === "Disetujui");
    }
    if (selectedStatus === "ditolak") {
      return barangPlans.filter((p) => p.status === "Ditolak");
    }
    // Rencana ditolak dilihat lewat tombol "Rencana Ditolak"
    return barangPlans.filter((p) => p.status === "Menunggu Persetujuan");
  }, [barangPlans, selectedStatus]);

  const activeKendaraanPlanningList = useMemo(() => {
    if (selectedStatus === "disetujui") {
      return kendaraanPlans.filter((p) => p.status === "Disetujui");
    }
    if (selectedStatus === "ditolak") {
      return kendaraanPlans.filter((p) => p.status === "Ditolak");
    }
    // Rencana ditolak dilihat lewat tombol "Rencana Ditolak"
    return kendaraanPlans.filter((p) => p.status === "Menunggu Persetujuan");
  }, [kendaraanPlans, selectedStatus]);

  // Metrics calculation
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

    const disetujui = Number(validatingItem.jumlahDisetujui);
    if (!Number.isInteger(disetujui) || disetujui < 1 || disetujui > validatingItem.jumlah) {
      showToast(`Jumlah disetujui harus antara 1 dan ${validatingItem.jumlah} unit.`, "error");
      return;
    }
    const ditolak = validatingItem.jumlah - disetujui;

    try {
      await validasiPerencanaan(validatingItem.id, "Disetujui", disetujui);
      showToast(
        ditolak > 0
          ? `Rencana "${validatingItem.nama}": ${disetujui} unit disetujui, ${ditolak} unit ditolak.`
          : `Rencana "${validatingItem.nama}" divalidasi!`
      );
      setValidatingItem(null);
      // Muat ulang dari server: baris bisa terpecah (disetujui + ditolak)
      loadDataFromApi();
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal memvalidasi rencana."), "error");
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
      showToast(getApiErrorMessage(err, "Gagal mengembalikan status rencana."), "error");
      return;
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

  // Buka form Lengkapi Data: satu isian per unit yang disetujui
  const handleStartCompleteBarang = (item: RencanaBarangItem) => {
    setCompletingBarangPlan(item);
    setCompleteBarangForm({
      namaBarang: item.namaBarang,
      ruangan: namaRuangan(item.ruanganAlokasi),
      merkType: "",
      ukuran: "",
      bahan: "",
      asal: "Pembelian APBD",
      tahun: new Date().getFullYear(),
      kondisi: "Baik",
      hargaSatuan: item.estimasiHarga,
      ket: "",
      units: Array.from({ length: Math.max(1, item.jumlah) }, emptyUnitBarang),
    });
  };

  const handleStartCompleteKendaraan = (item: RencanaKendaraanItem) => {
    setCompletingKendaraanPlan(item);
    setCompleteKendaraanForm({
      namaKendaraan: item.namaKendaraan,
      merkType: item.merkType,
      pabrik: item.pabrik,
      tahun: new Date().getFullYear(),
      asal: "Pembelian APBD",
      kondisi: "Baik",
      nilai: item.estimasiHarga,
      ket: item.kegunaanDinas,
      units: Array.from({ length: Math.max(1, item.jumlah) }, emptyUnitKendaraan),
    });
  };

  // Simpan Lengkapi Data: setiap unit menjadi satu baris aset
  // Cegah klik/submit ganda yang bisa membuat data dobel
  const guardSubmit = useSubmitGuard();

  const handleFinalImportBarang = guardSubmit(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingBarangPlan) return;

    const f = completeBarangForm;
    const tahun = Number(f.tahun) || new Date().getFullYear();
    const nilai = Number(f.hargaSatuan) || 0;

    try {
      await importPerencanaanBarang(completingBarangPlan.id, {
        nama_barang: f.namaBarang,
        merk_type: f.merkType || "-",
        ruangan: f.ruangan || "-",
        tahun,
        ukuran: f.ukuran || "-",
        bahan: f.bahan || "-",
        asal: f.asal || "-",
        kondisi: f.kondisi,
        nilai,
        ket: f.ket,
        units: f.units.map((u) => ({ kode_barang: u.kodeBarang.trim(), nomor_register: u.nomorRegister.trim() })),
      });
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal memasukkan barang ke Data Inventaris."), "error");
      return;
    }

    f.units.forEach((u) =>
      onImportBarangToInventory?.({
        id: u.kodeBarang.trim(),
        kodeBarang: u.kodeBarang.trim(),
        namaBarang: f.namaBarang,
        nomorRegister: u.nomorRegister.trim() || "-",
        merkType: f.merkType || "-",
        ruangan: f.ruangan || "-",
        tahun,
        ukuran: f.ukuran || "-",
        bahan: f.bahan || "-",
        asal: f.asal || "-",
        kondisi: f.kondisi,
        jumlah: 1,
        nilai,
        ket: f.ket,
      })
    );

    setBarangPlans((prev) => prev.filter((p) => p.id !== completingBarangPlan.id));
    setCompletingBarangPlan(null);
    setIsValidatedQueueModalOpen(false);
    showToast(`${f.units.length} unit "${f.namaBarang}" berhasil dimasukkan ke Data Inventaris.`);
    loadDataFromApi();
  });

  const handleFinalImportKendaraan = guardSubmit(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingKendaraanPlan) return;

    const f = completeKendaraanForm;
    const tahun = Number(f.tahun) || new Date().getFullYear();
    const nilai = Number(f.nilai) || 0;

    try {
      await importPerencanaanKendaraan(completingKendaraanPlan.id, {
        nama_kendaraan: f.namaKendaraan,
        merk_type: f.merkType || "-",
        pabrik: f.pabrik || "-",
        tahun,
        bahan: "-",
        ukuran: "-",
        asal: f.asal || "-",
        kondisi: f.kondisi,
        nilai,
        ket: f.ket,
        units: f.units.map((u) => ({
          kode_aset_kendaraan: u.kodeAsetKendaraan.trim(),
          no_polisi: u.noPolisi.trim(),
          register: u.register.trim(),
          no_rangka: u.noRangka.trim(),
          no_mesin: u.noMesin.trim(),
          no_bpkb: u.noBpkb.trim(),
        })),
      });
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal memasukkan kendaraan ke Data Inventaris."), "error");
      return;
    }

    f.units.forEach((u) =>
      onImportKendaraanToInventory?.({
        id: u.kodeAsetKendaraan.trim(),
        kodeAsetKendaraan: u.kodeAsetKendaraan.trim(),
        namaKendaraan: f.namaKendaraan,
        tahun,
        register: u.register.trim() || "-",
        merkType: f.merkType || "-",
        noPolisi: u.noPolisi.trim(),
        noMesin: u.noMesin.trim() || "-",
        noBpkb: u.noBpkb.trim() || "-",
        pabrik: f.pabrik || "-",
        noRangka: u.noRangka.trim() || "-",
        bahan: "-",
        ukuran: "-",
        asal: f.asal || "-",
        kondisi: f.kondisi,
        jumlah: 1,
        nilai,
        ket: f.ket,
      })
    );

    setKendaraanPlans((prev) => prev.filter((p) => p.id !== completingKendaraanPlan.id));
    setCompletingKendaraanPlan(null);
    setIsValidatedQueueModalOpen(false);
    showToast(`${f.units.length} unit "${f.namaKendaraan}" berhasil dimasukkan ke Data Inventaris.`);
    loadDataFromApi();
  });

  // Handle Delete Confirmation
  const handleConfirmDelete = async () => {
    if (!isAdmin) {
      showToast("Hanya Admin yang memiliki hak akses untuk menghapus rencana pengadaan.", "error");
      setDeletingItem(null);
      return;
    }
    if (!deletingItem) return;

    try {
      await deletePerencanaan(deletingItem.id);
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal menghapus rencana."), "error");
      setDeletingItem(null);
      return;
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
  const handleSaveEditBarang = guardSubmit(async (e: React.FormEvent) => {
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
        ruangan_alokasi: sanitizedItem.ruanganAlokasi,
      });
    } catch (err) {
      showToast(getApiErrorMessage(err, "Gagal memperbarui rencana."), "error");
      return;
    }

    setBarangPlans((prev) =>
      prev.map((i) => (i.id === sanitizedItem.id ? sanitizedItem : i))
    );
    showToast(`Rencana barang "${sanitizedItem.namaBarang}" berhasil diperbarui!`);
    setEditingBarangItem(null);
    loadDataFromApi();
  });

  // Save Edited Kendaraan Item
  const handleSaveEditKendaraan = guardSubmit(async (e: React.FormEvent) => {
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
      showToast(getApiErrorMessage(err, "Gagal memperbarui rencana."), "error");
      return;
    }

    setKendaraanPlans((prev) =>
      prev.map((i) => (i.id === sanitizedItem.id ? sanitizedItem : i))
    );
    showToast(`Rencana kendaraan "${sanitizedItem.namaKendaraan}" berhasil diperbarui!`);
    setEditingKendaraanItem(null);
    loadDataFromApi();
  });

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
          kategori: newBarangPlan.kategori,
          ruangan_alokasi: newBarangPlan.ruanganAlokasi,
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
          <button
            onClick={() => setIsRejectedModalOpen(true)}
            className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100/80 text-rose-700 text-xs font-bold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
          >
            <XCircle className="w-4 h-4 text-rose-600" />
            <span>Rencana Ditolak</span>
            {rejectedPlans.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold">
                {rejectedPlans.length}
              </span>
            )}
          </button>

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
                {totalValidatedQueueCount} pengadaan telah disetujui dan siap dimasukkan ke Data Inventaris
              </h4>
              <p className="text-[11px] text-emerald-700 font-medium">
                Lengkapi nomor register atau nomor polisi agar aset tercatat di Data Inventaris.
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
              <FilterSelect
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

              <FilterSelect
                value={selectedStatus}
                onChange={(val) => {
                  setSelectedStatus(val);
                  setCurrentPage(1);
                }}
                defaultLabel="Semua Status"
                options={[
                  { label: "Menunggu Persetujuan", value: "menunggu persetujuan" },
                  { label: "Disetujui", value: "disetujui" },
                  { label: "Ditolak", value: "ditolak" },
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
                          {item.kategori} • Alokasi: {namaRuangan(item.ruanganAlokasi) || "-"}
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
                        {item.status === "Ditolak" ? (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                            Ditolak
                          </span>
                        ) : (
                          item.status
                        )}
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
                          ) : item.status === "Ditolak" ? (
                            <span className="px-3 py-1.5 text-rose-600 font-semibold text-xs">
                              Tidak disetujui
                            </span>
                          ) : (
                            <button
                              onClick={() =>
                                setValidatingItem({
                                  id: item.id,
                                  nama: item.namaBarang,
                                  harga: item.estimasiHarga * item.jumlah,
                                  hargaSatuan: item.estimasiHarga,
                                  jumlah: item.jumlah,
                                  jumlahDisetujui: item.jumlah,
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
                        {item.status === "Ditolak" ? (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                            Ditolak
                          </span>
                        ) : (
                          item.status
                        )}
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
                          ) : item.status === "Ditolak" ? (
                            <span className="px-3 py-1.5 text-rose-600 font-semibold text-xs">
                              Tidak disetujui
                            </span>
                          ) : (
                            <button
                              onClick={() =>
                                setValidatingItem({
                                  id: item.id,
                                  nama: item.namaKendaraan,
                                  harga: item.estimasiHarga * item.jumlah,
                                  hargaSatuan: item.estimasiHarga,
                                  jumlah: item.jumlah,
                                  jumlahDisetujui: item.jumlah,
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
                    Lengkapi data aset yang telah disetujui sebelum dimasukkan ke Data Inventaris.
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
                    Semua pengadaan yang telah disetujui sudah dimasukkan ke Data Inventaris.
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
                            Tervalidasi
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm truncate">
                          {item.namaBarang}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {item.jumlah} Unit • Estimasi Total: {formatRupiah(item.estimasiHarga * item.jumlah)} • Alokasi: {namaRuangan(item.ruanganAlokasi) || "-"}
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
                          <span>Lengkapi Data</span>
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
                            Tervalidasi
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
                          <span>Lengkapi Data</span>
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

      {/* FORM MODAL: LENGKAPI DATA BARANG (PER UNIT) */}
      {completingBarangPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-blue-50/50 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold">
                  <Boxes className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Lengkapi Data Barang</h3>
                  <p className="text-[11px] text-slate-500">
                    {completeBarangForm.units.length} unit disetujui. Isi data umum, lalu kode barang dan nomor register setiap unit.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCompletingBarangPlan(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFinalImportBarang} className="flex flex-col min-h-0 text-xs">
              <div className="p-5 space-y-5 overflow-y-auto">
                <section className="space-y-3">
                  <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Data Umum</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">Nama Barang</label>
                      <input
                        type="text"
                        required
                        value={completeBarangForm.namaBarang}
                        onChange={(e) => setCompleteBarangForm({ ...completeBarangForm, namaBarang: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Lokasi Ruangan</label>
                      <FormSelect
                        value={completeBarangForm.ruangan}
                        onChange={(val) => setCompleteBarangForm({ ...completeBarangForm, ruangan: val })}
                        options={ruanganOptions}
                        placeholder="Pilih ruangan..."
                        allowCustom
                        customLabel={(t) => `Gunakan ruangan baru "${t}"`}
                        searchPlaceholder="Cari atau ketik ruangan baru..."
                        searchable
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Merk / Tipe</label>
                      <input
                        type="text"
                        value={completeBarangForm.merkType}
                        onChange={(e) => setCompleteBarangForm({ ...completeBarangForm, merkType: e.target.value })}
                        placeholder="Contoh: Lenovo ThinkCentre M70"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Tahun Perolehan</label>
                      <input
                        type="number"
                        required
                        value={completeBarangForm.tahun}
                        onChange={(e) => setCompleteBarangForm({ ...completeBarangForm, tahun: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Harga per Unit (Rp)</label>
                      <input
                        type="number"
                        min={0}
                        value={completeBarangForm.hargaSatuan}
                        onChange={(e) => setCompleteBarangForm({ ...completeBarangForm, hargaSatuan: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Ukuran</label>
                      <input
                        type="text"
                        value={completeBarangForm.ukuran}
                        onChange={(e) => setCompleteBarangForm({ ...completeBarangForm, ukuran: e.target.value })}
                        placeholder="Contoh: 24 inci"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Bahan</label>
                      <input
                        type="text"
                        value={completeBarangForm.bahan}
                        onChange={(e) => setCompleteBarangForm({ ...completeBarangForm, bahan: e.target.value })}
                        placeholder="Contoh: Plastik, Logam"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Asal Perolehan</label>
                      <input
                        type="text"
                        value={completeBarangForm.asal}
                        onChange={(e) => setCompleteBarangForm({ ...completeBarangForm, asal: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Kondisi</label>
                      <FormSelect
                        value={completeBarangForm.kondisi}
                        onChange={(val) => setCompleteBarangForm({ ...completeBarangForm, kondisi: val })}
                        options={KONDISI_OPTIONS}
                      />
                    </div>
                  </div>
                </section>

                <section className="space-y-2">
                  <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    Data Per Unit ({completeBarangForm.units.length} unit)
                  </h4>
                  {completeBarangForm.units.map((unit, index) => (
                    <div key={index} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                      <div className="text-[11px] font-bold text-slate-700 mb-2">Unit {index + 1}</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Kode Barang <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={unit.kodeBarang}
                            onChange={(e) => updateBarangUnit(index, { kodeBarang: e.target.value })}
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Nomor Register</label>
                          <input
                            type="text"
                            value={unit.nomorRegister}
                            onChange={(e) => updateBarangUnit(index, { nomorRegister: e.target.value })}
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </section>
              </div>

              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0 bg-white">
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
                  <span>Simpan {completeBarangForm.units.length} Unit ke Data Inventaris</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FORM MODAL: LENGKAPI DATA KENDARAAN (PER UNIT) */}
      {completingKendaraanPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-purple-50/50 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center font-bold">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Lengkapi Data Kendaraan</h3>
                  <p className="text-[11px] text-slate-500">
                    {completeKendaraanForm.units.length} unit disetujui. Isi data umum, lalu identitas setiap kendaraan.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCompletingKendaraanPlan(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFinalImportKendaraan} className="flex flex-col min-h-0 text-xs">
              <div className="p-5 space-y-5 overflow-y-auto">
                <section className="space-y-3">
                  <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Data Umum</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">Nama Kendaraan</label>
                      <input
                        type="text"
                        required
                        value={completeKendaraanForm.namaKendaraan}
                        onChange={(e) => setCompleteKendaraanForm({ ...completeKendaraanForm, namaKendaraan: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Merk / Tipe</label>
                      <input
                        type="text"
                        value={completeKendaraanForm.merkType}
                        onChange={(e) => setCompleteKendaraanForm({ ...completeKendaraanForm, merkType: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Pabrik</label>
                      <input
                        type="text"
                        value={completeKendaraanForm.pabrik}
                        onChange={(e) => setCompleteKendaraanForm({ ...completeKendaraanForm, pabrik: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Tahun Perolehan</label>
                      <input
                        type="number"
                        required
                        value={completeKendaraanForm.tahun}
                        onChange={(e) => setCompleteKendaraanForm({ ...completeKendaraanForm, tahun: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Nilai per Unit (Rp)</label>
                      <input
                        type="number"
                        min={0}
                        value={completeKendaraanForm.nilai}
                        onChange={(e) => setCompleteKendaraanForm({ ...completeKendaraanForm, nilai: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Asal Perolehan</label>
                      <input
                        type="text"
                        value={completeKendaraanForm.asal}
                        onChange={(e) => setCompleteKendaraanForm({ ...completeKendaraanForm, asal: e.target.value })}
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Kondisi</label>
                      <FormSelect
                        value={completeKendaraanForm.kondisi}
                        onChange={(val) => setCompleteKendaraanForm({ ...completeKendaraanForm, kondisi: val })}
                        options={KONDISI_OPTIONS}
                      />
                    </div>
                  </div>
                </section>

                <section className="space-y-2">
                  <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                    Data Per Unit ({completeKendaraanForm.units.length} unit)
                  </h4>
                  {completeKendaraanForm.units.map((unit, index) => (
                    <div key={index} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                      <div className="text-[11px] font-bold text-slate-700 mb-2">Kendaraan {index + 1}</div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Kode Kendaraan <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={unit.kodeAsetKendaraan}
                            onChange={(e) => updateKendaraanUnit(index, { kodeAsetKendaraan: e.target.value })}
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">
                            Nomor Polisi <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={unit.noPolisi}
                            onChange={(e) => updateKendaraanUnit(index, { noPolisi: e.target.value })}
                            placeholder="Contoh: DA 1234 AB"
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Nomor Register</label>
                          <input
                            type="text"
                            value={unit.register}
                            onChange={(e) => updateKendaraanUnit(index, { register: e.target.value })}
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Nomor Rangka</label>
                          <input
                            type="text"
                            value={unit.noRangka}
                            onChange={(e) => updateKendaraanUnit(index, { noRangka: e.target.value })}
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Nomor Mesin</label>
                          <input
                            type="text"
                            value={unit.noMesin}
                            onChange={(e) => updateKendaraanUnit(index, { noMesin: e.target.value })}
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-1">Nomor BPKB</label>
                          <input
                            type="text"
                            value={unit.noBpkb}
                            onChange={(e) => updateKendaraanUnit(index, { noBpkb: e.target.value })}
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </section>
              </div>

              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0 bg-white">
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
                  <span>Simpan {completeKendaraanForm.units.length} Unit ke Data Inventaris</span>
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
                  className={INPUT_CLASS}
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
                    className={INPUT_CLASS}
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
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Prioritas
                  </label>
                  <FormSelect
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
                  <FormSelect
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
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Alokasi Ruangan
                  </label>
                  <FormSelect
                    value={namaRuangan(editingBarangItem.ruanganAlokasi)}
                    onChange={(val) => setEditingBarangItem({ ...editingBarangItem, ruanganAlokasi: val })}
                    options={ruanganOptions}
                    placeholder="Pilih ruangan tujuan..."
                    allowCustom
                    customLabel={(t) => `Gunakan ruangan baru "${t}"`}
                    searchPlaceholder="Cari atau ketik ruangan baru..."
                    searchable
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
                  className={INPUT_CLASS}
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
                    className={INPUT_CLASS}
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
                    className={INPUT_CLASS}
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
                    className={INPUT_CLASS}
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
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Prioritas
                  </label>
                  <FormSelect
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
                  <FormSelect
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
                  className={INPUT_CLASS}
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

      {/* MODAL DAFTAR RENCANA DITOLAK */}
      {isRejectedModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-rose-50/50 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                  <XCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base leading-tight">Rencana Ditolak</h3>
                  <p className="text-[11px] text-slate-500">
                    Unit pengadaan yang tidak disetujui, misalnya karena keterbatasan anggaran.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsRejectedModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto">
              {rejectedPlans.length === 0 ? (
                <div className="py-14 text-center">
                  <CheckCircle2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-600">Tidak ada rencana yang ditolak</p>
                </div>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 text-center w-10">No</th>
                      <th className="py-2.5 px-3 text-left">Nama</th>
                      <th className="py-2.5 px-3 text-center">Jenis</th>
                      <th className="py-2.5 px-3 text-center">Jumlah</th>
                      <th className="py-2.5 px-3 text-right">Harga Satuan</th>
                      <th className="py-2.5 px-3 text-right">Total</th>
                      <th className="py-2.5 px-3 text-center">Prioritas</th>
                      {isAdmin && <th className="py-2.5 px-3 text-center">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rejectedPlans.map((plan, index) => (
                      <tr key={plan.id} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3 text-center text-slate-500">{index + 1}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{plan.nama}</div>
                          <div className="text-[11px] text-slate-400">{plan.keterangan}</div>
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-700">{plan.jenis}</td>
                        <td className="py-2.5 px-3 text-center font-semibold text-slate-900">{plan.jumlah} Unit</td>
                        <td className="py-2.5 px-3 text-right text-slate-700">{formatRupiah(plan.estimasiHarga)}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                          {formatRupiah(plan.estimasiHarga * plan.jumlah)}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-700">{plan.prioritas}</td>
                        {isAdmin && (
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => setDeletingItem({ id: plan.id, nama: plan.nama, jenis: plan.jenis })}
                              className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Hapus
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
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
                <span className="font-bold text-slate-900">&quot;{deletingItem.nama}&quot;</span>? Data yang dihapus tidak dapat dikembalikan.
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
                  <span className="text-slate-500 font-semibold">Jumlah Diajukan:</span>
                  <span className="font-bold text-slate-900">{validatingItem.jumlah} Unit</span>
                </div>
                <div className="flex justify-between items-center gap-3">
                  <label htmlFor="jumlah-disetujui" className="text-slate-500 font-semibold">
                    Jumlah Disetujui:
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="jumlah-disetujui"
                      type="number"
                      min={1}
                      max={validatingItem.jumlah}
                      value={validatingItem.jumlahDisetujui}
                      onChange={(e) =>
                        setValidatingItem({
                          ...validatingItem,
                          jumlahDisetujui: e.target.value === "" ? "" : parseInt(e.target.value, 10),
                        })
                      }
                      className="w-20 px-2 py-1 border border-slate-300 rounded-lg text-right font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                    <span className="font-bold text-slate-900">Unit</span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Total Anggaran Disetujui:</span>
                  <span className="font-bold text-slate-900">
                    {formatRupiah(validatingItem.hargaSatuan * (Number(validatingItem.jumlahDisetujui) || 0))}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Prioritas:</span>
                  <span className="font-bold text-rose-600">{validatingItem.prioritas}</span>
                </div>
              </div>

              {(() => {
                const disetujui = Number(validatingItem.jumlahDisetujui);
                const valid = Number.isInteger(disetujui) && disetujui >= 1 && disetujui <= validatingItem.jumlah;
                const ditolak = validatingItem.jumlah - disetujui;
                if (!valid) {
                  return (
                    <p className="text-rose-600 text-xs font-semibold">
                      Jumlah disetujui harus antara 1 dan {validatingItem.jumlah} unit.
                    </p>
                  );
                }
                return (
                  <p className="text-slate-600 text-xs">
                    {ditolak > 0 ? (
                      <>
                        <span className="font-bold text-emerald-700">{disetujui} unit</span> akan dipindahkan ke antrean Siap
                        Masuk Inventaris, dan{" "}
                        <span className="font-bold text-rose-600">{ditolak} unit sisanya ditolak</span>.
                      </>
                    ) : (
                      <>
                        Apakah Anda yakin ingin memvalidasi pengadaan aset ini? Rencana ini akan otomatis{" "}
                        <span className="font-bold text-emerald-700">dipindahkan ke antrean Siap Masuk Inventaris</span>.
                      </>
                    )}
                  </p>
                );
              })()}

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
                      className={INPUT_CLASS}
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
                        className={INPUT_CLASS}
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
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Prioritas
                      </label>
                      <FormSelect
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
                      <FormSelect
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
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Alokasi Ruangan
                      </label>
                      <FormSelect
                        value={newBarangPlan.ruanganAlokasi}
                        onChange={(val) => setNewBarangPlan({ ...newBarangPlan, ruanganAlokasi: val })}
                        options={ruanganOptions}
                        placeholder="Pilih ruangan tujuan..."
                        allowCustom
                        customLabel={(t) => `Gunakan ruangan baru "${t}"`}
                        searchPlaceholder="Cari atau ketik ruangan baru..."
                        searchable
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
                      className={INPUT_CLASS}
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
                        className={INPUT_CLASS}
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
                        className={INPUT_CLASS}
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
                        className={INPUT_CLASS}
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
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Prioritas
                      </label>
                      <FormSelect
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
                      <FormSelect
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
                      className={INPUT_CLASS}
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

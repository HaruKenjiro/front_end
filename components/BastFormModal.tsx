"use client";

import { FormSelect } from "@/components/ui/Select";
import { todayLocal } from "@/lib/date";
import { isAdminRole, type UserAccount } from "@/types/user";
import { getStoredUser } from "@/lib/session";
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";

import {
  SuratBast,
  BastDetailItem,
  createBast,
  updateBast,
  generateNomorBast,
  fetchAsetBarang,
  fetchAsetKendaraan,
  fetchPegawai,
  PegawaiItem,
} from "@/services/api";
import { extractList } from "@/lib/apiData";
import type { ApiAsetBarang, ApiAsetKendaraan } from "@/types/api";

type Text = string | null | undefined;

/**
 * Sumber data aset untuk BAST: item dari daftar aset API (field berawalan `_`
 * ditambahkan saat dimuat) atau data dari tombol cepat "Buat BAST" di tabel inventaris.
 */
export interface BastAsetSource {
  _uid?: string;
  _jenis?: "Barang" | "Kendaraan";
  _kode?: Text;
  _nama?: Text;
  _reg?: Text;
  _merk?: Text;
  _tahun?: string | number | null;
  _kondisi?: Text;
  _pemegang?: Text;
  _ruangan?: Text;
  id?: string | number;
  jenis_aset?: "Barang" | "Kendaraan";
  kode_aset?: Text;
  kode_barang?: Text;
  kode_aset_kendaraan?: Text;
  nama_aset?: Text;
  nama_barang?: Text;
  nama_kendaraan?: Text;
  nomor_register?: Text;
  register?: Text;
  merk_type?: Text;
  tahun?: string | number | null;
  kondisi?: Text;
  kondisi_saat_serah?: Text;
  pemegang?: Text;
  pemakai?: Text;
  ruangan?: Text;
  no_polisi?: Text;
  no_mesin?: Text;
  no_rangka?: Text;
  no_bpkb?: Text;
  pabrik?: Text;
  kode_pegawai?: Text;
  pegawai?: PegawaiItem | null;
}

interface BastFormModalProps {
  currentUser: UserAccount;
  editingBast: SuratBast | null;
  quickItemData?: BastAsetSource | null;
  onClose: () => void;
  onSaved: () => void;
}

const KLAUSUL_DEFAULT = `1. Bahwa PIHAK PERTAMA dengan ini menyerahkan kepada PIHAK KEDUA dan PIHAK KEDUA menerima dari PIHAK PERTAMA Barang Milik Daerah / Peralatan dan Mesin, sebagaimana rincian data dimaksud.

2. Bahwa PIHAK KEDUA berkewajiban untuk:
   a. Menggunakan sepenuhnya fasilitas Barang Milik Daerah tersebut untuk kelancaran pelaksanaan tugas dan fungsi Dinas Tenaga Kerja dan Transmigrasi Provinsi Kalimantan Selatan.
   b. Menjaga dan merawat fasilitas Barang Milik Daerah tersebut, senantiasa dalam keadaan siap digunakan untuk pelaksanaan tugas kedinasan.
   c. Tidak akan menggadaikan dan/atau menjual, menghilangkan dan/atau merubah sebagian atau seluruhnya, serta memindahtangankan tanpa persetujuan pejabat pemberi fasilitas selaku Pengelola Barang Milik Daerah.
   d. Mengembalikan fasilitas Barang Milik Daerah tersebut, apabila sudah tidak dipergunakan lagi untuk kedinasan kepada pejabat pemberi fasilitas Barang Milik Daerah yang dituangkan dalam berita acara.

3. Bahwa PIHAK KEDUA berhak untuk:
   a. Memfungsikan Barang / Kendaraan untuk keperluan kedinasan.
   b. Meminjamkan Barang / Kendaraan kepada pihak lain untuk mendukung keperluan kedinasan.
   c. Meminta biaya pembayaran Pajak untuk Kendaraan Bermotor.

4. Bahwa PIHAK KEDUA dilarang untuk:
   a. Menjadikan Barang / Kendaraan sebagai jaminan utang.
   b. Membiarkan Barang / Kendaraan dimaksud tidak terpelihara (ditelantarkan), diletakkan di lokasi yang tidak aman atau kurang terlindung.
   c. Memfungsikan kendaraan dinas untuk tujuan komersil.`;

// Debounce hook
function useDebounce(value: string, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

const inputCls = "w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-400 transition-all placeholder:text-slate-300 text-slate-800";
const labelCls = "block text-[10px] font-extrabold text-slate-400 mb-1.5 uppercase tracking-widest";

// Helper getters
const getAsetKode = (a: BastAsetSource) => (a?._kode || a?.kode_aset || a?.kode_barang || a?.kode_aset_kendaraan || "").trim();
const getAsetNama = (a: BastAsetSource) => (a?._nama || a?.nama_aset || a?.nama_barang || a?.nama_kendaraan || "").trim();
const getAsetReg = (a: BastAsetSource) => (a?._reg || a?.nomor_register || a?.register || "").trim();
const getAsetJenis = (a: BastAsetSource): "Barang" | "Kendaraan" =>
  a?._jenis || a?.jenis_aset || (a?.no_polisi ? "Kendaraan" : "Barang");
const getAsetPemegang = (a: BastAsetSource) => (a?._pemegang || a?.pemegang || a?.pegawai?.nama_pegawai || "").trim();

// Helper normalisasi nama orang (menghapus gelar akademik & tanda baca agar perbandingan presisi dan akurat)
const normalizePersonName = (name: string): string => {
  return (name || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\b(s\s*kom|m\s*si|s\s*sos|s\s*ap|drs|dr|h|hj|se|mm|st|spd|mp)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
};

// Helper similarity check untuk pemegang aset (presisi tanpa salah mencocokkan nama lain)
const isAsetHeldBy = (a: BastAsetSource, targetName: string, targetKodePegawai?: string) => {
  if (!targetName || targetName.trim().length < 2) return false;

  // 1. Cocokkan kode pegawai jika ada di kedua belah pihak
  const aKodePegawai = a?.kode_pegawai || a?.pegawai?.kode_pegawai;
  if (targetKodePegawai && aKodePegawai) {
    return aKodePegawai.trim().toLowerCase() === targetKodePegawai.trim().toLowerCase();
  }

  // 2. Cocokkan nama pemegang secara presisi setelah dinormalisasi (tanpa gelar)
  const holder = getAsetPemegang(a);
  if (!holder || holder === "-") return false;

  const cleanHolder = normalizePersonName(holder);
  const cleanTarget = normalizePersonName(targetName);

  if (!cleanHolder || !cleanTarget) return false;

  return cleanHolder === cleanTarget;
};

// Helper check apakah aset sudah masuk dalam daftar items BAST
const isAsetAlreadyInItems = (aset: BastAsetSource, currentItems: BastDetailItem[]) => {
  const kode = getAsetKode(aset);
  const reg = getAsetReg(aset);
  const nama = getAsetNama(aset);
  const nopol = (aset.no_polisi || "").trim();

  return currentItems.some((i) => {
    if (reg && reg !== "-" && i.nomor_register && i.nomor_register !== "-") {
      return i.kode_aset === kode && i.nomor_register === reg;
    }
    if (nopol && nopol !== "-" && i.no_polisi && i.no_polisi !== "-") {
      return i.kode_aset === kode && i.no_polisi === nopol;
    }
    if (i.kode_aset === kode && i.nama_aset === nama) {
      return true;
    }
    return false;
  });
};

// Factory helper buat objek BastDetailItem
const buildBastItem = (aset: BastAsetSource): BastDetailItem => {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    jenis_aset: getAsetJenis(aset),
    kode_aset: getAsetKode(aset) || "-",
    nama_aset: getAsetNama(aset) || "-",
    nomor_register: getAsetReg(aset) || "-",
    merk_type: aset._merk || aset.merk_type || "-",
    tahun: aset._tahun ?? aset.tahun ?? "-",
    kondisi_saat_serah: aset._kondisi || aset.kondisi || aset.kondisi_saat_serah || "Baik",
    kelengkapan: "",
    catatan: "",
    no_polisi: aset.no_polisi || undefined,
    no_mesin: aset.no_mesin || undefined,
    no_rangka: aset.no_rangka || undefined,
    no_bpkb: aset.no_bpkb || undefined,
    pabrik: aset.pabrik || undefined,
    lokasi_alamat: aset._ruangan || aset.ruangan || "",
  };
};

export default function BastFormModal({
  currentUser,
  editingBast,
  quickItemData,
  onClose,
  onSaved,
}: BastFormModalProps) {
  // Role dari props, fallback ke sesi tersimpan
  const activeRole = currentUser?.role ?? getStoredUser()?.role;
  const isAdmin = isAdminRole(activeRole);

  const isEdit = !!editingBast;
  const [isSaving, setIsSaving] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});

  const today = todayLocal();
  const clearFieldError = (field: string) =>
    setFieldErrors((prev) => { const n = { ...prev }; delete n[field]; return n; });

  const [nomorSurat, setNomorSurat] = useState("");
  const [tanggalBast, setTanggalBast] = useState(today);
  const [tempat, setTempat] = useState("Jalan A. Yani Km. 6 No. 23 Banjarmasin");
  const [jenisPenggunaan, setJenisPenggunaan] = useState<SuratBast["jenis_penggunaan"]>("Penggunaan Tetap");
  const [tanggalKembali, setTanggalKembali] = useState("");

  const [p1Nama, setP1Nama] = useState("IRFAN SAYUTI S.Sos., M.Si");
  const [p1Nip, setP1Nip] = useState("197203051998111001");
  const [p1Jabatan, setP1Jabatan] = useState("Kepala Dinas");
  const [p1Unit, setP1Unit] = useState("Dinas Tenaga Kerja dan Transmigrasi Provinsi Kalimantan Selatan");
  const [p1Pangkat, setP1Pangkat] = useState("-");
  const [p1Alamat, setP1Alamat] = useState("Jalan A. Yani Km. 6 No. 23 Banjarmasin");

  const [p2Nama, setP2Nama] = useState("");
  const [p2KodePegawai, setP2KodePegawai] = useState("");
  const [p2DropdownOpen, setP2DropdownOpen] = useState(false);
  const p2DropdownRef = useRef<HTMLDivElement>(null);

  const [p2Nip, setP2Nip] = useState("");
  const [p2Jabatan, setP2Jabatan] = useState("-");
  const [p2Ruangan, setP2Ruangan] = useState("");
  const [p2Pangkat, setP2Pangkat] = useState("-");
  const [p2Alamat, setP2Alamat] = useState("Jalan A. Yani Km. 6 No. 23 Banjarmasin");

  // Mengetahui
  const [pakaiMengetahui, setPakaiMengetahui] = useState(false);
  const [mNama, setMNama] = useState("");
  const [mNip, setMNip] = useState("");
  const [mJabatan, setMJabatan] = useState("Kepala Dinas / Kasubag Umum & Kepegawaian");

  const [items, setItems] = useState<BastDetailItem[]>([]);
  const [asetSearchRaw, setAsetSearchRaw] = useState("");
  const asetSearch = useDebounce(asetSearchRaw, 400);
  const [asetFilterTab, setAsetFilterTab] = useState<"semua" | "barang" | "kendaraan" | "pemegang">("semua");
  const [asetList, setAsetList] = useState<BastAsetSource[]>([]);
  const [isLoadingAset, setIsLoadingAset] = useState(false);

  const [klausul, setKlausul] = useState(KLAUSUL_DEFAULT);
  const [klausulOpen, setKlausulOpen] = useState(false);

  // Master Pegawai data for auto-filling Pihak II & Mengetahui
  const [pegawaiMaster, setPegawaiMaster] = useState<PegawaiItem[]>([]);

  useEffect(() => {
    fetchPegawai({ per_page: "all" })
      .then((res) => {
        setPegawaiMaster(extractList<PegawaiItem>(res));
      })
      .catch(() => {});
  }, []);

  // Close dropdown P2 on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (p2DropdownRef.current && !p2DropdownRef.current.contains(e.target as Node)) {
        setP2DropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter daftar pegawai untuk autocomplete Pihak II (bisa cari nama, NIP, kode pegawai, jabatan)
  const filteredP2Pegawai = useMemo(() => {
    const q = p2Nama.trim().toLowerCase();
    if (!q) return pegawaiMaster;
    const terms = q.split(/\s+/).filter(Boolean);
    return pegawaiMaster.filter((p) => {
      const nama = (p.nama_pegawai || "").toLowerCase();
      const nip = (p.nip || "").toLowerCase();
      const kode = (p.kode_pegawai || "").toLowerCase();
      const jabatan = (p.jabatan || "").toLowerCase();
      return terms.every((t) => nama.includes(t) || nip.includes(t) || kode.includes(t) || jabatan.includes(t));
    });
  }, [pegawaiMaster, p2Nama]);

  // Hitung aset yang dipegang oleh Pihak II (Sangat akurat dengan memprioritaskan kode_pegawai)
  const pemegangAsets = useMemo(() => {
    if (p2KodePegawai) {
      return asetList.filter((a) => {
        const aKode = a.kode_pegawai || a.pegawai?.kode_pegawai;
        if (aKode) {
          return aKode.trim().toLowerCase() === p2KodePegawai.trim().toLowerCase();
        }
        return false;
      });
    }
    if (!p2Nama || p2Nama.trim().length < 2) return [];
    return asetList.filter((a) => isAsetHeldBy(a, p2Nama));
  }, [p2KodePegawai, p2Nama, asetList]);

  const unaddedPemegangAsets = useMemo(() => {
    return pemegangAsets.filter((a) => !isAsetAlreadyInItems(a, items));
  }, [pemegangAsets, items]);

  // Handler memilih pegawai dari dropdown (langsung mengikat kode_pegawai unik)
  const handleSelectP2PegawaiItem = (p: PegawaiItem) => {
    setP2KodePegawai(p.kode_pegawai);
    setP2Nama(p.nama_pegawai);
    if (p.nip) setP2Nip(p.nip);
    if (p.jabatan) setP2Jabatan(p.jabatan);
    if (p.ruangan) setP2Ruangan(p.ruangan);
    if (p.pangkat) setP2Pangkat(p.pangkat);
    clearFieldError("p2Nama");
    setP2DropdownOpen(false);
  };

  const handleSelectP2Pegawai = (name: string) => {
    setP2Nama(name);
    clearFieldError("p2Nama");
    const found = pegawaiMaster.find((p) => p.nama_pegawai.toLowerCase() === name.toLowerCase());
    if (found) {
      setP2KodePegawai(found.kode_pegawai);
      if (found.nip) setP2Nip(found.nip);
      if (found.jabatan) setP2Jabatan(found.jabatan);
      if (found.ruangan) setP2Ruangan(found.ruangan);
      if (found.pangkat) setP2Pangkat(found.pangkat);
    }
  };


  // Helper auto sync Pihak 2 dari data aset
  const syncP2FromAset = (aset: BastAsetSource) => {
    const holder = getAsetPemegang(aset);
    const asetKode = aset.kode_pegawai || aset.pegawai?.kode_pegawai;
    if (asetKode && !p2KodePegawai) {
      setP2KodePegawai(asetKode);
    }
    if (aset.pegawai) {
      if (!p2KodePegawai) setP2KodePegawai(aset.pegawai.kode_pegawai || asetKode || "");
      if (!p2Nama) setP2Nama(aset.pegawai.nama_pegawai || "");
      if (!p2Nip && aset.pegawai.nip) setP2Nip(aset.pegawai.nip);
      if ((!p2Jabatan || p2Jabatan === "-") && aset.pegawai.jabatan) setP2Jabatan(aset.pegawai.jabatan);
      if (!p2Ruangan && (aset.pegawai.ruangan || aset._ruangan || aset.ruangan)) {
        setP2Ruangan(aset.pegawai.ruangan || aset._ruangan || aset.ruangan || "");
      }
      if ((!p2Pangkat || p2Pangkat === "-") && aset.pegawai.pangkat) setP2Pangkat(aset.pegawai.pangkat);
    } else if (holder && holder !== "-") {
      if (!p2Nama) setP2Nama(holder);
      const found = pegawaiMaster.find((p) => {
        if (asetKode && p.kode_pegawai === asetKode) return true;
        return p.nama_pegawai.toLowerCase() === holder.toLowerCase();
      });
      if (found) {
        if (!p2KodePegawai) setP2KodePegawai(found.kode_pegawai);
        if (!p2Nip && found.nip) setP2Nip(found.nip);
        if ((!p2Jabatan || p2Jabatan === "-") && found.jabatan) setP2Jabatan(found.jabatan);
        if (!p2Ruangan && found.ruangan) setP2Ruangan(found.ruangan);
        if ((!p2Pangkat || p2Pangkat === "-") && found.pangkat) setP2Pangkat(found.pangkat);
      }
    }
    if (!p2Ruangan && (aset._ruangan || aset.ruangan)) {
      setP2Ruangan(aset._ruangan || aset.ruangan || "");
    }
  };

  useEffect(() => {
    const source = editingBast;
    if (source) {
      setNomorSurat(source.nomor_surat);
      setTanggalBast(source.tanggal_bast || today);
      setTempat(source.tempat_serah_terima || "Jalan A. Yani Km. 6 No. 23 Banjarmasin");
      setJenisPenggunaan(source.jenis_penggunaan);
      setTanggalKembali(source.tanggal_kembali_rencana ?? "");
      setP1Nama(source.pihak1_nama || "IRFAN SAYUTI S.Sos., M.Si");
      setP1Nip(source.pihak1_nip || "197203051998111001");
      setP1Jabatan(source.pihak1_jabatan || "Kepala Dinas");
      setP1Unit(source.pihak1_unit || "Dinas Tenaga Kerja dan Transmigrasi Provinsi Kalimantan Selatan");
      setP1Pangkat(source.pihak1_pangkat || "-");
      setP1Alamat(source.pihak1_alamat || "Jalan A. Yani Km. 6 No. 23 Banjarmasin");
      setP2Nama(source.pihak2_nama);
      setP2KodePegawai(source.pihak2_kode_pegawai || "");
      setP2Nip(source.pihak2_nip);
      setP2Jabatan(source.pihak2_jabatan || "-");
      setP2Ruangan(source.pihak2_ruangan);
      setP2Pangkat(source.pihak2_pangkat || "-");
      setP2Alamat(source.pihak2_alamat || "Jalan A. Yani Km. 6 No. 23 Banjarmasin");
      setPakaiMengetahui(source.pakai_mengetahui);
      setMNama(source.mengetahui_nama);
      setMNip(source.mengetahui_nip);
      setMJabatan(source.mengetahui_jabatan || "Kepala Dinas / Kasubag Umum & Kepegawaian");
      setItems(source.items);
      setKlausul(source.catatan_klausul || KLAUSUL_DEFAULT);
    } else {
      setNomorSurat(generateNomorBast());
    }
  }, [editingBast, today]);

  // Efek inisialisasi jika ada quickItemData dari tombol cepat inventaris
  useEffect(() => {
    if (!quickItemData) return;
    setNomorSurat(generateNomorBast());

    if (quickItemData.pegawai) {
      setP2KodePegawai(quickItemData.pegawai.kode_pegawai || quickItemData.kode_pegawai || "");
      setP2Nama(quickItemData.pegawai.nama_pegawai || "");
      if (quickItemData.pegawai.nip) setP2Nip(quickItemData.pegawai.nip);
      if (quickItemData.pegawai.jabatan) setP2Jabatan(quickItemData.pegawai.jabatan);
      if (quickItemData.pegawai.pangkat) setP2Pangkat(quickItemData.pegawai.pangkat);
      if (quickItemData.pegawai.ruangan) setP2Ruangan(quickItemData.pegawai.ruangan);
    } else if (quickItemData.kode_pegawai) {
      setP2KodePegawai(quickItemData.kode_pegawai);
      const found = pegawaiMaster.find((p) => p.kode_pegawai === quickItemData.kode_pegawai);
      if (found) {
        setP2Nama(found.nama_pegawai);
        if (found.nip) setP2Nip(found.nip);
        if (found.jabatan) setP2Jabatan(found.jabatan);
        if (found.pangkat) setP2Pangkat(found.pangkat);
        if (found.ruangan) setP2Ruangan(found.ruangan);
      }
    } else if (quickItemData.pemegang && quickItemData.pemegang !== "-") {
      handleSelectP2Pegawai(quickItemData.pemegang);
    }

    if (quickItemData.ruangan && !p2Ruangan) setP2Ruangan(quickItemData.ruangan);
    const newItem = buildBastItem(quickItemData);
    setItems([newItem]);
  }, [quickItemData, pegawaiMaster]);

  // Load daftar aset inventaris
  const loadAsetList = useCallback(async () => {
    setIsLoadingAset(true);
    try {
      const [resBarang, resKendaraan] = await Promise.all([
        fetchAsetBarang({ search: asetSearch, per_page: 500 }).catch(() => ({ data: [] })),
        fetchAsetKendaraan({ search: asetSearch, per_page: 500 }).catch(() => ({ data: [] })),
      ]);

      const listB: BastAsetSource[] = extractList<ApiAsetBarang & { id?: string }>(resBarang).map((b) => ({
        ...b,
        _uid: `barang-${b.id || b.kode_barang}-${b.nomor_register || Math.random().toString(36)}`,
        _jenis: "Barang" as const,
        _kode: b.kode_barang,
        _nama: b.nama_barang,
        _reg: b.nomor_register,
        _merk: b.merk_type,
        _tahun: b.tahun,
        _kondisi: b.kondisi || "Baik",
        _pemegang: b.pegawai?.nama_pegawai || b.pemegang || b.pemakai || "-",
        _ruangan: b.ruangan,
        pegawai: b.pegawai,
        kode_pegawai: b.kode_pegawai,
      }));

      const listK: BastAsetSource[] = extractList<ApiAsetKendaraan & { id?: string }>(resKendaraan).map((k) => ({
        ...k,
        _uid: `kendaraan-${k.id || k.kode_aset_kendaraan}-${k.register || Math.random().toString(36)}`,
        _jenis: "Kendaraan" as const,
        _kode: k.kode_aset_kendaraan,
        _nama: k.nama_kendaraan,
        _reg: k.register,
        _merk: k.merk_type,
        _tahun: k.tahun,
        _kondisi: k.kondisi || "Baik",
        _pemegang: k.pegawai?.nama_pegawai || k.pemegang || k.pemakai || "-",
        _ruangan: "",
        pegawai: k.pegawai,
        kode_pegawai: k.kode_pegawai,
      }));

      setAsetList([...listB, ...listK]);
    } catch {
      setAsetList([]);
    } finally {
      setIsLoadingAset(false);
    }
  }, [asetSearch]);

  useEffect(() => {
    loadAsetList();
  }, [loadAsetList]);



  const displayedAsetList = useMemo(() => {
    if (asetFilterTab === "pemegang") return pemegangAsets;
    if (asetFilterTab === "barang") return asetList.filter((a) => a._jenis === "Barang");
    if (asetFilterTab === "kendaraan") return asetList.filter((a) => a._jenis === "Kendaraan");
    return asetList;
  }, [asetList, asetFilterTab, pemegangAsets]);

  const countBarang = useMemo(() => asetList.filter((a) => a._jenis === "Barang").length, [asetList]);
  const countKendaraan = useMemo(() => asetList.filter((a) => a._jenis === "Kendaraan").length, [asetList]);

  // Aksi ketika mengklik aset di panel kanan (langsung tambahkan aset yang diklik)
  const handleSelectAset = (aset: BastAsetSource) => {
    if (isAsetAlreadyInItems(aset, items)) return;
    syncP2FromAset(aset);
    setItems((prev) => [...prev, buildBastItem(aset)]);
  };

  // Aksi tombol cepat: Masukkan SEMUA Aset Milik Pemegang dari panel kanan
  const handleAddAllPemegangAssets = (assetsToAdd?: BastAsetSource[]) => {
    const target = assetsToAdd || unaddedPemegangAsets;
    const unadded = target.filter((a) => !isAsetAlreadyInItems(a, items));
    if (unadded.length > 0) {
      if (target.length > 0) syncP2FromAset(target[0]);
      const newItems = unadded.map((a) => buildBastItem(a));
      setItems((prev) => [...prev, ...newItems]);
    }
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleUpdateItem = (id: string, field: keyof BastDetailItem, value: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, [field]: value } : i)));
  };

  const validate = (): string[] => {
    const errs: string[] = [];
    const fe: Record<string, boolean> = {};
    if (!nomorSurat.trim()) { errs.push("Nomor Surat wajib diisi"); fe.nomorSurat = true; }
    if (!p1Nama.trim()) { errs.push("Nama Pihak I wajib diisi"); fe.p1Nama = true; }
    if (!p2Nama.trim()) { errs.push("Nama Pihak II (Penerima) wajib diisi"); fe.p2Nama = true; }
    if (items.length === 0) { errs.push("Minimal pilih 1 aset inventaris"); fe.items = true; }
    setFieldErrors(fe);
    return errs;
  };

  const isReady = nomorSurat.trim() && p1Nama.trim() && p2Nama.trim() && items.length > 0;

  const handleSave = async (status: SuratBast["status"]) => {
    if (!isAdmin) {
      setValidationErrors(["Hanya Admin yang berwenang membuat atau menyimpan Surat BAST."]);
      return;
    }
    const errs = validate();
    if (errs.length > 0) { setValidationErrors(errs); return; }
    setValidationErrors([]);
    setIsSaving(true);
    try {
      const payload: Omit<SuratBast, "id_bast" | "created_at" | "updated_at"> = {
        nomor_surat: nomorSurat,
        tanggal_bast: tanggalBast,
        jenis_penggunaan: jenisPenggunaan,
        tempat_serah_terima: tempat,
        pihak1_nama: p1Nama,
        pihak1_nip: p1Nip,
        pihak1_jabatan: p1Jabatan,
        pihak1_unit: p1Unit,
        pihak1_pangkat: p1Pangkat,
        pihak1_alamat: p1Alamat,
        pihak2_nama: p2Nama,
        pihak2_nip: p2Nip,
        pihak2_jabatan: p2Jabatan,
        pihak2_ruangan: p2Ruangan,
        pihak2_pangkat: p2Pangkat,
        pihak2_alamat: p2Alamat,
        pihak2_kode_pegawai: p2KodePegawai || undefined,
        pakai_mengetahui: pakaiMengetahui,
        mengetahui_nama: mNama,
        mengetahui_nip: mNip,
        mengetahui_jabatan: mJabatan,
        catatan_klausul: klausul,
        tanggal_kembali_rencana: tanggalKembali || undefined,
        items,
        status,
        created_by: currentUser.id ?? currentUser.email,
      };
      if (isEdit && editingBast) {
        await updateBast(editingBast.id_bast, payload);
      } else {
        await createBast(payload);
      }
      onSaved();
    } catch (err) {
      setValidationErrors(["Gagal menyimpan: " + String(err)]);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-[4px] z-[200] flex justify-end" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-[#f6f8fb] w-full max-w-[1380px] h-full shadow-[−24px_0_80px_rgba(0,0,0,0.18)] flex flex-col" style={{ animation: "slideInRight 0.32s cubic-bezier(0.16,1,0.3,1)" }}>

        {/* ═══ HEADER ═══ */}
        <div className="relative flex items-center justify-between px-7 py-0 border-b border-slate-200/80 bg-white shrink-0 overflow-hidden" style={{ minHeight: 72 }}>
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-600" />
          <div className="flex items-center gap-4 pl-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2.5">
                <h2 className="font-extrabold text-slate-900 text-[15px] tracking-tight">
                  {isEdit ? "Edit Dokumen BAST" : "Buat Berita Acara Serah Terima"}
                </h2>
                {items.length > 0 && (
                  <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-extrabold rounded-full border border-emerald-200">
                    {items.length} aset dipilih
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">Berita Acara Serah Terima Penggunaan Barang Milik Daerah</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-4 py-2.5 text-xs font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all cursor-pointer border border-transparent hover:border-slate-200">
              Batal
            </button>
            <button onClick={() => handleSave("Draft")} disabled={isSaving}
              className="px-5 py-2.5 bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer disabled:opacity-50 tracking-wide border border-slate-600/30 shadow-sm">
              {isSaving ? "Menyimpan..." : "Simpan Draft"}
            </button>
            <button onClick={() => handleSave("Diserahkan")} disabled={isSaving || !isReady}
              className={`px-5 py-2.5 text-white text-xs font-bold rounded-xl transition-all cursor-pointer disabled:opacity-50 tracking-wide shadow-sm ${
                isReady
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-blue-200 border border-blue-500/30"
                  : "bg-slate-300 cursor-not-allowed border border-slate-200"
              }`}>
              Simpan &amp; Finalisasi
            </button>
          </div>
        </div>

        {/* ═══ VALIDATION ERRORS ═══ */}
        {validationErrors.length > 0 && (
          <div className="mx-6 mt-3 bg-red-50 border border-red-200/80 px-4 py-3 rounded-2xl flex items-start gap-3 shadow-sm">
            <div className="w-6 h-6 rounded-lg bg-red-100 flex items-center justify-center shrink-0 mt-0.5">
              <svg className="w-3.5 h-3.5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
            </div>
            <div className="text-xs text-red-700 space-y-1 flex-1">
              {validationErrors.map((e, i) => <div key={i} className="font-semibold flex items-center gap-1"><span className="text-red-400">•</span> {e}</div>)}
            </div>
            <button onClick={() => setValidationErrors([])} className="ml-auto text-red-300 hover:text-red-500 cursor-pointer leading-none font-bold text-lg transition-colors">×</button>
          </div>
        )}

        {/* ═══ BODY: 2 COLUMNS ═══ */}
        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">

          {/* ══ LEFT: Form ══ */}
          <div className="flex-1 overflow-y-auto bg-[#f0f3f8]">
            <div className="p-6 space-y-4">

              {/* Informasi Surat */}
              <section className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-3 bg-gradient-to-r from-slate-50 to-white">
                  <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center shrink-0">
                    <svg className="w-3.5 h-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6M5 8h14M5 4h14" /></svg>
                  </div>
                  <div>
                    <h3 className="text-[11px] font-extrabold text-slate-800 tracking-wide uppercase">Informasi Surat</h3>
                    <p className="text-[9px] text-slate-400 font-medium mt-px">Nomor, tanggal, jenis dan tempat</p>
                  </div>
                </div>
                <div className="p-5 grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className={labelCls}>Nomor Surat <span className="text-red-400">*</span></label>
                    <input value={nomorSurat} onChange={(e) => { setNomorSurat(e.target.value); clearFieldError("nomorSurat"); }} className={`${inputCls} font-mono text-[13px] tracking-wide ${fieldErrors.nomorSurat ? "!border-red-400 !ring-2 !ring-red-200 !bg-red-50" : ""}`} placeholder="000.2.3.2/243/Disnakertrans/2026" />
                  </div>
                  <div>
                    <label className={labelCls}>Tanggal <span className="text-red-400">*</span></label>
                    <input type="date" value={tanggalBast} onChange={(e) => setTanggalBast(e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Tempat Serah Terima</label>
                    <input value={tempat} onChange={(e) => setTempat(e.target.value)} className={inputCls} placeholder="Banjarmasin" />
                  </div>
                  <div>
                    <label className={labelCls}>Jenis Penggunaan</label>
                    <div className="relative">
                      <FormSelect
                        value={jenisPenggunaan}
                        onChange={(val) => setJenisPenggunaan(val as SuratBast["jenis_penggunaan"])}
                        options={[{ label: "Penggunaan Tetap", value: "Penggunaan Tetap" }, { label: "Peminjaman Sementara", value: "Peminjaman Sementara" }]}
                      />
                    </div>
                  </div>
                  {jenisPenggunaan === "Peminjaman Sementara" && (
                    <div>
                      <label className={labelCls}>Tanggal Kembali (Rencana)</label>
                      <input type="date" value={tanggalKembali} onChange={(e) => setTanggalKembali(e.target.value)} className={inputCls} />
                    </div>
                  )}
                </div>
              </section>

              {/* Pihak I & II */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {/* Pihak I */}
                <section className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
                  <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-3 bg-gradient-to-r from-slate-50 to-white">
                    <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center shrink-0">
                      <svg className="w-3.5 h-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    </div>
                    <div>
                      <h3 className="text-[11px] font-extrabold text-slate-800 tracking-wide uppercase">Pihak I — Penyerah</h3>
                      <p className="text-[9px] text-slate-400 font-medium mt-px">Pejabat pengelola/penyerah aset</p>
                    </div>
                  </div>
                  <div className="p-5 space-y-4">
                    <div>
                      <label className={labelCls}>Nama Pejabat <span className="text-red-400">*</span></label>
                      <input value={p1Nama} onChange={(e) => { setP1Nama(e.target.value); clearFieldError("p1Nama"); }} className={`${inputCls} ${fieldErrors.p1Nama ? "!border-red-400 !ring-2 !ring-red-200 !bg-red-50" : ""}`} placeholder="Nama pejabat penyerah..." />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls}>NIP</label>
                        <input value={p1Nip} onChange={(e) => setP1Nip(e.target.value)} className={inputCls} placeholder="1972..." />
                      </div>
                      <div>
                        <label className={labelCls}>Jabatan</label>
                        <input value={p1Jabatan} onChange={(e) => setP1Jabatan(e.target.value)} className={inputCls} placeholder="Kepala Dinas..." />
                      </div>
                    </div>
                    <div>
                      <label className={labelCls}>Unit Kerja / Instansi</label>
                      <input value={p1Unit} onChange={(e) => setP1Unit(e.target.value)} className={inputCls} placeholder="Dinas..." />
                    </div>
                  </div>
                </section>

                {/* Pihak II */}
                <section className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
                  <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-3 bg-gradient-to-r from-slate-50 to-white">
                    <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center shrink-0">
                      <svg className="w-3.5 h-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    </div>
                    <div>
                      <h3 className="text-[11px] font-extrabold text-slate-800 tracking-wide uppercase">Pihak II — Penerima</h3>
                      <p className="text-[9px] text-slate-400 font-medium mt-px">Pegawai penerima / pemegang aset</p>
                    </div>
                  </div>
                  <div className="p-5 space-y-4">
                    <div ref={p2DropdownRef} className="relative">
                      <div className="flex items-center justify-between mb-1.5">
                        <label className={labelCls}>
                          Nama Pegawai / Pemegang <span className="text-red-500">*</span>
                        </label>
                        {p2KodePegawai && (
                          <span className="text-[10px] bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded-lg flex items-center gap-1.5 border border-slate-200">
                            {p2KodePegawai}
                            <button type="button" onClick={() => setP2KodePegawai("")} title="Lepas keterikatan" className="text-slate-400 hover:text-red-500 cursor-pointer font-bold leading-none">×</button>
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          type="text"
                          value={p2Nama}
                          onFocus={() => setP2DropdownOpen(true)}
                          onChange={(e) => {
                            setP2Nama(e.target.value);
                            clearFieldError("p2Nama");
                            setP2DropdownOpen(true);
                            if (p2KodePegawai) {
                              const cur = pegawaiMaster.find((p) => p.kode_pegawai === p2KodePegawai);
                              if (cur && cur.nama_pegawai.toLowerCase() !== e.target.value.toLowerCase()) {
                                setP2KodePegawai("");
                              }
                            }
                          }}
                          className={`${inputCls} pr-8 ${fieldErrors.p2Nama ? "!border-red-400 !ring-2 !ring-red-200 !bg-red-50" : ""}`}
                          placeholder="Ketik nama, kode pegawai (PGW-...), atau NIP..."
                        />
                        <button type="button" onClick={() => setP2DropdownOpen((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600 cursor-pointer text-xs">
                          {p2DropdownOpen ? "▴" : "▾"}
                        </button>
                      </div>

                      {p2DropdownOpen && (
                        <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-2xl z-50 max-h-56 overflow-y-auto p-1.5 space-y-px">
                          {filteredP2Pegawai.length === 0 ? (
                            <div className="px-3 py-4 text-xs text-slate-400 text-center italic">
                              Pegawai tidak ditemukan — Nama dapat diketik bebas
                            </div>
                          ) : (
                            filteredP2Pegawai.map((p) => {
                              const isSelected = p2KodePegawai === p.kode_pegawai;
                              return (
                                <button
                                  key={p.kode_pegawai}
                                  type="button"
                                  onClick={() => handleSelectP2PegawaiItem(p)}
                                  className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors flex flex-col gap-0.5 cursor-pointer ${
                                    isSelected ? "bg-blue-50 text-blue-900 font-bold border border-blue-200" : "text-slate-700 hover:bg-slate-50"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="font-bold flex items-center gap-2 truncate">
                                      <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-black">{p.kode_pegawai}</span>
                                      <span className="truncate">{p.nama_pegawai}</span>
                                    </div>
                                    {isSelected && <span className="text-blue-500 text-[10px] font-bold shrink-0">Dipilih</span>}
                                  </div>
                                  <div className="text-[10px] text-slate-400 truncate flex items-center gap-2 pl-0.5">
                                    {p.nip && <span>NIP: {p.nip}</span>}
                                    {p.jabatan && <span>• {p.jabatan}</span>}
                                    {p.ruangan && <span>• {p.ruangan}</span>}
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls}>NIP / NIK</label>
                        <input value={p2Nip} onChange={(e) => setP2Nip(e.target.value)} className={inputCls} placeholder="198..." />
                      </div>
                      <div>
                        <label className={labelCls}>Jabatan</label>
                        <input value={p2Jabatan} onChange={(e) => setP2Jabatan(e.target.value)} className={inputCls} placeholder="Staff..." />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls}>Ruangan / Bidang</label>
                        <input value={p2Ruangan} onChange={(e) => setP2Ruangan(e.target.value)} className={inputCls} placeholder="Ruang..." />
                      </div>
                      <div>
                        <label className={labelCls}>Pangkat / Golongan</label>
                        <input value={p2Pangkat} onChange={(e) => setP2Pangkat(e.target.value)} className={inputCls} placeholder="Penata Muda..." />
                      </div>
                    </div>

                    {/* Asset holder widget */}
                    {p2Nama && pemegangAsets.length > 0 && (
                      <div className="mt-1 bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-slate-800">
                            <span className="inline-flex items-center gap-1.5">
                              <span className="w-4 h-4 rounded bg-blue-600 text-white text-[9px] font-black flex items-center justify-center">{pemegangAsets.length}</span>
                              aset tercatat atas nama <span className="text-blue-600">{p2Nama.split(",")[0]}</span>
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-1 font-medium">
                            {unaddedPemegangAsets.length > 0
                              ? `${unaddedPemegangAsets.length} aset belum dimasukkan ke BAST ini`
                              : "Seluruh aset pegawai sudah masuk dalam BAST"}
                          </div>
                        </div>
                        {unaddedPemegangAsets.length > 0 && (
                          <div className="flex items-center gap-2">
                            <button type="button" onClick={() => setAsetFilterTab("pemegang")}
                              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-blue-600 border border-slate-200 font-bold rounded-lg text-[11px] transition-colors cursor-pointer shadow-sm">
                              Lihat Aset
                            </button>
                            <button type="button" onClick={() => handleAddAllPemegangAssets(unaddedPemegangAsets)}
                              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-[11px] transition-colors cursor-pointer shadow-sm">
                              + Masukkan Semua ({unaddedPemegangAsets.length})
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Klausul BAST */}
              <section className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
                <button type="button" onClick={() => setKlausulOpen(!klausulOpen)}
                  className="w-full px-5 py-3 flex items-center justify-between text-left cursor-pointer hover:bg-slate-50/80 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center shrink-0">
                      <svg className="w-3.5 h-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                    </div>
                    <div>
                      <span className="text-[11px] font-extrabold text-slate-700 tracking-wide uppercase">Klausul &amp; Ketentuan BAST</span>
                      <p className="text-[9px] text-slate-400 font-medium mt-px">Isi perjanjian dan kewajiban para pihak</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-colors ${
                    klausulOpen ? "bg-amber-50 text-amber-600 border-amber-200" : "bg-slate-100 text-slate-500 border-slate-200"
                  }`}>{klausulOpen ? "▴ Sembunyikan" : "▾ Tampilkan"}</span>
                </button>
                {klausulOpen && (
                  <div className="p-5 pt-0 space-y-2 border-t border-slate-100">
                    <textarea value={klausul} onChange={(e) => setKlausul(e.target.value)} rows={9} className="w-full p-3.5 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-300 mt-4 text-slate-700 leading-relaxed transition-all" />
                    <button type="button" onClick={() => setKlausul(KLAUSUL_DEFAULT)} className="text-[11px] text-blue-600 hover:text-blue-800 font-bold cursor-pointer transition-colors">
                      ↺ Reset ke Template Default
                    </button>
                  </div>
                )}
              </section>
            </div>
          </div>

          {/* ══ RIGHT: Asset Selector & Selected Items ══ */}
          <div className="w-full lg:w-[480px] border-t lg:border-t-0 lg:border-l border-slate-200/60 bg-white flex flex-col shrink-0">
            {/* Panel Header */}
            <div className="px-5 py-3.5 border-b border-slate-100 bg-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center shrink-0">
                  <svg className="w-3.5 h-3.5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                </div>
                <div>
                  <h3 className="text-[11px] font-extrabold text-slate-800 tracking-wide uppercase">Pilih Aset Inventaris</h3>
                  <p className="text-[9px] text-slate-400 font-medium mt-px">Klik baris aset untuk menambahkan ke BAST</p>
                </div>
              </div>
            </div>

            {/* Search & Tabs */}
            <div className="px-4 pb-3 pt-3 border-b border-slate-100 bg-[#f6f8fb] space-y-2.5 shrink-0">
              {p2Nama && pemegangAsets.length > 0 && unaddedPemegangAsets.length > 0 && (
                <button type="button" onClick={() => handleAddAllPemegangAssets(unaddedPemegangAsets)}
                  className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[11px] font-bold transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2">
                  <span className="w-5 h-5 bg-white/20 rounded-md flex items-center justify-center text-[10px] font-black">+</span>
                  Masukkan Semua Aset Milik {p2Nama.split(",")[0]} ({unaddedPemegangAsets.length})
                </button>
              )}

              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                <input
                  value={asetSearchRaw}
                  onChange={(e) => setAsetSearchRaw(e.target.value)}
                  placeholder="Cari nama, kode, no. polisi, pemegang..."
                  className="w-full pl-9 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-300 transition-all shadow-sm"
                />
              </div>

              <div className="flex bg-slate-200/60 p-0.5 rounded-xl gap-0.5">
                {([
                  { key: "semua" as const, label: `Semua`, count: asetList.length },
                  { key: "barang" as const, label: `Barang`, count: countBarang },
                  { key: "kendaraan" as const, label: `Kend.`, count: countKendaraan },
                  ...(p2Nama && pemegangAsets.length > 0
                    ? [{ key: "pemegang" as const, label: p2Nama.split(" ")[0], count: pemegangAsets.length }]
                    : []),
                ]).map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setAsetFilterTab(tab.key)}
                    className={`flex-1 py-1.5 px-2 text-[10px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap flex flex-col items-center ${
                      asetFilterTab === tab.key
                        ? "bg-white text-slate-800 shadow-sm"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`text-[9px] font-extrabold mt-px ${
                      asetFilterTab === tab.key ? "text-blue-600" : "text-slate-400"
                    }`}>{tab.count}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Aset List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5 bg-[#f6f8fb]">
              {isLoadingAset ? (
                <div className="flex flex-col items-center justify-center h-40 gap-2.5">
                  <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-semibold text-slate-600">Memuat data inventaris...</span>
                </div>
              ) : displayedAsetList.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-slate-400 gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                    <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">Tidak ada data aset</span>
                  <span className="text-[10px] text-slate-400">Coba ubah filter atau kata kunci pencarian</span>
                </div>
              ) : (
                displayedAsetList.map((aset, index) => {
                  const kode = aset._kode;
                  const isSelected = isAsetAlreadyInItems(aset, items);
                  const holder = getAsetPemegang(aset);
                  const isKendaraan = aset._jenis === "Kendaraan";

                  return (
                    <button
                      key={aset._uid || `${kode}-${aset._reg || index}`}
                      onClick={() => handleSelectAset(aset)}
                      disabled={isSelected}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer group ${
                        isSelected
                          ? "bg-emerald-50 border-emerald-200/80 opacity-70"
                          : "bg-white border-slate-200/80 hover:border-blue-300 hover:shadow-md hover:shadow-blue-100/50 hover:bg-blue-50/20"
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-[11px] font-extrabold shadow-sm ${
                        isKendaraan ? "bg-gradient-to-br from-amber-100 to-orange-100 text-amber-700" : "bg-gradient-to-br from-indigo-100 to-blue-100 text-indigo-700"
                      }`}>
                        {isKendaraan ? "K" : "B"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-[12px] text-slate-800 truncate leading-snug">{aset._nama}</div>
                        <div className="text-[10px] text-slate-400 truncate flex items-center gap-1.5 mt-0.5">
                          <span className="bg-slate-100 px-1.5 py-px rounded-md text-slate-600 font-semibold">{kode}</span>
                          {aset._reg && aset._reg !== "-" && <span>Reg: {aset._reg}</span>}
                          {aset._merk && <span className="text-slate-500">• {aset._merk}</span>}
                        </div>
                        {holder && holder !== "-" && (
                          <div className="text-[9px] text-blue-500 font-semibold mt-0.5 truncate flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block shrink-0"></span>
                            {holder}
                          </div>
                        )}
                      </div>
                      {isSelected ? (
                        <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                          <span className="text-emerald-600 text-xs font-black">✓</span>
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded-full border-2 border-slate-200 flex items-center justify-center shrink-0 group-hover:border-blue-400 group-hover:bg-blue-500 transition-all">
                          <span className="text-slate-300 group-hover:text-white text-xs font-bold transition-colors">+</span>
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Selected Items Panel */}
            <div className={`border-t flex flex-col shrink-0 ${
              fieldErrors.items ? "border-red-300 bg-red-50/30" : "border-slate-200/80 bg-white"
            }`} style={{ height: "42%", minHeight: "268px" }}>
              <div className={`px-4 py-3 border-b flex items-center gap-3 shrink-0 ${
                fieldErrors.items ? "bg-red-50 border-red-200" : "bg-gradient-to-r from-slate-50 to-white border-slate-100"
              }`}>
                <div className={`w-7 h-7 rounded-lg bg-white border ${
                  fieldErrors.items ? "border-red-300" : "border-slate-200"
                } shadow-sm flex items-center justify-center shrink-0`}>
                  <svg className={`w-3.5 h-3.5 ${fieldErrors.items ? "text-red-500" : "text-blue-600"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className={`text-[11px] font-extrabold ${fieldErrors.items ? "text-red-700" : "text-slate-800"}`}>
                    Aset Dipilih
                  </h4>
                  {fieldErrors.items && (
                    <p className="text-[9px] text-red-500 font-semibold">Minimal 1 aset harus dipilih</p>
                  )}
                </div>
                <span className={`w-7 h-7 rounded-lg text-[11px] font-extrabold flex items-center justify-center ${
                  fieldErrors.items ? "bg-red-100 text-red-700" : "bg-blue-50 text-blue-700 border border-blue-200/60"
                }`}>{items.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#f6f8fb]">
                {items.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center gap-2 py-4">
                    <div className="w-11 h-11 bg-white rounded-2xl flex items-center justify-center border border-slate-200 shadow-sm">
                      <svg className="w-5 h-5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                    </div>
                    <p className="text-[11px] text-slate-500 font-semibold">Belum ada aset dipilih</p>
                    <p className="text-[10px] text-slate-400 max-w-[180px] leading-relaxed">Klik aset dari daftar di atas untuk menambahkan</p>
                  </div>
                ) : (
                  items.map((item) => (
                    <div key={item.id} className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-sm relative group hover:border-emerald-300 hover:shadow-md hover:shadow-emerald-100/50 transition-all">
                      <button onClick={() => handleRemoveItem(item.id)}
                        className="absolute top-2.5 right-2.5 w-5 h-5 bg-red-50 hover:bg-red-500 text-red-400 hover:text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all cursor-pointer flex items-center justify-center text-xs font-bold">
                        ×
                      </button>
                      <div className="flex items-center gap-2 mb-2.5 pr-8">
                        <span className={`px-2 py-0.5 rounded-lg text-[9px] font-extrabold uppercase tracking-wide ${
                          item.jenis_aset === "Barang" ? "bg-indigo-100 text-indigo-700" : "bg-amber-100 text-amber-700"
                        }`}>{item.jenis_aset}</span>
                        <span className="font-bold text-[12px] text-slate-800 truncate leading-snug">{item.nama_aset}</span>
                      </div>
                      <div className="text-[9px] text-slate-400 flex flex-wrap gap-x-3 gap-y-0.5 mb-3 font-medium">
                        <span className="bg-slate-100 px-1.5 py-px rounded text-slate-600 font-semibold">{item.kode_aset}</span>
                        {item.nomor_register && item.nomor_register !== "-" && <span>Reg: {item.nomor_register}</span>}
                        {item.merk_type && <span>{item.merk_type}</span>}
                        {item.tahun && item.tahun !== "-" && <span>Thn: {item.tahun}</span>}
                        {item.no_polisi && <span className="text-amber-600 font-semibold bg-amber-50 px-1.5 py-px rounded">{item.no_polisi}</span>}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[9px] font-extrabold text-slate-400 mb-1 uppercase tracking-widest">Kondisi Saat Serah</label>
                          <div className="relative">
                            <FormSelect
                              size="sm"
                              value={item.kondisi_saat_serah}
                              onChange={(val) => handleUpdateItem(item.id, "kondisi_saat_serah", val)}
                              options={[{ label: "Baik", value: "Baik" }, { label: "Rusak Ringan", value: "Rusak Ringan" }, { label: "Perlu Perbaikan", value: "Perlu Perbaikan" }]}
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[9px] font-extrabold text-slate-400 mb-1 uppercase tracking-widest">Kelengkapan</label>
                          <input value={item.kelengkapan} onChange={(e) => handleUpdateItem(item.id, "kelengkapan", e.target.value)}
                            className="w-full px-2.5 py-1.5 text-[10px] border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-blue-300 text-slate-700 transition-all" placeholder="Charger, Tas..." />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

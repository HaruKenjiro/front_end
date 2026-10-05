"use client";

import React, { useState, useRef } from "react";
import * as XLSX from "xlsx";
import {
  FileSpreadsheet,
  UploadCloud,
  X,
  CheckCircle2,
  AlertTriangle,
  Boxes,
  Car,
  Loader2,
  FileText,
  HelpCircle,
} from "lucide-react";
import { importKibData } from "@/services/api";

interface ImportKibModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export interface ParsedBarang {
  kode_barang: string;
  nama_barang: string;
  nomor_register: string;
  merk_type: string;
  tahun: number;
  bahan: string;
  ukuran: string;
  asal: string;
  kondisi: string;
  jumlah: number;
  nilai: number;
  ket: string;
}

export interface ParsedKendaraan {
  kode_aset_kendaraan: string;
  nama_kendaraan: string;
  tahun: number;
  register: string;
  merk_type: string;
  no_polisi: string;
  no_mesin: string;
  no_bpkb: string;
  pabrik: string;
  no_rangka: string;
  bahan: string;
  ukuran: string;
  asal: string;
  kondisi: string;
  jumlah: number;
  nilai: number;
  ket: string;
}

export default function ImportKibModal({
  isOpen,
  onClose,
  onSuccess,
}: ImportKibModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"barang" | "kendaraan">("barang");

  const [parsedBarang, setParsedBarang] = useState<ParsedBarang[]>([]);
  const [parsedKendaraan, setParsedKendaraan] = useState<ParsedKendaraan[]>([]);
  const [skippedRowsCount, setSkippedRowsCount] = useState(0);
  const [hasParsed, setHasParsed] = useState(false);

  if (!isOpen) return null;

  const resetState = () => {
    setFile(null);
    setIsProcessing(false);
    setIsSubmitting(false);
    setErrorMsg(null);
    setParsedBarang([]);
    setParsedKendaraan([]);
    setSkippedRowsCount(0);
    setHasParsed(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const cleanString = (val: unknown): string => {
    if (val === null || val === undefined) return "";
    return String(val).trim();
  };

  const parseNumber = (val: unknown): number => {
    if (!val) return 0;
    if (typeof val === "number") return val;
    const str = String(val).replace(/[^0-9,-]/g, "").replace(",", ".");
    const num = parseFloat(str);
    return isNaN(num) ? 0 : num;
  };

  const isVehicleKeyword = (str: string): boolean => {
    const s = str.toLowerCase();
    const keywords = [
      "bus", "jeep", "sedan", "minibus", "mini bus", "kendaraan", "mobil", 
      "motor", "sepeda motor", "ambulan", "ambulance", "pickup", "pick up",
      "truck", "truk", "toyota", "daihatsu", "suzuki", "honda", "mitsubishi",
      "kijang", "innova", "avanza", "apv", "hilux", "hilene", "hiline", "isuzu", "yamaha"
    ];
    return keywords.some((kw) => s.includes(kw));
  };

  const processFile = async (uploadedFile: File) => {
    setFile(uploadedFile);
    setIsProcessing(true);
    setErrorMsg(null);

    try {
      const data = await uploadedFile.arrayBuffer();
      const workbook = XLSX.read(data, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];

      // Convert sheet to 2D array of rows
      const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, defval: "" });

      if (!rows || rows.length === 0) {
        throw new Error("File Excel kosong atau tidak dapat dibaca.");
      }

      const barangList: ParsedBarang[] = [];
      const kendaraanList: ParsedKendaraan[] = [];
      let skippedCount = 0;

      // 1. Dynamic Column Index Detection by scanning top 15 header rows
      let colKode = -1;
      let colNama = -1;
      let colTahun = -1;
      let colRegister = -1;
      let colMerk = -1;
      let colPolisi = -1;
      let colMesin = -1;
      let colBpkb = -1;
      let colPabrik = -1;
      let colRangka = -1;
      let colBahan = -1;
      let colUkuran = -1;
      let colAsal = -1;
      let colKondisi = -1;
      let colJumlah = -1;
      let colNilai = -1;
      let colKet = -1;

      let maxCols = 0;
      for (let i = 0; i < Math.min(rows.length, 15); i++) {
        if (rows[i] && rows[i].length > maxCols) maxCols = rows[i].length;
      }

      let headerRowIndex = -1;
      for (let i = 0; i < Math.min(rows.length, 25); i++) {
        const rowStr = rows[i].map((cell) => cleanString(cell).toUpperCase()).join(" ");
        if (rowStr.includes("KODE ASET") || rowStr.includes("NAMA ASET") || rowStr.includes("POLISI") || rowStr.includes("REGISTER")) {
          headerRowIndex = i;
          break;
        }
      }

      const headerScanStart = headerRowIndex >= 0 ? headerRowIndex : 0;
      const headerScanEnd = headerRowIndex >= 0 ? headerRowIndex + 3 : 10;

      for (let c = 0; c < maxCols; c++) {
        let combinedHeader = "";
        for (let r = headerScanStart; r < Math.min(rows.length, headerScanEnd); r++) {
          if (rows[r] && rows[r][c]) {
            combinedHeader += " " + cleanString(rows[r][c]).toUpperCase();
          }
        }

        if (combinedHeader.includes("KODE")) colKode = c;
        else if (combinedHeader.includes("NAMA")) colNama = c;
        else if (combinedHeader.includes("TAHUN")) colTahun = c;
        else if (combinedHeader.includes("REGISTER") || combinedHeader.includes("REG.")) colRegister = c;
        else if (combinedHeader.includes("MERK") || combinedHeader.includes("TYPE")) colMerk = c;
        else if (combinedHeader.includes("POLISI")) colPolisi = c;
        else if (combinedHeader.includes("MESIN")) colMesin = c;
        else if (combinedHeader.includes("BPKB")) colBpkb = c;
        else if (combinedHeader.includes("PABRIK")) colPabrik = c;
        else if (combinedHeader.includes("RANGKA")) colRangka = c;
        else if (combinedHeader.includes("BAHAN")) colBahan = c;
        else if (combinedHeader.includes("UKURAN")) colUkuran = c;
        else if (combinedHeader.includes("ASAL")) colAsal = c;
        else if (combinedHeader.includes("KONDISI")) colKondisi = c;
        else if (combinedHeader.includes("JUMLAH")) colJumlah = c;
        else if (combinedHeader.includes("NILAI") || combinedHeader.includes("HARGA")) colNilai = c;
        else if (combinedHeader.includes("KET")) colKet = c;
      }

      // Fallback defaults if missing header labels
      if (colKode === -1) colKode = 0;
      if (colNama === -1) colNama = 2;
      if (colTahun === -1) colTahun = 3;
      if (colRegister === -1) colRegister = 4;
      if (colMerk === -1) colMerk = 5;
      if (colPolisi === -1) colPolisi = 6;
      if (colMesin === -1) colMesin = 7;
      if (colBpkb === -1) colBpkb = 8;
      if (colPabrik === -1) colPabrik = 9;
      if (colRangka === -1) colRangka = 10;
      if (colBahan === -1) colBahan = 11;
      if (colUkuran === -1) colUkuran = 12;
      if (colAsal === -1) colAsal = 13;
      if (colKondisi === -1) colKondisi = 14;
      if (colJumlah === -1) colJumlah = 15;
      if (colNilai === -1) colNilai = 18;
      if (colKet === -1) colKet = 19;

      const startIdx = headerScanEnd;

      for (let i = startIdx; i < rows.length; i++) {
        const row = rows[i];
        if (!row || row.length === 0) continue;

        let kodeAset = cleanString(row[colKode]);
        let namaAset = cleanString(row[colNama]);
        let tahunRaw = row[colTahun];
        let register = cleanString(row[colRegister]);
        let merkType = cleanString(row[colMerk]);

        let noPolisi = cleanString(row[colPolisi]);
        let noMesin = cleanString(row[colMesin]);
        let noBpkb = cleanString(row[colBpkb]);
        let pabrik = cleanString(row[colPabrik]);
        let noRangka = cleanString(row[colRangka]);
        let bahan = cleanString(row[colBahan]);
        let ukuran = cleanString(row[colUkuran]);
        let asal = cleanString(row[colAsal]);
        let kondisiRaw = cleanString(row[colKondisi]);
        let jumlahRaw = row[colJumlah];
        let nilaiRaw = row[colNilai];
        let ket = cleanString(row[colKet]);

        // Fallback for namaAset if empty
        if (!namaAset) {
          if (cleanString(row[1]) && !cleanString(row[1]).includes(".")) namaAset = cleanString(row[1]);
          else if (cleanString(row[2])) namaAset = cleanString(row[2]);
        }

        const tahun = parseNumber(tahunRaw);
        const nilai = parseNumber(nilaiRaw);
        const jumlah = parseNumber(jumlahRaw) || 1;

        // Check vehicle registration numbers strictly
        const hasPolisi = noPolisi !== "" && noPolisi !== "-" && noPolisi !== "0";
        const hasMesin = noMesin !== "" && noMesin !== "-" && noMesin !== "0";
        const hasBpkb = noBpkb !== "" && noBpkb !== "-" && noBpkb !== "0";
        const hasRangka = noRangka !== "" && noRangka !== "-" && noRangka !== "0";

        // A row is STRICTLY Kendaraan ONLY if it has actual vehicle registration numbers
        const isKendaraan = hasPolisi || hasMesin || hasBpkb || hasRangka;

        // Filter out header titles / category subtotal rows
        const upperNama = namaAset.toUpperCase().trim();
        const isCategoryTitle =
          !namaAset ||
          upperNama.includes("PEMERINTAH") ||
          upperNama.includes("LAPORAN INVENTARIS") ||
          upperNama.includes("DINAS TENAGA KERJA") ||
          upperNama.includes("INTRA COUNTABLE") ||
          upperNama.includes("KODE ASET") ||
          upperNama === "PERALATAN DAN MESIN" ||
          upperNama === "ALAT ANGKUTAN" ||
          upperNama === "ALAT ANGKUTAN DARAT BERMOTOR" ||
          upperNama === "KENDARAAN DINAS BERMOTOR PERORANGAN" ||
          upperNama === "KENDARAAN BERMOTOR PENUMPANG" ||
          upperNama === "KENDARAAN BERMOTOR ANGKUTAN BARANG" ||
          upperNama === "KENDARAAN BERMOTOR KHUSUS" ||
          upperNama === "KENDARAAN BERMOTOR BERODA TIGA";

        const isSubtotalHeaderRow =
          !isKendaraan &&
          (merkType === "-" || merkType === "" || merkType === "0") &&
          (tahun === 0 || tahun >= 2026 || register === "0" || register === "000000" || register === "");

        if (isCategoryTitle || isSubtotalHeaderRow) {
          skippedCount++;
          continue;
        }



        if (isKendaraan) {
          kendaraanList.push({
            kode_aset_kendaraan: kodeAset,
            nama_kendaraan: namaAset,
            tahun: tahun || new Date().getFullYear(),
            register: register || "000001",
            merk_type: merkType || "-",
            no_polisi: noPolisi || "-",
            no_mesin: noMesin || "-",
            no_bpkb: noBpkb || "-",
            pabrik: pabrik || "-",
            no_rangka: noRangka || "-",
            bahan: bahan || "-",
            ukuran: ukuran || "-",
            asal: asal || "Pengadaan APBD",
            kondisi: kondisiRaw || "Baik",
            jumlah: jumlah,
            nilai: nilai,
            ket: ket,
          });
        } else {
          barangList.push({
            kode_barang: kodeAset,
            nama_barang: namaAset,
            nomor_register: register || "000001",
            merk_type: merkType || "-",
            tahun: tahun || new Date().getFullYear(),
            bahan: bahan || "-",
            ukuran: ukuran || "-",
            asal: asal || "Pengadaan APBD",
            kondisi: kondisiRaw || "Baik",
            jumlah: jumlah,
            nilai: nilai,
            ket: ket,
          });
        }
      }

      setParsedBarang(barangList);
      setParsedKendaraan(kendaraanList);
      setSkippedRowsCount(skippedCount);
      setHasParsed(true);

      if (kendaraanList.length > 0) {
        setActiveTab("kendaraan");
      } else {
        setActiveTab("barang");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat membaca file Excel.";
      setErrorMsg(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleSaveToSystem = async () => {
    if (parsedBarang.length === 0 && parsedKendaraan.length === 0) {
      setErrorMsg("Tidak ada data valid yang dapat disimpan.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      await importKibData({
        barang: parsedBarang as unknown as Record<string, unknown>[],
        kendaraan: parsedKendaraan as unknown as Record<string, unknown>[],
      });

      onSuccess();
      handleClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan data ke sistem.";
      setErrorMsg(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                Import Excel Laporan Inventaris KIB (B)
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Pemisahan otomatis Aset Barang & Aset Kendaraan
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full hover:bg-slate-200/70 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-700 text-xs font-semibold">
              <AlertTriangle className="w-5 h-5 shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: UPLOAD AREA */}
          {!hasParsed && (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-3xl p-10 text-center bg-slate-50/50 hover:bg-blue-50/30 transition-all cursor-pointer flex flex-col items-center justify-center space-y-3 group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="w-14 h-14 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform shadow-xs">
                {isProcessing ? (
                  <Loader2 className="w-7 h-7 animate-spin" />
                ) : (
                  <UploadCloud className="w-7 h-7" />
                )}
              </div>

              <div>
                <p className="text-sm font-bold text-slate-800">
                  {isProcessing ? "Membaca & menganalisis file Excel..." : "Klik atau Tarik File Excel KIB (B) ke Sini"}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Mendukung format <span className="font-semibold text-slate-700">.xlsx, .xls, .csv</span>
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-200/60 text-[11px] font-semibold text-slate-600">
                <HelpCircle className="w-3.5 h-3.5" />
                Sistem akan memisahkan Aset Barang & Kendaraan secara otomatis
              </div>
            </div>
          )}

          {/* STEP 2: PREVIEW PARSED RESULTS */}
          {hasParsed && (
            <div className="space-y-5">
              {/* FILE & SUMMARY STATS BAR */}
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800 truncate max-w-[250px]">
                      {file?.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      File berhasil di-parse & diklasifikasikan
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-100/80 text-indigo-800 text-xs font-bold">
                    <Boxes className="w-3.5 h-3.5 text-indigo-600" />
                    {parsedBarang.length} Barang
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-100/80 text-blue-800 text-xs font-bold">
                    <Car className="w-3.5 h-3.5 text-blue-600" />
                    {parsedKendaraan.length} Kendaraan
                  </span>
                  {skippedRowsCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-100/80 text-amber-800 text-xs font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      {skippedRowsCount} Header/Total Dilewati
                    </span>
                  )}
                </div>
              </div>

              {/* TAB SWITCH FOR PREVIEW */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-2xl border border-slate-200">
                  <button
                    onClick={() => setActiveTab("barang")}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      activeTab === "barang"
                        ? "bg-white text-blue-700 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Boxes className="w-4 h-4" />
                    <span>Aset Barang ({parsedBarang.length})</span>
                  </button>

                  <button
                    onClick={() => setActiveTab("kendaraan")}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      activeTab === "kendaraan"
                        ? "bg-white text-blue-700 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Car className="w-4 h-4" />
                    <span>Aset Kendaraan ({parsedKendaraan.length})</span>
                  </button>
                </div>

                <button
                  onClick={() => {
                    setHasParsed(false);
                    setFile(null);
                  }}
                  className="text-xs text-blue-600 hover:underline font-semibold cursor-pointer"
                >
                  Ganti File Excel
                </button>
              </div>

              {/* PREVIEW TABLE */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-[300px] overflow-y-auto">
                {activeTab === "kendaraan" ? (
                  parsedKendaraan.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      Tidak ada data Aset Kendaraan yang terdeteksi.
                    </div>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 sticky top-0">
                        <tr>
                          <th className="px-3 py-2.5">No</th>
                          <th className="px-3 py-2.5">Nama Kendaraan</th>
                          <th className="px-3 py-2.5">Merk / Type</th>
                          <th className="px-3 py-2.5">No. Polisi</th>
                          <th className="px-3 py-2.5">No. Mesin / BPKB</th>
                          <th className="px-3 py-2.5">Tahun</th>
                          <th className="px-3 py-2.5 text-right">Nilai (Rp)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                        {parsedKendaraan.map((item, index) => (
                          <tr key={index} className="hover:bg-slate-50">
                            <td className="px-3 py-2 text-slate-400">{index + 1}</td>
                            <td className="px-3 py-2 font-semibold text-slate-900">
                              {item.nama_kendaraan}
                            </td>
                            <td className="px-3 py-2">{item.merk_type}</td>
                            <td className="px-3 py-2 font-bold text-blue-700 bg-blue-50/50 rounded-md">
                              {item.no_polisi}
                            </td>
                            <td className="px-3 py-2 text-slate-500 text-xs">
                              {item.no_mesin !== "-" ? `Msn: ${item.no_mesin}` : ""}
                              {item.no_bpkb !== "-" ? ` | BPKB: ${item.no_bpkb}` : ""}
                            </td>
                            <td className="px-3 py-2">{item.tahun}</td>
                            <td className="px-3 py-2 text-right font-semibold">
                              {item.nilai.toLocaleString("id-ID")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )
                ) : parsedBarang.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    Tidak ada data Aset Barang yang terdeteksi.
                  </div>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="px-3 py-2.5">No</th>
                        <th className="px-3 py-2.5">Kode Aset</th>
                        <th className="px-3 py-2.5">Nama Aset</th>
                        <th className="px-3 py-2.5">Tahun</th>
                        <th className="px-3 py-2.5">Register</th>
                        <th className="px-3 py-2.5">Merk / Type</th>
                        <th className="px-3 py-2.5">Bahan / Ukuran</th>
                        <th className="px-3 py-2.5">Asal / Kondisi</th>
                        <th className="px-3 py-2.5 text-center">Jumlah</th>
                        <th className="px-3 py-2.5 text-right">Nilai (Rp)</th>
                        <th className="px-3 py-2.5">Ket</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                      {parsedBarang.map((item, index) => (
                        <tr key={index} className="hover:bg-slate-50">
                          <td className="px-3 py-2 text-slate-400">{index + 1}</td>
                          <td className="px-3 py-2 text-slate-600 text-xs tabular-nums">{item.kode_barang}</td>
                          <td className="px-3 py-2 font-semibold text-slate-900">
                            {item.nama_barang}
                          </td>
                          <td className="px-3 py-2 font-semibold">{item.tahun}</td>
                          <td className="px-3 py-2 text-slate-500 text-xs tabular-nums">{item.nomor_register}</td>
                          <td className="px-3 py-2">{item.merk_type}</td>
                          <td className="px-3 py-2 text-slate-500 text-[11px]">
                            {item.bahan !== "-" ? item.bahan : ""} {item.ukuran !== "-" ? `(${item.ukuran})` : ""}
                          </td>
                          <td className="px-3 py-2 text-[11px]">
                            <span className="block text-slate-600">{item.asal}</span>
                            <span className={`inline-block px-1.5 py-0.5 rounded-sm font-bold text-[10px] ${item.kondisi === "Baik" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                              {item.kondisi}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-center font-bold">{item.jumlah}</td>
                          <td className="px-3 py-2 text-right font-semibold">
                            {item.nilai.toLocaleString("id-ID")}
                          </td>
                          <td className="px-3 py-2 text-slate-400 text-[11px] max-w-[120px] truncate">{item.ket || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                )}
              </div>
            </div>
          )}
        </div>

        {/* MODAL FOOTER */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/80">
          <button
            onClick={handleClose}
            className="px-5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-200/60 text-slate-700 text-xs font-bold transition-all cursor-pointer"
          >
            Batal
          </button>

          {hasParsed && (
            <button
              onClick={handleSaveToSystem}
              disabled={isSubmitting || (parsedBarang.length === 0 && parsedKendaraan.length === 0)}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-98 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyimpan Data...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Simpan ke Sistem ({parsedBarang.length + parsedKendaraan.length} Data)</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useRef, useState } from "react";
import { X, Printer, FileDown, FileText, ShieldCheck, Layers, Table } from "lucide-react";
import { SuratBast } from "@/services/api";
import { saveAs } from "file-saver";

interface BastPrintModalProps {
  bast: SuratBast;
  onClose: () => void;
}

const BULAN_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const HARI_ID = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

// Helper terbilang angka
function terbilangAngka(n: number): string {
  const bilangan = [
    "", "Satu", "Dua", "Tiga", "Empat", "Lima",
    "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"
  ];
  if (n < 12) return bilangan[n];
  if (n < 20) return bilangan[n - 10] + " Belas";
  if (n < 100) return bilangan[Math.floor(n / 10)] + " Puluh" + (n % 10 !== 0 ? " " + bilangan[n % 10] : "");
  if (n < 200) return "Seratus" + (n % 100 !== 0 ? " " + terbilangAngka(n % 100) : "");
  if (n < 1000) return bilangan[Math.floor(n / 100)] + " Ratus" + (n % 100 !== 0 ? " " + terbilangAngka(n % 100) : "");
  if (n < 2000) return "Seribu" + (n % 1000 !== 0 ? " " + terbilangAngka(n % 1000) : "");
  if (n < 1000000) return terbilangAngka(Math.floor(n / 1000)) + " Ribu" + (n % 1000 !== 0 ? " " + terbilangAngka(n % 1000) : "");
  return String(n);
}

const formatTanggalPanjang = (isoDate: string) => {
  try {
    const d = new Date(isoDate);
    const hari = HARI_ID[d.getDay()];
    const tgl = d.getDate();
    const tglTerbilang = terbilangAngka(tgl);
    const bulan = BULAN_ID[d.getMonth()];
    const tahun = d.getFullYear();
    const tahunTerbilang = terbilangAngka(tahun);
    return {
      hari,
      tgl,
      tglTerbilang,
      bulan,
      tahun,
      tahunTerbilang,
      full: `${hari}, ${tgl} ${bulan} ${tahun}`,
      dmy: `${String(tgl).padStart(2, "0")} ${bulan} ${tahun}`,
    };
  } catch {
    return {
      hari: "-",
      tgl: "-",
      tglTerbilang: "-",
      bulan: "-",
      tahun: "-",
      tahunTerbilang: "-",
      full: isoDate,
      dmy: isoDate,
    };
  }
};

export default function BastPrintModal({ bast, onClose }: BastPrintModalProps) {
  const [activeDoc, setActiveDoc] = useState<"bast" | "lampiran" | "pakta" | "all">("bast");
  const printRef = useRef<HTMLDivElement>(null);
  const tanggal = formatTanggalPanjang(bast.tanggal_bast);
  const isKendaraan = bast.items.some((i) => i.jenis_aset === "Kendaraan");

  // Nama barang utama untuk klausul (misal: Lap Top, Mobil, dll)
  const namaBarangUtama = bast.items.length > 0
    ? bast.items.map((i) => i.nama_aset).join(", ")
    : (isKendaraan ? "Kendaraan Bermotor" : "Peralatan dan Mesin");

  // Default values sesuai instansi Disnakertrans
  const p1Nama = bast.pihak1_nama || "IRFAN SAYUTI S.Sos., M.Si";
  const p1Nip = bast.pihak1_nip || "197203051998111001";
  const p1Jabatan = bast.pihak1_jabatan || "Kepala Dinas";
  const p1Alamat = bast.pihak1_alamat || "Jalan A. Yani Km. 6 No. 23 Banjarmasin";

  const p2Nama = bast.pihak2_nama || "-";
  const p2Nip = bast.pihak2_nip || "-";
  const p2Pangkat = bast.pihak2_pangkat || "-";
  const p2Jabatan = bast.pihak2_jabatan || "-";
  const p2Ruangan = bast.pihak2_ruangan || "-";
  const p2Alamat = bast.pihak2_alamat || "Jalan A. Yani Km. 6 No. 23 Banjarmasin";

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    // Remove any previously created print iframe
    const oldIframe = document.getElementById("bast-print-iframe");
    if (oldIframe) {
      oldIframe.remove();
    }

    // Create a hidden iframe for seamless printing without popup blockers
    const iframe = document.createElement("iframe");
    iframe.id = "bast-print-iframe";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8"/>
        <title>BAST &amp; Lampiran &amp; Pakta Integritas - ${bast.nomor_surat || "Dokumen"}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          html, body {
            margin: 0;
            padding: 0;
            background: white;
            color: #000;
            font-family: 'Times New Roman', Times, serif;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          /* Named page rules so portrait and landscape don't fight each other */
          @page bastPortrait {
            size: A4 portrait;
            margin: 0;
          }
          @page lampiranLandscape {
            size: A4 landscape;
            margin: 0;
          }
          @page {
            size: A4 portrait;
            margin: 0;
          }
          /* Screen: show boxes with shadows */
          .bast-page {
            box-sizing: border-box;
            background: white;
            page: bastPortrait;
            page-break-after: always;
            break-after: page;
          }
          .bast-lampiran-page {
            box-sizing: border-box;
            background: white;
            page: lampiranLandscape;
            page-break-before: always;
            page-break-after: always;
            break-before: page;
            break-after: page;
          }
          .bast-page:last-child {
            page-break-after: avoid;
            break-after: avoid;
          }
          @media print {
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              background: white !important;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            /* Use width:100% so the content fills its named page without forcing scaling */
            .bast-page {
              width: 100% !important;
              box-sizing: border-box !important;
              page: bastPortrait !important;
              page-break-after: always !important;
              break-after: page !important;
              box-shadow: none !important;
              border: none !important;
              margin: 0 !important;
            }
            .bast-lampiran-page {
              page: lampiranLandscape !important;
              width: 100% !important;
              box-sizing: border-box !important;
              page-break-before: always !important;
              page-break-after: always !important;
              break-before: page !important;
              break-after: page !important;
              box-shadow: none !important;
              border: none !important;
              margin: 0 !important;
            }
            .bast-page:last-child {
              page-break-after: avoid !important;
              break-after: avoid !important;
            }
          }
        </style>
      </head>
      <body>
        ${printContent.innerHTML}
      </body>
      </html>
    `);

    doc.close();

    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.error("Gagal mencetak dokumen:", err);
      }
    };

    // Ensure images (e.g. logo) are loaded before opening print dialog
    const images = iframe.contentDocument?.images;
    if (images && images.length > 0) {
      let loaded = 0;
      const total = images.length;
      let hasTriggered = false;

      const checkComplete = () => {
        if (hasTriggered) return;
        loaded++;
        if (loaded >= total) {
          hasTriggered = true;
          triggerPrint();
        }
      };

      for (let i = 0; i < total; i++) {
        const img = images[i];
        if (img.complete) {
          loaded++;
        } else {
          img.onload = checkComplete;
          img.onerror = checkComplete;
        }
      }

      if (loaded >= total && !hasTriggered) {
        hasTriggered = true;
        setTimeout(triggerPrint, 150);
      } else {
        setTimeout(() => {
          if (!hasTriggered) {
            hasTriggered = true;
            triggerPrint();
          }
        }, 500);
      }
    } else {
      setTimeout(triggerPrint, 200);
    }
  };

  const handleDownloadWord = () => {
    generateDocxWord(
      bast,
      tanggal,
      p1Nama,
      p1Nip,
      p1Jabatan,
      p1Alamat,
      p2Nama,
      p2Nip,
      p2Pangkat,
      p2Jabatan,
      p2Ruangan,
      p2Alamat,
      namaBarangUtama,
      isKendaraan
    );
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[300] flex items-center justify-center p-3">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl max-h-[96vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black text-slate-900 text-sm">Preview Dokumen BAST &amp; Pakta Integritas</h2>
              <p className="text-xs text-slate-500">{bast.nomor_surat} · {tanggal.full}</p>
            </div>
          </div>

          {/* Document Tab Switcher */}
          <div className="flex items-center gap-1 bg-slate-200/80 p-1 rounded-xl">
            <button
              onClick={() => setActiveDoc("bast")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeDoc === "bast"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Berita Acara (BAST)
            </button>
            <button
              onClick={() => setActiveDoc("lampiran")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeDoc === "lampiran"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Table className="w-3.5 h-3.5" />
              Lampiran Tabel Aset
            </button>
            <button
              onClick={() => setActiveDoc("pakta")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeDoc === "pakta"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Pakta Integritas
            </button>
            <button
              onClick={() => setActiveDoc("all")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeDoc === "all"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Semua Halaman
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadWord}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-sm"
            >
              <FileDown className="w-4 h-4" />
              Download Word
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-sm"
            >
              <Printer className="w-4 h-4" />
              Cetak (A4)
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body / A4 View */}
        <div className="flex-1 overflow-auto bg-slate-300/80 p-6 flex flex-col items-center">
          <div ref={printRef} className="space-y-6">
            {/* ======================================================== */}
            {/* 1. DOKUMEN BERITA ACARA SERAH TERIMA (BAST)              */}
            {/* ======================================================== */}
            {(activeDoc === "bast" || activeDoc === "all") && (
              <>
                {/* ======================================================== */}
                {/* 1. DOKUMEN BAST - HALAMAN 1                              */}
                {/* ======================================================== */}
                <div
                  className="bast-page bast-page-bast-1 bg-white mx-auto shadow-2xl"
                  style={{
                    width: "210mm",
                    minHeight: "297mm",
                    padding: "12mm 20mm 10mm 25mm",
                    fontFamily: "'Times New Roman', Times, serif",
                    fontSize: "12pt",
                    color: "#000",
                    lineHeight: "1.55",
                  }}
                >
                  {/* KOP SURAT DINAS DISNAKERTRANS KALSEL RESMI & SIMETRIS (FONT: ARIAL) */}
                  <div style={{ width: "100%", borderBottom: "3px double #000", paddingBottom: "4px", marginBottom: "6px" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <tbody>
                        <tr>
                          <td style={{ width: "70px", verticalAlign: "middle", textAlign: "left" }}>
                            <img src="/logo.png" alt="Logo" style={{ width: "68px", height: "78px", objectFit: "contain" }} />
                          </td>
                          <td style={{ textAlign: "center", verticalAlign: "middle", lineHeight: "1.2", fontFamily: "Arial, Helvetica, sans-serif" }}>
                            <div style={{ fontSize: "18pt", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.3px" }}>
                              PEMERINTAH PROVINSI KALIMANTAN SELATAN
                            </div>
                            <div style={{ fontSize: "14pt", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.5px", marginTop: "2px" }}>
                              DINAS TENAGA KERJA DAN TRANSMIGRASI
                            </div>
                            <div style={{ fontSize: "8.5pt", color: "#111", marginTop: "2px", lineHeight: "1.2" }}>
                              Alamat :Jalan. Jend. A. Yani Km.6 No.23 Banjarmasin Kode Pos 70249
                            </div>
                            <div style={{ fontSize: "8.5pt", color: "#111", lineHeight: "1.2" }}>
                              Email: <span style={{ color: "#0044cc", textDecoration: "underline" }}>nakertranskalsel@yahoo.co.id</span> Website: <span style={{ color: "#0044cc", textDecoration: "underline" }}>http://disnakertrans.kalselprov.go.id</span>
                            </div>
                            <div style={{ fontSize: "8pt", color: "#222", lineHeight: "1.18" }}>
                              Wasnaker: <span style={{ color: "#0044cc", textDecoration: "underline" }}>wasnaker.provkalsel@gmail.com</span>, HI: <span style={{ color: "#0044cc", textDecoration: "underline" }}>hi.jamsosnaker@gmail.com</span>,<br />
                              P4TK: <span style={{ color: "#0044cc", textDecoration: "underline" }}>pkpdisnakertrans@gmail.com</span>, Transmigrasi: <span style={{ color: "#0044cc", textDecoration: "underline" }}>ketransmigrasian@gmail.com</span>
                            </div>
                          </td>
                          <td style={{ width: "70px" }}></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* JUDUL BAST RESMI (FONT: TIMES NEW ROMAN 12PT, SPACING 1.25) */}
                  <div style={{ textAlign: "center", fontWeight: "bold", fontSize: "12pt", textTransform: "uppercase", lineHeight: "1.25", marginTop: "4px" }}>
                    BERITA ACARA SERAH TERIMA PENGGUNAAN/PEMAKAIAN BARANG MILIK PEMERINTAH PROVINSI KALIMANTAN SELATAN {isKendaraan ? "KENDARAAN DINAS" : "PERALATAN DAN MESIN"} KUASA PENGGUNA BARANG, PENGGUNA BARANG ATAU PENGELOLA BARANG
                  </div>

                  {/* NOMOR SURAT DENGAN KOTAK GARIS ATAS & BAWAH */}
                  <div style={{ borderTop: "1px solid #000", borderBottom: "1px solid #000", padding: "2px 0", margin: "4px 0 6px", textAlign: "center", fontWeight: "bold", fontSize: "12pt" }}>
                    Nomor: {bast.nomor_surat || "-"}
                  </div>

                  {/* PEMBUKA (PADA HARI INI...) */}
                  <div style={{ textAlign: "justify", lineHeight: "1.55", marginBottom: "6px", fontSize: "12pt" }}>
                    Pada hari ini <strong>{tanggal.hari}</strong> Tanggal <strong>{tanggal.tglTerbilang}</strong> Bulan <strong>{tanggal.bulan}</strong> Tahun <strong>{tanggal.tahunTerbilang}</strong>, yang bertanda tangan di bawah ini:
                  </div>

                  {/* DATA PIHAK PERTAMA */}
                  <div style={{ marginBottom: "6px" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12pt" }}>
                      <tbody>
                        <tr>
                          <td style={{ width: "24px", verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>1.</td>
                          <td style={{ width: "95px", verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>Nama</td>
                          <td style={{ width: "14px", verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>:</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}><strong>{p1Nama.toUpperCase()}</strong></td>
                        </tr>
                        <tr>
                          <td></td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>NIP</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>:</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>{p1Nip}</td>
                        </tr>
                        <tr>
                          <td></td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>Jabatan</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>:</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>{p1Jabatan}</td>
                        </tr>
                        <tr>
                          <td></td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>Alamat</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>:</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>{p1Alamat}</td>
                        </tr>
                      </tbody>
                    </table>
                    <div style={{ marginLeft: "24px", textAlign: "justify", lineHeight: "1.52", marginTop: "3px", fontSize: "12pt" }}>
                      Dalam hal ini bertindak untuk dan atas nama Pejabat Penatausahaan Pengguna Barang (Pengguna Barang), selanjutnya disebut <strong>PIHAK PERTAMA</strong>.
                    </div>
                  </div>

                  {/* DATA PIHAK KEDUA */}
                  <div style={{ marginBottom: "6px" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12pt" }}>
                      <tbody>
                        <tr>
                          <td style={{ width: "24px", verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>2.</td>
                          <td style={{ width: "95px", verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>Nama</td>
                          <td style={{ width: "14px", verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>:</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}><strong>{p2Nama.toUpperCase()}</strong></td>
                        </tr>
                        <tr>
                          <td></td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>NIP</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>:</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>{p2Nip}</td>
                        </tr>
                        <tr>
                          <td></td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>Jabatan</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>:</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>{p2Jabatan}</td>
                        </tr>
                        <tr>
                          <td></td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>Alamat</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>:</td>
                          <td style={{ verticalAlign: "top", padding: "1.5px 0", lineHeight: "1.45" }}>{p2Alamat}</td>
                        </tr>
                      </tbody>
                    </table>
                    <div style={{ marginLeft: "24px", textAlign: "justify", lineHeight: "1.52", marginTop: "3px", fontSize: "12pt" }}>
                      Dalam hal ini bertindak untuk dan atas nama jabatan, selanjutnya disebut <strong>PIHAK KEDUA</strong>.
                    </div>
                  </div>

                  {/* PENGANTAR PARA PIHAK */}
                  <div style={{ textAlign: "justify", lineHeight: "1.55", marginBottom: "5px", fontSize: "12pt" }}>
                    <strong>PIHAK PERTAMA</strong> dan <strong>PIHAK KEDUA</strong> secara bersama-sama selanjutnya disebut <strong>PARA PIHAK</strong>, dengan ini terlebih dahulu menerangkan hal-hal sebagai berikut:
                  </div>

                  {/* RINCIAN DATA SEBAGAIMANA TERLAMPIR (FORMAT RESMI) */}
                  <div style={{ margin: "4px 0 7px", fontSize: "12pt" }}>
                    <p style={{ margin: "0", textAlign: "justify", lineHeight: "1.52" }}>
                      - &nbsp;Rincian data {isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} yaitu sebagaimana terlampir:
                    </p>
                  </div>

                  {/* KESEPAKATAN & PASAL 1 (HALAMAN 1 SELESAI DISINI) */}
                  <div style={{ textAlign: "justify", lineHeight: "1.55", marginTop: "5px", fontSize: "12pt" }}>
                    Selanjutnya <strong>PARA PIHAK</strong> melaksanakan Berita Acara Serah Terima Penggunaan/Pemakaian Barang Milik Daerah {isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} untuk Kuasa Pengguna Barang, Pengguna Barang atau Pengelola Barang sebagaimana dimaksud, maka <strong>PARA PIHAK</strong> dengan ini sepakat:
                  </div>

                  <div style={{ textAlign: "justify", lineHeight: "1.55", marginTop: "6px", fontSize: "12pt" }}>
                    1. Bahwa <strong>PIHAK PERTAMA</strong> dengan ini menyerahkan kepada <strong>PIHAK KEDUA</strong> dan <strong>PIHAK KEDUA</strong> menerima dari <strong>PIHAK PERTAMA</strong> {isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} berupa sebagaimana rincian data dimaksud.
                  </div>

                  <div style={{ textAlign: "justify", lineHeight: "1.52", marginTop: "6px", fontSize: "12pt" }}>
                    2. Bahwa <strong>PIHAK KEDUA</strong> berkewajiban untuk:
                    <div style={{ marginLeft: "22px", marginTop: "3px", lineHeight: "1.52" }}>
                      a. Menggunakan sepenuhnya fasilitas Barang Milik Daerah tersebut untuk kelancaran pelaksanaan tugas dan fungsi Dinas Tenaga Kerja dan Transmigrasi Provinsi Kalimantan Selatan.<br />
                      b. Menjaga dan merawat fasilitas Barang Milik Daerah tersebut, senantiasa dalam keadaan siap digunakan untuk pelaksanaan tugas kedinasan.<br />
                      c. Tidak akan menggadaikan dan/atau menjual, menghilangkan dan/atau merubah sebagian atau seluruhnya, serta memindahtangankan tanpa persetujuan pejabat pemberi fasilitas selaku Pengelola Barang Milik Daerah.<br />
                      d. Mengembalikan fasilitas Barang Milik Daerah tersebut, apabila sudah tidak dipergunakan lagi untuk kedinasan kepada pejabat pemberi fasilitas Barang Milik Daerah yang dituangkan dalam berita acara.
                    </div>
                  </div>
                </div>

                {/* ======================================================== */}
                {/* 1. DOKUMEN BAST - HALAMAN 2 (POIN 3, 4, PENUTUP & TTD)   */}
                {/* ======================================================== */}
                <div
                  className="bast-page bast-page-bast-2 bg-white mx-auto shadow-2xl"
                  style={{
                    width: "210mm",
                    minHeight: "297mm",
                    padding: "32mm 20mm 20mm 25mm",
                    fontFamily: "'Times New Roman', Times, serif",
                    fontSize: "12pt",
                    color: "#000",
                    lineHeight: "1.55",
                  }}
                >
                  <div style={{ textAlign: "justify", lineHeight: "1.55", fontSize: "12pt" }}>
                    <div style={{ marginBottom: "16px" }}>
                      3. Bahwa <strong>PIHAK KEDUA</strong> berhak untuk:
                      <div style={{ marginLeft: "22px", marginTop: "3px", lineHeight: "1.55" }}>
                        a. Memfungsikan {isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} berupa {namaBarangUtama} untuk keperluan kedinasan.<br />
                        b. Meminjamkan {isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} berupa {namaBarangUtama} kepada pihak lain untuk mendukung keperluan kedinasan.<br />
                        c. Meminta biaya pembayaran Pajak untuk Kendaraan Bermotor.
                      </div>
                    </div>
                    <div style={{ marginBottom: "16px" }}>
                      4. Bahwa <strong>PIHAK KEDUA</strong> dilarang untuk:
                      <div style={{ marginLeft: "22px", marginTop: "3px", lineHeight: "1.55" }}>
                        a. Menjadikan {isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} berupa {namaBarangUtama} sebagai jaminan utang.<br />
                        b. Membiarkan {isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} berupa {namaBarangUtama} dimaksud tidak terpelihara (ditelantarkan), diletakkan di lokasi yang tidak aman atau kurang terlindung.<br />
                        c. Memfungsikan kendaraan dinas untuk tujuan komersil.
                      </div>
                    </div>
                  </div>

                  {/* PENUTUP */}
                  <div style={{ textAlign: "justify", lineHeight: "1.55", margin: "24px 0 30px", fontSize: "12pt" }}>
                    Demikian Berita Acara Serah Terima ini dibuat untuk dipergunakan sebagaimana mestinya.
                  </div>

                  {/* TANDA TANGAN BAST (PIHAK PERTAMA KIRI, PIHAK KEDUA KANAN, JARAK 3 SPASI TTD) */}
                  <div style={{ display: "flex", justifyContent: "space-between", textAlign: "center", marginTop: "28px", fontSize: "12pt" }}>
                    <div style={{ width: "45%" }}>
                      <div style={{ fontWeight: "bold" }}>PIHAK PERTAMA</div>
                      <div style={{ height: "54px" }}></div>
                      <div style={{ fontWeight: "bold" }}>{p1Nama}</div>
                      <div style={{ fontSize: "11.5pt" }}>NIP. {p1Nip}</div>
                    </div>

                    <div style={{ width: "45%" }}>
                      <div style={{ fontWeight: "bold" }}>PIHAK KEDUA</div>
                      <div style={{ height: "54px" }}></div>
                      <div style={{ fontWeight: "bold" }}>{p2Nama.toUpperCase()}</div>
                      <div style={{ fontSize: "11.5pt" }}>NIP. {p2Nip}</div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ======================================================== */}
            {/* 2. DOKUMEN LAMPIRAN TABEL ASET (A4 LANDSCAPE)             */}
            {/*    KOLOM DISAMAKAN PERSIS DENGAN DATA INVENTARIS         */}
            {/* ======================================================== */}
            {(activeDoc === "lampiran" || activeDoc === "all") && (
              <div
                className="bast-page bast-lampiran-page bg-white mx-auto shadow-2xl"
                style={{
                  width: "297mm",
                  minHeight: "210mm",
                  padding: "12mm 15mm 12mm 20mm",
                  fontFamily: "'Times New Roman', Times, serif",
                  fontSize: "9.5pt",
                  color: "#000",
                  lineHeight: "1.35",
                }}
              >
                {/* HEADER KANAN ATAS LAMPIRAN RESMI (PERSIS GAMBAR SCAN 1) */}
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "12px" }}>
                  <div style={{ width: "55%", fontSize: "9pt", lineHeight: "1.3" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <tbody>
                        <tr>
                          <td style={{ width: "70px", verticalAlign: "top" }}>Lampiran</td>
                          <td style={{ width: "10px", verticalAlign: "top" }}>:</td>
                          <td style={{ verticalAlign: "top", fontWeight: "bold" }}>
                            BERITA ACARA SERAH TERIMA PENGGUNAAN/PEMAKAIAN BARANG MILIK PEMERINTAH PROVINSI KALIMANTAN SELATAN PADA DINAS TENAGA KERJA DAN TRANSMIGRASI
                          </td>
                        </tr>
                        <tr>
                          <td style={{ verticalAlign: "top" }}>Nomor</td>
                          <td style={{ verticalAlign: "top" }}>:</td>
                          <td style={{ verticalAlign: "top" }}>{bast.nomor_surat || "-"}</td>
                        </tr>
                        <tr>
                          <td style={{ verticalAlign: "top" }}>Tanggal</td>
                          <td style={{ verticalAlign: "top" }}>:</td>
                          <td style={{ verticalAlign: "top" }}>{tanggal.dmy}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* TABEL DATA ASET: PERSIS KOLOM INVENTARIS */}
                <div style={{ width: "100%", overflowX: "auto" }}>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      fontSize: "8.5pt",
                      border: "1.5px solid #000",
                      textAlign: "center",
                    }}
                  >
                    <thead>
                      <tr style={{ backgroundColor: "#f1f5f9", fontWeight: "bold" }}>
                        <th style={{ border: "1px solid #000", padding: "5px 3px", width: "28px" }}>NO</th>
                        <th style={{ border: "1px solid #000", padding: "5px 4px" }}>KODE ASET</th>
                        <th style={{ border: "1px solid #000", padding: "5px 4px", textAlign: "left" }}>NAMA ASET</th>
                        <th style={{ border: "1px solid #000", padding: "5px 3px" }}>JENIS</th>
                        <th style={{ border: "1px solid #000", padding: "5px 3px" }}>NO. REGISTER</th>
                        <th style={{ border: "1px solid #000", padding: "5px 4px", textAlign: "left" }}>MERK / TYPE</th>
                        <th style={{ border: "1px solid #000", padding: "5px 3px" }}>TAHUN</th>
                        <th style={{ border: "1px solid #000", padding: "5px 4px", textAlign: "left" }}>RUANGAN / LOKASI</th>
                        <th style={{ border: "1px solid #000", padding: "5px 3px" }}>NO. POLISI</th>
                        <th style={{ border: "1px solid #000", padding: "5px 3px" }}>NO. MESIN</th>
                        <th style={{ border: "1px solid #000", padding: "5px 3px" }}>NO. RANGKA</th>
                        <th style={{ border: "1px solid #000", padding: "5px 3px" }}>BPKB</th>
                        <th style={{ border: "1px solid #000", padding: "5px 3px" }}>KONDISI</th>
                        <th style={{ border: "1px solid #000", padding: "5px 4px", textAlign: "left" }}>KETERANGAN</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bast.items.map((item, idx) => {
                        const isKend = item.jenis_aset === "Kendaraan" || Boolean(item.no_polisi && item.no_polisi !== "-" && item.no_polisi.trim() !== "");
                        const ruanganDisplay = item.lokasi_alamat || p2Ruangan || "-";

                        return (
                          <tr key={item.id || idx} style={{ verticalAlign: "top" }}>
                            <td style={{ border: "1px solid #000", padding: "4px 2px", textAlign: "center" }}>
                              {idx + 1}
                            </td>
                            <td style={{ border: "1px solid #000", padding: "4px 3px", fontFamily: "monospace", fontSize: "8pt" }}>
                              {item.kode_aset || "-"}
                            </td>
                            <td style={{ border: "1px solid #000", padding: "4px 4px", textAlign: "left", fontWeight: "bold" }}>
                              {item.nama_aset || "-"}
                            </td>
                            <td style={{ border: "1px solid #000", padding: "4px 3px" }}>
                              {item.jenis_aset || (isKend ? "Kendaraan" : "Barang")}
                            </td>
                            <td style={{ border: "1px solid #000", padding: "4px 3px", fontFamily: "monospace", fontSize: "8pt" }}>
                              {item.nomor_register || item.nibar || "-"}
                            </td>
                            <td style={{ border: "1px solid #000", padding: "4px 4px", textAlign: "left" }}>
                              {item.merk_type || "-"}
                            </td>
                            <td style={{ border: "1px solid #000", padding: "4px 3px" }}>
                              {String(item.tahun || "-")}
                            </td>
                            <td style={{ border: "1px solid #000", padding: "4px 4px", textAlign: "left" }}>
                              {ruanganDisplay}
                            </td>
                            <td style={{ border: "1px solid #000", padding: "4px 3px", fontWeight: isKend ? "bold" : "normal" }}>
                              {isKend ? (item.no_polisi || "-") : "-"}
                            </td>
                            <td style={{ border: "1px solid #000", padding: "4px 3px", fontFamily: "monospace", fontSize: "7.5pt" }}>
                              {isKend ? (item.no_mesin || "-") : "-"}
                            </td>
                            <td style={{ border: "1px solid #000", padding: "4px 3px", fontFamily: "monospace", fontSize: "7.5pt" }}>
                              {isKend ? (item.no_rangka || "-") : "-"}
                            </td>
                            <td style={{ border: "1px solid #000", padding: "4px 3px" }}>
                              {isKend ? (item.no_bpkb || "-") : "-"}
                            </td>
                            <td style={{ border: "1px solid #000", padding: "4px 3px" }}>
                              {item.kondisi_saat_serah || "Baik"}
                            </td>
                            <td style={{ border: "1px solid #000", padding: "4px 4px", textAlign: "left" }}>
                              {item.catatan || item.kelengkapan || "-"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* TANDA TANGAN LAMPIRAN (KIRI PIHAK PERTAMA, KANAN PIHAK KEDUA) */}
                <div style={{ marginTop: "24px", display: "flex", justifyContent: "space-between", textAlign: "center", fontSize: "10pt" }}>
                  <div style={{ width: "38%" }}>
                    <div style={{ fontWeight: "bold" }}>PIHAK PERTAMA,</div>
                    <div style={{ height: "50px" }}></div>
                    <div style={{ fontWeight: "bold" }}>{p1Nama}</div>
                    <div>NIP. {p1Nip}</div>
                  </div>

                  <div style={{ width: "38%" }}>
                    <div style={{ fontWeight: "bold" }}>PIHAK KEDUA,</div>
                    <div style={{ height: "50px" }}></div>
                    <div style={{ fontWeight: "bold" }}>{p2Nama.toUpperCase()}</div>
                    <div>NIP. {p2Nip}</div>
                  </div>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* 3. DOKUMEN PAKTA INTEGRITAS (PERSIS SEPERTI GAMBAR SCAN 3)*/}
            {/* ======================================================== */}
            {(activeDoc === "pakta" || activeDoc === "all") && (
              <div
                className="bast-page bast-pakta-page bg-white mx-auto shadow-2xl"
                style={{
                  width: "210mm",
                  minHeight: "297mm",
                  padding: "16mm 20mm 15mm 25mm",
                  fontFamily: "'Times New Roman', Times, serif",
                  fontSize: "12pt",
                  color: "#000",
                  lineHeight: "1.55",
                }}
              >
                {/* KOP SURAT DINAS DISNAKERTRANS KALSEL RESMI & SIMETRIS (FONT: ARIAL) */}
                <div style={{ width: "100%", borderBottom: "3px double #000", paddingBottom: "5px", marginBottom: "12px" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <tbody>
                      <tr>
                        <td style={{ width: "72px", verticalAlign: "middle", textAlign: "left" }}>
                          <img src="/logo.png" alt="Logo" style={{ width: "68px", height: "78px", objectFit: "contain" }} />
                        </td>
                        <td style={{ textAlign: "center", verticalAlign: "middle", lineHeight: "1.2", fontFamily: "Arial, Helvetica, sans-serif" }}>
                          <div style={{ fontSize: "18pt", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.3px" }}>
                            PEMERINTAH PROVINSI KALIMANTAN SELATAN
                          </div>
                          <div style={{ fontSize: "14pt", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.5px", marginTop: "2px" }}>
                            DINAS TENAGA KERJA DAN TRANSMIGRASI
                          </div>
                          <div style={{ fontSize: "8.5pt", color: "#111", marginTop: "2px", lineHeight: "1.25" }}>
                            Alamat :Jalan. Jend. A. Yani Km.6 No.23 Banjarmasin Kode Pos 70249
                          </div>
                          <div style={{ fontSize: "8.5pt", color: "#111", lineHeight: "1.25" }}>
                            Email: <span style={{ color: "#0044cc", textDecoration: "underline" }}>nakertranskalsel@yahoo.co.id</span> Website: <span style={{ color: "#0044cc", textDecoration: "underline" }}>http://disnakertrans.kalselprov.go.id</span>
                          </div>
                          <div style={{ fontSize: "8pt", color: "#222", lineHeight: "1.2" }}>
                            Wasnaker: <span style={{ color: "#0044cc", textDecoration: "underline" }}>wasnaker.provkalsel@gmail.com</span>, HI: <span style={{ color: "#0044cc", textDecoration: "underline" }}>hi.jamsosnaker@gmail.com</span>,<br />
                            P4TK: <span style={{ color: "#0044cc", textDecoration: "underline" }}>pkpdisnakertrans@gmail.com</span>, Transmigrasi: <span style={{ color: "#0044cc", textDecoration: "underline" }}>ketransmigrasian@gmail.com</span>
                          </div>
                        </td>
                        <td style={{ width: "72px" }}></td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* JUDUL PAKTA INTEGRITAS (GARIS BAWAH RESMI) */}
                <div style={{ textAlign: "center", margin: "12px 0 14px" }}>
                  <span style={{ fontSize: "13pt", fontWeight: "bold", textDecoration: "underline", letterSpacing: "1px" }}>
                    PAKTA INTEGRITAS
                  </span>
                </div>

                {/* PEMBUKA DENGAN INDENT */}
                <div style={{ textIndent: "24px", marginBottom: "8px", fontSize: "12pt" }}>
                  Yang bertanda tangan di bawah ini:
                </div>

                {/* IDENTITAS */}
                <div style={{ marginBottom: "10px", marginLeft: "24px" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12pt" }}>
                    <tbody>
                      <tr>
                        <td style={{ width: "175px", verticalAlign: "top", padding: "1px 0" }}>Nama</td>
                        <td style={{ width: "16px", verticalAlign: "top", padding: "1px 0" }}>:</td>
                        <td style={{ verticalAlign: "top", padding: "1px 0" }}><strong>{p2Nama.toUpperCase()}</strong></td>
                      </tr>
                      <tr>
                        <td style={{ verticalAlign: "top", padding: "1px 0" }}>NIP</td>
                        <td style={{ verticalAlign: "top", padding: "1px 0" }}>:</td>
                        <td style={{ verticalAlign: "top", padding: "1px 0" }}>{p2Nip}</td>
                      </tr>
                      <tr>
                        <td style={{ verticalAlign: "top", padding: "1px 0" }}>Pangkat/Gol</td>
                        <td style={{ verticalAlign: "top", padding: "1px 0" }}>:</td>
                        <td style={{ verticalAlign: "top", padding: "1px 0" }}>{p2Pangkat || "-"}</td>
                      </tr>
                      <tr>
                        <td style={{ verticalAlign: "top", padding: "1px 0" }}>Jabatan</td>
                        <td style={{ verticalAlign: "top", padding: "1px 0" }}>:</td>
                        <td style={{ verticalAlign: "top", padding: "1px 0" }}>{p2Jabatan || "-"}</td>
                      </tr>
                      <tr>
                        <td style={{ verticalAlign: "top", padding: "1px 0" }}>Organisasi/Unit Kerja</td>
                        <td style={{ verticalAlign: "top", padding: "1px 0" }}>:</td>
                        <td style={{ verticalAlign: "top", padding: "1px 0" }}>
                          Dinas Tenaga Kerja dan Transmigrasi Provinsi Kalimantan Selatan
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* ISI PERNYATAAN (BERKENAAN...) */}
                <div style={{ textAlign: "justify", textIndent: "28px", lineHeight: "1.55", marginBottom: "8px", fontSize: "12pt" }}>
                  Berkenaan dengan pemberian fasilitas Barang Milik Daerah Pemerintah Provinsi Kalimantan Selatan kepada saya sebagaimana tersebut dalam lampiran Berita Acara Serah Terima Penggunaan/Pemakaian Barang Milik Daerah {isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} untuk Kuasa Pengguna Barang, Pengguna Barang atau Pengelola Barang Nomor <strong>{bast.nomor_surat || "-"}</strong>, dengan ini menyatakan bahwa:
                </div>

                <div style={{ textAlign: "justify", lineHeight: "1.55", marginBottom: "12px", fontSize: "12pt" }}>
                  <div style={{ display: "flex", gap: "8px", marginBottom: "6px" }}>
                    <span style={{ width: "20px", flexShrink: 0 }}>1.</span>
                    <span>Menggunakan sepenuhnya fasilitas Barang Milik Daerah tersebut untuk kelancaran pelaksanaan tugas dan fungsi Dinas Tenaga Kerja dan Transmigrasi Provinsi Kalimantan Selatan.</span>
                  </div>
                  <div style={{ display: "flex", gap: "8px", marginBottom: "6px" }}>
                    <span style={{ width: "20px", flexShrink: 0 }}>2.</span>
                    <span>Menjaga dan merawat fasilitas Barang Milik Daerah tersebut, senantiasa dalam keadaan siap digunakan untuk pelaksanaan tugas kedinasan.</span>
                  </div>
                  <div style={{ display: "flex", gap: "8px", marginBottom: "6px" }}>
                    <span style={{ width: "20px", flexShrink: 0 }}>3.</span>
                    <span>Tidak akan menggadaikan dan/atau menjual, menghilangkan dan/atau merubah sebagian atau seluruhnya, serta memindahtangankan tanpa persetujuan pejabat pemberi fasilitas selaku Pengelola Barang Milik Daerah.</span>
                  </div>
                  <div style={{ display: "flex", gap: "8px", marginBottom: "6px" }}>
                    <span style={{ width: "20px", flexShrink: 0 }}>4.</span>
                    <span>Mengembalikan fasilitas Barang Milik Daerah tersebut, apabila sudah tidak dipergunakan lagi untuk kedinasan atau terjadi <strong>mutasi</strong> kepada pejabat pemberi fasilitas Barang Milik Daerah yang dituangkan dalam berita acara.</span>
                  </div>
                  <div style={{ display: "flex", gap: "8px", marginBottom: "6px" }}>
                    <span style={{ width: "20px", flexShrink: 0 }}>5.</span>
                    <span>Apabila saya melanggar dari hal-hal yang dinyatakan dalam Pakta Integritas ini, maka saya bersedia menerima sanksi moral, sanksi administrasi, serta dituntut ganti rugi dan pidana sesuai Ketentuan dan Peraturan Perundang-Undangan yang berlaku.</span>
                  </div>
                </div>

                {/* PENUTUP */}
                <div style={{ textAlign: "justify", textIndent: "28px", lineHeight: "1.55", marginBottom: "18px", fontSize: "12pt" }}>
                  Demikian Pakta Integritas ini saya buat dengan sebenar-benarnya dan dengan penuh kesadaran tanpa ada paksaaan maupun tekanan dari Pihak manapun.
                </div>

                {/* TANDA TANGAN PAKTA INTEGRITAS: SEJAJAR 100%, MATERAI AGAK KE KIRI, RUANG TTD LEBIH BESAR */}
                <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "18px", textAlign: "center", fontSize: "12pt" }}>
                  <tbody>
                    {/* BARIS 1: JABATAN / HEADER */}
                    <tr>
                      <td style={{ width: "50%", verticalAlign: "top", textAlign: "center" }}>
                        <div>Mengetahui</div>
                        {bast.pakai_mengetahui ? (
                          <div style={{ fontWeight: "bold" }}>{bast.mengetahui_jabatan || "Kepala Dinas / Kasubag Umum & Kepegawaian"}</div>
                        ) : (
                          <>
                            <div style={{ fontWeight: "bold" }}>Pengguna Barang Milik Daerah</div>
                            <div>Dinas Tenaga Kerja dan Transmigrasi</div>
                            <div>Provinsi Kalimantan Selatan</div>
                          </>
                        )}
                      </td>
                      <td style={{ width: "50%", verticalAlign: "top", textAlign: "center" }}>
                        <div>Banjarmasin, {tanggal.dmy}</div>
                        <div style={{ fontWeight: "bold" }}>Yang Membuat Pernyataan,</div>
                      </td>
                    </tr>

                    {/* BARIS 2: RUANG TANDA TANGAN KOSONG (BERSIH UNTUK TEMPAT MATERAI TEMPEL FISIK & TANDA TANGAN) */}
                    <tr>
                      <td style={{ height: "80px" }}></td>
                      <td style={{ height: "80px" }}></td>
                    </tr>

                    {/* BARIS 3: NAMA & NIP (100% SEJAJAR HORIZONTAL) */}
                    <tr>
                      <td style={{ verticalAlign: "top", textAlign: "center" }}>
                        <div style={{ fontWeight: "bold" }}>
                          {bast.pakai_mengetahui ? (bast.mengetahui_nama || p1Nama) : p1Nama}
                        </div>
                        <div style={{ fontSize: "10.5pt" }}>
                          NIP. {bast.pakai_mengetahui ? (bast.mengetahui_nip || p1Nip) : p1Nip}
                        </div>
                      </td>
                      <td style={{ verticalAlign: "top", textAlign: "center" }}>
                        <div style={{ fontWeight: "bold" }}>{p2Nama.toUpperCase()}</div>
                        <div style={{ fontSize: "10.5pt" }}>NIP. {p2Nip}</div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Generate Docx / Word format matching the official template
function generateDocxWord(
  bast: SuratBast,
  tanggal: ReturnType<typeof formatTanggalPanjang>,
  p1Nama: string,
  p1Nip: string,
  p1Jabatan: string,
  p1Alamat: string,
  p2Nama: string,
  p2Nip: string,
  p2Pangkat: string,
  p2Jabatan: string,
  p2Ruangan: string,
  p2Alamat: string,
  namaBarangUtama: string,
  isKendaraan: boolean
) {
  // Table rows for Lampiran
  const itemRowsLampiranHtml = bast.items.map((item, idx) => {
    const isKend = item.jenis_aset === "Kendaraan" || Boolean(item.no_polisi && item.no_polisi !== "-" && item.no_polisi.trim() !== "");
    const ruanganDisplay = item.lokasi_alamat || p2Ruangan || "-";
    return `
      <tr>
        <td style="border:1px solid black;padding:4px 2px;text-align:center">${idx + 1}</td>
        <td style="border:1px solid black;padding:4px 3px;text-align:center;font-family:monospace">${item.kode_aset || "-"}</td>
        <td style="border:1px solid black;padding:4px 4px;font-weight:bold">${item.nama_aset || "-"}</td>
        <td style="border:1px solid black;padding:4px 3px;text-align:center">${item.jenis_aset || (isKend ? "Kendaraan" : "Barang")}</td>
        <td style="border:1px solid black;padding:4px 3px;text-align:center;font-family:monospace">${item.nomor_register || item.nibar || "-"}</td>
        <td style="border:1px solid black;padding:4px 4px">${item.merk_type || "-"}</td>
        <td style="border:1px solid black;padding:4px 3px;text-align:center">${item.tahun || "-"}</td>
        <td style="border:1px solid black;padding:4px 4px">${ruanganDisplay}</td>
        <td style="border:1px solid black;padding:4px 3px;text-align:center">${isKend ? (item.no_polisi || "-") : "-"}</td>
        <td style="border:1px solid black;padding:4px 3px;text-align:center;font-family:monospace">${isKend ? (item.no_mesin || "-") : "-"}</td>
        <td style="border:1px solid black;padding:4px 3px;text-align:center;font-family:monospace">${isKend ? (item.no_rangka || "-") : "-"}</td>
        <td style="border:1px solid black;padding:4px 3px;text-align:center">${isKend ? (item.no_bpkb || "-") : "-"}</td>
        <td style="border:1px solid black;padding:4px 3px;text-align:center">${item.kondisi_saat_serah || "Baik"}</td>
        <td style="border:1px solid black;padding:4px 4px">${item.catatan || item.kelengkapan || "-"}</td>
      </tr>
    `;
  }).join("");

  const html = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'><style>
      body { font-family: 'Times New Roman', serif; font-size: 12pt; color: #000; line-height: 1.45; }
      @page { margin: 12mm 20mm 10mm 25mm; }
      @page SectionLandscape { size: 841.9pt 595.3pt; mso-page-orientation: landscape; margin: 12mm 15mm 12mm 20mm; }
      div.SectionLandscape { page: SectionLandscape; }
      .kop-font { font-family: Arial, Helvetica, sans-serif; }
      .title { text-align: center; font-weight: bold; font-size: 12pt; text-transform: uppercase; margin-top: 4px; }
      .nomor-box { border-top: 1px solid black; border-bottom: 1px solid black; padding: 2px 0; margin: 4px 0 8px; text-align: center; font-weight: bold; font-size: 12pt; }
      p { text-align: justify; line-height: 1.45; margin: 5px 0; }
      table { border-collapse: collapse; width: 100%; }
      td { vertical-align: top; font-size: 12pt; }
    </style></head>
    <body>
      <!-- HALAMAN 1: BAST -->
      <div style="border-bottom:3px double black;padding-bottom:5px;margin-bottom:10px">
        <table style="width:100%;border-collapse:collapse">
          <tr>
            <td style="width:72px;vertical-align:middle;text-align:left">
              <img src="/logo.png" width="65" height="75" />
            </td>
            <td style="text-align:center;vertical-align:middle;line-height:1.25" class="kop-font">
              <div style="font-size:11.5pt;font-weight:bold">PEMERINTAH PROVINSI KALIMANTAN SELATAN</div>
              <div style="font-size:13.5pt;font-weight:bold;margin-top:1px">DINAS TENAGA KERJA DAN TRANSMIGRASI</div>
              <div style="font-size:8pt;margin-top:2px">Alamat :Jalan. Jend. A. Yani Km.6 No.23 Banjarmasin Kode Pos 70249</div>
              <div style="font-size:8pt">Email: <span style="color:#0044cc;text-decoration:underline">nakertranskalsel@yahoo.co.id</span> Website: <span style="color:#0044cc;text-decoration:underline">http://disnakertrans.kalselprov.go.id</span></div>
              <div style="font-size:7.5pt">Wasnaker: <span style="color:#0044cc;text-decoration:underline">wasnaker.provkalsel@gmail.com</span>, HI: <span style="color:#0044cc;text-decoration:underline">hi.jamsosnaker@gmail.com</span>,<br/>P4TK: <span style="color:#0044cc;text-decoration:underline">pkpdisnakertrans@gmail.com</span>, Transmigrasi: <span style="color:#0044cc;text-decoration:underline">ketransmigrasian@gmail.com</span></div>
            </td>
            <td style="width:72px"></td>
          </tr>
        </table>
      </div>

      <div class="title">
        BERITA ACARA SERAH TERIMA PENGGUNAAN/PEMAKAIAN BARANG MILIK PEMERINTAH PROVINSI KALIMANTAN SELATAN ${isKendaraan ? "KENDARAAN DINAS" : "PERALATAN DAN MESIN"} KUASA PENGGUNA BARANG, PENGGUNA BARANG ATAU PENGELOLA BARANG
      </div>
      <div class="nomor-box">Nomor: ${bast.nomor_surat || "-"}</div>

      <p>
        Pada hari ini <b>${tanggal.hari}</b> Tanggal <b>${tanggal.tglTerbilang}</b> Bulan <b>${tanggal.bulan}</b> Tahun <b>${tanggal.tahunTerbilang}</b>, yang bertanda tangan di bawah ini:
      </p>

      <table>
        <tr><td style="width:24px">1.</td><td style="width:95px">Nama</td><td style="width:14px">:</td><td><b>${p1Nama.toUpperCase()}</b></td></tr>
        <tr><td></td><td>NIP</td><td>:</td><td>${p1Nip}</td></tr>
        <tr><td></td><td>Jabatan</td><td>:</td><td>${p1Jabatan}</td></tr>
        <tr><td></td><td>Alamat</td><td>:</td><td>${p1Alamat}</td></tr>
      </table>
      <p style="margin-left:24px;margin-top:2px">Dalam hal ini bertindak untuk dan atas nama Pejabat Penatausahaan Pengguna Barang (Pengguna Barang), selanjutnya disebut <b>PIHAK PERTAMA</b>.</p>

      <table>
        <tr><td style="width:24px">2.</td><td style="width:95px">Nama</td><td style="width:14px">:</td><td>${p2Nama.toUpperCase()}</td></tr>
        <tr><td></td><td>NIP</td><td>:</td><td>${p2Nip}</td></tr>
        <tr><td></td><td>Jabatan</td><td>:</td><td>${p2Jabatan}</td></tr>
        <tr><td></td><td>Alamat</td><td>:</td><td>${p2Alamat}</td></tr>
      </table>
      <p style="margin-left:24px;margin-top:2px">Dalam hal ini bertindak untuk dan atas nama jabatan, selanjutnya disebut <b>PIHAK KEDUA</b>.</p>

      <p><b>PIHAK PERTAMA</b> dan <b>PIHAK KEDUA</b> secara bersama-sama selanjutnya disebut <b>PARA PIHAK</b>, dengan ini terlebih dahulu menerangkan hal-hal sebagai berikut:</p>
      <div>
        <p>- &nbsp;Rincian data ${isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} yaitu sebagaimana terlampir:</p>
      </div>

      <p>Selanjutnya <b>PARA PIHAK</b> melaksanakan Berita Acara Serah Terima Penggunaan/Pemakaian Barang Milik Daerah ${isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} untuk Kuasa Pengguna Barang, Pengguna Barang atau Pengelola Barang sebagaimana dimaksud, maka <b>PARA PIHAK</b> dengan ini sepakat:</p>

      <p>1. Bahwa <b>PIHAK PERTAMA</b> dengan ini menyerahkan kepada <b>PIHAK KEDUA</b> dan <b>PIHAK KEDUA</b> menerima dari <b>PIHAK PERTAMA</b> ${isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} berupa sebagaimana rincian data dimaksud.</p>

      <p>2. Bahwa <b>PIHAK KEDUA</b> berkewajiban untuk:<br/>
         &nbsp;&nbsp;&nbsp;&nbsp;a. Menggunakan sepenuhnya fasilitas Barang Milik Daerah tersebut untuk kelancaran pelaksanaan tugas dan fungsi Dinas Tenaga Kerja dan Transmigrasi Provinsi Kalimantan Selatan.<br/>
         &nbsp;&nbsp;&nbsp;&nbsp;b. Menjaga dan merawat fasilitas Barang Milik Daerah tersebut, senantiasa dalam keadaan siap digunakan untuk pelaksanaan tugas kedinasan.<br/>
         &nbsp;&nbsp;&nbsp;&nbsp;c. Tidak akan menggadaikan dan/atau menjual, menghilangkan dan/atau merubah sebagian atau seluruhnya, serta memindahtangankan tanpa persetujuan pejabat pemberi fasilitas selaku Pengelola Barang Milik Daerah.<br/>
         &nbsp;&nbsp;&nbsp;&nbsp;d. Mengembalikan fasilitas Barang Milik Daerah tersebut, apabila sudah tidak dipergunakan lagi untuk kedinasan kepada pejabat pemberi fasilitas Barang Milik Daerah yang dituangkan dalam berita acara.
      </p>

      <!-- HALAMAN 2: POIN 3, 4, PENUTUP & TTD -->
      <br clear="all" style="page-break-before:always" />
      <div style="margin-top:35pt;font-size:12pt;line-height:1.65">
        <p>3. Bahwa <b>PIHAK KEDUA</b> berhak untuk:<br/>
           &nbsp;&nbsp;&nbsp;&nbsp;a. Memfungsikan ${isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} berupa ${namaBarangUtama} untuk keperluan kedinasan.<br/>
           &nbsp;&nbsp;&nbsp;&nbsp;b. Meminjamkan ${isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} berupa ${namaBarangUtama} kepada pihak lain untuk mendukung keperluan kedinasan.<br/>
           &nbsp;&nbsp;&nbsp;&nbsp;c. Meminta biaya pembayaran Pajak untuk Kendaraan Bermotor.
        </p>

        <p style="margin-top:14pt">4. Bahwa <b>PIHAK KEDUA</b> dilarang untuk:<br/>
           &nbsp;&nbsp;&nbsp;&nbsp;a. Menjadikan ${isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} berupa ${namaBarangUtama} sebagai jaminan utang.<br/>
           &nbsp;&nbsp;&nbsp;&nbsp;b. Membiarkan ${isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} berupa ${namaBarangUtama} dimaksud tidak terpelihara (ditelantarkan), diletakkan di lokasi yang tidak aman atau kurang terlindung.<br/>
           &nbsp;&nbsp;&nbsp;&nbsp;c. Memfungsikan kendaraan dinas untuk tujuan komersil.
        </p>

        <p style="margin-top:24pt">Demikian Berita Acara Serah Terima ini dibuat untuk dipergunakan sebagaimana mestinya.</p>

        <table style="width:100%;margin-top:28pt;text-align:center">
          <tr>
            <td style="width:50%;text-align:center">
              <div><b>PIHAK PERTAMA</b></div>
              <div style="height:54px"></div>
              <div><b>${p1Nama}</b></div>
              <div style="font-size:11.5pt">NIP. ${p1Nip}</div>
            </td>
            <td style="width:50%;text-align:center">
              <div><b>PIHAK KEDUA</b></div>
              <div style="height:54px"></div>
              <div><b>${p2Nama.toUpperCase()}</b></div>
              <div style="font-size:11.5pt">NIP. ${p2Nip}</div>
            </td>
          </tr>
        </table>
      </div>
        <!-- PAGE BREAK UNTUK LAMPIRAN TABEL ASET (LANDSCAPE) -->
        <br clear="all" style="page-break-before:always" />
        <div class="SectionLandscape">
          <table style="width:100%;margin-bottom:12px">
            <tr>
              <td style="width:45%"></td>
              <td style="width:55%;font-size:9pt;line-height:1.3">
                <table>
                  <tr><td style="width:70px">Lampiran</td><td style="width:10px">:</td><td><b>BERITA ACARA SERAH TERIMA PENGGUNAAN/PEMAKAIAN BARANG MILIK PEMERINTAH PROVINSI KALIMANTAN SELATAN PADA DINAS TENAGA KERJA DAN TRANSMIGRASI</b></td></tr>
                  <tr><td>Nomor</td><td>:</td><td>${bast.nomor_surat || "-"}</td></tr>
                  <tr><td>Tanggal</td><td>:</td><td>${tanggal.dmy}</td></tr>
                </table>
              </td>
            </tr>
          </table>

          <table style="width:100%;border-collapse:collapse;font-size:8.5pt;border:1px solid black;text-align:center">
            <thead>
              <tr style="background-color:#f1f5f9;font-weight:bold">
                <th style="border:1px solid black;padding:4px 2px;width:28px">NO</th>
                <th style="border:1px solid black;padding:4px 3px">KODE ASET</th>
                <th style="border:1px solid black;padding:4px 4px;text-align:left">NAMA ASET</th>
                <th style="border:1px solid black;padding:4px 3px">JENIS</th>
                <th style="border:1px solid black;padding:4px 3px">NO. REGISTER</th>
                <th style="border:1px solid black;padding:4px 4px;text-align:left">MERK / TYPE</th>
                <th style="border:1px solid black;padding:4px 3px">TAHUN</th>
                <th style="border:1px solid black;padding:4px 4px;text-align:left">RUANGAN / LOKASI</th>
                <th style="border:1px solid black;padding:4px 3px">NO. POLISI</th>
                <th style="border:1px solid black;padding:4px 3px">NO. MESIN</th>
                <th style="border:1px solid black;padding:4px 3px">NO. RANGKA</th>
                <th style="border:1px solid black;padding:4px 3px">BPKB</th>
                <th style="border:1px solid black;padding:4px 3px">KONDISI</th>
                <th style="border:1px solid black;padding:4px 4px;text-align:left">KETERANGAN</th>
              </tr>
            </thead>
            <tbody>
              ${itemRowsLampiranHtml}
            </tbody>
          </table>

          <table style="width:100%;margin-top:20px;text-align:center;font-size:10pt">
            <tr>
              <td style="width:40%;text-align:center">
                <div><b>PIHAK PERTAMA,</b></div>
                <div style="height:50px"></div>
                <div><b>${p1Nama}</b></div>
                <div>NIP. ${p1Nip}</div>
              </td>
              <td style="width:20%"></td>
              <td style="width:40%;text-align:center">
                <div><b>PIHAK KEDUA,</b></div>
                <div style="height:50px"></div>
                <div><b>${p2Nama.toUpperCase()}</b></div>
                <div>NIP. ${p2Nip}</div>
              </td>
            </tr>
          </table>
        </div>

      <!-- PAGE BREAK UNTUK PAKTA INTEGRITAS -->
      <br clear="all" style="page-break-before:always" />

      <!-- HALAMAN PAKTA INTEGRITAS -->
      <div style="border-bottom:3px double black;padding-bottom:5px;margin-bottom:12px">
        <table style="width:100%;border-collapse:collapse">
          <tr>
            <td style="width:72px;vertical-align:middle;text-align:left">
              <img src="/logo.png" width="65" height="75" />
            </td>
            <td style="text-align:center;vertical-align:middle;line-height:1.25" class="kop-font">
              <div style="font-size:11.5pt;font-weight:bold">PEMERINTAH PROVINSI KALIMANTAN SELATAN</div>
              <div style="font-size:13.5pt;font-weight:bold;margin-top:1px">DINAS TENAGA KERJA DAN TRANSMIGRASI</div>
              <div style="font-size:8pt;margin-top:2px">Alamat :Jalan. Jend. A. Yani Km.6 No.23 Banjarmasin Kode Pos 70249</div>
              <div style="font-size:8pt">Email: <span style="color:#0044cc;text-decoration:underline">nakertranskalsel@yahoo.co.id</span> Website: <span style="color:#0044cc;text-decoration:underline">http://disnakertrans.kalselprov.go.id</span></div>
              <div style="font-size:7.5pt">Wasnaker: <span style="color:#0044cc;text-decoration:underline">wasnaker.provkalsel@gmail.com</span>, HI: <span style="color:#0044cc;text-decoration:underline">hi.jamsosnaker@gmail.com</span>,<br/>P4TK: <span style="color:#0044cc;text-decoration:underline">pkpdisnakertrans@gmail.com</span>, Transmigrasi: <span style="color:#0044cc;text-decoration:underline">ketransmigrasian@gmail.com</span></div>
            </td>
            <td style="width:72px"></td>
          </tr>
        </table>
      </div>

      <div style="text-align:center;font-size:12.5pt;font-weight:bold;text-decoration:underline;margin:12px 0 14px">
        PAKTA INTEGRITAS
      </div>

      <p style="text-indent:24px">Yang bertanda tangan di bawah ini:</p>
      <table style="margin-left:24px">
        <tr><td style="width:175px">Nama</td><td style="width:16px">:</td><td>${p2Nama.toUpperCase()}</td></tr>
        <tr><td>NIP</td><td>:</td><td>${p2Nip}</td></tr>
        <tr><td>Pangkat/Gol</td><td>:</td><td>${p2Pangkat || "-"}</td></tr>
        <tr><td>Jabatan</td><td>:</td><td>${p2Jabatan || "-"}</td></tr>
        <tr><td>Organisasi/Unit Kerja</td><td>:</td><td>Dinas Tenaga Kerja dan Transmigrasi Provinsi Kalimantan Selatan</td></tr>
      </table>

      <p style="text-indent:28px;margin-top:8px">
        Berkenaan dengan pemberian fasilitas Barang Milik Daerah Pemerintah Provinsi Kalimantan Selatan kepada saya sebagaimana tersebut dalam lampiran Berita Acara Serah Terima Penggunaan/Pemakaian Barang Milik Daerah ${isKendaraan ? "Kendaraan Dinas" : "Peralatan dan Mesin"} untuk Kuasa Pengguna Barang, Pengguna Barang atau Pengelola Barang Nomor <b>${bast.nomor_surat || "-"}</b>, dengan ini menyatakan bahwa:
      </p>

      <p>1. Menggunakan sepenuhnya fasilitas Barang Milik Daerah tersebut untuk kelancaran pelaksanaan tugas dan fungsi Dinas Tenaga Kerja dan Transmigrasi Provinsi Kalimantan Selatan.</p>
      <p>2. Menjaga dan merawat fasilitas Barang Milik Daerah tersebut, senantiasa dalam keadaan siap digunakan untuk pelaksanaan tugas kedinasan.</p>
      <p>3. Tidak akan menggadaikan dan/atau menjual, menghilangkan dan/atau merubah sebagian atau seluruhnya, serta memindahtangankan tanpa persetujuan pejabat pemberi fasilitas selaku Pengelola Barang Milik Daerah.</p>
      <p>4. Mengembalikan fasilitas Barang Milik Daerah tersebut, apabila sudah tidak dipergunakan lagi untuk kedinasan atau terjadi <b>mutasi</b> kepada pejabat pemberi fasilitas Barang Milik Daerah yang dituangkan dalam berita acara.</p>
      <p>5. Apabila saya melanggar dari hal-hal yang dinyatakan dalam Pakta Integritas ini, maka saya bersedia menerima sanksi moral, sanksi administrasi, serta dituntut ganti rugi dan pidana sesuai Ketentuan dan Peraturan Perundang-Undangan yang berlaku.</p>

      <p style="text-indent:28px;margin-top:16px">
        Demikian Pakta Integritas ini saya buat dengan sebenar-benarnya dan dengan penuh kesadaran tanpa ada paksaaan maupun tekanan dari Pihak manapun.
      </p>

      <table style="width:100%;margin-top:20px;text-align:center;border-collapse:collapse">
        <tr>
          <td style="width:50%;vertical-align:top;text-align:center">
            <div>Mengetahui</div>
            ${bast.pakai_mengetahui
              ? `<div><b>${bast.mengetahui_jabatan || "Kepala Dinas / Kasubag Umum & Kepegawaian"}</b></div>`
              : `<div><b>Pengguna Barang Milik Daerah</b></div>
                 <div>Dinas Tenaga Kerja dan Transmigrasi</div>
                 <div>Provinsi Kalimantan Selatan</div>`
            }
          </td>
          <td style="width:50%;vertical-align:top;text-align:center">
            <div>Banjarmasin, ${tanggal.dmy}</div>
            <div><b>Yang Membuat Pernyataan,</b></div>
          </td>
        </tr>
        <tr>
          <td style="height:80px"></td>
          <td style="height:80px"></td>
        </tr>
        <tr>
          <td style="vertical-align:top;text-align:center">
            <div><b>${bast.pakai_mengetahui ? (bast.mengetahui_nama || p1Nama) : p1Nama}</b></div>
            <div>NIP. ${bast.pakai_mengetahui ? (bast.mengetahui_nip || p1Nip) : p1Nip}</div>
          </td>
          <td style="vertical-align:top;text-align:center">
            <div><b>${p2Nama.toUpperCase()}</b></div>
            <div>NIP. ${p2Nip}</div>
          </td>
        </tr>
      </table>
    </body></html>
  `;

  const blob = new Blob([html], { type: "application/vnd.ms-word;charset=utf-8" });
  const filename = `BAST_${bast.nomor_surat.replace(/[\/\\:]/g, "_")}_${p2Nama.replace(/\s+/g, "_")}.doc`;
  saveAs(blob, filename);
}

"use client";

import React, { useState } from "react";
import AsetBarangView, { AsetBarangItem } from "./AsetBarangView";
import AsetKendaraanView, { AsetKendaraanItem } from "./AsetKendaraanView";
import SemuaInventarisView from "./SemuaInventarisView";
import ImportKibModal from "./ImportKibModal";
import { Layers, Boxes, Car } from "lucide-react";

import { UserAccount } from "./LoginView";

interface DataInventarisViewProps {
  currentUser?: UserAccount | null;
  importedBarang?: AsetBarangItem[];
  importedKendaraan?: AsetKendaraanItem[];
}

export default function DataInventarisView({
  currentUser,
  importedBarang = [],
  importedKendaraan = [],
}: DataInventarisViewProps) {
  const [subTab, setSubTab] = useState<"semua" | "barang" | "kendaraan">("semua");
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleImportSuccess = () => {
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <div className="space-y-6">
      {/* SUB-TAB TOGGLE SWITCH */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div className="flex items-center bg-[#ebf0f8] p-1.5 rounded-2xl border border-[#d6e0ed] shadow-2xs">
          <button
            onClick={() => setSubTab("semua")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              subTab === "semua"
                ? "bg-white text-blue-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Semua Data</span>
          </button>

          <button
            onClick={() => setSubTab("barang")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              subTab === "barang"
                ? "bg-white text-blue-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Boxes className="w-3.5 h-3.5" />
            <span>Aset Barang</span>
          </button>

          <button
            onClick={() => setSubTab("kendaraan")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              subTab === "kendaraan"
                ? "bg-white text-blue-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Car className="w-3.5 h-3.5" />
            <span>Aset Kendaraan</span>
          </button>
        </div>
      </div>

      {/* RENDER VIEW BASED ON ACTIVE SUB-TAB */}
      {subTab === "semua" ? (
        <SemuaInventarisView
          key={`semua-${refreshKey}`}
          currentUser={currentUser}
          onOpenImportModal={() => setIsImportModalOpen(true)}
        />
      ) : subTab === "barang" ? (
        <AsetBarangView
          key={`barang-${refreshKey}`}
          currentUser={currentUser}
          extraItems={importedBarang}
          onOpenImportModal={() => setIsImportModalOpen(true)}
        />
      ) : (
        <AsetKendaraanView
          key={`kendaraan-${refreshKey}`}
          currentUser={currentUser}
          extraItems={importedKendaraan}
          onOpenImportModal={() => setIsImportModalOpen(true)}
        />
      )}

      {/* MODAL IMPORT EXCEL KIB (B) */}
      <ImportKibModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={handleImportSuccess}
      />
    </div>
  );
}

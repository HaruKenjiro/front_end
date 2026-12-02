"use client";

import React, { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import DataInventarisView from "@/components/DataInventarisView";
import PerencanaanPembelianView from "@/components/PerencanaanView";
import AsetTidakTerpakaiView from "@/components/AsetTidakTerpakaiView";
import LoginView from "@/components/LoginView";
import KelolaAkunView from "@/components/KelolaAkunView";
import BastView from "@/components/BastView";
import type { BastAsetSource } from "@/components/BastFormModal";
import PegawaiView from "@/components/PegawaiView";
import PersediaanView from "@/components/PersediaanView";
import { AsetBarangItem } from "@/components/AsetBarangView";
import { AsetKendaraanItem } from "@/components/AsetKendaraanView";
import { fetchCurrentUser, logoutUser } from "@/services/api";
import { canAccessTab, getFirstAllowedTab } from "@/lib/access";
import { clearSession, getStoredUser, getToken, updateStoredUser } from "@/lib/session";
import { isAdminRole, mapApiUser, type TabType, type UserAccount } from "@/types/user";

const ACTIVE_TAB_KEY = "inventaris_active_tab";

export default function InventoryDashboard() {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("data-inventaris");
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  // Item hasil validasi perencanaan yang langsung ditambahkan ke tabel inventaris
  const [importedBarang, setImportedBarang] = useState<AsetBarangItem[]>([]);
  const [importedKendaraan, setImportedKendaraan] = useState<AsetKendaraanItem[]>([]);

  // Data aset dari tombol "Buat BAST" cepat di tabel inventaris
  const [bastQuickData, setBastQuickData] = useState<BastAsetSource | null>(null);

  const openUserSession = (user: UserAccount) => {
    setCurrentUser(user);
    const savedTab = localStorage.getItem(ACTIVE_TAB_KEY) as TabType | null;
    setActiveTab(savedTab && canAccessTab(user, savedTab) ? savedTab : getFirstAllowedTab(user));
  };

  // Pulihkan sesi saat halaman dibuka, lalu cocokkan ulang data user ke server
  useEffect(() => {
    const storedUser = getStoredUser();
    if (storedUser && getToken()) {
      openUserSession(storedUser);

      fetchCurrentUser()
        .then((res) => {
          if (res.success && res.data) {
            const freshUser = mapApiUser(res.data);
            updateStoredUser(freshUser);
            openUserSession(freshUser);
          }
        })
        // 401 ditangani interceptor (sesi dihapus); error jaringan: tetap pakai sesi tersimpan
        .catch(() => undefined);
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(ACTIVE_TAB_KEY, activeTab);
    }
  }, [activeTab, isLoaded]);

  // Event "bastQuickCreate" dikirim dari tombol BAST di tabel inventaris
  useEffect(() => {
    const handleBastQuick = (e: Event) => {
      if (!isAdminRole(currentUser?.role)) return;
      setBastQuickData((e as CustomEvent<BastAsetSource>).detail);
      setActiveTab("surat-bast");
    };
    window.addEventListener("bastQuickCreate", handleBastQuick);
    return () => window.removeEventListener("bastQuickCreate", handleBastQuick);
  }, [currentUser]);

  const handleLogout = async () => {
    await logoutUser();
    clearSession();
    setCurrentUser(null);
  };

  const handleUpdateCurrentUser = (updatedUser: UserAccount) => {
    if (currentUser?.id !== updatedUser.id) return;
    updateStoredUser(updatedUser);
    setCurrentUser(updatedUser);
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#f4f7fc] flex items-center justify-center">
        <div className="flex flex-col items-center gap-2.5">
          <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold text-slate-600">Memuat Sesi Aplikasi...</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginView onLoginSuccess={openUserSession} />;
  }

  // User tidak boleh berada di tab yang tidak diizinkan (mis. setelah role diubah)
  const visibleTab = canAccessTab(currentUser, activeTab) ? activeTab : getFirstAllowedTab(currentUser);
  const showTab = (tab: TabType) => visibleTab === tab;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#f4f7fc] text-slate-800 font-sans">
      <Sidebar
        activeTab={visibleTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto p-6">
        {showTab("data-inventaris") && (
          <DataInventarisView
            currentUser={currentUser}
            importedBarang={importedBarang}
            importedKendaraan={importedKendaraan}
          />
        )}

        {showTab("persediaan") && <PersediaanView currentUser={currentUser} />}

        {showTab("perencanaan") && (
          <PerencanaanPembelianView
            currentUser={currentUser}
            onImportBarangToInventory={(item) => setImportedBarang((prev) => [item, ...prev])}
            onImportKendaraanToInventory={(item) => setImportedKendaraan((prev) => [item, ...prev])}
          />
        )}

        {showTab("aset-tidak-terpakai") && <AsetTidakTerpakaiView currentUser={currentUser} />}

        {showTab("surat-bast") && (
          <BastView
            currentUser={currentUser}
            bastQuickData={bastQuickData}
            onClearQuickData={() => setBastQuickData(null)}
          />
        )}

        {showTab("pegawai") && <PegawaiView currentUser={currentUser} />}

        {showTab("kelola-akun") && (
          <KelolaAkunView currentUser={currentUser} onUpdateCurrentUser={handleUpdateCurrentUser} />
        )}
      </main>
    </div>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import Sidebar, { TabType } from "@/components/Sidebar";
import DataInventarisView from "@/components/DataInventarisView";
import PerencanaanPembelianView from "@/components/PerencanaanView";
import AsetTidakTerpakaiView from "@/components/AsetTidakTerpakaiView";
import LoginView, { UserAccount } from "@/components/LoginView";
import KelolaAkunView from "@/components/KelolaAkunView";
import BastView from "@/components/BastView";
import PegawaiView from "@/components/PegawaiView";
import PersediaanView from "@/components/PersediaanView";
import { AsetBarangItem } from "@/components/AsetBarangView";
import { AsetKendaraanItem } from "@/components/AsetKendaraanView";
import { fetchCurrentUser, logoutUser } from "@/services/api";

// Initial Preset Accounts
const INITIAL_ACCOUNTS: UserAccount[] = [
  {
    id: "acc-1",
    nama: "Administrator Utama",
    email: "admin@inventaris.com",
    role: "Super Admin",
    modulAkses: null,
    passwordHash: "admin123",
  },
  {
    id: "acc-2",
    nama: "Admin Biasa",
    email: "admin@inventaris.go.id",
    role: "Admin",
    modulAkses: [
      "perencanaan",
      "data-inventaris",
      "persediaan",
      "aset-tidak-terpakai",
      "surat-bast",
      "pegawai",
    ],
    passwordHash: "admin123",
  },
  {
    id: "acc-3",
    nama: "Petugas Lapangan",
    email: "petugas@inventaris.com",
    role: "Petugas",
    modulAkses: ["data-inventaris", "persediaan"],
    passwordHash: "petugas123",
  },
];

export default function InventoryDashboard() {
  const [accounts, setAccounts] = useState<UserAccount[]>(INITIAL_ACCOUNTS);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("data-inventaris");
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  // Shared imported items from validated procurement plans
  const [importedBarang, setImportedBarang] = useState<AsetBarangItem[]>([]);
  const [importedKendaraan, setImportedKendaraan] = useState<AsetKendaraanItem[]>([]);

  // BAST quick create from inventaris table
  const [bastQuickData, setBastQuickData] = useState<any>(null);

  // HELPER: Determine if a user can access a specific tab
  const canAccessTab = (user: UserAccount | null, tab: TabType): boolean => {
    if (!user) return false;
    if (tab === "kelola-akun") {
      return user.role === "Super Admin";
    }
    if (user.role === "Super Admin") {
      return true;
    }
    if (Array.isArray(user.modulAkses) && user.modulAkses.length > 0) {
      return user.modulAkses.includes(tab);
    }
    if (user.role === "Admin") {
      return [
        "perencanaan",
        "data-inventaris",
        "persediaan",
        "aset-tidak-terpakai",
        "surat-bast",
        "pegawai",
      ].includes(tab);
    }
    return ["data-inventaris", "persediaan", "perencanaan", "aset-tidak-terpakai"].includes(tab);
  };

  const getFirstAllowedTab = (user: UserAccount | null): TabType => {
    const priorityTabs: TabType[] = [
      "data-inventaris",
      "persediaan",
      "perencanaan",
      "aset-tidak-terpakai",
      "surat-bast",
      "pegawai",
      "kelola-akun",
    ];
    for (const tab of priorityTabs) {
      if (canAccessTab(user, tab)) return tab;
    }
    return "data-inventaris";
  };

  // RESTORE TAB SESSION (PERSISTS ON REFRESH, CLEARS WHEN BROWSER/TAB IS CLOSED)
  useEffect(() => {
    const initializeSession = async () => {
      try {
        localStorage.removeItem("inventaris_current_user");
        localStorage.removeItem("inventaris_token");

        const savedAccounts = localStorage.getItem("inventaris_accounts");
        if (savedAccounts) {
          setAccounts(JSON.parse(savedAccounts));
        }

        const savedTab = localStorage.getItem("inventaris_active_tab");

        // Read active session from sessionStorage
        const sessionUser = sessionStorage.getItem("inventaris_current_user");
        if (sessionUser) {
          const parsedUser = JSON.parse(sessionUser);
          setCurrentUser(parsedUser);

          if (savedTab && canAccessTab(parsedUser, savedTab as TabType)) {
            setActiveTab(savedTab as TabType);
          } else {
            setActiveTab(getFirstAllowedTab(parsedUser));
          }
        } else {
          setCurrentUser(null);
        }
      } catch (err) {
        console.error("Failed to initialize session", err);
        setCurrentUser(null);
      } finally {
        setIsLoaded(true);
      }
    };

    initializeSession();
  }, []);

  // GUARD: Users cannot remain on unauthorized tabs
  useEffect(() => {
    if (isLoaded && currentUser) {
      if (!canAccessTab(currentUser, activeTab)) {
        setActiveTab(getFirstAllowedTab(currentUser));
      }
    }
  }, [currentUser, activeTab, isLoaded]);

  // PERSIST ACCOUNTS TO LOCALSTORAGE
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("inventaris_accounts", JSON.stringify(accounts));
    }
  }, [accounts, isLoaded]);

  // PERSIST ACTIVE TAB TO LOCALSTORAGE
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("inventaris_active_tab", activeTab);
    }
  }, [activeTab, isLoaded]);

  // PERSIST IMPORTED BARANG TO LOCALSTORAGE
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("inventaris_imported_barang", JSON.stringify(importedBarang));
    }
  }, [importedBarang, isLoaded]);

  // PERSIST IMPORTED KENDARAAN TO LOCALSTORAGE
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("inventaris_imported_kendaraan", JSON.stringify(importedKendaraan));
    }
  }, [importedKendaraan, isLoaded]);

  // LISTEN FOR BAST QUICK CREATE EVENTS
  useEffect(() => {
    const handleBastQuick = (e: Event) => {
      const activeRole =
        currentUser?.role ||
        (typeof window !== "undefined"
          ? JSON.parse(sessionStorage.getItem("inventaris_current_user") || "{}")?.role
          : "Petugas");
      if (activeRole !== "Admin" && activeRole !== "Super Admin") return;

      const detail = (e as CustomEvent).detail;
      setBastQuickData(detail);
      setActiveTab("surat-bast");
    };
    window.addEventListener("bastQuickCreate", handleBastQuick);
    return () => window.removeEventListener("bastQuickCreate", handleBastQuick);
  }, [currentUser]);

  const handleLoginSuccess = (user: UserAccount) => {
    setCurrentUser(user);
    sessionStorage.setItem("inventaris_current_user", JSON.stringify(user));
    setActiveTab(getFirstAllowedTab(user));
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (err) {
      console.warn("Logout API call error:", err);
    } finally {
      setCurrentUser(null);
      sessionStorage.removeItem("inventaris_token");
      sessionStorage.removeItem("inventaris_current_user");
      localStorage.removeItem("inventaris_token");
      localStorage.removeItem("inventaris_current_user");
    }
  };

  const handleAddAccount = (newAcc: UserAccount) => {
    setAccounts((prev) => [...prev, newAcc]);
  };

  const handleUpdateAccount = (updatedAcc: UserAccount) => {
    setAccounts((prev) =>
      prev.map((acc) => (acc.id === updatedAcc.id ? updatedAcc : acc))
    );
    if (currentUser && currentUser.id === updatedAcc.id) {
      setCurrentUser(updatedAcc);
      sessionStorage.setItem("inventaris_current_user", JSON.stringify(updatedAcc));
    }
  };

  const handleDeleteAccount = (id: string) => {
    setAccounts((prev) => prev.filter((acc) => acc.id !== id));
  };

  const handleImportBarangToInventory = (item: AsetBarangItem) => {
    setImportedBarang((prev) => [item, ...prev]);
  };

  const handleImportKendaraanToInventory = (item: AsetKendaraanItem) => {
    setImportedKendaraan((prev) => [item, ...prev]);
  };

  // PREVENT HYDRATION FLICKER WHILE CHECKING LOCALSTORAGE
  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#f4f7fc] flex items-center justify-center">
        <div className="flex flex-col items-center gap-2.5">
          <div className="w-8 h-8 border-3 border-slate-700 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold text-slate-600">
            Memuat Sesi Aplikasi...
          </span>
        </div>
      </div>
    );
  }

  // IF NOT LOGGED IN -> RENDER LOGIN VIEW
  if (!currentUser) {
    return (
      <LoginView
        accounts={accounts}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  // IF LOGGED IN -> RENDER DASHBOARD LAYOUT
  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#f4f7fc] text-slate-800 font-sans">
      {/* SIDEBAR NAVIGATION COMPONENT */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto p-6">
        {activeTab === "data-inventaris" && canAccessTab(currentUser, "data-inventaris") && (
          <DataInventarisView
            currentUser={currentUser}
            importedBarang={importedBarang}
            importedKendaraan={importedKendaraan}
          />
        )}

        {activeTab === "persediaan" && canAccessTab(currentUser, "persediaan") && (
          <PersediaanView currentUser={currentUser} />
        )}

        {activeTab === "perencanaan" && canAccessTab(currentUser, "perencanaan") && (
          <PerencanaanPembelianView
            currentUser={currentUser}
            onImportBarangToInventory={handleImportBarangToInventory}
            onImportKendaraanToInventory={handleImportKendaraanToInventory}
          />
        )}

        {activeTab === "aset-tidak-terpakai" &&
          canAccessTab(currentUser, "aset-tidak-terpakai") && (
            <AsetTidakTerpakaiView currentUser={currentUser} />
          )}

        {activeTab === "surat-bast" && canAccessTab(currentUser, "surat-bast") && (
          <BastView
            currentUser={currentUser}
            bastQuickData={bastQuickData}
            onClearQuickData={() => setBastQuickData(null)}
          />
        )}

        {activeTab === "pegawai" && canAccessTab(currentUser, "pegawai") && (
          <PegawaiView currentUser={currentUser} />
        )}

        {activeTab === "kelola-akun" && currentUser.role === "Super Admin" && (
          <KelolaAkunView
            currentUser={currentUser}
            accounts={accounts}
            onAddAccount={handleAddAccount}
            onUpdateAccount={handleUpdateAccount}
            onDeleteAccount={handleDeleteAccount}
          />
        )}
      </main>
    </div>
  );
}

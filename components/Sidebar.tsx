"use client";

import React from "react";
import { UserAccount } from "./LoginView";
import {
  Database,
  FileText,
  Trash2,
  LogOut,
  UserCheck,
  ClipboardCheck,
  Users,
  Package,
} from "lucide-react";

export type TabType =
  | "data-inventaris"
  | "perencanaan"
  | "persediaan"
  | "aset-tidak-terpakai"
  | "surat-bast"
  | "pegawai"
  | "kelola-akun";

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  currentUser: UserAccount;
  onLogout: () => void;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  currentUser,
  onLogout,
}: SidebarProps) {
  const canAccessTab = (tab: TabType): boolean => {
    if (tab === "kelola-akun") {
      return currentUser?.role === "Super Admin";
    }
    if (currentUser?.role === "Super Admin") {
      return true;
    }
    if (Array.isArray(currentUser?.modulAkses) && currentUser.modulAkses.length > 0) {
      return currentUser.modulAkses.includes(tab);
    }
    // Default fallback if modulAkses is empty
    if (currentUser?.role === "Admin") {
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

  return (
    <aside className="w-64 bg-[#ebf0f8] border-r border-[#d6e0ed] flex flex-col justify-between shrink-0">
      <div>
        {/* Top Brand Logo */}
        <div className="p-4 border-b border-[#d6e0ed]/60 flex items-center gap-3">
          <div className="w-10 h-12 flex items-center justify-center shrink-0">
            <img
              src="/logo.png"
              alt="Logo"
              className="w-full h-full object-contain drop-shadow-xs"
            />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 text-xl tracking-tight leading-none">
              InvenFlow
            </h1>
            <p className="text-[11px] text-slate-500 font-medium mt-1">Sistem Tata Kelola Aset</p>
          </div>
        </div>

        {/* Sidebar Navigation */}
        <nav className="p-3 mt-1.5 space-y-1.5">
          {/* Perencanaan Pembelian Tab */}
          {canAccessTab("perencanaan") && (
            <button
              onClick={() => setActiveTab("perencanaan")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                activeTab === "perencanaan"
                  ? "bg-[#dbe7fb] text-blue-700 shadow-2xs font-bold"
                  : "text-slate-600 hover:bg-[#dce6f5] hover:text-slate-900"
              }`}
            >
              <FileText className={`w-[18px] h-[18px] shrink-0 ${activeTab === "perencanaan" ? "text-blue-700" : "text-slate-600"}`} />
              <span>Perencanaan</span>
            </button>
          )}

          {/* Main Data Inventaris Tab */}
          {canAccessTab("data-inventaris") && (
            <button
              onClick={() => setActiveTab("data-inventaris")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                activeTab === "data-inventaris"
                  ? "bg-[#dbe7fb] text-blue-700 shadow-2xs font-bold"
                  : "text-slate-600 hover:bg-[#dce6f5] hover:text-slate-900"
              }`}
            >
              <Database className={`w-[18px] h-[18px] shrink-0 ${activeTab === "data-inventaris" ? "text-blue-700" : "text-slate-600"}`} />
              <span>Data Inventaris</span>
            </button>
          )}

          {/* Persediaan Tab */}
          {canAccessTab("persediaan") && (
            <button
              onClick={() => setActiveTab("persediaan")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                activeTab === "persediaan"
                  ? "bg-[#dbe7fb] text-blue-700 shadow-2xs font-bold"
                  : "text-slate-600 hover:bg-[#dce6f5] hover:text-slate-900"
              }`}
            >
              <Package className={`w-[18px] h-[18px] shrink-0 ${activeTab === "persediaan" ? "text-blue-700" : "text-slate-600"}`} />
              <span>Persediaan</span>
            </button>
          )}

          {/* Aset Tidak Terpakai Tab */}
          {canAccessTab("aset-tidak-terpakai") && (
            <button
              onClick={() => setActiveTab("aset-tidak-terpakai")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                activeTab === "aset-tidak-terpakai"
                  ? "bg-[#dbe7fb] text-blue-700 shadow-2xs font-bold"
                  : "text-slate-600 hover:bg-[#dce6f5] hover:text-slate-900"
              }`}
            >
              <Trash2 className={`w-[18px] h-[18px] shrink-0 ${activeTab === "aset-tidak-terpakai" ? "text-blue-700" : "text-slate-600"}`} />
              <span>Aset Tidak Terpakai</span>
            </button>
          )}

          {/* Surat BAST Tab */}
          {canAccessTab("surat-bast") && (
            <button
              onClick={() => setActiveTab("surat-bast")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                activeTab === "surat-bast"
                  ? "bg-[#dbe7fb] text-blue-700 shadow-2xs font-bold"
                  : "text-slate-600 hover:bg-[#dce6f5] hover:text-slate-900"
              }`}
            >
              <ClipboardCheck className={`w-[18px] h-[18px] shrink-0 ${activeTab === "surat-bast" ? "text-blue-700" : "text-slate-600"}`} />
              <span>Surat BAST</span>
            </button>
          )}

          {/* Data Pegawai / Pemakai Tab */}
          {canAccessTab("pegawai") && (
            <button
              onClick={() => setActiveTab("pegawai")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                activeTab === "pegawai"
                  ? "bg-[#dbe7fb] text-blue-700 shadow-2xs font-bold"
                  : "text-slate-600 hover:bg-[#dce6f5] hover:text-slate-900"
              }`}
            >
              <Users className={`w-[18px] h-[18px] shrink-0 ${activeTab === "pegawai" ? "text-blue-700" : "text-slate-600"}`} />
              <span>Data Pegawai</span>
            </button>
          )}

          {/* Account Management Tab - Super Admin Only */}
          {canAccessTab("kelola-akun") && (
            <button
              onClick={() => setActiveTab("kelola-akun")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                activeTab === "kelola-akun"
                  ? "bg-[#dbe7fb] text-blue-700 shadow-2xs font-bold"
                  : "text-slate-600 hover:bg-[#dce6f5] hover:text-slate-900"
              }`}
            >
              <UserCheck className={`w-[18px] h-[18px] shrink-0 ${activeTab === "kelola-akun" ? "text-blue-700" : "text-slate-600"}`} />
              <span>Kelola Akun</span>
            </button>
          )}
        </nav>
      </div>

      {/* Bottom Sidebar - Logout */}
      <div className="p-3 border-t border-[#d6e0ed]/60">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-[18px] h-[18px] text-rose-500 shrink-0" />
          <span>Keluar (Logout)</span>
        </button>
      </div>
    </aside>
  );
}

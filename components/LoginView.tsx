"use client";

import React, { useState } from "react";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";
import { loginUser } from "@/services/api";
import { TabType } from "./Sidebar";

export type UserRole = "Super Admin" | "Admin" | "Petugas";

export interface UserAccount {
  id: string;
  nama: string;
  email: string;
  role: UserRole;
  modulAkses?: TabType[] | null;
  passwordHash: string; // stored for local demo validation
}

interface LoginViewProps {
  accounts: UserAccount[];
  onLoginSuccess: (user: UserAccount) => void;
}

export default function LoginView({ accounts, onLoginSuccess }: LoginViewProps) {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() && !password.trim()) {
      setErrorMessage("Email dan kata sandi wajib diisi.");
      return;
    }
    if (!email.trim()) {
      setErrorMessage("Alamat email belum diisi.");
      return;
    }
    if (!password.trim()) {
      setErrorMessage("Kata sandi belum diisi.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await loginUser(email.trim(), password);

      if (res && res.success && res.data) {
        const token = res.data.token;
        const apiUser = res.data.user;

        sessionStorage.setItem("inventaris_token", token);
        localStorage.setItem("inventaris_token", token);

        const userAccount: UserAccount = {
          id: apiUser.id_user || apiUser.id || "USR-001",
          nama: apiUser.nama,
          email: apiUser.email,
          role: apiUser.role,
          modulAkses: apiUser.modul_akses || null,
          passwordHash: "",
        };

        sessionStorage.setItem("inventaris_current_user", JSON.stringify(userAccount));
        setIsLoading(false);
        onLoginSuccess(userAccount);
        return;
      }
    } catch (err: unknown) {
      console.warn("API Login failed, trying local fallback", err);
      const apiErrorMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;

      // Fallback to local accounts check if offline or mock
      const matchedUser = accounts.find(
        (acc) =>
          acc.email.toLowerCase() === email.trim().toLowerCase() &&
          acc.passwordHash === password
      );

      if (matchedUser) {
        setIsLoading(false);
        onLoginSuccess(matchedUser);
        return;
      }

      setIsLoading(false);
      setErrorMessage(
        apiErrorMsg || "Email atau kata sandi yang Anda masukkan salah. Silakan periksa kembali."
      );
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#eef2f7] p-4 sm:p-6 font-sans">
      <div className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px]">

        {/* ── LEFT BRANDING PANEL ── */}
        <div className="lg:col-span-5 bg-blue-600 p-8 sm:p-10 text-white flex flex-col justify-between">

          {/* TOP: Logo + Brand */}
          <div>
            <div className="w-14 h-18 mb-6">
              <div className="w-14 h-[72px] bg-white/15 rounded-xl border border-white/25 p-1.5 flex items-center justify-center">
                <img
                  src="/logo.png"
                  alt="Logo InvenFlow"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
              InvenFlow
            </h1>

            <p className="text-sm text-blue-100 leading-relaxed max-w-[240px]">
              Sistem Tata Kelola Inventaris, Armada &amp; Alur Pengadaan Aset Terpadu Berbasis Enterprise.
            </p>
          </div>

          {/* BOTTOM: Version info */}
          <div className="text-[11px] text-blue-200 mt-8">
            v2.4.0-Enterprise
          </div>
        </div>

        {/* ── RIGHT LOGIN FORM PANEL ── */}
        <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center bg-white">
          <div className="max-w-md w-full mx-auto space-y-6">

            {/* HEADER */}
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Selamat Datang
              </h2>
              <p className="text-sm text-slate-500 font-medium mt-1">
                Silakan masuk dengan akun Anda untuk mengelola inventaris.
              </p>
            </div>

            {/* ERROR ALERT */}
            {errorMessage && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div className="leading-snug">{errorMessage}</div>
              </div>
            )}

            {/* FORM */}
            <form onSubmit={handleLogin} className="space-y-4 text-xs sm:text-sm">

              {/* EMAIL */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Alamat Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="nama@inventaris.com"
                    className={`w-full pl-10 pr-4 py-2.5 bg-slate-50 border rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none transition-colors ${
                      errorMessage
                        ? "border-rose-300 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                        : "border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    }`}
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="••••••••"
                    className={`w-full pl-10 pr-10 py-2.5 bg-slate-50 border rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none transition-colors ${
                      errorMessage
                        ? "border-rose-300 focus:border-rose-500 focus:ring-1 focus:ring-rose-500"
                        : "border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    }`}
                  />
                  <button
                    type="button"
                    id="toggle-password"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* REMEMBER ME */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="remember"
                  className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-blue-500 cursor-pointer"
                  defaultChecked
                />
                <label
                  htmlFor="remember"
                  className="text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Ingat sesi masuk saya di perangkat ini
                </label>
              </div>

              {/* SUBMIT */}
              <button
                id="login-submit"
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Masuk ke Sistem</span>
                )}
              </button>
            </form>

          </div>
        </div>

      </div>
    </div>
  );
}

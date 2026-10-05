"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { ChevronDown, User, Check, X, Search } from "lucide-react";
import { PegawaiItem } from "@/services/api";

interface TablePemegangComboboxProps {
  value: string; // Displayed name or "-"
  kodePegawai?: string;
  pegawaiList: PegawaiItem[];
  onChange: (selectedPegawai: PegawaiItem | null) => void;
  placeholder?: string;
  disabled?: boolean;
}

export default function TablePemegangCombobox({
  value,
  kodePegawai,
  pegawaiList,
  onChange,
  placeholder = "Pilih pemegang...",
  disabled = false,
}: TablePemegangComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter employees based on search query (Nama Pegawai atau NIP)
  const filteredPegawai = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pegawaiList;
    const terms = q.split(/\s+/).filter(Boolean);
    return pegawaiList.filter((p) => {
      const nama = (p.nama_pegawai || "").toLowerCase();
      const nip = (p.nip || "").toLowerCase();
      return terms.every((term) => nama.includes(term) || nip.includes(term));
    });
  }, [pegawaiList, search]);

  const hasValue = value && value !== "-" && value.trim() !== "";

  const handleSelect = (p: PegawaiItem | null) => {
    onChange(p);
    setIsOpen(false);
    setSearch("");
  };

  return (
    <div ref={containerRef} className="relative inline-block text-left w-full min-w-[180px] max-w-[240px]">
      <div className="relative flex items-center">
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            if (!disabled) {
              setIsOpen((prev) => !prev);
              setSearch("");
            }
          }}
          className={`w-full px-2.5 py-1.5 pr-7 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 font-semibold text-xs text-left transition-all shadow-2xs cursor-pointer flex items-center gap-1.5 ${
            hasValue ? "text-slate-900 font-bold" : "text-slate-400 font-normal"
          } ${isOpen ? "ring-2 ring-blue-500/20 border-blue-500" : ""}`}
        >
          <User className={`w-3.5 h-3.5 shrink-0 ${hasValue ? "text-blue-600" : "text-slate-400"}`} />
          <span className="truncate flex-1">{hasValue ? value : placeholder}</span>
        </button>

        {hasValue && !disabled ? (
          <button
            type="button"
            title="Hapus pemegang"
            onClick={(e) => {
              e.stopPropagation();
              handleSelect(null);
            }}
            className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-300 hover:text-red-500 p-0.5 rounded transition-colors cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        ) : null}

        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          onClick={() => {
            if (!disabled) {
              setIsOpen((prev) => !prev);
              setSearch("");
            }
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
        >
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? "rotate-180 text-blue-600" : ""}`}
          />
        </button>
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-50 min-w-[220px] max-w-[280px] p-2 animate-in fade-in zoom-in-95 duration-100">
          {/* Search box inside dropdown */}
          <div className="relative mb-2">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pegawai / NIP..."
              className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="max-h-48 overflow-y-auto space-y-1">
            {/* Option to clear / unassign */}
            <button
              type="button"
              onClick={() => handleSelect(null)}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between cursor-pointer ${
                !hasValue ? "bg-slate-100 font-bold text-slate-700" : "text-slate-500 hover:bg-slate-50"
              }`}
            >
              <span className="italic text-slate-500">- Tidak Ada Pemegang -</span>
              {!hasValue && <Check className="w-3.5 h-3.5 text-slate-600" />}
            </button>

            <div className="border-t border-slate-100 my-1" />

            {filteredPegawai.length === 0 ? (
              <div className="px-2.5 py-3 text-xs text-slate-400 text-center italic">
                {pegawaiList.length === 0 ? "Belum ada data pegawai" : "Pegawai tidak ditemukan"}
              </div>
            ) : (
              filteredPegawai.map((p) => {
                const isSelected =
                  (kodePegawai && kodePegawai === p.kode_pegawai) ||
                  (value && value.toLowerCase() === p.nama_pegawai.toLowerCase());

                return (
                  <button
                    key={p.kode_pegawai}
                    type="button"
                    onClick={() => handleSelect(p)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex flex-col gap-0.5 cursor-pointer ${
                      isSelected
                        ? "bg-blue-50 text-blue-900 font-bold border border-blue-200/60"
                        : "text-slate-700 hover:bg-slate-50 hover:text-blue-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate font-semibold">{p.nama_pegawai}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                    </div>
                    {(p.jabatan || p.nip) && (
                      <div className="text-[10px] text-slate-400 font-normal truncate">
                        {p.jabatan || "-"} {p.nip ? `• NIP: ${p.nip}` : ""}
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

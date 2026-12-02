"use client";

/**
 * Komponen dropdown bersama. Semua dropdown di aplikasi memakai komponen ini
 * agar tampilan & perilakunya seragam.
 *
 * - FilterSelect  : filter di toolbar tabel (selalu punya pilihan "Semua ...")
 * - FormSelect    : isian pilihan di form (opsional: pencarian, nilai ketik sendiri,
 *                   tombol kosongkan), juga dipakai untuk "Tampilkan 10/25/50"
 * - ComboboxInput : kotak ketik bebas dengan daftar saran (mis. kode persediaan)
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

export interface SelectOption<T extends string = string> {
  label: string;
  value: T;
  /** Keterangan tambahan kecil di samping label */
  sublabel?: string;
}

/* ------------------------------------------------------------------ gaya */

/** Kelas standar untuk input teks/angka di form, sejajar dengan FormSelect. */
export const INPUT_CLASS =
  "w-full h-9 px-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs disabled:bg-slate-50";

// Panel memakai posisi "fixed" (dihitung dari posisi tombol) agar tidak terpotong
// oleh wadah ber-overflow seperti modal, dan selalu tampil di atas modal (z-50).
const PANEL =
  "fixed z-[70] bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 animate-in fade-in zoom-in-95 duration-100";
const OPTION =
  "w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer";
const OPTION_IDLE = "font-medium text-slate-700 hover:bg-slate-50 hover:text-blue-600";
const OPTION_ACTIVE = "bg-blue-50 text-blue-700 font-semibold";
const EMPTY = "px-2.5 py-2 text-xs text-slate-400 text-center";

function triggerClass(error: boolean, size: "sm" | "md") {
  const height = size === "sm" ? "h-8" : "h-9";
  const border = error
    ? "border-rose-400 focus:ring-rose-400/20 focus:border-rose-500"
    : "border-slate-200 hover:border-slate-300 focus:ring-blue-500/20 focus:border-blue-500";
  return `w-full ${height} pl-3 pr-8 bg-white border ${border} rounded-xl text-xs font-medium text-left focus:outline-none focus:ring-2 transition-all shadow-2xs cursor-pointer relative flex items-center disabled:bg-slate-50 disabled:cursor-not-allowed`;
}

function useClickOutside(onOutside: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onOutside);

  useEffect(() => {
    callback.current = onOutside;
  });

  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) callback.current();
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  return ref;
}

const PANEL_SPACE = 280;

/**
 * Hitung posisi panel dropdown relatif ke layar. Membuka ke bawah, atau ke atas
 * bila ruang di bawah tidak cukup (atau bila diminta). Ikut bergeser saat scroll.
 */
function usePanelPosition(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  prefer: "top" | "bottom" = "bottom",
  minWidth = 0
) {
  const [style, setStyle] = useState<React.CSSProperties>({});

  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const el = anchorRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const below = window.innerHeight - r.bottom;
      const above = r.top;
      const up = prefer === "top" ? above > below || above > PANEL_SPACE : below < PANEL_SPACE && above > below;
      const width = Math.max(r.width, minWidth);
      const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
      setStyle(up ? { left, width, bottom: window.innerHeight - r.top + 4 } : { left, width, top: r.bottom + 4 });
    };
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [open, prefer, minWidth, anchorRef]);

  return style;
}

const same = (a?: string, b?: string) => (a ?? "").toLowerCase() === (b ?? "").toLowerCase();

function OptionRow({
  option,
  selected,
  onSelect,
}: {
  option: SelectOption;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={onSelect}
      className={`${OPTION} ${selected ? OPTION_ACTIVE : OPTION_IDLE}`}
    >
      <span className="truncate">
        {option.label}
        {option.sublabel && (
          <span className="text-[10px] text-slate-400 ml-1.5 font-normal">{option.sublabel}</span>
        )}
      </span>
      {selected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
    </button>
  );
}

function SearchBox({
  value,
  onChange,
  placeholder,
  onEnter,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  onEnter?: () => void;
}) {
  return (
    <div className="relative mb-1.5">
      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="text"
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && onEnter) {
            e.preventDefault(); // jangan kirim form
            onEnter();
          }
        }}
        placeholder={placeholder}
        className="w-full h-8 pl-7 pr-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
      />
    </div>
  );
}

/* ---------------------------------------------------------- FilterSelect */

/** Filter toolbar. Nilai "semua" (atau kosong) berarti tanpa filter. */
export function FilterSelect({
  value,
  onChange,
  options,
  defaultLabel,
  searchable = false,
  searchPlaceholder = "Cari...",
}: {
  value: string;
  onChange: (val: string) => void;
  options: SelectOption[];
  defaultLabel: string;
  searchable?: boolean;
  searchPlaceholder?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useClickOutside(() => setIsOpen(false));
  const panelStyle = usePanelPosition(isOpen, ref, "bottom", searchable ? 260 : 190);

  const isAll = !value || value === "semua";
  const selected = options.find((o) => same(o.value, value));
  const filtered = options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()));

  const pick = (val: string) => {
    onChange(val);
    setIsOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen((prev) => !prev);
          setSearch("");
        }}
        className={`h-9 px-3.5 bg-white border rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer transition-all shadow-2xs flex items-center gap-2 max-w-[220px] ${
          isAll ? "border-slate-200 hover:border-slate-300 text-slate-700" : "border-blue-200 bg-blue-50/40 text-blue-700"
        }`}
      >
        <span className="truncate">{selected ? selected.label : defaultLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div role="listbox" className={PANEL} style={panelStyle}>
          {searchable && <SearchBox value={search} onChange={setSearch} placeholder={searchPlaceholder} />}
          <div className="max-h-56 overflow-y-auto space-y-0.5">
            <OptionRow option={{ label: defaultLabel, value: "semua" }} selected={isAll} onSelect={() => pick("semua")} />
            <div className="my-1 border-t border-slate-100" />
            {filtered.length === 0 ? (
              <div className={EMPTY}>Tidak ditemukan</div>
            ) : (
              filtered.map((opt) => (
                <OptionRow key={opt.value} option={opt} selected={same(opt.value, value)} onSelect={() => pick(opt.value)} />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ FormSelect */

/** Isian pilihan di form. */
export function FormSelect<T extends string = string>({
  value,
  onChange,
  options,
  placeholder = "Pilih...",
  searchable = false,
  searchPlaceholder = "Cari...",
  allowCustom = false,
  customLabel = (text: string) => `Gunakan "${text}"`,
  clearValue,
  error = false,
  disabled = false,
  size = "md",
  placement = "bottom",
  id,
  className = "",
}: {
  value: T | string;
  onChange: (val: T) => void;
  options: SelectOption<T>[];
  placeholder?: string;
  /** Tampilkan kotak pencarian di daftar */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Izinkan memakai teks yang diketik di pencarian sebagai nilai baru */
  allowCustom?: boolean;
  /** Teks pilihan untuk nilai baru, mis. (t) => `Gunakan ruangan baru "${t}"` */
  customLabel?: (text: string) => string;
  /** Jika diisi, muncul pilihan "Kosongkan pilihan" yang mengisi nilai ini */
  clearValue?: string;
  error?: boolean;
  disabled?: boolean;
  size?: "sm" | "md";
  /** Arah daftar terbuka (pakai "top" untuk dropdown di bagian bawah halaman) */
  placement?: "top" | "bottom";
  id?: string;
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useClickOutside(() => {
    setIsOpen(false);
    setSearch("");
  });
  // Panel dengan kotak cari diberi lebar minimum agar teks pencarian & nilai baru terbaca
  const panelStyle = usePanelPosition(isOpen, ref, placement, searchable || allowCustom ? 260 : 0);

  const selected = options.find((o) => same(o.value, value) || same(o.label, value));
  const hasValue = value !== "" && value !== undefined && value !== null && value !== clearValue;
  const term = search.trim().toLowerCase();
  const filtered = term
    ? options.filter((o) => o.label.toLowerCase().includes(term) || (o.sublabel ?? "").toLowerCase().includes(term))
    : options;
  const canUseCustom = allowCustom && term && !options.some((o) => same(o.value, search.trim()) || same(o.label, search.trim()));

  const pick = (val: string) => {
    onChange(val as T);
    setIsOpen(false);
    setSearch("");
  };

  return (
    <div ref={ref} className={`relative ${className || "w-full"}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen((prev) => !prev);
          setSearch("");
        }}
        className={triggerClass(error, size)}
      >
        <span className={`block truncate ${hasValue ? "text-slate-800" : "text-slate-400"}`}>
          {selected ? selected.label : hasValue ? value : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div role="listbox" className={PANEL} style={panelStyle}>
          {(searchable || allowCustom) && (
            <SearchBox
              value={search}
              onChange={setSearch}
              placeholder={searchPlaceholder}
              onEnter={() => {
                if (canUseCustom) pick(search.trim());
                else if (filtered.length === 1) pick(filtered[0].value);
              }}
            />
          )}
          <div className="max-h-52 overflow-y-auto space-y-0.5">
            {clearValue !== undefined && hasValue && (
              <button
                type="button"
                onClick={() => pick(clearValue)}
                className={`${OPTION} font-medium text-rose-600 hover:bg-rose-50`}
              >
                <span>Kosongkan pilihan</span>
                <X className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
            {canUseCustom && (
              <button
                type="button"
                onClick={() => pick(search.trim())}
                className={`${OPTION} bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100`}
              >
                <span className="break-words text-left">+ {customLabel(search.trim())}</span>
                <span className="text-[10px] font-medium text-blue-500 shrink-0">Enter</span>
              </button>
            )}
            {filtered.length === 0 && !canUseCustom ? (
              <div className={EMPTY}>
                {allowCustom ? "Ketik nama untuk menambahkan pilihan baru" : "Tidak ada pilihan"}
              </div>
            ) : (
              filtered.map((opt) => (
                <OptionRow
                  key={opt.value}
                  option={opt}
                  selected={same(opt.value, value) || same(opt.label, value)}
                  onSelect={() => pick(opt.value)}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------- ComboboxInput */

/** Kotak ketik bebas dengan daftar saran (nilai boleh di luar daftar). */
export function ComboboxInput({
  value,
  onChange,
  options,
  placeholder = "Ketik atau pilih...",
  error = false,
  id,
}: {
  value: string;
  onChange: (val: string) => void;
  options: (SelectOption | string)[];
  placeholder?: string;
  error?: boolean;
  id?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const ref = useClickOutside(() => setIsOpen(false));
  const panelStyle = usePanelPosition(isOpen, ref);

  const normalized: SelectOption[] = useMemo(
    () => options.map((o) => (typeof o === "string" ? { label: o, value: o } : o)),
    [options]
  );
  const query = (value || "").toLowerCase().trim();
  const filtered = query
    ? normalized.filter(
        (o) =>
          o.value.toLowerCase().includes(query) ||
          o.label.toLowerCase().includes(query) ||
          (o.sublabel ?? "").toLowerCase().includes(query)
      )
    : normalized;
  const exact = normalized.some((o) => same(o.value, query) || same(o.label, query));

  return (
    <div ref={ref} className="relative w-full">
      <input
        id={id}
        ref={inputRef}
        type="text"
        value={value}
        onFocus={() => setIsOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" || e.key === "Enter") setIsOpen(false);
        }}
        placeholder={placeholder}
        className={`${triggerClass(error, "md").replace("pr-8", "pr-14").replace("cursor-pointer", "cursor-text")} placeholder-slate-400 text-slate-800`}
      />
      <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
        {value && (
          <button
            type="button"
            tabIndex={-1}
            title="Kosongkan"
            onClick={() => {
              onChange("");
              inputRef.current?.focus();
            }}
            className="p-1 text-slate-400 hover:text-rose-500 rounded-md transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          tabIndex={-1}
          title="Buka pilihan"
          onClick={() => {
            setIsOpen((prev) => !prev);
            inputRef.current?.focus();
          }}
          className="p-1 text-slate-400 hover:text-slate-600 rounded-md transition cursor-pointer"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
        </button>
      </div>

      {isOpen && (
        <div role="listbox" className={PANEL} style={panelStyle}>
          <div className="max-h-52 overflow-y-auto space-y-0.5">
            {query && !exact && (
              <button type="button" onClick={() => setIsOpen(false)} className={`${OPTION} bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100`}>
                <span className="truncate">Gunakan &quot;{value}&quot;</span>
                <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              </button>
            )}
            {filtered.length === 0 && (!query || exact) ? (
              <div className={EMPTY}>Tidak ada pilihan yang cocok</div>
            ) : (
              filtered.map((opt) => {
                const isSelected = same(opt.value, query) || same(opt.label, query);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={`${OPTION} ${isSelected ? OPTION_ACTIVE : OPTION_IDLE}`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {opt.sublabel && (
                        <span className="font-semibold text-[11px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200 shrink-0">
                          {opt.value}
                        </span>
                      )}
                      <span className="truncate">{opt.sublabel || opt.label}</span>
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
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

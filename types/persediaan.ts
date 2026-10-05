export interface PersediaanItem {
  id: number;
  tahun: number;
  tanggal?: string | null;
  periode?: string | null;
  kode_barang: string;
  nama_barang: string;
  satuan: string;
  saldo_awal_qty: number;
  saldo_awal_rp: number;
  tambah_qty: number;
  tambah_rp: number;
  kurang_qty: number;
  kurang_rp: number;
  saldo_akhir_qty: number;
  saldo_akhir_rp: number;
  keterangan?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PersediaanSummary {
  total_saldo_awal_qty: number;
  total_saldo_awal_rp: number;
  total_tambah_qty: number;
  total_tambah_rp: number;
  total_kurang_qty: number;
  total_kurang_rp: number;
  total_saldo_akhir_qty: number;
  total_saldo_akhir_rp: number;
}

export interface PersediaanResponse {
  success: boolean;
  data: PersediaanItem[];
  summary: PersediaanSummary;
  total: number;
}

export interface PeriodeOption {
  tahun: number;
  periode: string;
}

export interface PersediaanFormData {
  id?: number;
  tahun?: number;
  tanggal?: string;
  periode?: string;
  kode_barang: string;
  nama_barang: string;
  satuan: string;
  saldo_awal_qty: number | string;
  saldo_awal_rp: number | string;
  tambah_qty: number | string;
  tambah_rp: number | string;
  kurang_qty: number | string;
  kurang_rp: number | string;
  saldo_akhir_qty?: number | string;
  saldo_akhir_rp?: number | string;
  keterangan?: string;
}

// Backward compatibility aliases
export type MutasiItem = PersediaanItem;
export type MutasiSummary = PersediaanSummary;
export type MutasiResponse = PersediaanResponse;
export type MutasiFormData = PersediaanFormData;

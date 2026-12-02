/**
 * Bentuk data mentah (snake_case) yang dikirim backend Laravel.
 * Komponen memetakan tipe ini ke tipe tampilan (camelCase) masing-masing.
 *
 * Beberapa field lama/alternatif (mis. `harga`, `merk`, `pemakai`) tetap
 * dicantumkan karena masih dipakai sebagai fallback di pemetaan.
 */
import type { PegawaiItem } from "@/services/api";

type Nullable<T> = T | null | undefined;
type NumberLike = Nullable<number | string>;

/** Field yang sama di aset barang & kendaraan. */
interface ApiAsetBase {
  merk_type?: Nullable<string>;
  merk?: Nullable<string>;
  kode_pegawai?: Nullable<string>;
  pemegang?: Nullable<string>;
  pemakai?: Nullable<string>;
  pegawai?: Nullable<PegawaiItem>;
  tahun?: NumberLike;
  bahan?: Nullable<string>;
  ukuran?: Nullable<string>;
  asal?: Nullable<string>;
  asal_usul?: Nullable<string>;
  kondisi?: Nullable<string>;
  jumlah?: NumberLike;
  nilai?: NumberLike;
  harga?: NumberLike;
  ket?: Nullable<string>;
  created_at?: Nullable<string>;
}

export interface ApiAsetBarang extends ApiAsetBase {
  kode_barang: string;
  nama_barang: string;
  nomor_register?: Nullable<string>;
  ruangan?: Nullable<string>;
  nama_ruangan?: Nullable<string>;
  id_ruangan?: Nullable<string>;
}

export interface ApiAsetKendaraan extends ApiAsetBase {
  kode_aset_kendaraan: string;
  nama_kendaraan: string;
  register?: Nullable<string>;
  no_polisi?: Nullable<string>;
  no_mesin?: Nullable<string>;
  no_bpkb?: Nullable<string>;
  pabrik?: Nullable<string>;
  no_rangka?: Nullable<string>;
}

export interface ApiAsetTidakTerpakai {
  id_pengalihan?: Nullable<string>;
  id?: Nullable<string | number>;
  jenis_aset?: Nullable<"Barang" | "Kendaraan">;
  kode_aset?: Nullable<string>;
  kode_barang?: Nullable<string>;
  kode_aset_kendaraan?: Nullable<string>;
  nama_aset?: Nullable<string>;
  nama_barang?: Nullable<string>;
  nama_kendaraan?: Nullable<string>;
  nomor_register?: Nullable<string>;
  register?: Nullable<string>;
  merk_type?: Nullable<string>;
  merk?: Nullable<string>;
  ruangan_or_no_polisi?: Nullable<string>;
  ruangan?: Nullable<string>;
  no_polisi?: Nullable<string>;
  pemegang?: Nullable<string>;
  pemakai?: Nullable<string>;
  tahun?: NumberLike;
  no_mesin?: Nullable<string>;
  no_bpkb?: Nullable<string>;
  pabrik?: Nullable<string>;
  no_rangka?: Nullable<string>;
  bahan?: Nullable<string>;
  ukuran?: Nullable<string>;
  asal?: Nullable<string>;
  asal_usul?: Nullable<string>;
  kondisi?: Nullable<string>;
  jumlah?: NumberLike;
  alasan_penarikan?: Nullable<string>;
  tanggal_penarikan?: Nullable<string>;
  status?: Nullable<string>;
  nilai_aset?: NumberLike;
  nilai?: NumberLike;
  harga?: NumberLike;
  ket?: Nullable<string>;
  created_at?: Nullable<string>;
}

export interface ApiRencana {
  id_rencana: string;
  nama_barang?: Nullable<string>;
  nama_kendaraan?: Nullable<string>;
  estimasi_harga?: NumberLike;
  jumlah?: NumberLike;
  prioritas?: Nullable<string>;
  status?: Nullable<string>;
  kategori?: Nullable<string>;
  ruangan_alokasi?: Nullable<string>;
  merk_type?: Nullable<string>;
  pabrik?: Nullable<string>;
  kegunaan_dinas?: Nullable<string>;
}

/** Ambil pesan error dari response axios tanpa `any`. */
export type ApiError = {
  response?: { status?: number; data?: { message?: string; errors?: Record<string, string[]> } };
  message?: string;
};

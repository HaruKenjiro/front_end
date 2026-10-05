import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Interceptor to inject Bearer Token automatically
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token =
      sessionStorage.getItem('inventaris_token') ||
      localStorage.getItem('inventaris_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export default api;

// ============================================
// 1. MODUL AUTENTIKASI (/auth)
// ============================================
export const loginUser = async (email: string, password: string) => {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
};

export const fetchCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

export const logoutUser = async () => {
  try {
    const response = await api.post('/auth/logout');
    return response.data;
  } catch {
    return { success: true };
  }
};

// ============================================
// 2. MODUL KELOLA AKUN (/users)
// ============================================
export const fetchUsers = async (search = '', role = '') => {
  const response = await api.get('/users', {
    params: { search, role },
  });
  return response.data;
};

export const createUser = async (data: {
  nama: string;
  email: string;
  password: string;
  role: 'Super Admin' | 'Admin' | 'Petugas';
  modul_akses?: string[] | null;
}) => {
  const response = await api.post('/users', data);
  return response.data;
};

export const updateUser = async (
  id: string,
  data: {
    nama?: string;
    email?: string;
    password?: string;
    role?: 'Super Admin' | 'Admin' | 'Petugas';
    modul_akses?: string[] | null;
  }
) => {
  const response = await api.put(`/users/${id}`, data);
  return response.data;
};

export const deleteUser = async (id: string) => {
  const response = await api.delete(`/users/${id}`);
  return response.data;
};

// ============================================
// 3. MODUL RUANGAN (/ruangan)
// ============================================
export const fetchRuangan = async () => {
  const response = await api.get('/ruangan');
  return response.data;
};

export const createRuangan = async (data: {
  nama_ruangan: string;
  gedung?: string;
  lantai?: string;
  penanggung_jawab?: string;
  ket?: string;
}) => {
  const response = await api.post('/ruangan', data);
  return response.data;
};

export const updateRuangan = async (id: string, data: Partial<{
  nama_ruangan: string;
  gedung: string;
  lantai: string;
  penanggung_jawab: string;
  ket: string;
}>) => {
  const response = await api.put(`/ruangan/${id}`, data);
  return response.data;
};

export const deleteRuangan = async (id: string) => {
  const response = await api.delete(`/ruangan/${id}`);
  return response.data;
};

// ============================================
// 4. MODUL ASET BARANG (/aset-barang)
// ============================================
export const fetchAsetBarang = async (params: {
  search?: string;
  kondisi?: string;
  tahun?: number | string;
  page?: number;
  per_page?: number;
} = {}) => {
  const response = await api.get('/aset-barang', { params });
  return response.data;
};

export const createAsetBarang = async (data: Record<string, unknown>) => {
  const response = await api.post('/aset-barang', data);
  return response.data;
};

export const updateAsetBarang = async (kode: string, data: Record<string, unknown>) => {
  const response = await api.put(`/aset-barang/${kode}`, data);
  return response.data;
};

export const deleteAsetBarang = async (kode: string) => {
  const response = await api.delete(`/aset-barang/${kode}`);
  return response.data;
};

export const getExportAsetBarangUrl = (params: { search?: string; kondisi?: string; tahun?: number | string } = {}) => {
  const query = new URLSearchParams();
  if (params.search) query.append('search', params.search);
  if (params.kondisi && params.kondisi !== 'semua') query.append('kondisi', params.kondisi);
  if (params.tahun) query.append('tahun', String(params.tahun));
  return `${API_BASE_URL}/aset-barang/export/csv?${query.toString()}`;
};

// ============================================
// 5. MODUL ASET KENDARAAN (/aset-kendaraan)
// ============================================
export const fetchAsetKendaraan = async (params: {
  search?: string;
  kondisi?: string;
  tahun?: number | string;
  page?: number;
  per_page?: number;
} = {}) => {
  const response = await api.get('/aset-kendaraan', { params });
  return response.data;
};

export const createAsetKendaraan = async (data: Record<string, unknown>) => {
  const response = await api.post('/aset-kendaraan', data);
  return response.data;
};

export const updateAsetKendaraan = async (kode: string, data: Record<string, unknown>) => {
  const response = await api.put(`/aset-kendaraan/${kode}`, data);
  return response.data;
};

export const deleteAsetKendaraan = async (kode: string) => {
  const response = await api.delete(`/aset-kendaraan/${kode}`);
  return response.data;
};

export const getExportAsetKendaraanUrl = (params: { search?: string; kondisi?: string; tahun?: number | string } = {}) => {
  const query = new URLSearchParams();
  if (params.search) query.append('search', params.search);
  if (params.kondisi && params.kondisi !== 'semua') query.append('kondisi', params.kondisi);
  if (params.tahun) query.append('tahun', String(params.tahun));
  return `${API_BASE_URL}/aset-kendaraan/export/csv?${query.toString()}`;
};

// ============================================
// 6. MODUL PERENCANAAN PEMBELIAN (/perencanaan)
// ============================================
export const fetchPerencanaan = async (params: {
  search?: string;
  jenis?: string;
  status?: string;
  prioritas?: string;
} = {}) => {
  const response = await api.get('/perencanaan', { params });
  return response.data;
};

export const createPerencanaan = async (data: Record<string, unknown>) => {
  const response = await api.post('/perencanaan', data);
  return response.data;
};

export const updatePerencanaan = async (id: string, data: Record<string, unknown>) => {
  const response = await api.put(`/perencanaan/${id}`, data);
  return response.data;
};

export const deletePerencanaan = async (id: string) => {
  const response = await api.delete(`/perencanaan/${id}`);
  return response.data;
};

export const validasiPerencanaan = async (id: string, status = 'Disetujui') => {
  const response = await api.patch(`/perencanaan/${id}/validasi`, { status });
  return response.data;
};

export const importPerencanaanBarang = async (id: string, data: Record<string, unknown>) => {
  const response = await api.post(`/perencanaan/${id}/import-barang`, data);
  return response.data;
};

export const importPerencanaanKendaraan = async (id: string, data: Record<string, unknown>) => {
  const response = await api.post(`/perencanaan/${id}/import-kendaraan`, data);
  return response.data;
};

// ============================================
// 7. MODUL ASET TIDAK TERPAKAI (/aset-tidak-terpakai)
// ============================================
export const fetchAsetTidakTerpakai = async (params: {
  search?: string;
  jenis?: string;
  alasan?: string;
} = {}) => {
  const response = await api.get('/aset-tidak-terpakai', { params });
  return response.data;
};

export const createAsetTidakTerpakai = async (data: Record<string, unknown>) => {
  const response = await api.post('/aset-tidak-terpakai', data);
  return response.data;
};

export const deleteAsetTidakTerpakai = async (id: string) => {
  const response = await api.delete(`/aset-tidak-terpakai/${id}`);
  return response.data;
};

export const getExportAsetTidakTerpakaiUrl = () => {
  return `${API_BASE_URL}/aset-tidak-terpakai/export/csv`;
};

// ============================================
// 8. MODUL IMPORT KIB (B) AUTO-SPLIT (/import-kib)
// ============================================
export const importKibData = async (payload: {
  barang: Record<string, unknown>[];
  kendaraan: Record<string, unknown>[];
}) => {
  const response = await api.post('/import-kib', payload);
  return response.data;
};

export const resetAllInventaris = async () => {
  const response = await api.delete('/reset-inventaris');
  return response.data;
};

// ============================================
// 8.5. MODUL DATA PEGAWAI / PEMAKAI ASET (/pegawai)
// ============================================
export interface PegawaiItem {
  kode_pegawai: string;
  nama_pegawai: string;
  nip?: string;
  nik?: string;
  jabatan?: string;
  ruangan?: string;
  pangkat?: string;
  no_hp?: string;
  ket?: string;
  created_at?: string;
}

export const fetchPegawai = async (params: {
  search?: string;
  ruangan?: string;
  jabatan?: string;
  per_page?: number | string;
  page?: number;
} = {}) => {
  const response = await api.get('/pegawai', { params });
  return response.data;
};

export const createPegawai = async (data: Partial<PegawaiItem>) => {
  const response = await api.post('/pegawai', data);
  return response.data;
};

export const updatePegawai = async (kode: string, data: Partial<PegawaiItem>) => {
  const response = await api.put(`/pegawai/${kode}`, data);
  return response.data;
};

export const deletePegawai = async (kode: string) => {
  const response = await api.delete(`/pegawai/${kode}`);
  return response.data;
};

// ============================================
// 9. MODUL SURAT BAST (REST API Database Store)
// Data disimpan permanen di database MySQL melalui Backend Laravel /api/bast.
// Disertai auto-migrasi data lama dari localStorage agar data tidak hilang.
// ============================================

const BAST_STORAGE_KEY = 'inventaris_bast_list';

export interface BastDetailItem {
  id: string;
  jenis_aset: 'Barang' | 'Kendaraan';
  kode_aset: string;
  nama_aset: string;
  nomor_register?: string;
  merk_type?: string;
  tahun?: string | number;
  kondisi_saat_serah: string;
  kelengkapan?: string;
  catatan?: string;
  nibar?: string;
  lokasi_alamat?: string;
  // kendaraan extras
  no_polisi?: string;
  no_mesin?: string;
  no_rangka?: string;
  no_bpkb?: string;
  pabrik?: string;
}

export interface SuratBast {
  id_bast: string;
  nomor_surat: string;
  tanggal_bast: string;
  jenis_penggunaan: 'Penggunaan Tetap' | 'Peminjaman Sementara';
  tempat_serah_terima: string;
  // Pihak I (Penyerah)
  pihak1_nama: string;
  pihak1_nip: string;
  pihak1_jabatan: string;
  pihak1_unit: string;
  pihak1_pangkat: string;
  pihak1_alamat?: string;
  // Pihak II (Penerima)
  pihak2_nama: string;
  pihak2_nip: string;
  pihak2_jabatan: string;
  pihak2_ruangan: string;
  pihak2_pangkat: string;
  pihak2_alamat?: string;
  pihak2_kode_pegawai?: string;
  // Mengetahui (opsional)
  pakai_mengetahui: boolean;
  mengetahui_nama: string;
  mengetahui_nip: string;
  mengetahui_jabatan: string;
  // Konten
  catatan_klausul: string;
  tanggal_kembali_rencana?: string;
  // Items
  items: BastDetailItem[];
  // Status & Meta
  status: 'Draft' | 'Diserahkan' | 'Dikembalikan' | 'Dibatalkan';
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

/**
 * Migrasi otomatis data lama dari localStorage ke database MySQL
 */
const migrateLocalStorageToDatabase = async () => {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(BAST_STORAGE_KEY);
    if (!raw) return;
    const oldList: SuratBast[] = JSON.parse(raw);
    if (Array.isArray(oldList) && oldList.length > 0) {
      for (const bast of oldList) {
        try {
          await api.post('/bast', bast);
        } catch (e) {
          console.warn('Gagal migrasi BAST:', bast.nomor_surat, e);
        }
      }
      localStorage.removeItem(BAST_STORAGE_KEY);
    }
  } catch (e) {
    console.error('Gagal membaca localStorage BAST untuk migrasi:', e);
  }
};

export const fetchBastList = async (params: {
  search?: string;
  status?: string;
} = {}): Promise<SuratBast[]> => {
  try {
    // Jalankan migrasi satu kali jika ada data lokal tersisa
    await migrateLocalStorageToDatabase();

    const response = await api.get('/bast', { params });
    if (response.data && response.data.data) {
      return response.data.data;
    }
    return [];
  } catch (error) {
    console.error('Error fetching BAST from API:', error);
    // Fallback baca dari localStorage jika offline
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem(BAST_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    }
    return [];
  }
};

export const getBastById = async (id: string): Promise<SuratBast | null> => {
  try {
    const response = await api.get(`/bast/${id}`);
    if (response.data && response.data.data) {
      return response.data.data;
    }
    return null;
  } catch (error) {
    console.error('Error getBastById:', error);
    return null;
  }
};

export const createBast = async (data: Omit<SuratBast, 'id_bast' | 'created_at' | 'updated_at'>): Promise<SuratBast> => {
  const response = await api.post('/bast', data);
  if (response.data && response.data.data) {
    return response.data.data;
  }
  throw new Error(response.data?.message || 'Gagal menyimpan BAST ke database');
};

export const updateBast = async (id: string, data: Partial<SuratBast>): Promise<SuratBast | null> => {
  const response = await api.put(`/bast/${id}`, data);
  if (response.data && response.data.data) {
    return response.data.data;
  }
  return null;
};

export const deleteBast = async (id: string): Promise<boolean> => {
  const response = await api.delete(`/bast/${id}`);
  return response.data?.success ?? true;
};

export const fetchGeneratedNomorBast = async (): Promise<string> => {
  try {
    const response = await api.get('/bast/generate-nomor');
    if (response.data && response.data.nomor_surat) {
      return response.data.nomor_surat;
    }
  } catch (e) {
    console.warn('Gagal generate nomor dari backend, menggunakan nomor standar');
  }
  return generateNomorBast();
};

export const generateNomorBast = (jenis: 'Barang' | 'Kendaraan' = 'Barang'): string => {
  const now = new Date();
  const tahun = now.getFullYear();
  const randNum = Math.floor(Math.random() * 900) + 100;
  // Format standar naskah dinas Disnakertrans Kalsel: 000.2.3.2/[urutan]/Disnakertrans/[tahun]
  return `000.2.3.2/${randNum}/Disnakertrans/${tahun}`;
};



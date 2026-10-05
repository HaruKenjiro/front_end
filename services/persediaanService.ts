import api from './api';
import { PersediaanItem, PersediaanResponse, PeriodeOption, PersediaanFormData } from '@/types/persediaan';

export const persediaanService = {
  // 1. Ambil data dengan filter (tahun, tanggal, periode, search)
  async getPersediaan(params?: {
    tahun?: number | string;
    tanggal?: string;
    periode?: string;
    search?: string;
  }): Promise<PersediaanResponse> {
    const response = await api.get<PersediaanResponse>('/persediaan', {
      params: {
        ...(params?.tahun ? { tahun: params.tahun } : {}),
        ...(params?.tanggal ? { tanggal: params.tanggal } : {}),
        ...(params?.periode && params.periode !== 'semua' ? { periode: params.periode } : {}),
        ...(params?.search ? { search: params.search } : {}),
      },
    });
    return response.data;
  },

  // Alias backward compatibility
  async getMutasi(params?: {
    tahun?: number | string;
    tanggal?: string;
    periode?: string;
    search?: string;
  }): Promise<PersediaanResponse> {
    return this.getPersediaan(params);
  },

  // 2. Ambil daftar dropdown periode yang tersedia di database
  async getPeriodeList(): Promise<{ success: boolean; data: PeriodeOption[] }> {
    const response = await api.get<{ success: boolean; data: PeriodeOption[] }>(
      '/persediaan/periode-list'
    );
    return response.data;
  },

  // 3. Ambil data persediaan spesifik berdasarkan ID
  async getPersediaanById(id: number): Promise<{ success: boolean; data: PersediaanItem }> {
    const response = await api.get<{ success: boolean; data: PersediaanItem }>(
      `/persediaan/${id}`
    );
    return response.data;
  },

  async getMutasiById(id: number): Promise<{ success: boolean; data: PersediaanItem }> {
    return this.getPersediaanById(id);
  },

  // 4. Tambah 1 data barang persediaan baru
  async createPersediaan(payload: Partial<PersediaanFormData>): Promise<{ success: boolean; message?: string; data: PersediaanItem }> {
    const response = await api.post<{ success: boolean; message?: string; data: PersediaanItem }>(
      '/persediaan',
      payload
    );
    return response.data;
  },

  async createMutasi(payload: Partial<PersediaanFormData>): Promise<{ success: boolean; message?: string; data: PersediaanItem }> {
    return this.createPersediaan(payload);
  },

  // 5. Tambah banyak data sekaligus (batch import dengan opsi anti-duplikat / upsert / replace)
  async createPersediaanBatch(
    items: Partial<PersediaanFormData>[],
    mode: 'upsert' | 'replace' | 'append' = 'upsert'
  ): Promise<{ success: boolean; message?: string; count?: number }> {
    const response = await api.post<{ success: boolean; message?: string; count?: number }>(
      '/persediaan/batch',
      { items, mode }
    );
    return response.data;
  },

  async createMutasiBatch(
    items: Partial<PersediaanFormData>[],
    mode: 'upsert' | 'replace' | 'append' = 'upsert'
  ): Promise<{ success: boolean; message?: string; count?: number }> {
    return this.createPersediaanBatch(items, mode);
  },

  // 6. Update data persediaan
  async updatePersediaan(id: number, payload: Partial<PersediaanFormData>): Promise<{ success: boolean; message?: string; data: PersediaanItem }> {
    const response = await api.put<{ success: boolean; message?: string; data: PersediaanItem }>(
      `/persediaan/${id}`,
      payload
    );
    return response.data;
  },

  async updateMutasi(id: number, payload: Partial<PersediaanFormData>): Promise<{ success: boolean; message?: string; data: PersediaanItem }> {
    return this.updatePersediaan(id, payload);
  },

  // 7. Hapus data persediaan
  async deletePersediaan(id: number): Promise<{ success: boolean; message?: string }> {
    const response = await api.delete<{ success: boolean; message?: string }>(
      `/persediaan/${id}`
    );
    return response.data;
  },

  async deleteMutasi(id: number): Promise<{ success: boolean; message?: string }> {
    return this.deletePersediaan(id);
  },
};

export const mutasiService = persediaanService;
export default persediaanService;

import type { DBState } from './entities';

/**
 * TODO: Salin nilai seed() verbatim dari `reference/dunia-photo-studio.html`
 * setelah berkas acuan tersebut tersedia di repositori.
 */
export function createSeed(): DBState {
  return {
    pelanggan: [],
    pesanan: [],
    detail_pesanan: [],
    pembayaran: [],
    layanan: [],
    karyawan: [],
    akun: [],
    supplier: [],
    barang: [],
    barang_masuk: [],
    opname_barang: [],
  };
}


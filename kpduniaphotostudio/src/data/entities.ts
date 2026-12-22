import type { IconName } from '../components/Icon';

export type EntityKey =
  | 'pelanggan'
  | 'pesanan'
  | 'detail_pesanan'
  | 'pembayaran'
  | 'layanan'
  | 'detail_layanan_barang'
  | 'karyawan'
  | 'akun'
  | 'supplier'
  | 'barang'
  | 'barang_masuk'
  | 'detail_barang_masuk'
  | 'barang_keluar'
  | 'detail_barang_keluar'
  | 'opname_barang';

export type FieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'datetime'
  | 'select'
  | 'ref'
  | 'password'
  | 'textarea';

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  options?: string[];
  ref?: EntityKey;
  required?: boolean;
  money?: boolean;
  auto?: boolean;
  min?: number;
  max?: number;
}

export interface Entity {
  key: EntityKey;
  title: string;
  icon: IconName;
  pk: string[];
  idPrefix?: string;
  labelField?: string;
  fields: Field[];
}

export type Row = Record<string, string | number | undefined>;
export type DBState = Record<EntityKey, Row[]>;

export const ENTITIES: Record<EntityKey, Entity> = {
  pelanggan: {
    key: 'pelanggan',
    title: 'Pelanggan',
    icon: 'users',
    pk: ['id_pelanggan'],
    idPrefix: 'P',
    labelField: 'nama_pelanggan',
    fields: [
      { name: 'id_pelanggan', label: 'ID Pelanggan', type: 'text', required: true },
      { name: 'nama_pelanggan', label: 'Nama pelanggan', type: 'text', required: true },
      { name: 'no_telepon', label: 'No. telepon', type: 'text' },
    ],
  },
  pesanan: {
    key: 'pesanan',
    title: 'Pesanan',
    icon: 'receipt',
    pk: ['no_nota'],
    fields: [
      { name: 'no_nota', label: 'No. nota', type: 'text', auto: true },
      { name: 'id_pelanggan', label: 'Pelanggan', type: 'ref', ref: 'pelanggan', required: true },
      { name: 'id_karyawan', label: 'Karyawan pencatat', type: 'ref', ref: 'karyawan', required: true },
      { name: 'tanggal_pesanan', label: 'Tanggal pesanan', type: 'datetime', required: true },
      { name: 'tanggal_selesai', label: 'Tanggal selesai', type: 'datetime', required: true },
      { name: 'total_harga', label: 'Total harga', type: 'number', money: true, auto: true },
      { name: 'status_pesanan', label: 'Status pesanan', type: 'select', options: ['Aktif', 'Dibatalkan'] },
    ],
  },
  detail_pesanan: {
    key: 'detail_pesanan',
    title: 'Detail Pesanan',
    icon: 'receipt',
    pk: ['id_detail_pesanan'],
    idPrefix: 'D',
    fields: [
      { name: 'id_detail_pesanan', label: 'ID Detail', type: 'text', required: true },
      { name: 'no_nota', label: 'No. nota', type: 'ref', ref: 'pesanan', required: true },
      { name: 'id_layanan', label: 'Layanan', type: 'ref', ref: 'layanan', required: true },
      { name: 'foto_dipilih', label: 'Foto dipilih', type: 'text' },
      { name: 'jumlah_foto', label: 'Jumlah copy', type: 'number' },
      { name: 'warna', label: 'Warna', type: 'select', options: ['Colour', 'B/W'] },
      { name: 'layar', label: 'Layar', type: 'text' },
    ],
  },
  pembayaran: {
    key: 'pembayaran',
    title: 'Pembayaran',
    icon: 'wallet',
    pk: ['id_pembayaran'],
    idPrefix: 'PA_',
    fields: [
      { name: 'id_pembayaran', label: 'ID Pembayaran', type: 'text', required: true },
      { name: 'no_nota', label: 'No. nota', type: 'ref', ref: 'pesanan', required: true },
      { name: 'tanggal_bayar', label: 'Tanggal bayar', type: 'date', required: true },
      { name: 'metode_bayar', label: 'Metode bayar', type: 'select', options: ['Tunai', 'Transfer', 'QRIS'] },
      { name: 'bukti_bayar', label: 'Bukti bayar (nama file)', type: 'text' },
      { name: 'DP', label: 'Dibayar (DP)', type: 'number', required: true, money: true },
      { name: 'sisa', label: 'Sisa', type: 'number', money: true, auto: true },
    ],
  },
  layanan: {
    key: 'layanan',
    title: 'Layanan',
    icon: 'camera',
    pk: ['id_layanan'],
    idPrefix: 'L',
    labelField: 'nama_layanan',
    fields: [
      { name: 'id_layanan', label: 'ID Layanan', type: 'text', required: true },
      { name: 'nama_layanan', label: 'Nama layanan', type: 'text', required: true },
      {
        name: 'kategori_layanan',
        label: 'Kategori',
        type: 'select',
        options: ['Pemotretan', 'Percetakan', 'Pengeditan'],
      },
      {
        name: 'harga_dasar',
        label: 'Harga dasar',
        type: 'number',
        required: true,
        money: true,
        min: 1500,
        max: 10000000,
      },
      { name: 'deskripsi_fasilitas', label: 'Deskripsi fasilitas', type: 'textarea' },
    ],
  },
  detail_layanan_barang: {
    key: 'detail_layanan_barang',
    title: 'Detail Layanan Barang',
    icon: 'boxes',
    pk: ['id_detail_layanan_barang'],
    idPrefix: 'DLB',
    fields: [
      { name: 'id_detail_layanan_barang', label: 'ID Detail Layanan Barang', type: 'text', required: true },
      { name: 'id_layanan', label: 'Layanan', type: 'ref', ref: 'layanan', required: true },
      { name: 'id_barang', label: 'Barang', type: 'ref', ref: 'barang', required: true },
      { name: 'jumlah_pakai', label: 'Jumlah pakai', type: 'number', required: true, min: 1 },
    ],
  },
  karyawan: {
    key: 'karyawan',
    title: 'Karyawan',
    icon: 'contact',
    pk: ['id_karyawan'],
    idPrefix: 'K',
    labelField: 'nama_karyawan',
    fields: [
      { name: 'id_karyawan', label: 'ID Karyawan', type: 'text', required: true },
      { name: 'nama_karyawan', label: 'Nama karyawan', type: 'text', required: true },
      { name: 'role', label: 'Role', type: 'select', options: ['Owner', 'Admin', 'Kasir', 'Fotografer', 'Editor'] },
      { name: 'jenis_kelamin', label: 'Jenis kelamin', type: 'select', options: ['Laki-laki', 'Perempuan'] },
      { name: 'nomor_telepon', label: 'No. telepon', type: 'text' },
      { name: 'status_karyawan', label: 'Status', type: 'select', options: ['Aktif', 'Nonaktif'] },
    ],
  },
  akun: {
    key: 'akun',
    title: 'Akun',
    icon: 'key-round',
    pk: ['id_akun'],
    idPrefix: 'A',
    labelField: 'username',
    fields: [
      { name: 'id_akun', label: 'ID Akun', type: 'text', required: true },
      { name: 'id_karyawan', label: 'Karyawan', type: 'ref', ref: 'karyawan', required: true },
      { name: 'username', label: 'Username', type: 'text', required: true },
      { name: 'password', label: 'Password', type: 'password', required: true },
      { name: 'tanggal_dibuat', label: 'Tanggal dibuat', type: 'date' },
      { name: 'status_akun', label: 'Status', type: 'select', options: ['Aktif', 'Nonaktif'] },
    ],
  },
  supplier: {
    key: 'supplier',
    title: 'Supplier',
    icon: 'truck',
    pk: ['id_supplier'],
    idPrefix: 'S',
    labelField: 'nama_supplier',
    fields: [
      { name: 'id_supplier', label: 'ID Supplier', type: 'text', required: true },
      { name: 'nama_supplier', label: 'Nama supplier', type: 'text', required: true },
      { name: 'kontak_supplier', label: 'Kontak supplier', type: 'text' },
      { name: 'kategori_supplier', label: 'Kategori supplier', type: 'text' },
    ],
  },
  barang: {
    key: 'barang',
    title: 'Barang',
    icon: 'package',
    pk: ['id_barang'],
    idPrefix: 'B',
    labelField: 'nama_barang',
    fields: [
      { name: 'id_barang', label: 'ID Barang', type: 'text', required: true },
      { name: 'nama_barang', label: 'Nama barang', type: 'text', required: true },
      {
        name: 'kategori_barang',
        label: 'Kategori',
        type: 'select',
        options: ['Frame', 'Kertas Foto', 'Properti', 'Aksesoris'],
      },
      { name: 'stok', label: 'Stok', type: 'number' },
      { name: 'satuan', label: 'Satuan', type: 'select', options: ['Pcs', 'Lembar', 'Pack'] },
      { name: 'stok_minimum', label: 'Stok minimum', type: 'number' },
      { name: 'harga_satuan', label: 'Harga satuan', type: 'number', money: true },
    ],
  },
  barang_masuk: {
    key: 'barang_masuk',
    title: 'Barang Masuk',
    icon: 'package-plus',
    pk: ['no_faktur_supplier'],
    fields: [
      { name: 'no_faktur_supplier', label: 'No. faktur supplier', type: 'text', required: true },
      { name: 'id_supplier', label: 'Supplier', type: 'ref', ref: 'supplier', required: true },
      { name: 'tanggal_masuk', label: 'Tanggal masuk', type: 'date' },
      { name: 'total_pengeluaran', label: 'Total pengeluaran', type: 'number', money: true, auto: true },
    ],
  },
  detail_barang_masuk: {
    key: 'detail_barang_masuk',
    title: 'Detail Barang Masuk',
    icon: 'package-plus',
    pk: ['id_detail_barang_masuk'],
    idPrefix: 'DBM',
    fields: [
      { name: 'id_detail_barang_masuk', label: 'ID Detail', type: 'text', required: true },
      { name: 'no_faktur_supplier', label: 'No. faktur supplier', type: 'ref', ref: 'barang_masuk', required: true },
      { name: 'id_barang', label: 'Barang', type: 'ref', ref: 'barang', required: true },
      { name: 'jumlah_masuk', label: 'Jumlah masuk', type: 'number', required: true, min: 1 },
      { name: 'harga_beli_satuan', label: 'Harga beli satuan', type: 'number', money: true, required: true, min: 0 },
    ],
  },
  barang_keluar: {
    key: 'barang_keluar',
    title: 'Barang Keluar',
    icon: 'package-minus',
    pk: ['id_barang_keluar'],
    idPrefix: 'BK',
    fields: [
      { name: 'id_barang_keluar', label: 'ID Barang Keluar', type: 'text' },
      { name: 'tanggal_keluar', label: 'Tanggal keluar', type: 'date' },
      { name: 'id_detail_pesanan', label: 'Detail pesanan', type: 'ref', ref: 'detail_pesanan' },
    ],
  },
  detail_barang_keluar: {
    key: 'detail_barang_keluar',
    title: 'Detail Barang Keluar',
    icon: 'package-minus',
    pk: ['id_detail_barang_keluar'],
    idPrefix: 'DBK',
    fields: [
      { name: 'id_detail_barang_keluar', label: 'ID Detail', type: 'text' },
      { name: 'id_barang_keluar', label: 'ID Barang Keluar', type: 'ref', ref: 'barang_keluar' },
      { name: 'id_detail_pesanan', label: 'Detail pesanan', type: 'ref', ref: 'detail_pesanan' },
      { name: 'id_barang', label: 'Barang', type: 'ref', ref: 'barang' },
      { name: 'nama_barang', label: 'Nama barang', type: 'text' },
      { name: 'jumlah_digunakan', label: 'Jumlah digunakan', type: 'number' },
    ],
  },
  opname_barang: {
    key: 'opname_barang',
    title: 'Opname Barang',
    icon: 'clipboard-check',
    pk: ['id_opname'],
    idPrefix: 'O',
    fields: [
      { name: 'id_opname', label: 'ID Opname', type: 'text', required: true },
      { name: 'id_barang', label: 'Barang', type: 'ref', ref: 'barang', required: true },
      { name: 'id_karyawan', label: 'Karyawan', type: 'ref', ref: 'karyawan', required: true },
      { name: 'tanggal_opname', label: 'Tanggal opname', type: 'date' },
      { name: 'stok_sistem', label: 'Stok sistem', type: 'number' },
      { name: 'stok_fisik', label: 'Stok fisik', type: 'number' },
      { name: 'selisih', label: 'Selisih', type: 'number', auto: true },
      { name: 'keterangan_opname', label: 'Keterangan', type: 'select', options: ['Koreksi', 'Rusak', 'Hilang'] },
    ],
  },
};

export const ENTITY_KEYS = Object.keys(ENTITIES) as EntityKey[];

export const DASHBOARD_ENTITY_KEYS: EntityKey[] = [
  'pesanan',
  'pembayaran',
  'pelanggan',
  'layanan',
  'karyawan',
  'akun',
  'barang',
  'barang_masuk',
  'barang_keluar',
  'supplier',
  'opname_barang',
];

import type { EntityKey } from './entities';

export type Access = 'none' | 'view' | 'manage';

const KASIR_MANAGE = new Set<EntityKey>([
  'pesanan',
  'pembayaran',
  'pelanggan',
  'barang_masuk',
  'opname_barang',
]);

const KASIR_VIEW = new Set<EntityKey>([
  'layanan',
  'detail_layanan_barang',
  'karyawan',
  'supplier',
  'barang',
  'barang_keluar',
]);

const FOTOGRAFER_VIEW = new Set<EntityKey>([
  'pesanan',
  'detail_pesanan',
  'layanan',
  'detail_layanan_barang',
  'barang',
]);

export function accessFor(role: string, key: EntityKey): Access {
  const r = role.trim();
  let effectiveKey: EntityKey = key;
  if (key === 'detail_pesanan') effectiveKey = 'pesanan';
  else if (key === 'detail_barang_masuk') effectiveKey = 'barang_masuk';
  else if (key === 'detail_barang_keluar') effectiveKey = 'barang_keluar';

  if (effectiveKey === 'detail_layanan_barang') {
    if (r === 'Owner') return 'manage';
    if (r === 'Admin' || r === 'Kasir' || r === 'Fotografer') return 'view';
    return 'none';
  }

  if (r === 'Owner' || r === 'Admin') {
    return effectiveKey === 'barang_keluar' ? 'view' : 'manage';
  }
  if (r === 'Kasir') {
    if (KASIR_MANAGE.has(effectiveKey)) return 'manage';
    if (KASIR_VIEW.has(effectiveKey)) return 'view';
    return 'none';
  }
  if (r === 'Fotografer') {
    if (FOTOGRAFER_VIEW.has(effectiveKey)) return 'view';
    return 'none';
  }
  return 'none';
}

export const canView = (role: string, key: EntityKey): boolean => accessFor(role, key) !== 'none';
export const canManage = (role: string, key: EntityKey): boolean => accessFor(role, key) === 'manage';


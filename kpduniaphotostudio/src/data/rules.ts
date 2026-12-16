import type { BadgeVariant } from '../components/Badge';
import { ENTITIES, ENTITY_KEYS, type DBState, type Entity, type EntityKey, type Row } from './entities';

export function rp(n: number | string | undefined): string {
  const num = Number(n ?? 0);
  return 'Rp ' + (Number.isFinite(num) ? num : 0).toLocaleString('id-ID');
}

export function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function pkKey(entity: Entity, row: Row): string {
  return entity.pk.map((k) => String(row[k] ?? '')).join(' / ');
}

export function nextId(entity: Entity, rows: Row[]): string {
  if (!entity.idPrefix) return '';
  const pkCol = entity.pk[0];
  let max = 0;
  for (const row of rows) {
    const val = String(row[pkCol] ?? '');
    const m = val.match(/(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > max) max = n;
    }
  }
  return `${entity.idPrefix}${String(max + 1).padStart(2, '0')}`;
}

export function refLabel(entityKey: EntityKey, id: string | number | undefined, db: DBState): string {
  if (id === undefined || id === null || id === '') return '';
  const idStr = String(id);
  const target = ENTITIES[entityKey];
  if (!target.labelField) return idStr;
  const pkCol = target.pk[0];
  const found = db[entityKey].find((r) => String(r[pkCol] ?? '') === idStr);
  if (!found) return idStr;
  const name = found[target.labelField];
  return name ? `${idStr} · ${String(name)}` : idStr;
}

export interface PayStatusResult {
  label: string;
  variant: BadgeVariant;
  total: number;
  paid: number;
  remaining: number;
}

export function payStatus(noNota: string, db: DBState): PayStatusResult {
  const pesanan = db.pesanan.find((p) => String(p.no_nota ?? '') === noNota);
  const total = Number(pesanan?.total_harga ?? 0);
  const paid = db.pembayaran
    .filter((b) => String(b.no_nota ?? '') === noNota)
    .reduce((acc, b) => acc + Number(b.DP ?? 0), 0);
  const remaining = Math.max(0, total - paid);

  if (paid <= 0) {
    return { label: 'Belum dibayar', variant: 'danger', total, paid, remaining };
  }
  if (paid >= total) {
    return { label: 'Lunas', variant: 'success', total, paid, remaining };
  }
  return { label: `Sisa ${rp(total - paid)}`, variant: 'warning', total, paid, remaining };
}

export function payRoom(noNota: string, db: DBState, excludeIdPembayaran?: string): {
  total: number;
  paidOther: number;
  room: number;
} {
  const pesanan = db.pesanan.find((p) => String(p.no_nota ?? '') === noNota);
  const total = Number(pesanan?.total_harga ?? 0);
  const paidOther = db.pembayaran
    .filter(
      (b) =>
        String(b.no_nota ?? '') === noNota &&
        (excludeIdPembayaran === undefined || String(b.id_pembayaran ?? '') !== excludeIdPembayaran),
    )
    .reduce((acc, b) => acc + Number(b.DP ?? 0), 0);
  const room = Math.max(0, total - paidOther);
  return { total, paidOther, room };
}

export function recalcBayar(pembayaranRows: Row[], pesananRows: Row[], noNota: string): Row[] {
  const pesanan = pesananRows.find((p) => String(p.no_nota ?? '') === noNota);
  const total = Number(pesanan?.total_harga ?? 0);

  const matching = pembayaranRows
    .filter((b) => String(b.no_nota ?? '') === noNota)
    .sort((a, b) => {
      const dateCmp = String(a.tanggal_bayar ?? '').localeCompare(String(b.tanggal_bayar ?? ''));
      if (dateCmp !== 0) return dateCmp;
      return String(a.id_pembayaran ?? '').localeCompare(String(b.id_pembayaran ?? ''));
    });

  let cumulative = 0;
  const sisaById = new Map<string, number>();
  for (const row of matching) {
    cumulative += Number(row.DP ?? 0);
    sisaById.set(String(row.id_pembayaran ?? ''), Math.max(0, total - cumulative));
  }

  return pembayaranRows.map((row) => {
    if (String(row.no_nota ?? '') !== noNota) return row;
    const id = String(row.id_pembayaran ?? '');
    return { ...row, sisa: sisaById.get(id) ?? 0 };
  });
}

export function canDelete(entityKey: EntityKey, row: Row, db: DBState): string | null {
  const entity = ENTITIES[entityKey];
  const pkVal = String(row[entity.pk[0]] ?? '');

  for (const otherKey of ENTITY_KEYS) {
    if (otherKey === entityKey) continue;
    if (entityKey === 'pesanan' && otherKey === 'detail_pesanan') continue;

    const otherEntity = ENTITIES[otherKey];
    const refFields = otherEntity.fields.filter((f) => f.type === 'ref' && f.ref === entityKey);
    if (refFields.length === 0) continue;

    const used = db[otherKey].some((otherRow) =>
      refFields.some((f) => String(otherRow[f.name] ?? '') === pkVal),
    );
    if (used) {
      return `Tidak bisa dihapus: masih dipakai di ${otherEntity.title}.`;
    }
  }

  return null;
}

export function computeAutoFields(entityKey: EntityKey, row: Row): Row {
  if (entityKey === 'barang_masuk') {
    const qty = Number(row.jumlah_masuk ?? 0);
    const price = Number(row.harga_beli_satuan ?? 0);
    return { ...row, total_pengeluaran: qty * price };
  }
  if (entityKey === 'opname_barang') {
    const sys = Number(row.stok_sistem ?? 0);
    const phys = Number(row.stok_fisik ?? 0);
    return { ...row, selisih: phys - sys };
  }
  return row;
}


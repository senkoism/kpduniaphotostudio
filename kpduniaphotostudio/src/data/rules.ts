import type { BadgeVariant } from '../components/Badge';
import { ENTITIES, ENTITY_KEYS, type DBState, type Entity, type EntityKey, type Row } from './entities';

export const HARGA_LAYANAN_MIN = 1500;
export const HARGA_LAYANAN_MAX = 10000000;

export interface FotoItem {
  nama: string;
  data: string;
}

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

export function splitDateTime(val: string | number | undefined): { date: string; time: string } {
  const s = String(val ?? '').trim();
  if (!s) return { date: '', time: '' };
  const idx = s.indexOf('T');
  if (idx === -1) return { date: s, time: '' };
  return { date: s.slice(0, idx), time: s.slice(idx + 1, idx + 6) };
}

export function joinDateTime(date: string, time: string): string {
  const d = date.trim();
  if (!d) return '';
  const t = time.trim();
  return t ? `${d}T${t}` : d;
}

export function formatDateTime(val: string | number | undefined): string {
  const s = String(val ?? '').trim();
  if (!s) return '–';
  const { date, time } = splitDateTime(s);
  if (!date) return '–';
  return time ? `${date} ${time}` : date;
}

export function parseFoto(val: string | number | undefined): { files: FotoItem[]; legacy: string } {
  const s = String(val ?? '').trim();
  if (!s) return { files: [], legacy: '' };
  if (s.startsWith('[')) {
    try {
      const parsed = JSON.parse(s) as unknown;
      if (Array.isArray(parsed)) {
        const files: FotoItem[] = [];
        for (const item of parsed) {
          if (
            item &&
            typeof item === 'object' &&
            'nama' in item &&
            'data' in item &&
            typeof (item as FotoItem).nama === 'string' &&
            typeof (item as FotoItem).data === 'string'
          ) {
            files.push({ nama: (item as FotoItem).nama, data: (item as FotoItem).data });
          }
        }
        return { files, legacy: '' };
      }
    } catch {
      // fall through to legacy
    }
  }
  return { files: [], legacy: s };
}

export function serializeFoto(files: FotoItem[]): string {
  return JSON.stringify(files);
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

export function nextNota(rows: Row[]): string {
  let max = 0;
  for (const row of rows) {
    const n = parseInt(String(row.no_nota ?? ''), 10);
    if (Number.isFinite(n) && n > max) {
      max = n;
    }
  }
  return String(max + 1);
}

export function refLabel(entityKey: EntityKey, id: string | number | undefined, db: DBState): string {
  if (id === undefined || id === null || id === '') return '';
  const idStr = String(id);
  if (entityKey === 'detail_pesanan') {
    const detail = db.detail_pesanan.find((d) => String(d.id_detail_pesanan ?? '') === idStr);
    if (!detail) return idStr;
    const noNota = String(detail.no_nota ?? '');
    const idLayanan = String(detail.id_layanan ?? '');
    const layanan = db.layanan.find((l) => String(l.id_layanan ?? '') === idLayanan);
    const namaLayanan = layanan ? String(layanan.nama_layanan ?? idLayanan) : idLayanan;
    return `${idStr} · Nota ${noNota} · ${namaLayanan}`;
  }
  const target = ENTITIES[entityKey];
  if (!target.labelField) return idStr;
  const pkCol = target.pk[0];
  const found = db[entityKey].find((r) => String(r[pkCol] ?? '') === idStr);
  if (!found) return idStr;
  const name = found[target.labelField];
  return name ? `${idStr} · ${String(name)}` : idStr;
}

export function jumlahCetak(fotoCount: number, copies: number): number {
  return Math.max(1, fotoCount) * Number(copies || 0);
}

export function itemSubtotal(
  idLayanan: string,
  copies: number,
  fotoCount: number,
  layananRows: Row[],
): number {
  const found = layananRows.find((l) => String(l.id_layanan ?? '') === idLayanan);
  const harga = Number(found?.harga_dasar ?? 0);
  return harga * jumlahCetak(fotoCount, copies);
}

export function orderTotal(items: Row[], layananRows: Row[]): number {
  return items.reduce(
    (sum, item) =>
      sum +
      itemSubtotal(
        String(item.id_layanan ?? ''),
        Number(item.jumlah_foto ?? 0),
        parseFoto(item.foto_dipilih).files.length,
        layananRows,
      ),
    0,
  );
}

export function hargaBeliBarang(idBarang: string, barangRows: Row[]): number | null {
  if (!idBarang) return null;
  const found = barangRows.find((b) => String(b.id_barang ?? '') === idBarang);
  if (!found) return null;
  return Number(found.harga_satuan ?? 0);
}

export function totalPengeluaran(jumlah: number, hargaSatuan: number): number {
  return Number(jumlah || 0) * Number(hargaSatuan || 0);
}

export function barangMasukTotal(details: Row[]): number {
  return details.reduce(
    (sum, d) => sum + totalPengeluaran(Number(d.jumlah_masuk ?? 0), Number(d.harga_beli_satuan ?? 0)),
    0,
  );
}

export function isPesananDibatalkan(row: Row | null | undefined): boolean {
  return String(row?.status_pesanan ?? 'Aktif') === 'Dibatalkan';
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

export function canDelete(
  entityKey: EntityKey,
  row: Row,
  db: DBState,
  currentAkunId?: string,
): string | null {
  const entity = ENTITIES[entityKey];
  const pkVal = String(row[entity.pk[0]] ?? '');

  if (entityKey === 'akun' && currentAkunId && pkVal === currentAkunId) {
    return 'Tidak bisa menghapus akun yang sedang dipakai login.';
  }

  if (entityKey === 'pesanan') {
    const hasPembayaran = db.pembayaran.some((b) => String(b.no_nota ?? '') === pkVal);
    if (hasPembayaran) {
      return 'Tidak bisa dihapus: masih dipakai di Pembayaran.';
    }
    return null;
  }

  if (entityKey === 'barang_masuk') {
    return null;
  }

  for (const otherKey of ENTITY_KEYS) {
    if (otherKey === entityKey) continue;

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
  if (entityKey === 'opname_barang') {
    const sys = Number(row.stok_sistem ?? 0);
    const phys = Number(row.stok_fisik ?? 0);
    return { ...row, selisih: phys - sys };
  }
  return row;
}

export function validateEntity(
  entityKey: EntityKey,
  row: Row,
  db: DBState,
  editPk?: string,
): string | null {
  if (entityKey === 'layanan') {
    const harga = Number(row.harga_dasar);
    if (!Number.isInteger(harga) || harga < HARGA_LAYANAN_MIN || harga > HARGA_LAYANAN_MAX) {
      return 'Harga dasar harus antara Rp 1.500 dan Rp 10.000.000.';
    }
  }

  if (entityKey === 'akun') {
    const username = String(row.username ?? '').trim();
    const idKaryawan = String(row.id_karyawan ?? '').trim();
    const dupUser = db.akun.some(
      (a) =>
        String(a.id_akun ?? '') !== (editPk ?? '') &&
        String(a.username ?? '').trim().toLowerCase() === username.toLowerCase(),
    );
    if (dupUser) {
      return `Username ${username} sudah dipakai.`;
    }
    const dupKaryawan = db.akun.some(
      (a) =>
        String(a.id_akun ?? '') !== (editPk ?? '') &&
        String(a.id_karyawan ?? '').trim() === idKaryawan,
    );
    if (dupKaryawan) {
      return `Karyawan ${idKaryawan} sudah memiliki akun.`;
    }
  }

  if (entityKey === 'detail_layanan_barang') {
    const idLayanan = String(row.id_layanan ?? '').trim();
    const idBarang = String(row.id_barang ?? '').trim();
    const dup = db.detail_layanan_barang.some(
      (r) =>
        String(r.id_detail_layanan_barang ?? '') !== (editPk ?? '') &&
        String(r.id_layanan ?? '').trim() === idLayanan &&
        String(r.id_barang ?? '').trim() === idBarang,
    );
    if (dup) {
      return `Barang ${idBarang} sudah terdaftar untuk layanan ${idLayanan}.`;
    }
    const jumlahPakai = Number(row.jumlah_pakai);
    if (!Number.isInteger(jumlahPakai) || jumlahPakai < 1) {
      return 'Jumlah pakai harus bilangan bulat minimal 1.';
    }
  }

  return null;
}

export interface PesananValidationItem {
  id_layanan: string;
  hasFoto: boolean;
  copies: number;
}

export interface PesananValidationInput {
  isEdit: boolean;
  idPelanggan: string;
  tanggalPesananDate: string;
  tanggalPesananTime: string;
  tanggalSelesaiDate: string;
  tanggalSelesaiTime: string;
  origPesananDate?: string;
  origSelesaiDate?: string;
  items: PesananValidationItem[];
}

export function validatePesanan(input: PesananValidationInput): string | null {
  if (!input.idPelanggan) {
    return 'Pelanggan wajib dipilih.';
  }
  if (!input.tanggalPesananDate) {
    return 'Tanggal pesanan wajib diisi.';
  }
  if (!input.tanggalSelesaiDate) {
    return 'Tanggal selesai wajib diisi.';
  }

  const today = todayIso();
  if (
    input.tanggalPesananDate < today &&
    (!input.isEdit || input.tanggalPesananDate !== (input.origPesananDate ?? ''))
  ) {
    return 'Tanggal pesanan tidak boleh sebelum hari ini.';
  }
  if (
    input.tanggalSelesaiDate < today &&
    (!input.isEdit || input.tanggalSelesaiDate !== (input.origSelesaiDate ?? ''))
  ) {
    return 'Tanggal selesai tidak boleh sebelum hari ini.';
  }

  if (input.tanggalSelesaiDate < input.tanggalPesananDate) {
    return 'Tanggal selesai tidak boleh sebelum tanggal pesanan.';
  }
  if (
    input.tanggalSelesaiDate === input.tanggalPesananDate &&
    input.tanggalPesananTime &&
    input.tanggalSelesaiTime &&
    input.tanggalSelesaiTime < input.tanggalPesananTime
  ) {
    return 'Tanggal selesai tidak boleh sebelum tanggal pesanan.';
  }

  if (input.items.length === 0) {
    return 'Tambahkan minimal satu layanan.';
  }
  for (const item of input.items) {
    if (!item.id_layanan) {
      return 'Pilih layanan di setiap baris.';
    }
    if (!item.hasFoto) {
      return 'Pilih minimal satu foto di setiap baris.';
    }
    if (!Number.isInteger(item.copies) || item.copies < 1) {
      return 'Jumlah copy minimal 1 di setiap baris.';
    }
  }

  return null;
}

export interface StokPlan {
  error: string | null;
  barang: Row[];
  barang_keluar: Row[];
  detail_barang_keluar: Row[];
}

export interface BarangMasukStokPlan {
  error: string | null;
  barang: Row[];
}

export function planBarangMasukStok(
  state: DBState,
  noFaktur: string,
  finalDetails: Row[],
): BarangMasukStokPlan {
  const existing = state.detail_barang_masuk.filter(
    (d) => String(d.no_faktur_supplier ?? '') === noFaktur,
  );

  const existingByBarang = new Map<string, number>();
  for (const e of existing) {
    const idBarang = String(e.id_barang ?? '');
    existingByBarang.set(
      idBarang,
      (existingByBarang.get(idBarang) ?? 0) + Number(e.jumlah_masuk ?? 0),
    );
  }

  const desiredByBarang = new Map<string, number>();
  for (const d of finalDetails) {
    const idBarang = String(d.id_barang ?? '');
    desiredByBarang.set(
      idBarang,
      (desiredByBarang.get(idBarang) ?? 0) + Number(d.jumlah_masuk ?? 0),
    );
  }

  const deltaByBarang = new Map<string, number>();
  const conflicts: string[] = [];
  for (const b of state.barang) {
    const idBarang = String(b.id_barang ?? '');
    const delta = (desiredByBarang.get(idBarang) ?? 0) - (existingByBarang.get(idBarang) ?? 0);
    deltaByBarang.set(idBarang, delta);

    const stok = Number(b.stok ?? 0);
    if (stok + delta < 0) {
      const nama = String(b.nama_barang ?? idBarang);
      const satuan = String(b.satuan ?? '').trim();
      const suffix = satuan ? ` ${satuan}` : '';
      conflicts.push(`${nama} (stok saat ini ${stok}${suffix}, pengurangan ${-delta}${suffix})`);
    }
  }

  if (conflicts.length > 0) {
    return {
      error: `Tidak dapat mengubah/menghapus faktur karena stok tidak mencukupi: ${conflicts.join('; ')}.`,
      barang: state.barang,
    };
  }

  const nextBarang = state.barang.map((b) => {
    const idBarang = String(b.id_barang ?? '');
    const delta = deltaByBarang.get(idBarang) ?? 0;
    if (delta === 0) return b;
    return { ...b, stok: Number(b.stok ?? 0) + delta };
  });

  return { error: null, barang: nextBarang };
}

export function planStok(
  state: DBState,
  noNota: string,
  finalItems: Row[],
  tanggalKeluar?: string,
): StokPlan {
  const oldDetails = state.detail_pesanan.filter((d) => String(d.no_nota ?? '') === noNota);
  const oldById = new Map(oldDetails.map((d) => [String(d.id_detail_pesanan ?? ''), d]));
  const oldIds = new Set(oldById.keys());

  const existingHeaders = state.barang_keluar.filter((bk) =>
    oldIds.has(String(bk.id_detail_pesanan ?? '')),
  );
  const existingHeaderByDetail = new Map(
    existingHeaders.map((bk) => [String(bk.id_detail_pesanan ?? ''), bk]),
  );

  const existingDetails = state.detail_barang_keluar.filter((dbk) =>
    oldIds.has(String(dbk.id_detail_pesanan ?? '')),
  );
  const existingDetailsByPesananDetail = new Map<string, Row[]>();
  for (const row of existingDetails) {
    const key = String(row.id_detail_pesanan ?? '');
    const list = existingDetailsByPesananDetail.get(key) ?? [];
    list.push(row);
    existingDetailsByPesananDetail.set(key, list);
  }

  const trackedIds = new Set<string>([
    ...existingHeaders.map((h) => String(h.id_detail_pesanan ?? '')),
    ...existingDetails.map((d) => String(d.id_detail_pesanan ?? '')),
  ]);

  const headerDate =
    splitDateTime(tanggalKeluar).date ||
    splitDateTime(state.pesanan.find((p) => String(p.no_nota ?? '') === noNota)?.tanggal_pesanan)
      .date ||
    todayIso();

  interface PlannedLine {
    id_detail_pesanan: string;
    id_barang: string;
    nama_barang: string;
    jumlah: number;
    existing_detail_id?: string;
    preserve: boolean;
  }

  const desiredLines: PlannedLine[] = [];
  const desiredHeaderDate = new Map<string, string>();
  const barangNameMap = new Map(
    state.barang.map((b) => [String(b.id_barang ?? ''), String(b.nama_barang ?? '')]),
  );

  for (const item of finalItems) {
    const idDetail = String(item.id_detail_pesanan ?? '');
    const isOld = oldIds.has(idDetail);
    const isTracked = trackedIds.has(idDetail);

    // Pesanan lama tanpa barang_keluar dilewati agar tidak dikurangkan mundur
    if (isOld && !isTracked) continue;

    const oldRow = oldById.get(idDetail);
    const fotoCount = parseFoto(item.foto_dipilih).files.length;
    const copies = Number(item.jumlah_foto ?? 0);
    const cetak = jumlahCetak(fotoCount, copies);
    const idLayanan = String(item.id_layanan ?? '');

    if (isOld && isTracked && oldRow) {
      const oldFotoCount = parseFoto(oldRow.foto_dipilih).files.length;
      const oldCetak = jumlahCetak(oldFotoCount, Number(oldRow.jumlah_foto ?? 0));
      const oldLayanan = String(oldRow.id_layanan ?? '');
      // Jika layanan & jumlah cetak tidak berubah, pertahankan snapshot barang_keluar lama
      if (oldLayanan === idLayanan && oldCetak === cetak) {
        const oldLines = existingDetailsByPesananDetail.get(idDetail) ?? [];
        const oldHeader = existingHeaderByDetail.get(idDetail);
        if (oldHeader) {
          desiredHeaderDate.set(
            idDetail,
            String(oldHeader.tanggal_keluar ?? headerDate),
          );
        }
        for (const ol of oldLines) {
          desiredLines.push({
            id_detail_pesanan: idDetail,
            id_barang: String(ol.id_barang ?? ''),
            nama_barang: String(ol.nama_barang ?? barangNameMap.get(String(ol.id_barang ?? '')) ?? ''),
            jumlah: Number(ol.jumlah_digunakan ?? 0),
            existing_detail_id: String(ol.id_detail_barang_keluar ?? ''),
            preserve: true,
          });
        }
        continue;
      }
    }

    const existingHeader = existingHeaderByDetail.get(idDetail);
    desiredHeaderDate.set(
      idDetail,
      existingHeader ? String(existingHeader.tanggal_keluar ?? headerDate) : headerDate,
    );

    const existingPairId = new Map<string, string>();
    for (const ol of existingDetailsByPesananDetail.get(idDetail) ?? []) {
      existingPairId.set(String(ol.id_barang ?? ''), String(ol.id_detail_barang_keluar ?? ''));
    }

    for (const resep of state.detail_layanan_barang) {
      if (String(resep.id_layanan ?? '') !== idLayanan) continue;
      const idBarang = String(resep.id_barang ?? '');
      const jumlah = Number(resep.jumlah_pakai ?? 0) * cetak;
      if (jumlah > 0) {
        desiredLines.push({
          id_detail_pesanan: idDetail,
          id_barang: idBarang,
          nama_barang: barangNameMap.get(idBarang) ?? idBarang,
          jumlah,
          existing_detail_id: existingPairId.get(idBarang),
          preserve: false,
        });
      }
    }
  }

  const desiredByBarang = new Map<string, number>();
  for (const d of desiredLines) {
    desiredByBarang.set(d.id_barang, (desiredByBarang.get(d.id_barang) ?? 0) + d.jumlah);
  }

  const existingByBarang = new Map<string, number>();
  for (const e of existingDetails) {
    const idBarang = String(e.id_barang ?? '');
    existingByBarang.set(
      idBarang,
      (existingByBarang.get(idBarang) ?? 0) + Number(e.jumlah_digunakan ?? 0),
    );
  }

  const deltaByBarang = new Map<string, number>();
  const missingItems: string[] = [];
  for (const b of state.barang) {
    const idBarang = String(b.id_barang ?? '');
    const delta = (desiredByBarang.get(idBarang) ?? 0) - (existingByBarang.get(idBarang) ?? 0);
    deltaByBarang.set(idBarang, delta);

    const stok = Number(b.stok ?? 0);
    if (delta > 0 && stok - delta < 0) {
      const nama = String(b.nama_barang ?? idBarang);
      const satuan = String(b.satuan ?? '').trim();
      const suffix = satuan ? ` ${satuan}` : '';
      missingItems.push(`${nama} (tersisa ${stok}${suffix}, dibutuhkan ${delta}${suffix})`);
    }
  }

  if (missingItems.length > 0) {
    return {
      error: `Stok tidak cukup: ${missingItems.join('; ')}.`,
      barang: state.barang,
      barang_keluar: state.barang_keluar,
      detail_barang_keluar: state.detail_barang_keluar,
    };
  }

  const keptHeaders = state.barang_keluar.filter(
    (bk) => !oldIds.has(String(bk.id_detail_pesanan ?? '')),
  );
  const keptDetails = state.detail_barang_keluar.filter(
    (dbk) => !oldIds.has(String(dbk.id_detail_pesanan ?? '')),
  );

  const accHeaders: Row[] = [...keptHeaders, ...existingHeaders];
  const accDetails: Row[] = [...keptDetails, ...existingDetails];

  const newHeaders: Row[] = [];
  const headerIdByDetail = new Map<string, string>();
  const detailIdsWithLines = Array.from(new Set(desiredLines.map((d) => d.id_detail_pesanan)));

  for (const idDetail of detailIdsWithLines) {
    const prevHeader = existingHeaderByDetail.get(idDetail);
    const idBk = prevHeader
      ? String(prevHeader.id_barang_keluar ?? '')
      : nextId(ENTITIES.barang_keluar, accHeaders);
    headerIdByDetail.set(idDetail, idBk);

    const headerRow: Row = {
      id_barang_keluar: idBk,
      tanggal_keluar: desiredHeaderDate.get(idDetail) ?? headerDate,
      id_detail_pesanan: idDetail,
    };
    if (!prevHeader) accHeaders.push(headerRow);
    newHeaders.push(headerRow);
  }

  const newDetails: Row[] = [];
  for (const d of desiredLines) {
    const idBk = headerIdByDetail.get(d.id_detail_pesanan) ?? '';
    const idDbk = d.existing_detail_id || nextId(ENTITIES.detail_barang_keluar, accDetails);
    const detailRow: Row = {
      id_detail_barang_keluar: idDbk,
      id_barang_keluar: idBk,
      id_detail_pesanan: d.id_detail_pesanan,
      id_barang: d.id_barang,
      nama_barang: d.nama_barang,
      jumlah_digunakan: d.jumlah,
    };
    if (!d.existing_detail_id) accDetails.push(detailRow);
    newDetails.push(detailRow);
  }

  const nextBarang = state.barang.map((b) => {
    const idBarang = String(b.id_barang ?? '');
    const delta = deltaByBarang.get(idBarang) ?? 0;
    if (delta === 0) return b;
    return { ...b, stok: Number(b.stok ?? 0) - delta };
  });

  return {
    error: null,
    barang: nextBarang,
    barang_keluar: [...keptHeaders, ...newHeaders],
    detail_barang_keluar: [...keptDetails, ...newDetails],
  };
}

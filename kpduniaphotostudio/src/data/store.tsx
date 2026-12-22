import { createContext, useCallback, useContext, useReducer, type ReactNode } from 'react';
import { ENTITIES, ENTITY_KEYS, type DBState, type EntityKey, type Row } from './entities';
import {
  barangMasukTotal,
  computeAutoFields,
  isPesananDibatalkan,
  nextId,
  orderTotal,
  pkKey,
  planBarangMasukStok,
  planStok,
  recalcBayar,
  splitDateTime,
  todayIso,
  validateEntity,
} from './rules';
import { canManage } from './permissions';
import { createSeed } from './seed';
import { useToast } from '../components/Toast';

const DB_KEY = 'dps_db_v3';
const OLD_DB_KEY = 'dps_db_v2';
const SESSION_KEY = 'dps_session';

function getActiveRole(state: DBState): string {
  try {
    const sessionId = localStorage.getItem(SESSION_KEY);
    if (!sessionId) return '';
    const akun = state.akun.find((a) => String(a.id_akun ?? '') === sessionId);
    if (!akun || String(akun.status_akun ?? '') !== 'Aktif') return '';
    const karyawan = state.karyawan.find(
      (k) => String(k.id_karyawan ?? '') === String(akun.id_karyawan ?? ''),
    );
    if (!karyawan || String(karyawan.status_karyawan ?? '') !== 'Aktif') return '';
    return String(karyawan.role ?? '');
  } catch {
    return '';
  }
}

function migrateDB(rawObj: Partial<DBState>, seed: DBState): DBState {
  const result = { ...seed };
  for (const key of ENTITY_KEYS) {
    if (Array.isArray(rawObj[key])) {
      result[key] = rawObj[key] as Row[];
    }
  }

  result.pesanan = result.pesanan.map((p) => ({
    ...p,
    status_pesanan: String(p.status_pesanan ?? 'Aktif'),
  }));

  // Migrate flat barang_masuk (v2) to header + detail_barang_masuk (v3)
  const hasFlatBm = result.barang_masuk.some((r) => r.id_barang !== undefined);
  if (hasFlatBm) {
    const nextHeaders: Row[] = [];
    const nextDetails: Row[] = Array.isArray(rawObj.detail_barang_masuk)
      ? [...result.detail_barang_masuk]
      : [];

    for (const bm of result.barang_masuk) {
      const noFaktur = String(bm.no_faktur_supplier ?? '');
      const existingDet = nextDetails.filter(
        (d) => String(d.no_faktur_supplier ?? '') === noFaktur,
      );
      if (bm.id_barang !== undefined && existingDet.length === 0) {
        const qty = Number(bm.jumlah_masuk ?? 0);
        const price = Number(bm.harga_beli_satuan ?? 0);
        const idDet = nextId(ENTITIES.detail_barang_masuk, nextDetails);
        const det: Row = {
          id_detail_barang_masuk: idDet,
          no_faktur_supplier: noFaktur,
          id_barang: String(bm.id_barang ?? ''),
          jumlah_masuk: qty,
          harga_beli_satuan: price,
        };
        nextDetails.push(det);
        existingDet.push(det);
      }
      nextHeaders.push({
        no_faktur_supplier: noFaktur,
        id_supplier: String(bm.id_supplier ?? ''),
        tanggal_masuk: String(bm.tanggal_masuk ?? ''),
        total_pengeluaran: barangMasukTotal(existingDet),
      });
    }
    result.barang_masuk = nextHeaders;
    result.detail_barang_masuk = nextDetails;
  }

  // Migrate flat barang_keluar (v2) to header + detail_barang_keluar (v3)
  const hasFlatBk = result.barang_keluar.some(
    (r) => r.id_barang !== undefined || r.jumlah_digunakan !== undefined,
  );
  if (hasFlatBk) {
    const detailToNota = new Map(
      result.detail_pesanan.map((d) => [
        String(d.id_detail_pesanan ?? ''),
        String(d.no_nota ?? ''),
      ]),
    );
    const notaToDate = new Map(
      result.pesanan.map((p) => [
        String(p.no_nota ?? ''),
        splitDateTime(p.tanggal_pesanan).date,
      ]),
    );

    const headerByDetail = new Map<string, Row>();
    const nextHeaders: Row[] = [];
    const nextDetails: Row[] = Array.isArray(rawObj.detail_barang_keluar)
      ? [...result.detail_barang_keluar]
      : [];

    for (const bk of result.barang_keluar) {
      const idDetailPesanan = String(bk.id_detail_pesanan ?? '');
      let header = headerByDetail.get(idDetailPesanan);
      if (!header) {
        const noNota = detailToNota.get(idDetailPesanan) ?? '';
        const tgl = String(bk.tanggal_keluar ?? '') || notaToDate.get(noNota) || todayIso();
        const idBk = String(bk.id_barang_keluar ?? '') || nextId(ENTITIES.barang_keluar, nextHeaders);
        header = {
          id_barang_keluar: idBk,
          tanggal_keluar: tgl,
          id_detail_pesanan: idDetailPesanan,
        };
        headerByDetail.set(idDetailPesanan, header);
        nextHeaders.push(header);
      }
      if (bk.id_barang !== undefined) {
        nextDetails.push({
          id_detail_barang_keluar: nextId(ENTITIES.detail_barang_keluar, nextDetails),
          id_barang_keluar: String(header.id_barang_keluar ?? ''),
          id_detail_pesanan: idDetailPesanan,
          id_barang: String(bk.id_barang ?? ''),
          nama_barang: String(bk.nama_barang ?? ''),
          jumlah_digunakan: Number(bk.jumlah_digunakan ?? 0),
        });
      }
    }
    result.barang_keluar = nextHeaders;
    result.detail_barang_keluar = nextDetails;
  }

  return result;
}

function loadDB(): DBState {
  const seed = createSeed();
  try {
    const rawV3 = localStorage.getItem(DB_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3) as Partial<DBState>;
      if (parsed && typeof parsed === 'object') {
        return migrateDB(parsed, seed);
      }
    }
    const rawV2 = localStorage.getItem(OLD_DB_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<DBState>;
      if (parsed && typeof parsed === 'object') {
        const migrated = migrateDB(parsed, seed);
        try {
          localStorage.setItem(DB_KEY, JSON.stringify(migrated));
        } catch {
          // ignore storage quota error on boot
        }
        return migrated;
      }
    }
    return seed;
  } catch {
    return seed;
  }
}

type Action =
  | { type: 'ADD'; entity: EntityKey; row: Row }
  | { type: 'UPDATE'; entity: EntityKey; pk: string; row: Row }
  | { type: 'REMOVE'; entity: EntityKey; pk: string }
  | { type: 'SAVE_PESANAN'; mode: 'add' | 'edit'; pesanan: Row; items: Row[] }
  | { type: 'CANCEL_PESANAN'; noNota: string }
  | { type: 'REMOVE_PESANAN'; noNota: string }
  | { type: 'SAVE_BARANG_MASUK'; mode: 'add' | 'edit'; header: Row; details: Row[] }
  | { type: 'REMOVE_BARANG_MASUK'; noFaktur: string }
  | { type: 'SAVE_PEMBAYARAN'; mode: 'add' | 'edit'; row: Row }
  | { type: 'REMOVE_PEMBAYARAN'; idPembayaran: string; noNota: string };

function dbReducer(state: DBState, action: Action): DBState {
  switch (action.type) {
    case 'ADD': {
      const row = computeAutoFields(action.entity, action.row);
      return {
        ...state,
        [action.entity]: [...state[action.entity], row],
      };
    }
    case 'UPDATE': {
      const entity = ENTITIES[action.entity];
      const row = computeAutoFields(action.entity, action.row);
      return {
        ...state,
        [action.entity]: state[action.entity].map((r) =>
          pkKey(entity, r) === action.pk ? row : r,
        ),
      };
    }
    case 'REMOVE': {
      const entity = ENTITIES[action.entity];
      return {
        ...state,
        [action.entity]: state[action.entity].filter((r) => pkKey(entity, r) !== action.pk),
      };
    }
    case 'SAVE_PESANAN': {
      const noNota = String(action.pesanan.no_nota ?? '');
      const existingOrder = state.pesanan.find((p) => String(p.no_nota ?? '') === noNota);
      if (action.mode === 'edit' && existingOrder && isPesananDibatalkan(existingOrder)) {
        return state;
      }

      const otherDetails = state.detail_pesanan.filter((d) => String(d.no_nota ?? '') !== noNota);
      const accumulated: Row[] = [...otherDetails];
      const finalItems: Row[] = action.items.map((item) => {
        const existingId = String(item.id_detail_pesanan ?? '').trim();
        const idDetail = existingId || nextId(ENTITIES.detail_pesanan, accumulated);
        const fullItem: Row = {
          ...item,
          id_detail_pesanan: idDetail,
          no_nota: noNota,
        };
        accumulated.push(fullItem);
        return fullItem;
      });

      const stokPlan = planStok(
        state,
        noNota,
        finalItems,
        String(action.pesanan.tanggal_pesanan ?? ''),
      );
      if (stokPlan.error) return state;

      const totalHarga = orderTotal(finalItems, state.layanan);
      const pesananRow: Row = {
        ...action.pesanan,
        total_harga: totalHarga,
        status_pesanan: 'Aktif',
      };

      const nextPesanan =
        action.mode === 'add'
          ? [...state.pesanan, pesananRow]
          : state.pesanan.map((p) => (String(p.no_nota ?? '') === noNota ? pesananRow : p));

      const nextDetails = [...otherDetails, ...finalItems];
      const nextPembayaran = recalcBayar(state.pembayaran, nextPesanan, noNota);

      return {
        ...state,
        pesanan: nextPesanan,
        detail_pesanan: nextDetails,
        pembayaran: nextPembayaran,
        barang: stokPlan.barang,
        barang_keluar: stokPlan.barang_keluar,
        detail_barang_keluar: stokPlan.detail_barang_keluar,
      };
    }
    case 'CANCEL_PESANAN': {
      const target = state.pesanan.find((p) => String(p.no_nota ?? '') === action.noNota);
      if (!target || isPesananDibatalkan(target)) return state;

      const stokPlan = planStok(state, action.noNota, []);
      return {
        ...state,
        pesanan: state.pesanan.map((p) =>
          String(p.no_nota ?? '') === action.noNota ? { ...p, status_pesanan: 'Dibatalkan' } : p,
        ),
        barang: stokPlan.barang,
        barang_keluar: stokPlan.barang_keluar,
        detail_barang_keluar: stokPlan.detail_barang_keluar,
      };
    }
    case 'REMOVE_PESANAN': {
      const stokPlan = planStok(state, action.noNota, []);
      return {
        ...state,
        pesanan: state.pesanan.filter((p) => String(p.no_nota ?? '') !== action.noNota),
        detail_pesanan: state.detail_pesanan.filter((d) => String(d.no_nota ?? '') !== action.noNota),
        barang: stokPlan.barang,
        barang_keluar: stokPlan.barang_keluar,
        detail_barang_keluar: stokPlan.detail_barang_keluar,
      };
    }
    case 'SAVE_BARANG_MASUK': {
      const noFaktur = String(action.header.no_faktur_supplier ?? '').trim();
      const otherDetails = state.detail_barang_masuk.filter(
        (d) => String(d.no_faktur_supplier ?? '') !== noFaktur,
      );
      const accumulated: Row[] = [...otherDetails];
      const finalDetails: Row[] = action.details.map((d) => {
        const existingId = String(d.id_detail_barang_masuk ?? '').trim();
        const idDet = existingId || nextId(ENTITIES.detail_barang_masuk, accumulated);
        const full: Row = {
          ...d,
          id_detail_barang_masuk: idDet,
          no_faktur_supplier: noFaktur,
          jumlah_masuk: Number(d.jumlah_masuk ?? 0),
          harga_beli_satuan: Number(d.harga_beli_satuan ?? 0),
        };
        accumulated.push(full);
        return full;
      });

      const stokPlan = planBarangMasukStok(state, noFaktur, finalDetails);
      if (stokPlan.error) return state;

      const total = barangMasukTotal(finalDetails);
      const headerRow: Row = {
        no_faktur_supplier: noFaktur,
        id_supplier: String(action.header.id_supplier ?? ''),
        tanggal_masuk: String(action.header.tanggal_masuk ?? ''),
        total_pengeluaran: total,
      };

      const nextHeaders =
        action.mode === 'add'
          ? [...state.barang_masuk, headerRow]
          : state.barang_masuk.map((bm) =>
              String(bm.no_faktur_supplier ?? '') === noFaktur ? headerRow : bm,
            );

      return {
        ...state,
        barang_masuk: nextHeaders,
        detail_barang_masuk: [...otherDetails, ...finalDetails],
        barang: stokPlan.barang,
      };
    }
    case 'REMOVE_BARANG_MASUK': {
      const stokPlan = planBarangMasukStok(state, action.noFaktur, []);
      if (stokPlan.error) return state;
      return {
        ...state,
        barang_masuk: state.barang_masuk.filter(
          (bm) => String(bm.no_faktur_supplier ?? '') !== action.noFaktur,
        ),
        detail_barang_masuk: state.detail_barang_masuk.filter(
          (d) => String(d.no_faktur_supplier ?? '') !== action.noFaktur,
        ),
        barang: stokPlan.barang,
      };
    }
    case 'SAVE_PEMBAYARAN': {
      const noNota = String(action.row.no_nota ?? '');
      const id = String(action.row.id_pembayaran ?? '');
      const rawPembayaran =
        action.mode === 'add'
          ? [...state.pembayaran, action.row]
          : state.pembayaran.map((b) => (String(b.id_pembayaran ?? '') === id ? action.row : b));

      const nextPembayaran = recalcBayar(rawPembayaran, state.pesanan, noNota);
      return {
        ...state,
        pembayaran: nextPembayaran,
      };
    }
    case 'REMOVE_PEMBAYARAN': {
      const filtered = state.pembayaran.filter(
        (b) => String(b.id_pembayaran ?? '') !== action.idPembayaran,
      );
      const nextPembayaran = recalcBayar(filtered, state.pesanan, action.noNota);
      return {
        ...state,
        pembayaran: nextPembayaran,
      };
    }
  }
}

interface DBContextValue {
  db: DBState;
  addRow: (entity: EntityKey, row: Row) => boolean;
  updateRow: (entity: EntityKey, pk: string, row: Row) => boolean;
  removeRow: (entity: EntityKey, pk: string) => boolean;
  savePesanan: (mode: 'add' | 'edit', pesanan: Row, items: Row[]) => boolean;
  cancelPesanan: (noNota: string) => boolean;
  removePesanan: (noNota: string) => boolean;
  saveBarangMasuk: (mode: 'add' | 'edit', header: Row, details: Row[]) => boolean;
  removeBarangMasuk: (noFaktur: string) => boolean;
  savePembayaran: (mode: 'add' | 'edit', row: Row) => boolean;
  removePembayaran: (idPembayaran: string, noNota: string) => boolean;
}

const DBContext = createContext<DBContextValue | null>(null);

export function DBProvider({ children }: { children: ReactNode }) {
  const [db, dispatch] = useReducer(dbReducer, undefined, loadDB);
  const { showToast } = useToast();

  const commit = useCallback(
    (action: Action): boolean => {
      const nextState = dbReducer(db, action);
      if (nextState === db) return false;
      try {
        localStorage.setItem(DB_KEY, JSON.stringify(nextState));
      } catch {
        showToast('Penyimpanan penuh; hapus foto atau bukti bayar yang tidak perlu.', true);
        return false;
      }
      dispatch(action);
      return true;
    },
    [db, showToast],
  );

  const checkWritePermission = useCallback(
    (entity: EntityKey): boolean => {
      const role = getActiveRole(db);
      if (!canManage(role, entity)) {
        const msg =
          entity === 'detail_layanan_barang'
            ? 'Akses ditolak: hanya Owner yang dapat mengubah Detail Layanan Barang.'
            : 'Akses ditolak: Anda tidak memiliki izin untuk mengubah data ini.';
        showToast(msg, true);
        return false;
      }
      return true;
    },
    [db, showToast],
  );

  const addRow = useCallback(
    (entity: EntityKey, row: Row) => {
      if (!checkWritePermission(entity)) return false;
      const err = validateEntity(entity, row, db);
      if (err) {
        showToast(err, true);
        return false;
      }
      return commit({ type: 'ADD', entity, row });
    },
    [checkWritePermission, commit, db, showToast],
  );

  const updateRow = useCallback(
    (entity: EntityKey, pk: string, row: Row) => {
      if (!checkWritePermission(entity)) return false;
      const err = validateEntity(entity, row, db, pk);
      if (err) {
        showToast(err, true);
        return false;
      }
      return commit({ type: 'UPDATE', entity, pk, row });
    },
    [checkWritePermission, commit, db, showToast],
  );

  const removeRow = useCallback(
    (entity: EntityKey, pk: string) => {
      if (!checkWritePermission(entity)) return false;
      return commit({ type: 'REMOVE', entity, pk });
    },
    [checkWritePermission, commit],
  );

  const savePesanan = useCallback(
    (mode: 'add' | 'edit', pesanan: Row, items: Row[]) => {
      if (!checkWritePermission('pesanan')) return false;
      const noNota = String(pesanan.no_nota ?? '');
      const existingOrder = db.pesanan.find((p) => String(p.no_nota ?? '') === noNota);
      if (mode === 'edit' && existingOrder && isPesananDibatalkan(existingOrder)) {
        showToast('Pesanan yang sudah dibatalkan tidak dapat diubah.', true);
        return false;
      }
      const checkItems = items.map((item, idx) => ({
        ...item,
        id_detail_pesanan: String(item.id_detail_pesanan ?? '').trim() || `__new_${idx}`,
      }));
      const preCheck = planStok(
        db,
        noNota,
        checkItems,
        String(pesanan.tanggal_pesanan ?? ''),
      );
      if (preCheck.error) {
        showToast(preCheck.error, true);
        return false;
      }
      return commit({ type: 'SAVE_PESANAN', mode, pesanan, items });
    },
    [checkWritePermission, commit, db, showToast],
  );

  const cancelPesanan = useCallback(
    (noNota: string) => {
      if (!checkWritePermission('pesanan')) return false;
      const existingOrder = db.pesanan.find((p) => String(p.no_nota ?? '') === noNota);
      if (!existingOrder) return false;
      if (isPesananDibatalkan(existingOrder)) {
        showToast(`Pesanan ${noNota} sudah dibatalkan.`, true);
        return false;
      }
      return commit({ type: 'CANCEL_PESANAN', noNota });
    },
    [checkWritePermission, commit, db, showToast],
  );

  const removePesanan = useCallback(
    (noNota: string) => {
      if (!checkWritePermission('pesanan')) return false;
      return commit({ type: 'REMOVE_PESANAN', noNota });
    },
    [checkWritePermission, commit],
  );

  const saveBarangMasuk = useCallback(
    (mode: 'add' | 'edit', header: Row, details: Row[]) => {
      if (!checkWritePermission('barang_masuk')) return false;
      const noFaktur = String(header.no_faktur_supplier ?? '').trim();
      const preCheck = planBarangMasukStok(db, noFaktur, details);
      if (preCheck.error) {
        showToast(preCheck.error, true);
        return false;
      }
      return commit({ type: 'SAVE_BARANG_MASUK', mode, header, details });
    },
    [checkWritePermission, commit, db, showToast],
  );

  const removeBarangMasuk = useCallback(
    (noFaktur: string) => {
      if (!checkWritePermission('barang_masuk')) return false;
      const preCheck = planBarangMasukStok(db, noFaktur, []);
      if (preCheck.error) {
        showToast(preCheck.error, true);
        return false;
      }
      return commit({ type: 'REMOVE_BARANG_MASUK', noFaktur });
    },
    [checkWritePermission, commit, db, showToast],
  );

  const savePembayaran = useCallback(
    (mode: 'add' | 'edit', row: Row) => {
      if (!checkWritePermission('pembayaran')) return false;
      return commit({ type: 'SAVE_PEMBAYARAN', mode, row });
    },
    [checkWritePermission, commit],
  );

  const removePembayaran = useCallback(
    (idPembayaran: string, noNota: string) => {
      if (!checkWritePermission('pembayaran')) return false;
      return commit({ type: 'REMOVE_PEMBAYARAN', idPembayaran, noNota });
    },
    [checkWritePermission, commit],
  );

  return (
    <DBContext.Provider
      value={{
        db,
        addRow,
        updateRow,
        removeRow,
        savePesanan,
        cancelPesanan,
        removePesanan,
        saveBarangMasuk,
        removeBarangMasuk,
        savePembayaran,
        removePembayaran,
      }}
    >
      {children}
    </DBContext.Provider>
  );
}

export function useDB() {
  const ctx = useContext(DBContext);
  if (!ctx) throw new Error('useDB must be used within DBProvider');
  return ctx;
}

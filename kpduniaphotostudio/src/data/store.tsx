import { createContext, useCallback, useContext, useReducer, type ReactNode } from 'react';
import { ENTITIES, ENTITY_KEYS, type DBState, type EntityKey, type Row } from './entities';
import { computeAutoFields, nextId, orderTotal, pkKey, planStok, recalcBayar } from './rules';
import { createSeed } from './seed';
import { useToast } from '../components/Toast';

const DB_KEY = 'dps_db_v2';

function loadDB(): DBState {
  const seed = createSeed();
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return seed;
    const parsed = JSON.parse(raw) as Partial<DBState>;
    if (!parsed || typeof parsed !== 'object') return seed;
    const result = { ...seed };
    for (const key of ENTITY_KEYS) {
      if (Array.isArray(parsed[key])) {
        result[key] = parsed[key] as Row[];
      }
    }
    return result;
  } catch {
    return seed;
  }
}

type Action =
  | { type: 'ADD'; entity: EntityKey; row: Row }
  | { type: 'UPDATE'; entity: EntityKey; pk: string; row: Row }
  | { type: 'REMOVE'; entity: EntityKey; pk: string }
  | { type: 'SAVE_PESANAN'; mode: 'add' | 'edit'; pesanan: Row; items: Row[] }
  | { type: 'REMOVE_PESANAN'; noNota: string }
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

      const stokPlan = planStok(state, noNota, finalItems);
      if (stokPlan.error) return state;

      const totalHarga = orderTotal(finalItems, state.layanan);
      const pesananRow: Row = { ...action.pesanan, total_harga: totalHarga };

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
  removePesanan: (noNota: string) => boolean;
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

  const addRow = useCallback(
    (entity: EntityKey, row: Row) => commit({ type: 'ADD', entity, row }),
    [commit],
  );

  const updateRow = useCallback(
    (entity: EntityKey, pk: string, row: Row) => commit({ type: 'UPDATE', entity, pk, row }),
    [commit],
  );

  const removeRow = useCallback(
    (entity: EntityKey, pk: string) => commit({ type: 'REMOVE', entity, pk }),
    [commit],
  );

  const savePesanan = useCallback(
    (mode: 'add' | 'edit', pesanan: Row, items: Row[]) => {
      const noNota = String(pesanan.no_nota ?? '');
      const checkItems = items.map((item, idx) => ({
        ...item,
        id_detail_pesanan: String(item.id_detail_pesanan ?? '').trim() || `__new_${idx}`,
      }));
      const preCheck = planStok(db, noNota, checkItems);
      if (preCheck.error) {
        showToast(preCheck.error, true);
        return false;
      }
      return commit({ type: 'SAVE_PESANAN', mode, pesanan, items });
    },
    [commit, db, showToast],
  );

  const removePesanan = useCallback(
    (noNota: string) => commit({ type: 'REMOVE_PESANAN', noNota }),
    [commit],
  );

  const savePembayaran = useCallback(
    (mode: 'add' | 'edit', row: Row) => commit({ type: 'SAVE_PEMBAYARAN', mode, row }),
    [commit],
  );

  const removePembayaran = useCallback(
    (idPembayaran: string, noNota: string) =>
      commit({ type: 'REMOVE_PEMBAYARAN', idPembayaran, noNota }),
    [commit],
  );

  return (
    <DBContext.Provider
      value={{
        db,
        addRow,
        updateRow,
        removeRow,
        savePesanan,
        removePesanan,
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

import { useEffect, useMemo, useState } from 'react';
import { useAccess, useAuth } from '../data/auth';
import { ENTITIES, type Row } from '../data/entities';
import {
  itemSubtotal,
  joinDateTime,
  nextNota,
  parseFoto,
  planStok,
  refLabel,
  rp,
  serializeFoto,
  splitDateTime,
  todayIso,
  validatePesanan,
  type FotoItem,
} from '../data/rules';
import { useDB } from '../data/store';
import { EntityForm } from './EntityForm';
import { FotoUploader } from './FotoUploader';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { SearchSelect, type SearchOption } from './SearchSelect';
import { useToast } from './Toast';

interface PesananItemDraft {
  id_detail_pesanan?: string;
  id_layanan: string;
  selectedNames: string[];
  legacyFoto: string;
  copies: string;
  warna: string;
  layar: string;
}

function emptyItem(): PesananItemDraft {
  return {
    id_layanan: '',
    selectedNames: [],
    legacyFoto: '',
    copies: '1',
    warna: '',
    layar: '',
  };
}

interface PesananFormProps {
  open: boolean;
  editRow: Row | null;
  onClose: () => void;
}

export function PesananForm({ open, editRow, onClose }: PesananFormProps) {
  const { db, savePesanan } = useDB();
  const { user } = useAuth();
  const { canManage } = useAccess();
  const { showToast } = useToast();
  const isEdit = editRow !== null;

  const [noNota, setNoNota] = useState('');
  const [idPelanggan, setIdPelanggan] = useState('');
  const [idKaryawan, setIdKaryawan] = useState('');
  const [tglPesananDate, setTglPesananDate] = useState(todayIso());
  const [tglPesananTime, setTglPesananTime] = useState('');
  const [tglSelesaiDate, setTglSelesaiDate] = useState(todayIso());
  const [tglSelesaiTime, setTglSelesaiTime] = useState('');
  const [origPesananDate, setOrigPesananDate] = useState('');
  const [origSelesaiDate, setOrigSelesaiDate] = useState('');
  const [fotoPool, setFotoPool] = useState<FotoItem[]>([]);
  const [items, setItems] = useState<PesananItemDraft[]>([emptyItem()]);
  const [error, setError] = useState('');
  const [quickPelangganOpen, setQuickPelangganOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setQuickPelangganOpen(false);
    if (editRow) {
      const nota = String(editRow.no_nota ?? '');
      const pDt = splitDateTime(editRow.tanggal_pesanan);
      const sDt = splitDateTime(editRow.tanggal_selesai);
      setNoNota(nota);
      setIdPelanggan(String(editRow.id_pelanggan ?? ''));
      setIdKaryawan(String(editRow.id_karyawan ?? ''));
      setTglPesananDate(pDt.date || todayIso());
      setTglPesananTime(pDt.time);
      setTglSelesaiDate(sDt.date || todayIso());
      setTglSelesaiTime(sDt.time);
      setOrigPesananDate(pDt.date);
      setOrigSelesaiDate(sDt.date);

      const poolMap = new Map<string, FotoItem>();
      const existing = db.detail_pesanan
        .filter((d) => String(d.no_nota ?? '') === nota)
        .map((d) => {
          const parsed = parseFoto(d.foto_dipilih);
          for (const f of parsed.files) {
            if (!poolMap.has(f.nama)) poolMap.set(f.nama, f);
          }
          return {
            id_detail_pesanan: String(d.id_detail_pesanan ?? ''),
            id_layanan: String(d.id_layanan ?? ''),
            selectedNames: parsed.files.map((f) => f.nama),
            legacyFoto: parsed.legacy,
            copies: String(d.jumlah_foto ?? 1),
            warna: String(d.warna ?? ''),
            layar: String(d.layar ?? ''),
          };
        });

      setFotoPool(Array.from(poolMap.values()));
      setItems(existing.length > 0 ? existing : [emptyItem()]);
    } else {
      setNoNota(nextNota(db.pesanan));
      setIdPelanggan('');
      setIdKaryawan(user?.id_karyawan ?? '');
      const today = todayIso();
      setTglPesananDate(today);
      setTglPesananTime('');
      setTglSelesaiDate(today);
      setTglSelesaiTime('');
      setOrigPesananDate('');
      setOrigSelesaiDate('');
      setFotoPool([]);
      setItems([emptyItem()]);
    }
  }, [open, editRow, db.detail_pesanan, db.pesanan, user?.id_karyawan]);

  const pelangganOptions = useMemo<SearchOption[]>(
    () =>
      db.pelanggan.map((p) => {
        const id = String(p.id_pelanggan ?? '');
        const nama = String(p.nama_pelanggan ?? '');
        const telp = String(p.no_telepon ?? '');
        return {
          value: id,
          label: `${id} · ${nama}`,
          searchText: telp,
        };
      }),
    [db.pelanggan],
  );

  const layananOptions = useMemo<SearchOption[]>(
    () =>
      db.layanan.map((l) => {
        const id = String(l.id_layanan ?? '');
        const nama = String(l.nama_layanan ?? '');
        return {
          value: id,
          label: `${id} · ${nama}`,
        };
      }),
    [db.layanan],
  );

  const total = items.reduce(
    (sum, item) =>
      sum +
      itemSubtotal(
        item.id_layanan,
        Number(item.copies || 0),
        item.selectedNames.length,
        db.layanan,
      ),
    0,
  );

  const updateItem = (idx: number, patch: Partial<PesananItemDraft>) => {
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
    if (error) setError('');
  };

  const toggleItemFoto = (idx: number, nama: string) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const exists = item.selectedNames.includes(nama);
        const nextNames = exists
          ? item.selectedNames.filter((n) => n !== nama)
          : [...item.selectedNames, nama];
        return { ...item, selectedNames: nextNames };
      }),
    );
    if (error) setError('');
  };

  const handleRemoveFromPool = (nama: string) => {
    setFotoPool((prev) => prev.filter((f) => f.nama !== nama));
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        selectedNames: item.selectedNames.filter((n) => n !== nama),
      })),
    );
  };

  const handleRemoveItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
    if (error) setError('');
  };

  const today = todayIso();
  const minPesananDate = isEdit && origPesananDate && origPesananDate < today ? origPesananDate : today;
  const minSelesaiDate = isEdit && origSelesaiDate && origSelesaiDate < today ? origSelesaiDate : today;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const err = validatePesanan({
      isEdit,
      idPelanggan,
      tanggalPesananDate: tglPesananDate,
      tanggalPesananTime: tglPesananTime,
      tanggalSelesaiDate: tglSelesaiDate,
      tanggalSelesaiTime: tglSelesaiTime,
      origPesananDate,
      origSelesaiDate,
      items: items.map((item) => ({
        id_layanan: item.id_layanan,
        hasFoto: item.selectedNames.length > 0 || Boolean(item.legacyFoto),
        copies: item.copies.trim() === '' ? 0 : Number(item.copies),
      })),
    });

    if (err) {
      setError(err);
      return;
    }

    const pesananRow: Row = {
      no_nota: noNota,
      id_pelanggan: idPelanggan,
      id_karyawan: idKaryawan,
      tanggal_pesanan: joinDateTime(tglPesananDate, tglPesananTime),
      tanggal_selesai: joinDateTime(tglSelesaiDate, tglSelesaiTime),
      total_harga: total,
      status_pesanan: 'Aktif',
    };

    const poolByName = new Map(fotoPool.map((f) => [f.nama, f]));
    const detailRows: Row[] = items.map((item) => {
      const selectedFotos = item.selectedNames
        .map((n) => poolByName.get(n))
        .filter((f): f is FotoItem => Boolean(f));
      const fotoDipilih =
        selectedFotos.length > 0 ? serializeFoto(selectedFotos) : item.legacyFoto;

      return {
        ...(item.id_detail_pesanan ? { id_detail_pesanan: item.id_detail_pesanan } : {}),
        no_nota: noNota,
        id_layanan: item.id_layanan,
        foto_dipilih: fotoDipilih,
        jumlah_foto: Number(item.copies),
        warna: item.warna,
        layar: item.layar.trim(),
      };
    });

    const checkItems = detailRows.map((row, idx) => ({
      ...row,
      id_detail_pesanan: String(row.id_detail_pesanan ?? '').trim() || `__new_${idx}`,
    }));
    const stokCheck = planStok(
      db,
      noNota,
      checkItems,
      joinDateTime(tglPesananDate, tglPesananTime),
    );
    if (stokCheck.error) {
      setError(stokCheck.error);
      return;
    }

    if (savePesanan(isEdit ? 'edit' : 'add', pesananRow, detailRows)) {
      showToast(isEdit ? 'Perubahan disimpan' : 'Pesanan ditambahkan');
      onClose();
    }
  };

  return (
    <>
      <Modal
        open={open}
        title={isEdit ? 'Ubah Pesanan' : 'Tambah Pesanan'}
        size="xl"
        onClose={onClose}
        footer={
          <>
            {error && <span className="form-error">{error}</span>}
            <span className="fw-bold fs-5" style={{ marginRight: 'auto' }}>
              Total: {rp(total)}
            </span>
            <button type="button" className="btn btn-light" onClick={onClose}>
              Batal
            </button>
            <button type="submit" form="form-pesanan" className="btn btn-primary">
              <Icon name="save" />
              <span>Simpan</span>
            </button>
          </>
        }
      >
        <form id="form-pesanan" onSubmit={handleSubmit} style={{ display: 'contents' }}>
          <div>
            <label htmlFor="ps-no-nota" className="form-label">
              No. nota
            </label>
            <input
              id="ps-no-nota"
              type="text"
              className="form-control"
              value={noNota}
              readOnly
            />
          </div>

          <div>
            <label htmlFor="ps-pelanggan" className="form-label required">
              Pelanggan
            </label>
            <SearchSelect
              id="ps-pelanggan"
              ariaLabel="Pelanggan"
              value={idPelanggan}
              options={pelangganOptions}
              placeholder="Cari ID, nama, atau no. telepon..."
              onChange={(val) => {
                setIdPelanggan(val);
                if (error) setError('');
              }}
              footerAction={
                canManage('pelanggan')
                  ? {
                      label: 'Tambah pelanggan baru',
                      onClick: () => setQuickPelangganOpen(true),
                    }
                  : undefined
              }
            />
          </div>

          <div className="full">
            <span className="form-label">Karyawan pencatat</span>
            <div className="fw-semibold text-gray-800">
              {refLabel('karyawan', idKaryawan, db) || '–'}
            </div>
          </div>

          <div>
            <label htmlFor="ps-tgl" className="form-label required">
              Tanggal pesanan
            </label>
            <div className="dt-pair">
              <input
                id="ps-tgl"
                type="date"
                className="form-control"
                min={minPesananDate}
                value={tglPesananDate}
                onChange={(e) => {
                  setTglPesananDate(e.target.value);
                  if (error) setError('');
                }}
              />
              <input
                type="time"
                className="form-control"
                aria-label="Jam pesanan (opsional)"
                value={tglPesananTime}
                onChange={(e) => {
                  setTglPesananTime(e.target.value);
                  if (error) setError('');
                }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="ps-selesai" className="form-label required">
              Tanggal selesai
            </label>
            <div className="dt-pair">
              <input
                id="ps-selesai"
                type="date"
                className="form-control"
                min={minSelesaiDate}
                value={tglSelesaiDate}
                onChange={(e) => {
                  setTglSelesaiDate(e.target.value);
                  if (error) setError('');
                }}
              />
              <input
                type="time"
                className="form-control"
                aria-label="Jam selesai (opsional)"
                value={tglSelesaiTime}
                onChange={(e) => {
                  setTglSelesaiTime(e.target.value);
                  if (error) setError('');
                }}
              />
            </div>
          </div>

          <div className="full">
            <span className="form-label">Foto pesanan</span>
            <FotoUploader
              fotos={fotoPool}
              onAdd={(added) => setFotoPool((prev) => [...prev, ...added])}
              onRemove={handleRemoveFromPool}
            />
          </div>

          <div className="full">
            <div className="d-flex align-items-center mb-2">
              <span className="form-label" style={{ marginBottom: 0 }}>
                Item pesanan
              </span>
              <button
                type="button"
                className="btn btn-sm btn-light-primary ms-auto"
                onClick={() => setItems((prev) => [...prev, emptyItem()])}
              >
                <Icon name="plus" />
                <span>Tambah Detail Pesanan</span>
              </button>
            </div>

            {items.map((item, idx) => {
              const fotoCount = item.selectedNames.length;
              const copiesNum = Math.max(0, Number(item.copies || 0));
              const sub = itemSubtotal(item.id_layanan, copiesNum, fotoCount, db.layanan);

              return (
                <div key={item.id_detail_pesanan ?? `new-${idx}`} className="item-block">
                  <div className="item-head">
                    <span className="fw-bold text-gray-800">Item #{idx + 1}</span>
                    <button
                      type="button"
                      className="btn btn-sm btn-icon btn-light-danger"
                      aria-label={`Hapus item ${idx + 1}`}
                      title="Hapus item"
                      onClick={() => handleRemoveItem(idx)}
                    >
                      <Icon name="trash-2" />
                    </button>
                  </div>

                  <div>
                    <label className="form-label required">Layanan</label>
                    <SearchSelect
                      ariaLabel={`Layanan item ${idx + 1}`}
                      value={item.id_layanan}
                      options={layananOptions}
                      placeholder="Cari ID atau nama layanan..."
                      onChange={(val) => updateItem(idx, { id_layanan: val })}
                    />
                  </div>

                  <div>
                    <label className="form-label required">Jumlah copy</label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      className="form-control"
                      aria-label={`Jumlah copy item ${idx + 1}`}
                      value={item.copies}
                      onChange={(e) => updateItem(idx, { copies: e.target.value })}
                    />
                    <div className="form-text">
                      {fotoCount} foto × {copiesNum} copy = {fotoCount * copiesNum} cetak
                    </div>
                  </div>

                  <div className="full">
                    <span className="form-label required">Foto dipilih</span>
                    {item.legacyFoto && item.selectedNames.length === 0 && (
                      <div className="form-text">Foto lama: {item.legacyFoto}</div>
                    )}
                    {fotoPool.length === 0 ? (
                      <div className="form-text">
                        Unggah foto pesanan terlebih dahulu untuk memilih foto.
                      </div>
                    ) : (
                      <div className="thumb-grid">
                        {fotoPool.map((f) => {
                          const selected = item.selectedNames.includes(f.nama);
                          return (
                            <button
                              key={f.nama}
                              type="button"
                              className={`thumb${selected ? ' selected' : ''}`}
                              aria-pressed={selected}
                              onClick={() => toggleItemFoto(idx, f.nama)}
                            >
                              <img src={f.data} alt={f.nama} />
                              <span title={f.nama}>{f.nama}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="form-label">Warna</label>
                    <select
                      className="form-select"
                      aria-label={`Warna item ${idx + 1}`}
                      value={item.warna}
                      onChange={(e) => updateItem(idx, { warna: e.target.value })}
                    >
                      <option value="">–</option>
                      <option value="Colour">Colour</option>
                      <option value="B/W">B/W</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label">Layar</label>
                    <input
                      type="text"
                      className="form-control"
                      aria-label={`Layar item ${idx + 1}`}
                      value={item.layar}
                      onChange={(e) => updateItem(idx, { layar: e.target.value })}
                    />
                  </div>

                  <div className="full">
                    <label className="form-label">Subtotal</label>
                    <input
                      type="text"
                      className="form-control"
                      aria-label={`Subtotal item ${idx + 1}`}
                      value={rp(sub)}
                      readOnly
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </form>
      </Modal>

      <EntityForm
        open={quickPelangganOpen}
        entity={ENTITIES.pelanggan}
        editRow={null}
        onClose={() => setQuickPelangganOpen(false)}
        onSaved={(row) => {
          const newId = String(row.id_pelanggan ?? '');
          if (newId) setIdPelanggan(newId);
        }}
      />
    </>
  );
}

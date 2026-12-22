import { useEffect, useState } from 'react';
import type { Row } from '../data/entities';
import {
  barangMasukTotal,
  hargaBeliBarang,
  planBarangMasukStok,
  refLabel,
  rp,
  todayIso,
  totalPengeluaran,
} from '../data/rules';
import { useDB } from '../data/store';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { useToast } from './Toast';

interface DetailDraft {
  id_detail_barang_masuk?: string;
  id_barang: string;
  jumlah_masuk: string;
  harga_beli_satuan: string;
}

function emptyDetail(): DetailDraft {
  return {
    id_barang: '',
    jumlah_masuk: '1',
    harga_beli_satuan: '',
  };
}

interface BarangMasukFormProps {
  open: boolean;
  editRow: Row | null;
  onClose: () => void;
}

export function BarangMasukForm({ open, editRow, onClose }: BarangMasukFormProps) {
  const { db, saveBarangMasuk } = useDB();
  const { showToast } = useToast();
  const isEdit = editRow !== null;

  const [noFaktur, setNoFaktur] = useState('');
  const [idSupplier, setIdSupplier] = useState('');
  const [tanggalMasuk, setTanggalMasuk] = useState('');
  const [details, setDetails] = useState<DetailDraft[]>([emptyDetail()]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editRow) {
      const faktur = String(editRow.no_faktur_supplier ?? '');
      setNoFaktur(faktur);
      setIdSupplier(String(editRow.id_supplier ?? ''));
      setTanggalMasuk(String(editRow.tanggal_masuk ?? ''));

      const existing = db.detail_barang_masuk
        .filter((d) => String(d.no_faktur_supplier ?? '') === faktur)
        .map((d) => ({
          id_detail_barang_masuk: String(d.id_detail_barang_masuk ?? ''),
          id_barang: String(d.id_barang ?? ''),
          jumlah_masuk: String(d.jumlah_masuk ?? 1),
          harga_beli_satuan: String(d.harga_beli_satuan ?? 0),
        }));
      setDetails(existing.length > 0 ? existing : [emptyDetail()]);
    } else {
      setNoFaktur('');
      setIdSupplier('');
      setTanggalMasuk(todayIso());
      setDetails([emptyDetail()]);
    }
  }, [open, editRow, db.detail_barang_masuk]);

  const updateDetail = (idx: number, patch: Partial<DetailDraft>) => {
    setDetails((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
    if (error) setError('');
  };

  const handleSelectBarang = (idx: number, nextBarangId: string) => {
    const autoPrice = hargaBeliBarang(nextBarangId, db.barang);
    updateDetail(idx, {
      id_barang: nextBarangId,
      harga_beli_satuan: autoPrice !== null ? String(autoPrice) : '',
    });
  };

  const handleRemoveDetail = (idx: number) => {
    setDetails((prev) => prev.filter((_, i) => i !== idx));
    if (error) setError('');
  };

  const total = barangMasukTotal(
    details.map((d) => ({
      jumlah_masuk: Number(d.jumlah_masuk || 0),
      harga_beli_satuan: Number(d.harga_beli_satuan || 0),
    })),
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const faktur = noFaktur.trim();
    if (!faktur) {
      setError('Kunci utama wajib diisi.');
      return;
    }
    if (!idSupplier) {
      setError('Supplier wajib diisi.');
      return;
    }
    if (
      !isEdit &&
      db.barang_masuk.some((r) => String(r.no_faktur_supplier ?? '') === faktur)
    ) {
      setError(`Data dengan kunci ${faktur} sudah ada.`);
      return;
    }
    if (details.length === 0) {
      setError('Tambahkan minimal satu barang.');
      return;
    }

    for (const d of details) {
      if (!d.id_barang) {
        setError('Pilih barang di setiap baris.');
        return;
      }
      const qty = Number(d.jumlah_masuk);
      if (!Number.isInteger(qty) || qty < 1) {
        setError('Jumlah masuk harus bilangan bulat minimal 1 di setiap baris.');
        return;
      }
      const price = Number(d.harga_beli_satuan);
      if (!Number.isFinite(price) || price < 0) {
        setError('Harga beli satuan tidak boleh negatif.');
        return;
      }
    }

    const headerRow: Row = {
      no_faktur_supplier: faktur,
      id_supplier: idSupplier,
      tanggal_masuk: tanggalMasuk,
      total_pengeluaran: total,
    };

    const detailRows: Row[] = details.map((d) => ({
      ...(d.id_detail_barang_masuk ? { id_detail_barang_masuk: d.id_detail_barang_masuk } : {}),
      no_faktur_supplier: faktur,
      id_barang: d.id_barang,
      jumlah_masuk: Number(d.jumlah_masuk),
      harga_beli_satuan: Number(d.harga_beli_satuan),
    }));

    const stokCheck = planBarangMasukStok(db, faktur, detailRows);
    if (stokCheck.error) {
      setError(stokCheck.error);
      return;
    }

    if (saveBarangMasuk(isEdit ? 'edit' : 'add', headerRow, detailRows)) {
      showToast(isEdit ? 'Perubahan disimpan' : 'Barang Masuk ditambahkan');
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      title={`${isEdit ? 'Ubah' : 'Tambah'} Barang Masuk`}
      size="lg"
      onClose={onClose}
      footer={
        <>
          {error && <span className="form-error">{error}</span>}
          <span className="fw-bold fs-5" style={{ marginRight: 'auto' }}>
            Total pengeluaran: {rp(total)}
          </span>
          <button type="button" className="btn btn-light" onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="form-barang_masuk" className="btn btn-primary">
            <Icon name="save" />
            <span>Simpan</span>
          </button>
        </>
      }
    >
      <form id="form-barang_masuk" onSubmit={handleSubmit} style={{ display: 'contents' }}>
        <div>
          <label htmlFor="bm-faktur" className="form-label required">
            No. faktur supplier
          </label>
          <input
            id="bm-faktur"
            type="text"
            className="form-control"
            value={noFaktur}
            readOnly={isEdit}
            onChange={(e) => {
              setNoFaktur(e.target.value);
              if (error) setError('');
            }}
          />
        </div>

        <div>
          <label htmlFor="bm-supplier" className="form-label required">
            Supplier
          </label>
          <select
            id="bm-supplier"
            className="form-select"
            value={idSupplier}
            onChange={(e) => {
              setIdSupplier(e.target.value);
              if (error) setError('');
            }}
          >
            <option value="">— Pilih —</option>
            {db.supplier.map((s) => {
              const id = String(s.id_supplier ?? '');
              return (
                <option key={id} value={id}>
                  {refLabel('supplier', id, db)}
                </option>
              );
            })}
          </select>
        </div>

        <div className="full">
          <label htmlFor="bm-tanggal" className="form-label">
            Tanggal masuk
          </label>
          <input
            id="bm-tanggal"
            type="date"
            className="form-control"
            value={tanggalMasuk}
            onChange={(e) => setTanggalMasuk(e.target.value)}
          />
        </div>

        <div className="full">
          <div className="d-flex align-items-center mb-2">
            <span className="form-label" style={{ marginBottom: 0 }}>
              Detail barang masuk
            </span>
            <button
              type="button"
              className="btn btn-sm btn-light-primary ms-auto"
              onClick={() => setDetails((prev) => [...prev, emptyDetail()])}
            >
              <Icon name="plus" />
              <span>Tambah Barang</span>
            </button>
          </div>

          {details.map((d, idx) => {
            const sub = totalPengeluaran(
              Number(d.jumlah_masuk || 0),
              Number(d.harga_beli_satuan || 0),
            );
            return (
              <div key={d.id_detail_barang_masuk ?? `new-bm-${idx}`} className="item-block">
                <div className="item-head">
                  <span className="fw-bold text-gray-800">Barang #{idx + 1}</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-icon btn-light-danger"
                    title="Hapus baris"
                    aria-label={`Hapus barang ${idx + 1}`}
                    onClick={() => handleRemoveDetail(idx)}
                  >
                    <Icon name="trash-2" />
                  </button>
                </div>

                <div className="full">
                  <label className="form-label required">Barang</label>
                  <select
                    className="form-select"
                    aria-label={`Barang baris ${idx + 1}`}
                    value={d.id_barang}
                    onChange={(e) => handleSelectBarang(idx, e.target.value)}
                  >
                    <option value="">— Pilih —</option>
                    {db.barang.map((b) => {
                      const bid = String(b.id_barang ?? '');
                      return (
                        <option key={bid} value={bid}>
                          {refLabel('barang', bid, db)}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="form-label required">Jumlah masuk</label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    className="form-control"
                    aria-label={`Jumlah masuk baris ${idx + 1}`}
                    value={d.jumlah_masuk}
                    onChange={(e) => updateDetail(idx, { jumlah_masuk: e.target.value })}
                  />
                </div>

                <div>
                  <label className="form-label required">Harga beli satuan</label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    className="form-control"
                    aria-label={`Harga beli satuan baris ${idx + 1}`}
                    value={d.harga_beli_satuan}
                    onChange={(e) => updateDetail(idx, { harga_beli_satuan: e.target.value })}
                  />
                  <div className="form-text">Terisi otomatis dari harga satuan barang.</div>
                </div>

                <div className="full">
                  <label className="form-label">Subtotal</label>
                  <input
                    type="text"
                    className="form-control"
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
  );
}

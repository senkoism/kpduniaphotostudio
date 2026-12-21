import { useEffect, useState } from 'react';
import type { Row } from '../data/entities';
import { hargaBeliBarang, refLabel, rp, totalPengeluaran } from '../data/rules';
import { useDB } from '../data/store';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { useToast } from './Toast';

interface BarangMasukFormProps {
  open: boolean;
  editRow: Row | null;
  onClose: () => void;
}

export function BarangMasukForm({ open, editRow, onClose }: BarangMasukFormProps) {
  const { db, addRow, updateRow } = useDB();
  const { showToast } = useToast();
  const isEdit = editRow !== null;

  const [noFaktur, setNoFaktur] = useState('');
  const [idBarang, setIdBarang] = useState('');
  const [idSupplier, setIdSupplier] = useState('');
  const [tanggalMasuk, setTanggalMasuk] = useState('');
  const [jumlahMasuk, setJumlahMasuk] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editRow) {
      setNoFaktur(String(editRow.no_faktur_supplier ?? ''));
      setIdBarang(String(editRow.id_barang ?? ''));
      setIdSupplier(String(editRow.id_supplier ?? ''));
      setTanggalMasuk(String(editRow.tanggal_masuk ?? ''));
      setJumlahMasuk(
        editRow.jumlah_masuk !== undefined && editRow.jumlah_masuk !== null
          ? String(editRow.jumlah_masuk)
          : '',
      );
    } else {
      setNoFaktur('');
      setIdBarang('');
      setIdSupplier('');
      setTanggalMasuk('');
      setJumlahMasuk('');
    }
  }, [open, editRow]);

  const hargaBeli: number | null =
    isEdit && idBarang === String(editRow?.id_barang ?? '')
      ? Number(editRow?.harga_beli_satuan ?? 0)
      : hargaBeliBarang(idBarang, db.barang);

  const jumlahNum = Number(jumlahMasuk || 0);
  const total = totalPengeluaran(jumlahNum, hargaBeli ?? 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const faktur = noFaktur.trim();
    if (!faktur) {
      setError('Kunci utama wajib diisi.');
      return;
    }
    if (!idBarang) {
      setError('Barang wajib diisi.');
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

    const row: Row = {
      no_faktur_supplier: faktur,
      id_barang: idBarang,
      id_supplier: idSupplier,
      tanggal_masuk: tanggalMasuk,
      jumlah_masuk: jumlahMasuk.trim() === '' ? 0 : Number(jumlahMasuk),
      harga_beli_satuan: hargaBeli ?? 0,
      total_pengeluaran: total,
    };

    if (!isEdit) {
      if (addRow('barang_masuk', row)) {
        showToast('Barang Masuk ditambahkan');
        onClose();
      }
    } else {
      const oldPk = String(editRow.no_faktur_supplier ?? '');
      if (updateRow('barang_masuk', oldPk, row)) {
        showToast('Perubahan disimpan');
        onClose();
      }
    }
  };

  return (
    <Modal
      open={open}
      title={`${isEdit ? 'Ubah' : 'Tambah'} Barang Masuk`}
      onClose={onClose}
      footer={
        <>
          <span className="fw-bold fs-5">Total pengeluaran: {rp(total)}</span>
          {error ? <span className="form-error">{error}</span> : <span style={{ flex: 1 }} />}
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
          <label htmlFor="bm-barang" className="form-label required">
            Barang
          </label>
          <select
            id="bm-barang"
            className="form-select"
            value={idBarang}
            onChange={(e) => {
              setIdBarang(e.target.value);
              if (error) setError('');
            }}
          >
            <option value="">— Pilih —</option>
            {db.barang.map((b) => {
              const id = String(b.id_barang ?? '');
              return (
                <option key={id} value={id}>
                  {refLabel('barang', id, db)}
                </option>
              );
            })}
          </select>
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

        <div>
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

        <div>
          <label htmlFor="bm-jumlah" className="form-label">
            Jumlah masuk
          </label>
          <input
            id="bm-jumlah"
            type="number"
            className="form-control"
            value={jumlahMasuk}
            onChange={(e) => setJumlahMasuk(e.target.value)}
          />
        </div>

        <div>
          <span className="form-label">Harga beli satuan</span>
          <div className="fw-semibold text-gray-800">
            {hargaBeli !== null ? rp(hargaBeli) : '–'}
          </div>
          <div className="form-text">Diambil otomatis dari harga satuan barang.</div>
        </div>
      </form>
    </Modal>
  );
}


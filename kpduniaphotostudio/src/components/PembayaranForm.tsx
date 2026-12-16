import { useEffect, useState } from 'react';
import { ENTITIES, type Row } from '../data/entities';
import { nextId, payRoom, refLabel, rp, todayIso } from '../data/rules';
import { useDB } from '../data/store';
import { BuktiDropzone } from './BuktiDropzone';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { useToast } from './Toast';

interface PembayaranFormProps {
  open: boolean;
  noNota: string;
  editRow: Row | null;
  onClose: () => void;
}

export function PembayaranForm({ open, noNota, editRow, onClose }: PembayaranFormProps) {
  const { db, savePembayaran } = useDB();
  const { showToast } = useToast();
  const isEdit = editRow !== null;

  const targetNota = isEdit ? String(editRow.no_nota ?? '') : noNota;
  const excludeId = isEdit ? String(editRow.id_pembayaran ?? '') : undefined;
  const { total, paidOther, room } = payRoom(targetNota, db, excludeId);
  const pesananRow = db.pesanan.find((p) => String(p.no_nota ?? '') === targetNota);

  const [tanggalBayar, setTanggalBayar] = useState(todayIso());
  const [metodeBayar, setMetodeBayar] = useState('Tunai');
  const [dp, setDp] = useState('');
  const [buktiBayar, setBuktiBayar] = useState('');
  const [buktiData, setBuktiData] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editRow) {
      setTanggalBayar(String(editRow.tanggal_bayar ?? todayIso()));
      setMetodeBayar(String(editRow.metode_bayar ?? 'Tunai'));
      setDp(String(editRow.DP ?? ''));
      setBuktiBayar(String(editRow.bukti_bayar ?? ''));
      setBuktiData(String(editRow.bukti_data ?? ''));
    } else {
      setTanggalBayar(todayIso());
      setMetodeBayar('Tunai');
      setDp(String(room));
      setBuktiBayar('');
      setBuktiData('');
    }
  }, [open, editRow, room]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tanggalBayar) {
      setError('Tanggal bayar wajib diisi.');
      return;
    }
    const dpNum = Number(dp);
    if (!dp.trim() || !Number.isInteger(dpNum) || dpNum < 1) {
      setError('Jumlah dibayar minimal Rp 1.');
      return;
    }
    if (dpNum > room) {
      setError(`Jumlah melebihi sisa tagihan (${rp(room)}).`);
      return;
    }

    const idPembayaran = isEdit
      ? String(editRow.id_pembayaran ?? '')
      : nextId(ENTITIES.pembayaran, db.pembayaran);

    const row: Row = {
      id_pembayaran: idPembayaran,
      no_nota: targetNota,
      tanggal_bayar: tanggalBayar,
      metode_bayar: metodeBayar || 'Tunai',
      bukti_bayar: buktiBayar,
      DP: dpNum,
      sisa: Math.max(0, room - dpNum),
      ...(buktiData ? { bukti_data: buktiData } : {}),
    };

    if (savePembayaran(isEdit ? 'edit' : 'add', row)) {
      showToast(isEdit ? 'Perubahan disimpan' : 'Pembayaran dicatat');
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      title={`${isEdit ? 'Ubah' : 'Catat'} Pembayaran – Nota ${targetNota}`}
      onClose={onClose}
      footer={
        <>
          {error && <span className="form-error">{error}</span>}
          <button type="button" className="btn btn-light" onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="form-pembayaran" className="btn btn-primary">
            <Icon name="save" />
            <span>Simpan</span>
          </button>
        </>
      }
    >
      <div className="info-grid">
        <div>
          <span className="k">Pelanggan</span>
          <span className="v">{refLabel('pelanggan', pesananRow?.id_pelanggan, db) || '–'}</span>
        </div>
        <div>
          <span className="k">Total</span>
          <span className="v">{rp(total)}</span>
        </div>
        <div>
          <span className="k">Sudah dibayar</span>
          <span className="v">{rp(paidOther)}</span>
        </div>
        <div>
          <span className="k">Sisa tagihan</span>
          <span className="v">{rp(room)}</span>
        </div>
      </div>

      <form id="form-pembayaran" onSubmit={handleSubmit} style={{ display: 'contents' }}>
        <div>
          <label htmlFor="pb-tgl" className="form-label required">
            Tanggal bayar
          </label>
          <input
            id="pb-tgl"
            type="date"
            className="form-control"
            value={tanggalBayar}
            onChange={(e) => {
              setTanggalBayar(e.target.value);
              if (error) setError('');
            }}
          />
        </div>

        <div>
          <label htmlFor="pb-metode" className="form-label">
            Metode bayar
          </label>
          <select
            id="pb-metode"
            className="form-select"
            value={metodeBayar}
            onChange={(e) => setMetodeBayar(e.target.value)}
          >
            <option value="Tunai">Tunai</option>
            <option value="Transfer">Transfer</option>
            <option value="QRIS">QRIS</option>
          </select>
        </div>

        <div className="full">
          <label htmlFor="pb-dp" className="form-label required">
            Jumlah dibayar (DP)
          </label>
          <input
            id="pb-dp"
            type="number"
            min={1}
            max={room}
            step={1}
            className="form-control"
            value={dp}
            onChange={(e) => {
              setDp(e.target.value);
              if (error) setError('');
            }}
          />
          <div className="form-text">Sisa setelah pembayaran ini dihitung otomatis.</div>
        </div>

        <div className="full">
          <span className="form-label">Bukti bayar</span>
          <BuktiDropzone
            fileName={buktiBayar}
            dataUrl={buktiData}
            onChange={(name, data) => {
              setBuktiBayar(name);
              setBuktiData(data);
            }}
          />
        </div>
      </form>
    </Modal>
  );
}


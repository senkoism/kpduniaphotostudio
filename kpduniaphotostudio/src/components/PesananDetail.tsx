import type { Row } from '../data/entities';
import { refLabel, rp } from '../data/rules';
import { useDB } from '../data/store';
import { Modal } from './Modal';

interface PesananDetailProps {
  open: boolean;
  pesanan: Row | null;
  onClose: () => void;
}

export function PesananDetail({ open, pesanan, onClose }: PesananDetailProps) {
  const { db } = useDB();
  if (!pesanan) return null;

  const noNota = String(pesanan.no_nota ?? '');
  const details = db.detail_pesanan.filter((d) => String(d.no_nota ?? '') === noNota);

  return (
    <Modal
      open={open}
      title={`Detail Pesanan – Nota ${noNota}`}
      size="lg"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-light" onClick={onClose}>
          Tutup
        </button>
      }
    >
      <div className="info-grid">
        <div>
          <span className="k">Pelanggan</span>
          <span className="v">{refLabel('pelanggan', pesanan.id_pelanggan, db) || '–'}</span>
        </div>
        <div>
          <span className="k">Karyawan pencatat</span>
          <span className="v">{refLabel('karyawan', pesanan.id_karyawan, db) || '–'}</span>
        </div>
        <div>
          <span className="k">Tanggal pesanan</span>
          <span className="v">{String(pesanan.tanggal_pesanan ?? '–')}</span>
        </div>
        <div>
          <span className="k">Total harga</span>
          <span className="v">{rp(pesanan.total_harga)}</span>
        </div>
      </div>

      <div className="full table-responsive">
        <table className="table">
          <thead>
            <tr>
              <th>Layanan</th>
              <th>Foto dipilih</th>
              <th>Ukuran</th>
              <th>Jumlah foto</th>
              <th>Warna</th>
              <th>Layar</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {details.length === 0 ? (
              <tr>
                <td colSpan={7} className="table-empty">
                  Belum ada item layanan.
                </td>
              </tr>
            ) : (
              details.map((d, idx) => (
                <tr key={`${String(d.id_layanan ?? '')}-${idx}`}>
                  <td>{refLabel('layanan', d.id_layanan, db) || '–'}</td>
                  <td>{String(d.foto_dipilih || '–')}</td>
                  <td>{String(d.ukuran || '–')}</td>
                  <td>{String(d.jumlah_foto ?? 0)}</td>
                  <td>{String(d.warna || '–')}</td>
                  <td>{String(d.layar || '–')}</td>
                  <td>{rp(d.subtotal)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}


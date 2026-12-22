import type { Row } from '../data/entities';
import { refLabel } from '../data/rules';
import { useDB } from '../data/store';
import { Modal } from './Modal';

interface BarangKeluarDetailProps {
  open: boolean;
  header: Row | null;
  onClose: () => void;
}

export function BarangKeluarDetail({ open, header, onClose }: BarangKeluarDetailProps) {
  const { db } = useDB();
  if (!header) return null;

  const idBk = String(header.id_barang_keluar ?? '');
  const details = db.detail_barang_keluar.filter(
    (d) => String(d.id_barang_keluar ?? '') === idBk,
  );

  return (
    <Modal
      open={open}
      title={`Detail Barang Keluar – ${idBk}`}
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
          <span className="k">ID Barang Keluar</span>
          <span className="v">{idBk || '–'}</span>
        </div>
        <div>
          <span className="k">Tanggal keluar</span>
          <span className="v">{String(header.tanggal_keluar || '–')}</span>
        </div>
        <div>
          <span className="k">Detail pesanan</span>
          <span className="v">
            {refLabel('detail_pesanan', header.id_detail_pesanan, db) || '–'}
          </span>
        </div>
      </div>

      <div className="full table-responsive">
        <table className="table">
          <thead>
            <tr>
              <th>Barang</th>
              <th>Jumlah digunakan</th>
              <th>Detail pesanan</th>
            </tr>
          </thead>
          <tbody>
            {details.length === 0 ? (
              <tr>
                <td colSpan={3} className="table-empty">
                  Belum ada detail barang keluar.
                </td>
              </tr>
            ) : (
              details.map((d) => {
                const idB = String(d.id_barang ?? '');
                const namaSnapshot = String(d.nama_barang ?? '');
                const barangLabel = namaSnapshot
                  ? `${idB} · ${namaSnapshot}`
                  : refLabel('barang', idB, db) || '–';
                return (
                  <tr key={String(d.id_detail_barang_keluar ?? '')}>
                    <td>{barangLabel}</td>
                    <td>{String(d.jumlah_digunakan ?? 0)}</td>
                    <td>
                      {refLabel('detail_pesanan', d.id_detail_pesanan, db) || '–'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

import type { Row } from '../data/entities';
import { refLabel, rp, totalPengeluaran } from '../data/rules';
import { useDB } from '../data/store';
import { Modal } from './Modal';

interface BarangMasukDetailProps {
  open: boolean;
  header: Row | null;
  onClose: () => void;
}

export function BarangMasukDetail({ open, header, onClose }: BarangMasukDetailProps) {
  const { db } = useDB();
  if (!header) return null;

  const noFaktur = String(header.no_faktur_supplier ?? '');
  const details = db.detail_barang_masuk.filter(
    (d) => String(d.no_faktur_supplier ?? '') === noFaktur,
  );

  return (
    <Modal
      open={open}
      title={`Detail Barang Masuk – ${noFaktur}`}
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
          <span className="k">No. faktur supplier</span>
          <span className="v">{noFaktur || '–'}</span>
        </div>
        <div>
          <span className="k">Supplier</span>
          <span className="v">{refLabel('supplier', header.id_supplier, db) || '–'}</span>
        </div>
        <div>
          <span className="k">Tanggal masuk</span>
          <span className="v">{String(header.tanggal_masuk || '–')}</span>
        </div>
        <div>
          <span className="k">Total pengeluaran</span>
          <span className="v">{rp(header.total_pengeluaran)}</span>
        </div>
      </div>

      <div className="full table-responsive">
        <table className="table">
          <thead>
            <tr>
              <th>Barang</th>
              <th>Jumlah masuk</th>
              <th>Harga beli satuan</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {details.length === 0 ? (
              <tr>
                <td colSpan={4} className="table-empty">
                  Belum ada detail barang masuk.
                </td>
              </tr>
            ) : (
              details.map((d) => {
                const qty = Number(d.jumlah_masuk ?? 0);
                const price = Number(d.harga_beli_satuan ?? 0);
                return (
                  <tr key={String(d.id_detail_barang_masuk ?? '')}>
                    <td>{refLabel('barang', d.id_barang, db) || '–'}</td>
                    <td>{qty}</td>
                    <td>{rp(price)}</td>
                    <td>{rp(totalPengeluaran(qty, price))}</td>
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

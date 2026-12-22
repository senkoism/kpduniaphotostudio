import type { Row } from '../data/entities';
import { formatDateTime, itemSubtotal, parseFoto, refLabel, rp } from '../data/rules';
import { useDB } from '../data/store';
import { Badge } from './Badge';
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
          <span className="v">{formatDateTime(pesanan.tanggal_pesanan)}</span>
        </div>
        <div>
          <span className="k">Tanggal selesai</span>
          <span className="v">{formatDateTime(pesanan.tanggal_selesai)}</span>
        </div>
        <div>
          <span className="k">Total harga</span>
          <span className="v">{rp(pesanan.total_harga)}</span>
        </div>
        <div>
          <span className="k">Status pesanan</span>
          <span className="v">
            <Badge
              variant={
                String(pesanan.status_pesanan ?? 'Aktif') === 'Aktif' ? 'success' : 'danger'
              }
            >
              {String(pesanan.status_pesanan ?? 'Aktif')}
            </Badge>
          </span>
        </div>
      </div>

      <div className="full table-responsive">
        <table className="table">
          <thead>
            <tr>
              <th>Layanan</th>
              <th>Foto dipilih</th>
              <th>Jumlah copy</th>
              <th>Warna</th>
              <th>Layar</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {details.length === 0 ? (
              <tr>
                <td colSpan={6} className="table-empty">
                  Belum ada item layanan.
                </td>
              </tr>
            ) : (
              details.map((d, idx) => {
                const parsed = parseFoto(d.foto_dipilih);
                const sub = itemSubtotal(
                  String(d.id_layanan ?? ''),
                  Number(d.jumlah_foto ?? 0),
                  parsed.files.length,
                  db.layanan,
                );
                return (
                  <tr key={String(d.id_detail_pesanan ?? idx)}>
                    <td>{refLabel('layanan', d.id_layanan, db) || '–'}</td>
                    <td>
                      {parsed.files.length > 0 ? (
                        <div className="thumb-grid">
                          {parsed.files.map((f) => (
                            <div key={f.nama} className="thumb" style={{ cursor: 'default' }}>
                              <img src={f.data} alt={f.nama} />
                              <span title={f.nama}>{f.nama}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        parsed.legacy || '–'
                      )}
                    </td>
                    <td>{String(d.jumlah_foto ?? 0)}</td>
                    <td>{String(d.warna || '–')}</td>
                    <td>{String(d.layar || '–')}</td>
                    <td>{rp(sub)}</td>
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

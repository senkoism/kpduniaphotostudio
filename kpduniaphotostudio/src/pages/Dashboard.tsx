import { Link } from 'react-router-dom';
import { Badge } from '../components/Badge';
import { Icon } from '../components/Icon';
import { useAccess } from '../data/auth';
import { DASHBOARD_ENTITY_KEYS, ENTITIES } from '../data/entities';
import { refLabel, rp } from '../data/rules';
import { useDB } from '../data/store';

export function Dashboard() {
  const { db } = useDB();
  const { canView } = useAccess();

  const viewPesanan = canView('pesanan');
  const viewBarang = canView('barang');

  const totalNilaiPesanan = db.pesanan.reduce(
    (sum, p) => sum + Number(p.total_harga ?? 0),
    0,
  );

  const stokMenipis = db.barang.filter(
    (b) => Number(b.stok ?? 0) <= Number(b.stok_minimum ?? 0),
  );

  const pesananTerbaru = [...db.pesanan]
    .sort((a, b) =>
      String(b.tanggal_pesanan ?? '').localeCompare(String(a.tanggal_pesanan ?? '')),
    )
    .slice(0, 5);

  return (
    <>
      <div className="stats">
        {viewPesanan && (
          <div className="card stat" style={{ cursor: 'default' }}>
            <Icon name="banknote" className="ico" />
            <span className="lbl">Total nilai pesanan</span>
            <span className="num">{rp(totalNilaiPesanan)}</span>
          </div>
        )}

        {viewBarang && (
          <Link to="/barang" className="card stat">
            <Icon name="triangle-alert" className="ico" />
            <span className="lbl">Barang stok menipis</span>
            <span className="num">{stokMenipis.length}</span>
          </Link>
        )}

        {DASHBOARD_ENTITY_KEYS.filter((key) => canView(key)).map((key) => {
          const ent = ENTITIES[key];
          return (
            <Link key={key} to={`/${key}`} className="card stat">
              <Icon name={ent.icon} className="ico" />
              <span className="lbl">{ent.title}</span>
              <span className="num">{db[key].length}</span>
            </Link>
          );
        })}
      </div>

      {(viewPesanan || viewBarang) && (
        <div className="grid-2">
          {viewPesanan && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Pesanan terbaru</h2>
              </div>
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>No. nota</th>
                      <th>Pelanggan</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pesananTerbaru.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="table-empty">
                          Belum ada pesanan.
                        </td>
                      </tr>
                    ) : (
                      pesananTerbaru.map((p) => (
                        <tr key={String(p.no_nota ?? '')}>
                          <td>{String(p.no_nota ?? '')}</td>
                          <td>{refLabel('pelanggan', p.id_pelanggan, db) || '–'}</td>
                          <td>{rp(p.total_harga)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {viewBarang && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Stok menipis</h2>
              </div>
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Barang</th>
                      <th>Stok</th>
                      <th>Minimum</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stokMenipis.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="table-empty">
                          Semua stok aman.
                        </td>
                      </tr>
                    ) : (
                      stokMenipis.map((b) => (
                        <tr key={String(b.id_barang ?? '')}>
                          <td>{String(b.nama_barang ?? '')}</td>
                          <td>
                            <Badge variant="danger">
                              {`${String(b.stok ?? 0)} ${String(b.satuan ?? '')}`.trim()}
                            </Badge>
                          </td>
                          <td>{String(b.stok_minimum ?? 0)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

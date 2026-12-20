import { NavLink } from 'react-router-dom';
import { useAccess } from '../data/auth';
import type { EntityKey } from '../data/entities';
import { Icon, type IconName } from './Icon';

interface NavItem {
  label: string;
  to: string;
  icon: IconName;
  entityKey?: EntityKey;
}

interface NavGroup {
  heading?: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    items: [{ label: 'Dashboard', to: '/dashboard', icon: 'layout-dashboard' }],
  },
  {
    heading: 'Transaksi',
    items: [
      { label: 'Pesanan', to: '/pesanan', icon: 'receipt', entityKey: 'pesanan' },
      { label: 'Pembayaran', to: '/pembayaran', icon: 'wallet', entityKey: 'pembayaran' },
    ],
  },
  {
    heading: 'Data master',
    items: [
      { label: 'Pelanggan', to: '/pelanggan', icon: 'users', entityKey: 'pelanggan' },
      { label: 'Layanan', to: '/layanan', icon: 'camera', entityKey: 'layanan' },
      { label: 'Detail Layanan Barang', to: '/detail_layanan_barang', icon: 'boxes', entityKey: 'detail_layanan_barang' },
      { label: 'Karyawan', to: '/karyawan', icon: 'contact', entityKey: 'karyawan' },
      { label: 'Akun', to: '/akun', icon: 'key-round', entityKey: 'akun' },
    ],
  },
  {
    heading: 'Inventori',
    items: [
      { label: 'Barang', to: '/barang', icon: 'package', entityKey: 'barang' },
      { label: 'Barang Masuk', to: '/barang_masuk', icon: 'package-plus', entityKey: 'barang_masuk' },
      { label: 'Barang Keluar', to: '/barang_keluar', icon: 'package-minus', entityKey: 'barang_keluar' },
      { label: 'Supplier', to: '/supplier', icon: 'truck', entityKey: 'supplier' },
      { label: 'Opname Barang', to: '/opname_barang', icon: 'clipboard-check', entityKey: 'opname_barang' },
    ],
  },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { canView } = useAccess();

  return (
    <>
      <aside className={`app-sidebar${open ? ' on' : ''}`}>
        <div className="app-sidebar-logo">
          <span className="mark">
            <Icon name="camera" />
          </span>
          <span>Dunia Photo Studio</span>
        </div>
        <nav className="app-sidebar-menu" aria-label="Menu utama">
          <div className="menu">
            {NAV_GROUPS.map((group, idx) => {
              const visibleItems = group.items.filter(
                (item) => !item.entityKey || canView(item.entityKey),
              );
              if (visibleItems.length === 0) return null;
              return (
                <div key={group.heading ?? `group-${idx}`}>
                  {group.heading && (
                    <div className="menu-item">
                      <span className="menu-heading">{group.heading}</span>
                    </div>
                  )}
                  {visibleItems.map((item) => (
                    <div className="menu-item" key={item.to}>
                      <NavLink
                        to={item.to}
                        className={({ isActive }) => `menu-link${isActive ? ' active' : ''}`}
                        onClick={() => {
                          if (window.innerWidth < 992) onClose();
                        }}
                      >
                        <span className="menu-icon">
                          <Icon name={item.icon} />
                        </span>
                        <span>{item.label}</span>
                      </NavLink>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </nav>
      </aside>
      <div className="app-sidebar-overlay" onClick={onClose} aria-hidden="true" />
    </>
  );
}

import { NavLink } from 'react-router-dom';
import { Icon, type IconName } from './Icon';

interface NavItem {
  label: string;
  to: string;
  icon: IconName;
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
      { label: 'Pesanan', to: '/pesanan', icon: 'receipt' },
      { label: 'Pembayaran', to: '/pembayaran', icon: 'wallet' },
    ],
  },
  {
    heading: 'Data master',
    items: [
      { label: 'Pelanggan', to: '/pelanggan', icon: 'users' },
      { label: 'Layanan', to: '/layanan', icon: 'camera' },
      { label: 'Karyawan', to: '/karyawan', icon: 'contact' },
      { label: 'Akun', to: '/akun', icon: 'key-round' },
    ],
  },
  {
    heading: 'Inventori',
    items: [
      { label: 'Barang', to: '/barang', icon: 'package' },
      { label: 'Barang Masuk', to: '/barang_masuk', icon: 'package-plus' },
      { label: 'Supplier', to: '/supplier', icon: 'truck' },
      { label: 'Opname Barang', to: '/opname_barang', icon: 'clipboard-check' },
    ],
  },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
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
            {NAV_GROUPS.map((group, idx) => (
              <div key={group.heading ?? `group-${idx}`}>
                {group.heading && (
                  <div className="menu-item">
                    <span className="menu-heading">{group.heading}</span>
                  </div>
                )}
                {group.items.map((item) => (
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
            ))}
          </div>
        </nav>
      </aside>
      <div className="app-sidebar-overlay" onClick={onClose} aria-hidden="true" />
    </>
  );
}


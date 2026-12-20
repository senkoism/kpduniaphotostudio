import { useAuth } from '../data/auth';
import { Icon } from './Icon';

interface HeaderProps {
  scrolled: boolean;
  theme: 'light' | 'dark';
  onToggleSidebar: () => void;
  onToggleTheme: () => void;
}

export function Header({ scrolled, theme, onToggleSidebar, onToggleTheme }: HeaderProps) {
  const { user, logout } = useAuth();

  return (
    <header className={`app-header${scrolled ? ' scrolled' : ''}`}>
      <button
        type="button"
        className="btn btn-icon btn-light d-lg-none"
        onClick={onToggleSidebar}
        aria-label="Menu"
        title="Menu"
      >
        <Icon name="menu" />
      </button>
      <span className="ms-auto" />
      {user && (
        <span className="fw-semibold text-gray-800 fs-6">
          {user.nama_karyawan} · {user.role}
        </span>
      )}
      <button
        type="button"
        className="btn btn-icon btn-light"
        onClick={onToggleTheme}
        aria-label={theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
        title={theme === 'dark' ? 'Tema terang' : 'Tema gelap'}
      >
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>
      <button
        type="button"
        className="btn btn-icon btn-light"
        onClick={logout}
        aria-label="Keluar"
        title="Keluar"
      >
        <Icon name="log-out" />
      </button>
    </header>
  );
}

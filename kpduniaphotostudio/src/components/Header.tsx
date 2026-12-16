import { Icon } from './Icon';

interface HeaderProps {
  scrolled: boolean;
  theme: 'light' | 'dark';
  onToggleSidebar: () => void;
  onToggleTheme: () => void;
}

export function Header({ scrolled, theme, onToggleSidebar, onToggleTheme }: HeaderProps) {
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
      <button
        type="button"
        className="btn btn-icon btn-light"
        onClick={onToggleTheme}
        aria-label={theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
        title={theme === 'dark' ? 'Tema terang' : 'Tema gelap'}
      >
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>
    </header>
  );
}


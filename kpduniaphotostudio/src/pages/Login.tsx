import { useState } from 'react';
import { Icon } from '../components/Icon';
import { useTheme } from '../components/useTheme';
import { useAuth } from '../data/auth';

export function Login() {
  useTheme();
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Username wajib diisi.');
      return;
    }
    if (!password) {
      setError('Password wajib diisi.');
      return;
    }
    const res = login(username, password);
    if (!res.ok) {
      setError(res.error);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <div className="card-body">
          <div className="d-flex align-items-center gap-3 mb-5">
            <span className="mark">
              <Icon name="camera" />
            </span>
            <div>
              <h1 className="fs-3 fw-bolder">Dunia Photo Studio</h1>
              <div className="text-muted fs-7">Sistem Informasi Studio Foto</div>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label htmlFor="login-username" className="form-label required">
                Username
              </label>
              <input
                id="login-username"
                type="text"
                className="form-control"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError('');
                }}
              />
            </div>

            <div className="mb-4">
              <label htmlFor="login-password" className="form-label required">
                Password
              </label>
              <div className="pw-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                />
                <button
                  type="button"
                  className="btn btn-sm btn-icon pw-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  title={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  <Icon name={showPassword ? 'eye-off' : 'eye'} />
                </button>
              </div>
            </div>

            {error && <div className="form-error mb-4">{error}</div>}

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Masuk
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}


import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { EntityKey } from './entities';
import { canManage, canView } from './permissions';
import { useDB } from './store';

const SESSION_KEY = 'dps_session';

export interface AuthUser {
  id_akun: string;
  id_karyawan: string;
  nama_karyawan: string;
  role: string;
  username: string;
}

export type LoginResult = { ok: true } | { ok: false; error: string };

interface AuthContextValue {
  user: AuthUser | null;
  login: (username: string, password: string) => LoginResult;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { db } = useDB();
  const [sessionId, setSessionId] = useState<string | null>(readSession);

  const user = useMemo<AuthUser | null>(() => {
    if (!sessionId) return null;
    const akun = db.akun.find((a) => String(a.id_akun ?? '') === sessionId);
    if (!akun || String(akun.status_akun ?? '') !== 'Aktif') return null;
    const karyawan = db.karyawan.find(
      (k) => String(k.id_karyawan ?? '') === String(akun.id_karyawan ?? ''),
    );
    if (!karyawan || String(karyawan.status_karyawan ?? '') !== 'Aktif') return null;
    return {
      id_akun: String(akun.id_akun ?? ''),
      id_karyawan: String(karyawan.id_karyawan ?? ''),
      nama_karyawan: String(karyawan.nama_karyawan ?? ''),
      role: String(karyawan.role ?? ''),
      username: String(akun.username ?? ''),
    };
  }, [sessionId, db.akun, db.karyawan]);

  useEffect(() => {
    if (sessionId && !user) {
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch {
        // ignore storage errors
      }
      setSessionId(null);
    }
  }, [sessionId, user]);

  const login = useCallback(
    (username: string, password: string): LoginResult => {
      const uname = username.trim();
      const akun = db.akun.find(
        (a) =>
          String(a.username ?? '').trim() === uname &&
          String(a.password ?? '') === password,
      );
      if (!akun) {
        return { ok: false, error: 'Username atau password salah.' };
      }
      const karyawan = db.karyawan.find(
        (k) => String(k.id_karyawan ?? '') === String(akun.id_karyawan ?? ''),
      );
      if (
        String(akun.status_akun ?? '') !== 'Aktif' ||
        !karyawan ||
        String(karyawan.status_karyawan ?? '') !== 'Aktif'
      ) {
        return { ok: false, error: 'Akun atau karyawan tidak aktif.' };
      }
      const idAkun = String(akun.id_akun ?? '');
      try {
        localStorage.setItem(SESSION_KEY, idAkun);
      } catch {
        // ignore storage errors
      }
      setSessionId(idAkun);
      return { ok: true };
    },
    [db.akun, db.karyawan],
  );

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore storage errors
    }
    setSessionId(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function useAccess() {
  const { user } = useAuth();
  const role = user?.role ?? '';
  return {
    role,
    canView: (key: EntityKey) => canView(role, key),
    canManage: (key: EntityKey) => canManage(role, key),
  };
}


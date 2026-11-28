
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from 'react';

import {
  login as loginRequest,
  register as registerRequest,
  logout as logoutRequest,
  getCurrentUsuario,
  type TipoUsuario,
  type Usuario,
} from '../api/usuario';
import { getStoredToken, setOnSesionExpirada, setToken } from '../api/client';
import {
  eliminarTokenPush,
  invalidarTokenPushLocal,
  registrarTokenPush,
} from '../notificaciones/tokenPush';
import { reiniciarContadorNoLeidas } from '../hooks/useContadorNoLeidas';
import { useAlert } from './AlertContext';
import { MENSAJE_ERROR_SESION } from '../utils/errorApp';

interface AuthUser extends Usuario {
  tipo_usuario: TipoUsuario;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isGuest: boolean;
  login: (email: string, contrasena: string) => Promise<void>;
  register: (
    nombre: string,
    email: string,
    contrasena: string,
    tipo_usuario: TipoUsuario,
    telefono?: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  continueAsGuest: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);
  const { mostrarError } = useAlert();
  const restaurandoSesionRef = useRef(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const savedToken = await getStoredToken();

        if (!savedToken) {
          if (active) {
            setUser(null);
          }
          return;
        }

        const { data } = await getCurrentUsuario();

        if (active) {
          setUser(data);
          registrarTokenPush(data._id);
        }
      } catch {
        await setToken(null);
        if (active) {
          setUser(null);
        }
      } finally {
        restaurandoSesionRef.current = false;
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  function continueAsGuest() {
    setIsGuest(true);
  }

  async function login(
    email: string,
    contrasena: string,
  ): Promise<void> {
    setIsLoading(true);

    try {
      const result = await loginRequest(email, contrasena);

      invalidarTokenPushLocal();
      reiniciarContadorNoLeidas();
      await setToken(result.token);

      const { data } = await getCurrentUsuario();
      setUser(data);
      registrarTokenPush(data._id);
    } catch (error) {
      invalidarTokenPushLocal();
      setUser(null);
      await setToken(null);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }

  async function register(
    nombre: string,
    email: string,
    contrasena: string,
    tipo_usuario: TipoUsuario,
    telefono?: string,
  ): Promise<void> {
    await registerRequest(
      nombre,
      email,
      contrasena,
      tipo_usuario,
      telefono,
    );

    await login(email, contrasena);
  }

  async function limpiarSesionLocal(): Promise<void> {
    invalidarTokenPushLocal();
    reiniciarContadorNoLeidas();
    await setToken(null);
    setUser(null);
    setIsGuest(false);
  }

  useEffect(() => {
    setOnSesionExpirada(async () => {
      await limpiarSesionLocal();
      if (restaurandoSesionRef.current) {
        return;
      }
      mostrarError(MENSAJE_ERROR_SESION, 'Sesión expirada');
    });

    return () => setOnSesionExpirada(null);
  }, [mostrarError]);

  async function logout(): Promise<void> {
    try {
      if (user) {
        await eliminarTokenPush();
      }
      await logoutRequest();
    } catch {
      // Si el token ya no vale, igual se limpia en local.
    } finally {
      await limpiarSesionLocal();
    }
  }

  async function refreshUser(): Promise<void> {
    const { data } = await getCurrentUsuario();
    setUser(data);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: user !== null,
        isGuest,
        login,
        register,
        logout,
        refreshUser,
        continueAsGuest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth debe usarse dentro de un <AuthProvider>');
  }

  return context;
}

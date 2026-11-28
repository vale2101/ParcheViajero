import { useEffect, useLayoutEffect, useRef } from 'react';
import { usePathname } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import type { TipoUsuario } from '../api/usuario';
import {
  conectarRecepcionAvisos,
  drenarRecepcionAvisos,
  fijarSesionAvisos,
  olvidarAvisoInicialSiLlegamos,
} from './recepcionAvisos';

export default function PuenteAvisos() {
  const { user, isLoading } = useAuth();
  const path = usePathname();
  const sesionRef = useRef({ lista: false, rol: null as TipoUsuario | null });
  sesionRef.current = {
    lista: !isLoading,
    rol: user?.tipo_usuario ?? null,
  };

  useLayoutEffect(() => {
    fijarSesionAvisos(() => sesionRef.current);
    const desconectar = conectarRecepcionAvisos();
    drenarRecepcionAvisos();
    return desconectar;
  }, []);

  useEffect(() => {
    fijarSesionAvisos(() => sesionRef.current);
    drenarRecepcionAvisos();
  }, [isLoading, user]);

  useEffect(() => {
    olvidarAvisoInicialSiLlegamos(path);
  }, [path]);

  return null;
}

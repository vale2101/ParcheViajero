import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
  listarNotificaciones,
  marcarNotificacionLeida,
  marcarNotificacionesLeidas,
  type Notificacion,
} from '../api/notificacion';
import { logError } from '../utils/errorApp';
import { quedaOtraPagina, unirPagina } from '../notificaciones/aperturaBandeja';
import { refrescarNoLeidas } from './useContadorNoLeidas';

const LIMITE = 20;

export function useBandejaNotificaciones() {
  const [items, setItems] = useState<Notificacion[]>([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [cargando, setCargando] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await listarNotificaciones(1, LIMITE);
      setItems(respuesta.data);
      setTotal(respuesta.total);
      setPagina(respuesta.pagina);
      void refrescarNoLeidas();
    } catch (err) {
      logError('No se pudieron cargar las notificaciones', err);
      setError('No hemos podido obtener tus notificaciones.');
    } finally {
      setCargando(false);
    }
  }, []);

  const cargarMas = useCallback(async () => {
    if (cargando || cargandoMas || !quedaOtraPagina(items.length, total)) return;
    setCargandoMas(true);
    try {
      const respuesta = await listarNotificaciones(pagina + 1, LIMITE);
      setItems((prev) => unirPagina(prev, respuesta.data));
      setTotal(respuesta.total);
      setPagina(respuesta.pagina);
    } catch (err) {
      logError('No se pudo cargar más notificaciones', err);
      setError('No hemos podido obtener tus notificaciones.');
    } finally {
      setCargandoMas(false);
    }
  }, [cargando, cargandoMas, items.length, pagina, total]);

  const marcarLeida = useCallback(async (id: string) => {
    const previa = items.find((item) => item._id === id);
    if (previa?.leida) return;
    setItems((prev) => prev.map((item) => (item._id === id ? { ...item, leida: true } : item)));
    try {
      await marcarNotificacionLeida(id);
      await refrescarNoLeidas();
    } catch (err) {
      logError('No se pudo marcar la notificación', err);
      setItems((prev) => prev.map((item) => (item._id === id && previa ? previa : item)));
      throw err;
    }
  }, [items]);

  const marcarTodas = useCallback(async () => {
    const copia = items;
    setItems((prev) => prev.map((item) => ({ ...item, leida: true })));
    try {
      await marcarNotificacionesLeidas();
      await refrescarNoLeidas();
    } catch (err) {
      logError('No se pudieron marcar las notificaciones', err);
      setItems(copia);
      throw err;
    }
  }, [items]);

  const enfocada = useRef(false);

  useFocusEffect(
    useCallback(() => {
      enfocada.current = true;
      void recargar();
      return () => {
        enfocada.current = false;
      };
    }, [recargar]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active' && enfocada.current) void recargar();
    });
    return () => sub.remove();
  }, [recargar]);

  return {
    items,
    total,
    cargando,
    cargandoMas,
    error,
    hayMas: quedaOtraPagina(items.length, total),
    recargar,
    cargarMas,
    marcarLeida,
    marcarTodas,
  };
}

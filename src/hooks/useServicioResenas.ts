import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createResena, updateResena, getResenasByServicio, type Resena } from '../api/resena';
import type { Servicio } from '../api/servicio';
import { logError } from '../utils/errorApp';
import { useAlert } from '../context/AlertContext';
import { idUsuarioResena } from '../utils/resenaAutor';

export function useServicioResenas(servicio: Servicio | null, visible: boolean) {
  const { user } = useAuth();
  const { errorVital } = useAlert();
  const [resenas, setResenas] = useState<Resena[]>([]);
  const [loading, setLoading] = useState(false);
  const [calificacion, setCalificacion] = useState(0);
  const [comentario, setComentario] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [miResena, setMiResena] = useState<Resena | null>(null);

  const cargarResenas = useCallback(async () => {
    if (!servicio) return;
    setLoading(true);
    try {
      const { data } = await getResenasByServicio(servicio._id);
      setResenas(data);

      const propia = data.find((r) => idUsuarioResena(r) === user?._id) ?? null;
      setMiResena(propia);
      setCalificacion(propia?.calificacion ?? 0);
      setComentario(propia?.comentario ?? '');
    } catch (err) {
      logError('No se pudieron cargar las reseñas del servicio', err);
      setResenas([]);
    } finally {
      setLoading(false);
    }
  }, [servicio, user?._id]);

  useEffect(() => {
    if (visible) {
      setError(null);
      cargarResenas();
    }
  }, [visible, cargarResenas]);

  async function enviar(): Promise<boolean> {
    if (!servicio || !user) return false;

    setError(null);
    setSubmitting(true);

    try {
      if (miResena) {
        await updateResena(miResena._id, {
          calificacion,
          comentario: comentario.trim() || undefined,
        });
      } else {
        await createResena({
          usuario_id: user._id,
          servicio_id: servicio._id,
          calificacion,
          comentario: comentario.trim() || undefined,
        });
      }

      await cargarResenas();
      return true;
    } catch (err) {
      setError(
        errorVital(
          'No se pudo guardar la reseña',
          err,
          'Error en la base de datos. Inténtalo más tarde.',
          'No se pudo guardar',
        ),
      );
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  return {
    usuarioId: user?._id,
    resenas,
    loading,
    calificacion,
    setCalificacion,
    comentario,
    setComentario,
    error,
    setError,
    submitting,
    miResena,
    enviar,
  };
}
import { useCallback, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { leerPermisoUbicacion, leerUbicacionActual } from '../ubicacion/lecturaUbicacion';
import { sincronizarUbicacionViajero } from '../ubicacion/sincronizarUbicacion';

export interface UserLocation {
  lat: number;
  lng: number;
}

export function useUserLocation() {
  const { user } = useAuth();
  const viajeroId = user?.tipo_usuario === 'registrado' ? user._id : null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const obtenerUbicacion = useCallback(async (): Promise<UserLocation | null> => {
    if (!viajeroId) {
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      const coords = await leerUbicacionActual();
      sincronizarUbicacionViajero(viajeroId, 'registrado');

      if (!coords) {
        const permiso = await leerPermisoUbicacion();
        setError(
          permiso === 'granted'
            ? 'No hemos podido obtener tu ubicación. Inténtalo de nuevo.'
            : 'Permiso de ubicación denegado',
        );
        return null;
      }

      return { lat: coords.latitud, lng: coords.longitud };
    } finally {
      setLoading(false);
    }
  }, [viajeroId]);

  return { obtenerUbicacion, loading, error };
}

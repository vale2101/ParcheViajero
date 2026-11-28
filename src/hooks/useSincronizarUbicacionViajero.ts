import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '../context/AuthContext';
import {
  invalidarUbicacionLocal,
  sincronizarUbicacionViajero,
} from '../ubicacion/sincronizarUbicacion';

export function useSincronizarUbicacionViajero(): void {
  const { user } = useAuth();
  const viajeroId = user?.tipo_usuario === 'registrado' ? user._id : null;

  useEffect(() => {
    if (!viajeroId) {
      return;
    }

    sincronizarUbicacionViajero(viajeroId, 'registrado');

    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        sincronizarUbicacionViajero(viajeroId, 'registrado');
      }
    });

    return () => {
      suscripcion.remove();
      invalidarUbicacionLocal();
    };
  }, [viajeroId]);
}

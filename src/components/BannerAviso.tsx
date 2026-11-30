import { useEffect } from 'react';
import { useSyncExternalStore } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { resolverDestinoAviso } from '../notificaciones/destinoAviso';
import {
  cerrarAvisoVisible,
  leerAvisoVisible,
  suscribirAvisoVisible,
} from '../notificaciones/avisoVisible';
import { hrefDeAviso } from '../notificaciones/recepcionAvisos';
import { colors } from '../styles/theme';
import { styles } from '../styles/BannerAviso.styles';

const PERMANENCIA_MS = 6000;

function useAvisoVisible() {
  return useSyncExternalStore(suscribirAvisoVisible, leerAvisoVisible, () => null);
}

function textoAccion(tipo: string | null): string {
  switch (tipo) {
    case 'NUEVA_RESENA':
      return 'Toca para ver la reseña';
    case 'SERVICIO_PENDIENTE_APROBACION':
      return 'Toca para revisar la solicitud';
    case 'SERVICIO_APROBADO':
    case 'SERVICIO_RECHAZADO':
      return 'Toca para ver el servicio';
    case 'NUEVO_SERVICIO_CERCANO':
      return 'Toca para verlo en el mapa';
    case 'RECORDATORIO_VIERNES':
      return 'Toca para explorar';
    default:
      return 'Toca para ver';
  }
}

export default function BannerAviso() {
  const aviso = useAvisoVisible();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  useEffect(() => {
    if (!aviso) return;
    const id = aviso.id;
    const timer = setTimeout(() => cerrarAvisoVisible(id), PERMANENCIA_MS);
    return () => clearTimeout(timer);
  }, [aviso]);

  if (!aviso) return null;

  function abrir(): void {
    if (!aviso) return;
    const id = aviso.id;
    const decision = resolverDestinoAviso(aviso.datos, user?.tipo_usuario ?? null, id);
    cerrarAvisoVisible(id);
    if (decision.accion === 'navegar') {
      router.navigate(hrefDeAviso(decision.destino));
      return;
    }
    if (user) router.navigate('/notificaciones');
  }

  return (
    <View pointerEvents="box-none" style={[styles.capa, { top: insets.top + 8 }]}>
      <View style={styles.tarjeta}>
        <Pressable
          onPress={abrir}
          accessibilityRole="button"
          accessibilityLabel={`${aviso.titulo}. ${aviso.mensaje}. ${textoAccion(aviso.tipo)}`}>
          <View style={styles.fila}>
            <View style={styles.marca}>
              <Ionicons name="notifications" size={18} color={colors.crema} />
            </View>
            <Text style={styles.nombre}>ParcheViajero</Text>
          </View>
          <Text style={styles.titulo}>{aviso.titulo}</Text>
          <Text style={styles.mensaje}>{aviso.mensaje}</Text>
          <Text style={styles.accion}>{textoAccion(aviso.tipo)}</Text>
        </Pressable>
        <Pressable
          onPress={() => cerrarAvisoVisible(aviso.id)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Cerrar aviso"
          style={styles.cerrar}>
          <Ionicons name="close" size={20} color={colors.textoSec} />
        </Pressable>
      </View>
    </View>
  );
}

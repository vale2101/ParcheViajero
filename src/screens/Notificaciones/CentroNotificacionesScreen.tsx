import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getResenasByServicio } from '../../api/resena';
import { getServicioById } from '../../api/servicio';
import type { Notificacion } from '../../api/notificacion';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import FondoEscena from '../../components/FondoEscena';
import Loader from '../../components/Loader';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useAlert } from '../../context/AlertContext';
import { useBandejaNotificaciones } from '../../hooks/useBandejaNotificaciones';
import { useContadorNoLeidas } from '../../hooks/useContadorNoLeidas';
import { useResponsive } from '../../hooks/useResponsive';
import { resolverAperturaBandeja } from '../../notificaciones/aperturaBandeja';
import { hrefDeAviso } from '../../notificaciones/recepcionAvisos';
import { etiquetaTipoNotificacion } from '../../notificaciones/etiquetaNotificacion';
import { formatearFechaHora } from '../../utils/adminFormat';
import { mensajeErrorUsuario } from '../../utils/errorApp';
import { colors } from '../../styles/theme';
import { styles } from '../../styles/CentroNotificaciones.styles';

export default function CentroNotificacionesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { mostrarError } = useAlert();
  const { pad, maxContenido } = useResponsive();
  const sinLeer = useContadorNoLeidas();
  const bandeja = useBandejaNotificaciones();
  const [abriendo, setAbriendo] = useState<string | null>(null);

  async function abrir(item: Notificacion) {
    if (abriendo) return;
    setAbriendo(item._id);
    try {
      if (!item.leida) {
        await bandeja.marcarLeida(item._id);
      }
      const resultado = await resolverAperturaBandeja(
        item.datos?.tipo ? item.datos : { ...item.datos, tipo: item.tipo },
        user?.tipo_usuario ?? null,
        String(Date.now()),
        {
          servicioExiste: async (servicioId) => {
            try {
              const respuesta = await getServicioById(servicioId);
              return Boolean(respuesta.data?._id);
            } catch (err) {
              if (err instanceof Error && /no encontrado/i.test(err.message)) return false;
              throw err;
            }
          },
          resenaExiste: async (servicioId, resenaId) => {
            const respuesta = await getResenasByServicio(servicioId);
            return respuesta.data.some((resena) => resena._id === resenaId);
          },
        },
      );

      if (resultado.accion === 'aviso') {
        mostrarError(resultado.mensaje, 'No disponible');
        return;
      }
      if (resultado.aviso) {
        mostrarError(resultado.aviso, 'No disponible');
      }
      router.push(hrefDeAviso(resultado.destino));
    } catch (err) {
      mostrarError(mensajeErrorUsuario(err, 'No hemos podido abrir la notificación.'), 'Aviso');
    } finally {
      setAbriendo(null);
    }
  }

  async function marcarTodas() {
    try {
      await bandeja.marcarTodas();
    } catch (err) {
      mostrarError(mensajeErrorUsuario(err, 'No hemos podido marcar las notificaciones.'), 'Aviso');
    }
  }

  return (
    <FondoEscena>
      <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
        <View style={styles.barra}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            accessibilityRole="button"
            accessibilityLabel="Volver"
            style={styles.volver}>
            <Ionicons name="chevron-back" size={26} color={colors.azulOscuro} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <PageHeader
              titulo="Notificaciones"
              subtitulo={sinLeer > 0 ? `${sinLeer} sin leer` : 'Tu bitácora de avisos'}
              onPressDerecha={sinLeer > 0 ? () => void marcarTodas() : undefined}
              etiquetaDerecha="Marcar todas"
            />
          </View>
        </View>

        {bandeja.cargando && bandeja.items.length === 0 ? (
          <Loader tipo="bloque" texto="Buscando tus avisos…" />
        ) : bandeja.error && bandeja.items.length === 0 ? (
          <EmptyState
            icono="cloud-offline-outline"
            mensaje={bandeja.error}
            accion="Reintentar"
            onAccion={() => void bandeja.recargar()}
          />
        ) : (
          <FlatList
            style={{ flex: 1 }}
            data={bandeja.items}
            keyExtractor={(item) => item._id}
            contentContainerStyle={[
              styles.cuerpo,
              { paddingHorizontal: pad, maxWidth: maxContenido, alignSelf: 'center' },
            ]}
            onEndReached={() => {
              if (bandeja.hayMas) void bandeja.cargarMas();
            }}
            onEndReachedThreshold={0.4}
            ListEmptyComponent={
              <EmptyState icono="notifications-outline" mensaje="Todavía no tienes notificaciones." />
            }
            ListFooterComponent={
              bandeja.cargandoMas ? <Loader tipo="compacto" texto="Cargando más…" /> : undefined
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => void abrir(item)}
                accessibilityRole="button"
                accessibilityLabel={`${item.titulo}. ${item.leida ? 'Leída' : 'Sin leer'}`}
                style={[styles.tarjeta, !item.leida && styles.tarjetaNueva]}>
                <View style={styles.fila}>
                  <View style={styles.chip}>
                    <Text style={styles.chipTexto}>{etiquetaTipoNotificacion(item.tipo)}</Text>
                  </View>
                  {!item.leida && <View style={styles.punto} accessibilityLabel="Sin leer" />}
                </View>
                <Text style={[styles.titulo, !item.leida && styles.tituloNuevo]}>{item.titulo}</Text>
                <Text style={styles.mensaje}>{item.mensaje}</Text>
                <Text style={styles.fecha}>{formatearFechaHora(item.fecha_creacion)}</Text>
                <Text style={styles.pie}>{abriendo === item._id ? 'Abriendo…' : 'Ver'}</Text>
              </Pressable>
            )}
          />
        )}
        {!!bandeja.error && bandeja.items.length > 0 && (
          <Button text="Reintentar" onPress={() => void bandeja.recargar()} secondary />
        )}
      </View>
    </FondoEscena>
  );
}

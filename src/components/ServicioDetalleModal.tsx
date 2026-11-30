import { colors } from '../styles/theme';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import CategoriaSticker from './CategoriaSticker';
import GaleriaServicio from './GaleriaServicio';
import { getResenasByServicio, type Resena } from '../api/resena';
import type { Servicio } from '../api/servicio';
import { useAuth } from '../context/AuthContext';
import ReviewItem from './ReviewItem';
import { MENSAJE_RESENA_ELIMINADA } from '../notificaciones/aperturaBandeja';
import { getEstadoVisual } from '../utils/estadoServicio';
import { nombreAutorResena } from '../utils/resenaAutor';
import { styles } from '../styles/ServicioDetalleModal.styles';

interface Props {
  visible: boolean;
  servicio: Servicio | null;
  categoria?: string | undefined;
  municipio?: string | undefined;
  resenaId?: string | null;
  onClose: () => void;
}

function formatearPrecio(valor: number): string {
  return `$ ${Math.round(valor)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')} COP`;
}

function Fila({
  icono,
  etiqueta,
  valor,
}: {
  icono: keyof typeof Ionicons.glyphMap;
  etiqueta: string;
  valor?: string | undefined;
}) {
  if (!valor) return null;

  return (
    <View style={styles.row}>
      <Ionicons name={icono} size={20} color={colors.azulMarca} style={styles.rowIcon} />
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{etiqueta}</Text>
        <Text style={styles.rowValue}>{valor}</Text>
      </View>
    </View>
  );
}

export default function ServicioDetalleModal({
  visible,
  servicio,
  categoria,
  municipio,
  resenaId,
  onClose,
}: Props) {
  const { user } = useAuth();
  const [indiceFoto, setIndiceFoto] = useState(0);
  const [resena, setResena] = useState<Resena | null>(null);
  const [estadoResena, setEstadoResena] = useState<'oculta' | 'cargando' | 'lista' | 'ausente'>('oculta');
  const fotos = servicio?.imagenes ?? [];

  useEffect(() => {
    if (visible) setIndiceFoto(0);
  }, [visible, servicio?._id]);

  useEffect(() => {
    if (!visible || !servicio || !resenaId) {
      setResena(null);
      setEstadoResena('oculta');
      return;
    }

    let viva = true;
    setEstadoResena('cargando');
    setResena(null);
    getResenasByServicio(servicio._id)
      .then((respuesta) => {
        if (!viva) return;
        const encontrada = respuesta.data.find((item) => item._id === resenaId) ?? null;
        setResena(encontrada);
        setEstadoResena(encontrada ? 'lista' : 'ausente');
      })
      .catch(() => {
        if (!viva) return;
        setResena(null);
        setEstadoResena('ausente');
      });

    return () => {
      viva = false;
    };
  }, [visible, servicio, resenaId]);

  if (!servicio) return null;

  const estado = getEstadoVisual(servicio.estado_aprobacion);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Cerrar" />
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>{servicio.nombre}</Text>
            <Pressable
              style={styles.closeBtn}
              onPress={onClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Cerrar">
              <Ionicons name="close" size={24} color={colors.textoMuted} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator>
            {estadoResena !== 'oculta' && (
              <View style={styles.resenaBox}>
                <Text style={styles.resenaTitulo}>Reseña recibida</Text>
                {estadoResena === 'cargando' && <Text style={styles.resenaNota}>Buscando la reseña…</Text>}
                {estadoResena === 'ausente' && <Text style={styles.resenaNota}>{MENSAJE_RESENA_ELIMINADA}</Text>}
                {estadoResena === 'lista' && resena && (
                  <ReviewItem
                    autor={nombreAutorResena(resena, user)}
                    calificacion={resena.calificacion}
                    fecha={resena.fecha}
                    comentario={resena.comentario}
                  />
                )}
              </View>
            )}
            {fotos.length > 0 && (
              <GaleriaServicio
                imagenes={fotos}
                categoria={categoria}
                indice={indiceFoto}
                onIndice={setIndiceFoto}
                autoplay={visible && fotos.length > 1}
                compacto
              />
            )}

            <View
              style={[styles.badge, { backgroundColor: estado.bg, borderColor: estado.borde }]}
              accessibilityLabel={`Estado: ${estado.texto}`}>
              <Ionicons name={estado.icono} size={16} color={estado.fg} />
              <Text style={[styles.badgeText, { color: estado.fg }]}>{estado.texto}</Text>
            </View>

            {servicio.estado_aprobacion === 'rechazado' && !!servicio.observacion_revision && (
              <View style={styles.rejectBox}>
                <Ionicons name="alert-circle-outline" size={18} color={colors.rojo} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rejectTitle}>Observación del administrador</Text>
                  <Text style={styles.rejectText}>{servicio.observacion_revision}</Text>
                </View>
              </View>
            )}

            <CategoriaSticker nombre={categoria} />
            <Fila icono="document-text-outline" etiqueta="Descripción" valor={servicio.descripcion} />
            <Fila icono="business-outline" etiqueta="Municipio" valor={municipio} />
            <Fila icono="location-outline" etiqueta="Dirección" valor={servicio.direccion} />
            <Fila icono="call-outline" etiqueta="Teléfono" valor={servicio.telefono} />
            <Fila icono="time-outline" etiqueta="Horario de atención" valor={servicio.horario_atencion} />
            <Fila
              icono="cash-outline"
              etiqueta="Precio"
              valor={servicio.precio !== undefined ? formatearPrecio(servicio.precio) : undefined}
            />
            <Fila
              icono="calendar-outline"
              etiqueta="Fecha de registro"
              valor={
                servicio.fecha_creacion
                  ? new Date(servicio.fecha_creacion).toLocaleDateString()
                  : undefined
              }
            />
          </ScrollView>

          <View style={styles.footer}>
            <Button text="Cerrar" onPress={onClose} secondary />
          </View>
        </View>
      </View>
    </Modal>
  );
}
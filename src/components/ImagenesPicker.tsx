import { borderWidths, colors, fontSizes, fontWeights, opacity, radius, spacing } from '../styles/theme';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Foto from './Foto';
import { Ionicons } from '@expo/vector-icons';
import { MAX_IMAGENES } from '../utils/seleccionarImagenes';

export interface FotoItem {
  key: string;
  uri: string;
}

interface Props {
  fotos: FotoItem[];
  ocupado?: boolean;
  aviso?: string | null;
  onAgregar: () => void;
  onQuitar: (key: string) => void;
}

export default function ImagenesPicker({ fotos, ocupado, aviso, onAgregar, onQuitar }: Props) {
  const lleno = fotos.length >= MAX_IMAGENES;

  return (
    <View style={s.box}>
      <View style={s.grid}>
        {fotos.map((f) => (
          <View key={f.key} style={s.thumbWrap}>
            <Foto uri={f.uri} recyclingKey={f.key} style={s.thumb} />
            <Pressable
              style={s.remove}
              onPress={() => onQuitar(f.key)}
              disabled={ocupado}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Quitar imagen">
              <Ionicons name="close" size={16} color={colors.blanco} />
            </Pressable>
          </View>
        ))}
      </View>

      <Pressable
        style={[s.add, (lleno || ocupado) && { opacity: opacity.media }]}
        onPress={onAgregar}
        disabled={lleno || ocupado}
        accessibilityRole="button">
        {ocupado ? (
          <ActivityIndicator color={colors.azulMarca} />
        ) : (
          <Ionicons name="images-outline" size={20} color={colors.azulMarca} />
        )}
        <Text style={s.addText}>
          {ocupado ? 'Procesando…' : `Agregar fotos (${fotos.length}/${MAX_IMAGENES})`}
        </Text>
      </Pressable>

      {!!aviso && <Text style={s.aviso}>{aviso}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  box: { gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.base },
  thumbWrap: { width: 96, height: 96 },
  thumb: { width: 96, height: 96, borderRadius: radius.md },
  remove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.fotoVelo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 50,
    borderRadius: radius.control,
    borderWidth: borderWidths.thick,
    borderStyle: 'dashed',
    borderColor: colors.azulMarca,
    backgroundColor: colors.superficieCalida,
  },
  addText: { fontSize: fontSizes.lg, fontWeight: fontWeights.semibold, color: colors.azulMarca },
  aviso: { fontSize: fontSizes.sm, color: colors.ambar },
});
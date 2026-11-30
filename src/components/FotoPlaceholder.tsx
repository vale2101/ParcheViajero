import { borderWidths, colors, fontSizes, radius, spacing } from '../styles/theme';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { getCategoriaVisual } from '../utils/categoriaVisual';

interface Props {
  categoria?: string | undefined;
  style?: StyleProp<ViewStyle>;
  grande?: boolean;
  plano?: boolean;
}

export default function FotoPlaceholder({ categoria, style, grande, plano }: Props) {
  const v = getCategoriaVisual(categoria);
  return (
    <View
      style={[
        {
          backgroundColor: `${v.color}1A`,
          alignItems: 'center',
          justifyContent: 'center',
          ...(plano
            ? { width: '100%' as const, height: '100%' as const }
            : { borderWidth: borderWidths.thin, borderColor: colors.borde, borderRadius: radius.control }),
        },
        style,
      ]}
      accessibilityLabel="Imagen predeterminada del servicio">
      <Text style={{ fontSize: grande ? 56 : 32 }}>{v.emoji}</Text>
      {grande && (
        <Text style={{ fontSize: fontSizes.sm, color: colors.textoSec, marginTop: spacing.xs }}>Sin fotografías registradas</Text>
      )}
    </View>
  );
}

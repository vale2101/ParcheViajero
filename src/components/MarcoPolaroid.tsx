import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { borderWidths, colors, radius, rotations, shadows } from '../styles/theme';
import CintaAdhesiva from './CintaAdhesiva';

interface Props {
  children: ReactNode;
  ancho: number;
  alto: number;
  rotacion?: string;
  activo?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function MarcoPolaroid({ children, ancho, alto, rotacion = rotations.polaroid, activo, style }: Props) {
  return (
    <View
      style={[
        {
          position: 'relative',
          backgroundColor: colors.papel,
          paddingTop: 5,
          paddingHorizontal: 5,
          paddingBottom: 13,
          borderRadius: radius.polaroid,
          borderWidth: activo ? borderWidths.thick : 0,
          borderColor: colors.dorado,
          transform: [{ rotate: rotacion }],
          overflow: 'visible',
          ...shadows.polaroid,
        },
        style,
      ]}>
      <CintaAdhesiva ancho={Math.max(36, Math.round(ancho * 0.55))} />
      <View style={{ width: ancho, height: alto, borderRadius: radius.xs, overflow: 'hidden', backgroundColor: colors.beige }}>
        {children}
      </View>
    </View>
  );
}

import { borderWidths, colors, radius, rotations } from '../styles/theme';
import { View, type StyleProp, type ViewStyle } from 'react-native';

interface Props {
  ancho?: number;
  alto?: number;
  rotacion?: string;
  style?: StyleProp<ViewStyle>;
}

export default function CintaAdhesiva({
  ancho = 46,
  alto = 16,
  rotacion = rotations.cinta,
  style,
}: Props) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        top: -5,
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 4,
      }}>
      <View
        style={[
          {
            width: ancho,
            height: alto,
            borderRadius: radius.xs,
            backgroundColor: colors.cinta,
            borderWidth: borderWidths.thin,
            borderColor: colors.bordeCinta,
            transform: [{ rotate: rotacion }],
            overflow: 'hidden',
          },
          style,
        ]}>
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: alto * 0.42,
            backgroundColor: colors.cristalCinta,
          }}
        />
        <View
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: Math.round(ancho * 0.3),
            width: 5,
            backgroundColor: colors.cristalTenue,
          }}
        />
      </View>
    </View>
  );
}

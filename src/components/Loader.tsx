import { colors, rotations } from '../styles/theme';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LogoMarca from './LogoMarca';
import { styles } from '../styles/Loader.styles';

type TipoLoader = 'pantalla' | 'bloque' | 'compacto' | 'boton';

interface Props {
  tipo?: TipoLoader;
  texto?: string;
  color?: string;
}

const MEDIDAS = {
  pantalla: { caja: 88, anillo: 88, grosor: 4, icono: 36 },
  bloque: { caja: 76, anillo: 76, grosor: 4, icono: 32 },
  compacto: { caja: 28, anillo: 28, grosor: 3, icono: 14 },
  boton: { caja: 22, anillo: 22, grosor: 2.5, icono: 12 },
} as const;

function Anillo({
  tipo,
  color,
}: {
  tipo: TipoLoader;
  color?: string;
}) {
  const giro = useRef(new Animated.Value(0)).current;
  const m = MEDIDAS[tipo];
  const anilloBase = color ? colors.anillo : colors.azulMarca;
  const anilloTope = color ?? colors.oro;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.timing(giro, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    anim.start();
    return () => anim.stop();
  }, [giro]);

  const rotate = giro.interpolate({
    inputRange: [0, 1],
    outputRange: [rotations.recto, rotations.vuelta],
  });

  return (
    <View style={[styles.anilloCaja, { width: m.caja, height: m.caja }]}>
      <Animated.View
        style={[
          styles.anillo,
          {
            width: m.anillo,
            height: m.anillo,
            borderRadius: m.anillo / 2,
            borderWidth: m.grosor,
            borderColor: anilloBase,
            borderTopColor: anilloTope,
            transform: [{ rotate }],
          },
        ]}
      />
      {tipo === 'boton' ? null : (
        <View
          style={[
            styles.nucleo,
            {
              width: m.caja - m.grosor * 6,
              height: m.caja - m.grosor * 6,
              borderRadius: (m.caja - m.grosor * 6) / 2,
            },
          ]}>
          {tipo === 'pantalla' || tipo === 'bloque' ? (
            <LogoMarca carga style={styles.logo} />
          ) : (
            <Ionicons name="compass" size={m.icono} color={colors.azulMarca} />
          )}
        </View>
      )}
    </View>
  );
}

export default function Loader({ tipo = 'bloque', texto, color }: Props) {
  if (tipo === 'boton') {
    return <Anillo tipo="boton" color={color} />;
  }

  if (tipo === 'compacto') {
    return (
      <View style={styles.compacto} accessibilityLabel={texto ?? 'Cargando'}>
        <Anillo tipo="compacto" />
        {!!texto && <Text style={styles.textoCompacto}>{texto}</Text>}
      </View>
    );
  }

  if (tipo === 'pantalla') {
    return <MarcaCarga tipo="pantalla" texto={texto} />;
  }

  return <MarcaCarga tipo="bloque" texto={texto} />;
}

function MarcaCarga({ tipo, texto }: { tipo: 'pantalla' | 'bloque'; texto?: string }) {
  const { width, height } = useWindowDimensions();
  const apaisado = width > height && height < 520;

  return (
    <View
      style={[
        tipo === 'pantalla' ? styles.pantalla : styles.bloque,
        apaisado && styles.pantallaApaisada,
      ]}
      accessibilityLabel={texto ?? 'Cargando'}>
      <Anillo tipo={tipo} />
      <View style={styles.textos}>
        <Text
          style={styles.marca}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.65}>
          Parche Viajero
        </Text>
        {!!texto && (
          <Text
            style={styles.texto}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.7}>
            {texto}
          </Text>
        )}
      </View>
    </View>
  );
}

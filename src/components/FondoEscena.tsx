import { colors, opacity } from '../styles/theme';
import type { ReactNode } from 'react';
import { ImageBackground, StyleSheet, View } from 'react-native';

export default function FondoEscena({ children }: { children: ReactNode }) {
  return (
    <ImageBackground
      source={require('../../assets/fotofondo.jpg')}
      style={styles.caja}
      imageStyle={styles.foto}
      resizeMode="cover">
      <View style={styles.velo}>{children}</View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  caja: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.crema,
  },
  foto: {
    opacity: opacity.debil,
  },
  velo: {
    flex: 1,
    backgroundColor: colors.escenaVelo,
  },
});

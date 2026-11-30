import { colors, radius, shadows } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    width: 48,
    height: 48,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cremaPapel,
    ...shadows.flotante,
    zIndex: 3,
  },
});

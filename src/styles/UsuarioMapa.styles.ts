import { StyleSheet } from 'react-native';
import { colors, elevation } from './theme';

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.transparente },
  mapWrapper: { flex: 1, position: 'relative' },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    elevation: elevation.modal,
  },
});

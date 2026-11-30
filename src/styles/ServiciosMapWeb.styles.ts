import { colors, fontSizes } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  map: { width: '100%', height: '100%' },
  loadingText: { position: 'absolute', color: colors.placeholderGris, fontSize: fontSizes.md },
  loadingWrap: { position: 'absolute' },
});

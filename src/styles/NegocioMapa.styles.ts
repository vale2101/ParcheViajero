import { colors, fontSizes } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.transparente },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  placeholder: { color: colors.placeholderGris, fontSize: fontSizes.lg },
});

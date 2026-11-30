import { colors, spacing } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs },
  star: { color: colors.bordeCalido },
  starFilled: { color: colors.oro },
});

import { colors, fontSizes, fontWeights, spacing } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.transparente },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xxl,
  },
  avatar: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 36,
    backgroundColor: colors.azulTitulo,
    marginBottom: spacing.sm,
  },
  avatarText: { fontSize: fontSizes.destacado, fontWeight: fontWeights.bold, color: colors.oroBrillo },
  name: { fontSize: fontSizes.xxl, fontWeight: fontWeights.semibold, color: colors.azulTitulo },
  email: { color: colors.placeholderGris, marginBottom: spacing.lg },
  button: { width: '100%', marginTop: spacing.lg },
});

import { colors, fontSizes, fontWeights, spacing } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.veloSuave,
  },
  panel: {
    width: 260,
    backgroundColor: colors.superficieCalida,
    borderLeftWidth: 2,
    borderLeftColor: colors.bordeCalido,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.section,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.bordeCalido,
  },
  title: { fontSize: fontSizes.xxl, fontWeight: fontWeights.bold, color: colors.azulMarca },
  options: { flex: 1 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.section,
    paddingVertical: spacing.lg,
  },
  itemText: { fontSize: fontSizes.lg, color: colors.textoNeutral },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.section,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.bordeCalido,
  },
  logoutText: { fontSize: fontSizes.lg, fontWeight: fontWeights.semibold, color: colors.corazon },
});

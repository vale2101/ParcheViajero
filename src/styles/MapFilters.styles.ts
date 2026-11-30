import { StyleSheet } from 'react-native';
import { borderWidths, colors, fontSizes, fontWeights, radius, sombra, spacing } from './theme';

export const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: spacing.md,
    gap: spacing.base,
    zIndex: 2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    gap: spacing.sm,
    borderRadius: radius.xl,
    backgroundColor: colors.superficie,
    borderWidth: borderWidths.thin,
    borderColor: colors.borde,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    ...sombra,
  },
  searchIcon: { fontSize: fontSizes.base },
  searchInput: { flex: 1, fontSize: fontSizes.base, color: colors.texto },
  chipsScroll: { flexGrow: 0 },
  chipsRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: 'center' },
  backdrop: {
    flex: 1,
    backgroundColor: colors.azulFiltro,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.crema,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    maxHeight: '60%',
  },
  sheetTitle: { fontSize: fontSizes.xl, fontWeight: fontWeights.bold, color: colors.azul, marginBottom: spacing.md },
  option: { paddingVertical: spacing.inset, borderBottomWidth: 1, borderBottomColor: colors.borde },
  optionText: { fontSize: fontSizes.lg, color: colors.texto },
  optionTextActive: { color: colors.azul, fontWeight: fontWeights.bold },
});

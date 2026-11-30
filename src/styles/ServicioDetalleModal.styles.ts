import { borderWidths, colors, fontSizes, fontWeights, radius, shadows, spacing } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.velo,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.section,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '85%',
    borderRadius: radius.xl,
    backgroundColor: colors.cremaPapel,
    ...shadows.modal,
    overflow: 'hidden',
    zIndex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.section,
    paddingTop: spacing.relaxed,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.bordeCalido,
  },
  title: { flex: 1, fontSize: fontSizes.titulo, fontWeight: fontWeights.bold, color: colors.azulTitulo },
  closeBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },

  content: { padding: spacing.section, gap: spacing.inset },

  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.tight,
    borderRadius: radius.pill,
    borderWidth: borderWidths.medium,
    paddingHorizontal: spacing.base,
    paddingVertical: 5,
  },
  badgeText: { fontSize: fontSizes.sm, fontWeight: fontWeights.bold },

  row: { flexDirection: 'row', gap: spacing.base, alignItems: 'flex-start' },
  rowIcon: { marginTop: spacing.xxs },
  rowLabel: { fontSize: fontSizes.sm, color: colors.textoMuted },
  rowValue: { fontSize: fontSizes.lg, color: colors.textoNeutral },

  rejectBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: borderWidths.medium,
    borderColor: colors.rojoBorde,
    backgroundColor: colors.rojoSuave,
    padding: spacing.md,
  },
  rejectTitle: { fontSize: fontSizes.sm, fontWeight: fontWeights.bold, color: colors.rojo },
  rejectText: { fontSize: fontSizes.md, color: colors.textoNeutral, marginTop: spacing.xxs },

  resenaBox: {
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: borderWidths.medium,
    borderColor: colors.dorado,
    backgroundColor: colors.doradoSuave,
    padding: spacing.md,
  },
  resenaTitulo: { fontSize: fontSizes.md, fontWeight: fontWeights.extrabold, color: colors.doradoTexto },
  resenaNota: { fontSize: fontSizes.base, color: colors.textoSec },

  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.bordeCalido,
  },
});
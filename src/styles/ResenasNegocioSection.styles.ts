import { borderWidths, colors, fontSizes, fontWeights, radius, spacing } from './theme';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: { gap: spacing.md, backgroundColor: colors.blanco},
  sectionTitle: { fontSize: fontSizes.xl, fontWeight: fontWeights.bold, color: colors.azulMarca },
  resumen: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  promedio: { fontSize: fontSizes.destacado, fontWeight: fontWeights.extrabold, color: colors.azulTitulo },
  totalText: { fontSize: fontSizes.md, color: colors.placeholderGris },
  placeholder: { color: colors.placeholderGris, fontSize: fontSizes.base, textAlign: 'center', marginVertical: spacing.md },
  card: {
    borderRadius: radius.control,
    borderWidth: borderWidths.thick,
    borderColor: colors.bordeCalido,
    backgroundColor: colors.blanco,
    padding: spacing.inset,
    gap: spacing.sm,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.base },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.azulTitulo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFoto: { width: 40, height: 40, borderRadius: radius.pill },
  avatarText: { fontSize: fontSizes.xl, fontWeight: fontWeights.bold, color: colors.oroBrillo },
  nombre: { fontSize: fontSizes.lg, fontWeight: fontWeights.bold, color: colors.azulTitulo },
  fecha: { fontSize: fontSizes.sm, color: colors.placeholderGris },
  comentario: { fontSize: fontSizes.base, color: colors.textoNeutral, lineHeight: 20 },
});

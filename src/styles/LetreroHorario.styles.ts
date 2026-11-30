import { StyleSheet } from 'react-native';
import { borderWidths, colors as c, fontSizes, fontWeights, radius, sombra, spacing } from './theme';

export const styles = StyleSheet.create({
  bloque: { alignItems: 'center', alignSelf: 'flex-end', width: 112 },
  soportes: {
    width: 74,
    flexDirection: 'row',
    justifyContent: 'space-between',
    height: 12,
  },
  cadena: {
    width: 2,
    height: 12,
    borderRadius: radius.hair,
    backgroundColor: c.textoSec,
  },
  placa: {
    minWidth: 96,
    maxWidth: 112,
    borderRadius: radius.letrero,
    borderWidth: borderWidths.thick,
    backgroundColor: c.superficie,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra,
  },
  abierto: { borderColor: c.verde },
  cerrado: { borderColor: c.rojo },
  desconocido: { borderColor: c.textoSec },
  texto: {
    fontSize: fontSizes.xl,
    fontWeight: fontWeights.extrabold,
    letterSpacing: 0.6,
    textAlign: 'center',
  },
  textoEstado: { fontSize: fontSizes.xl },
  textoLargo: { fontSize: fontSizes.caption, letterSpacing: 0, lineHeight: 14, fontWeight: fontWeights.bold },
  textoAbierto: { color: c.verde },
  textoCerrado: { color: c.rojo },
  textoDesconocido: { color: c.textoSec },
});

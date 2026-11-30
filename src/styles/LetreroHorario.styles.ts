import { StyleSheet } from 'react-native';
import { colors as c, sombra } from './theme';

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
    borderRadius: 1,
    backgroundColor: c.textoSec,
  },
  placa: {
    minWidth: 96,
    maxWidth: 112,
    borderRadius: 6,
    borderWidth: 2,
    backgroundColor: c.superficie,
    paddingHorizontal: 8,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombra,
  },
  abierto: { borderColor: c.verde },
  cerrado: { borderColor: c.rojo },
  desconocido: { borderColor: c.textoSec },
  texto: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.6,
    textAlign: 'center',
  },
  textoEstado: { fontSize: 16 },
  textoLargo: { fontSize: 11, letterSpacing: 0, lineHeight: 14, fontWeight: '700' },
  textoAbierto: { color: c.verde },
  textoCerrado: { color: c.rojo },
  textoDesconocido: { color: c.textoSec },
});

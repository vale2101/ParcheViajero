import { StyleSheet } from 'react-native';
import { colors, radius, sombra } from './theme';

export const styles = StyleSheet.create({
  capa: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 40,
  },
  tarjeta: {
    backgroundColor: colors.crema,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borde,
    borderLeftWidth: 4,
    borderLeftColor: colors.dorado,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    ...sombra,
    shadowOpacity: 0.16,
    elevation: 6,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 28,
  },
  marca: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.azul,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nombre: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: colors.azulOscuro,
  },
  cerrar: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: {
    marginTop: 10,
    fontSize: 16,
    fontWeight: '800',
    color: colors.texto,
  },
  mensaje: {
    marginTop: 4,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textoSec,
  },
  accion: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '700',
    color: colors.azul,
  },
});

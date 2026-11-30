import { Text, View } from 'react-native';
import { useEstadoHorario } from '../hooks/useEstadoHorario';
import { etiquetaHorario } from '../utils/horarioAtencion';
import { styles } from '../styles/LetreroHorario.styles';

export default function LetreroHorario({ horario }: { horario?: string }) {
  const estado = useEstadoHorario(horario);
  const etiqueta = etiquetaHorario(estado);
  const largo = !estado.disponible;
  const tonoPlaca = !estado.disponible ? styles.desconocido : estado.abierto ? styles.abierto : styles.cerrado;
  const tonoTexto = !estado.disponible
    ? styles.textoDesconocido
    : estado.abierto
      ? styles.textoAbierto
      : styles.textoCerrado;

  return (
    <View style={styles.bloque} accessibilityRole="text" accessibilityLabel={etiqueta}>
      <View style={styles.soportes}>
        <View style={styles.cadena} />
        <View style={styles.cadena} />
      </View>
      <View style={[styles.placa, tonoPlaca]}>
        <Text style={[styles.texto, largo ? styles.textoLargo : styles.textoEstado, tonoTexto]}>{etiqueta}</Text>
      </View>
    </View>
  );
}

import { colors, opacity, spacing } from '../styles/theme';
import { Modal, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import Loader from './Loader';
import { styles } from '../styles/AppAlert.styles';

export type TipoAlerta = 'error' | 'exito' | 'confirm';

interface Props {
  visible: boolean;
  tipo: TipoAlerta;
  titulo: string;
  mensaje: string;
  confirmarTexto: string;
  cancelarTexto: string;
  tono: 'peligro' | 'exito';
  cargando: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const ICONOS: Record<
  TipoAlerta,
  { name: keyof typeof Ionicons.glyphMap; color: string; bg: string }
> = {
  error: { name: 'close-circle', color: colors.corazon, bg: colors.rojoSuave },
  exito: { name: 'checkmark-circle', color: colors.verde, bg: colors.verdeSuave },
  confirm: { name: 'warning', color: colors.ambar, bg: colors.avisoSuave },
};

export default function AppAlert({
  visible,
  tipo,
  titulo,
  mensaje,
  confirmarTexto,
  cancelarTexto,
  tono,
  cargando,
  onClose,
  onConfirm,
}: Props) {
  const icono =
    tipo === 'confirm' && tono === 'exito'
      ? { name: 'checkmark-circle' as const, color: colors.verde, bg: colors.verdeSuave }
      : ICONOS[tipo];

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={cargando ? undefined : onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.iconWrap, { backgroundColor: icono.bg }]}>
            <Ionicons name={icono.name} size={36} color={icono.color} />
          </View>
          <Text style={styles.title}>{titulo}</Text>
          <Text style={styles.text}>{mensaje}</Text>

          {tipo === 'confirm' ? (
            <View style={styles.actions}>
              <Button
                text={cancelarTexto}
                onPress={onClose}
                secondary
                disabled={cargando}
                style={styles.actionBtn}
              />
              <Pressable
                style={[
                  styles.confirmBtn,
                  tono === 'exito' ? styles.confirmExito : styles.confirmPeligro,
                  cargando && { opacity: opacity.cargando },
                ]}
                onPress={onConfirm}
                disabled={cargando}
                accessibilityRole="button">
                {cargando ? (
                  <Loader tipo="boton" color={colors.blanco} />
                ) : (
                  <Text style={styles.confirmText}>{confirmarTexto}</Text>
                )}
              </Pressable>
            </View>
          ) : (
            <Button text="Entendido" onPress={onClose} style={{ width: '100%', marginTop: spacing.sm }} />
          )}
        </View>
      </View>
    </Modal>
  );
}

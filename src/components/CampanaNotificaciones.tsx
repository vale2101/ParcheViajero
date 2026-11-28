import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { useContadorNoLeidas } from '../hooks/useContadorNoLeidas';
import { colors } from '../styles/theme';
import { styles } from '../styles/CampanaNotificaciones.styles';

export default function CampanaNotificaciones() {
  const { user } = useAuth();
  if (!user) return null;
  return <CampanaConContador />;
}

function CampanaConContador() {
  const total = useContadorNoLeidas();
  const router = useRouter();

  const etiqueta = total > 0 ? `Notificaciones, ${total} sin leer` : 'Notificaciones';
  const visible = total > 99 ? '99+' : String(total);

  return (
    <Pressable
      onPress={() => router.push('/notificaciones')}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      style={styles.boton}>
      <Ionicons name="notifications-outline" size={24} color={colors.azulOscuro} />
      {total > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeTexto}>{visible}</Text>
        </View>
      )}
    </Pressable>
  );
}

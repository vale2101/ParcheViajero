import { colors } from '../styles/theme';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LogoMarca from './LogoMarca';
import CampanaNotificaciones from './CampanaNotificaciones';
import { styles } from '../styles/ScreenHeader.styles';

interface Props {
  onPressMenu?: () => void;
  style?: StyleProp<ViewStyle>;
}

export default function ScreenHeader({ onPressMenu, style }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }, style]}>
      <View style={[styles.campana, { top: insets.top + 10 }]}>
        <CampanaNotificaciones />
      </View>
      <LogoMarca style={styles.logo} />

      {!!onPressMenu && (
        <Pressable
          onPress={onPressMenu}
          hitSlop={8}
          accessibilityLabel="Abrir menú"
          style={[styles.menuButton, { top: insets.top + 10 }]}>
          <Ionicons name="settings-outline" size={24} color={colors.azulTitulo} />
        </Pressable>
      )}
    </View>
  );
}

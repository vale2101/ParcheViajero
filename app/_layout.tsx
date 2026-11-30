import { colors } from '../src/styles/theme';
import { Image } from 'expo-image';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import BannerAviso from '../src/components/BannerAviso';
import { AlertProvider } from '../src/context/AlertContext';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import PuenteAvisos from '../src/notificaciones/PuenteAvisos';
import { FavoritosProvider } from '../src/context/FavoritosContext';
import { useAppFonts } from '../src/hooks/useAppFonts';
import Loader from '../src/components/Loader';
import { precargarLogos } from '../src/components/LogoMarca';
import "../src/global.css";


if (Platform.OS === 'ios') {
  Image.configureCache({ maxDiskSize: 250 * 1024 * 1024 });
}
precargarLogos();

export default function RootLayout() {
  const fontsReady = useAppFonts();

  if (!fontsReady) {
    return <Loader tipo="pantalla" texto="Preparando Parche Viajero…" />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AlertProvider>
        <AuthProvider>
          <FavoritosProvider>
            <Navigator />
          </FavoritosProvider>
        </AuthProvider>
      </AlertProvider>
    </SafeAreaProvider>
  );
}

function Navigator() {
  const { user, isLoading, isGuest } = useAuth();

  if (isLoading) {
    return <Loader tipo="pantalla" texto="Cargando tu sesión…" />;
  }

  const esNegocio = user?.tipo_usuario === 'negocio';
  const esAdmin = user?.tipo_usuario === 'admin';

  return (
    <View style={{ flex: 1 }}>
    <PuenteAvisos />
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />

      <Stack.Protected guard={(!!user || isGuest) && !esNegocio && !esAdmin}>
        <Stack.Screen name="usuario" />
      </Stack.Protected>

      <Stack.Protected guard={!!user && esNegocio}>
        <Stack.Screen name="negocio" />
      </Stack.Protected>

      <Stack.Protected guard={!!user && esAdmin}>
        <Stack.Screen name="admin" />
      </Stack.Protected>

      <Stack.Protected guard={!!user}>
        <Stack.Screen name="notificaciones" />
      </Stack.Protected>

      <Stack.Protected guard={!user && !isGuest}>
        <Stack.Screen name="(auth)" options={{ animation: 'fade', contentStyle: { backgroundColor: colors.transparente } }} />
      </Stack.Protected>


    </Stack>
    <BannerAviso />
    </View>
  );
}
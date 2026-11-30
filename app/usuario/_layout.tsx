import { Stack } from 'expo-router';
import { useSincronizarUbicacionViajero } from '../../src/hooks/useSincronizarUbicacionViajero';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function UsuarioLayout() {
  useSincronizarUbicacionViajero();
  return <Stack screenOptions={{ headerShown: false }} />;
}

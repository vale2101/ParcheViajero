import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { useSincronizarUbicacionViajero } from '../../src/hooks/useSincronizarUbicacionViajero';
import { tabBarViaje } from '../../src/styles/tabBar';

const ICONOS: Record<string, { on: keyof typeof Ionicons.glyphMap; off: keyof typeof Ionicons.glyphMap }> = {
  inicio: { on: 'home', off: 'home-outline' },
  mapa: { on: 'map', off: 'map-outline' },
  perfil: { on: 'person', off: 'person-outline' },
};

export default function UsuarioTabsLayout() {
  const { isGuest } = useAuth();
  useSincronizarUbicacionViajero();

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        ...tabBarViaje,
        tabBarIcon: ({ color, size, focused }) => {
          const par = ICONOS[route.name] ?? { on: 'ellipse', off: 'ellipse-outline' };
          const tintColor = typeof color === 'number' ? tabBarViaje.tabBarActiveTintColor : color;
          return (
            <Ionicons
              name={focused ? par.on : par.off}
              size={size}
              color={tintColor ?? tabBarViaje.tabBarActiveTintColor}
            />
          );
        },
      })}>
      <Tabs.Screen name="inicio" options={{ title: 'Inicio' }} />
      <Tabs.Screen name="mapa" options={{ title: 'Mapa' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', href: isGuest ? null : undefined }} />
    </Tabs>
  );
}

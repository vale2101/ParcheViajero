import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { getServicios, type Servicio } from '../../api/servicio';
import { getUsuarioById, type Usuario } from '../../api/usuario';
import AdminSubHeader from '../../components/AdminSubHeader';
import Button from '../../components/Button';
import FondoEscena from '../../components/FondoEscena';
import InfoRow from '../../components/InfoRow';
import Loader from '../../components/Loader';
import { styles as admin } from '../../styles/Admin.styles';
import { styles } from '../../styles/ServicioViajeroDetalle.styles';
import { colors } from '../../styles/theme';
import { logError, mensajeErrorUsuario } from '../../utils/errorApp';
import { servicioPublicado } from '../../utils/servicioPublicado';

function textoParam(valor: string | string[] | undefined): string | undefined {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return texto || undefined;
}

export default function NegocioPublicoScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = textoParam(params.id);
  const router = useRouter();
  const [negocio, setNegocio] = useState<Usuario | null>(null);
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    if (!id) return;
    setCargando(true);
    setError(null);
    try {
      const [usuarioRes, serviciosRes] = await Promise.all([getUsuarioById(id), getServicios()]);
      setNegocio(usuarioRes.data);
      setServicios(
        serviciosRes.data.filter((servicio) => servicio.usuario_id === id && servicioPublicado(servicio)),
      );
    } catch (e) {
      logError('No se pudo cargar el negocio', e);
      setNegocio(null);
      setServicios([]);
      setError(mensajeErrorUsuario(e, 'No hemos podido obtener los datos'));
    } finally {
      setCargando(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  return (
    <FondoEscena>
      <View style={admin.screen}>
        <AdminSubHeader titulo="Negocio" volverA="/usuario/inicio" />
        <ScrollView contentContainerStyle={admin.content}>
          {cargando && !negocio && <Loader tipo="bloque" texto="Cargando negocio…" />}
          {!!error && (
            <View style={admin.errorCard}>
              <Text style={admin.errorText}>{error}</Text>
              <Button text="Volver a intentar" onPress={() => void cargar()} secondary />
            </View>
          )}
          {!!negocio && (
            <>
              <Text style={admin.bigName}>{negocio.nombre}</Text>
              <View style={admin.sectionCard}>
                <InfoRow icono="storefront-outline" etiqueta="Nombre" valor={negocio.nombre} />
                <InfoRow icono="mail-outline" etiqueta="Correo" valor={negocio.email} />
                <InfoRow icono="call-outline" etiqueta="Teléfono" valor={negocio.telefono} />
              </View>
              <Text style={admin.sectionTitle}>Servicios publicados</Text>
              {servicios.length === 0 ? (
                <Text style={admin.centerText}>Este negocio no tiene servicios publicados.</Text>
              ) : (
                <View style={admin.sectionCard}>
                  {servicios.map((servicio) => (
                    <Pressable
                      key={servicio._id}
                      style={styles.servicioFila}
                      onPress={() => router.push(`/usuario/servicio/${servicio._id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={`Ver ${servicio.nombre}`}>
                      <Text style={styles.servicioNombre}>{servicio.nombre}</Text>
                      <Ionicons name="chevron-forward" size={18} color={colors.azul} />
                    </Pressable>
                  ))}
                </View>
              )}
            </>
          )}
        </ScrollView>
      </View>
    </FondoEscena>
  );
}

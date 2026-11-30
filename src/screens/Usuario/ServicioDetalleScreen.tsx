import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getCategorias, type Categoria } from '../../api/categoria';
import { getMunicipios, type Municipio } from '../../api/municipio';
import { getResenasByServicio, type Resena } from '../../api/resena';
import { getServicioById, type Servicio } from '../../api/servicio';
import { getUsuarioById, type Usuario } from '../../api/usuario';
import AdminSubHeader from '../../components/AdminSubHeader';
import Button from '../../components/Button';
import CategoriaSticker from '../../components/CategoriaSticker';
import FondoEscena from '../../components/FondoEscena';
import GaleriaServicio, { TiraImagenes } from '../../components/GaleriaServicio';
import InfoRow from '../../components/InfoRow';
import LetreroHorario from '../../components/LetreroHorario';
import Loader from '../../components/Loader';
import LocationPickerMap from '../../components/LocationPickerMap';
import ReviewItem from '../../components/ReviewItem';
import ServicioReviewModal from '../../components/ServicioReviewModal';
import StarRating from '../../components/StarRating';
import { useAlert } from '../../context/AlertContext';
import { useAuth } from '../../context/AuthContext';
import { useFavoritos } from '../../context/FavoritosContext';
import { styles as admin } from '../../styles/Admin.styles';
import { styles } from '../../styles/ServicioViajeroDetalle.styles';
import { colors, spacing } from '../../styles/theme';
import { logError, mensajeErrorUsuario } from '../../utils/errorApp';
import { coordenadasValidas, formatearPrecioCOP } from '../../utils/formatoServicio';
import { nombreAutorResena } from '../../utils/resenaAutor';
import { servicioPublicado } from '../../utils/servicioPublicado';

const RESENAS_INICIALES = 3;
const RESENAS_PASO = 5;

type ServicioDetalle = Servicio & {
  categoria_nombre?: string;
  municipio_nombre?: string;
};

function nombreCatalogo(
  id: string | undefined,
  items: { _id: string; nombre: string }[],
  embebido?: string,
): string | undefined {
  const propio = embebido?.trim();
  if (propio) return propio;
  const porId = items.find((item) => item._id === id)?.nombre;
  if (porId) return porId;
  return id && !/^[a-f0-9]{24}$/i.test(id) ? id : undefined;
}

function textoParam(valor: string | string[] | undefined): string | undefined {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return texto || undefined;
}

export default function ServicioDetalleScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = textoParam(params.id);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user, isGuest } = useAuth();
  const { mostrarError } = useAlert();
  const { esFavorito, toggleFavorito } = useFavoritos();
  const puedeResenar = !!user && !isGuest;

  const [servicio, setServicio] = useState<ServicioDetalle | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [municipios, setMunicipios] = useState<Municipio[]>([]);
  const [propietario, setPropietario] = useState<Usuario | null>(null);
  const [resenas, setResenas] = useState<Resena[]>([]);
  const [errorResenas, setErrorResenas] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [noPublicado, setNoPublicado] = useState(false);
  const [indiceFoto, setIndiceFoto] = useState(0);
  const [limiteResenas, setLimiteResenas] = useState(RESENAS_INICIALES);
  const [resenando, setResenando] = useState(false);
  const generacion = useRef(0);
  const servicioIdRef = useRef<string | null>(null);
  servicioIdRef.current = servicio?._id ?? null;

  const cargarResenas = useCallback(async (servicioId: string) => {
    const { data } = await getResenasByServicio(servicioId);
    setResenas(data);
  }, []);

  const cargar = useCallback(async () => {
    if (!id) return;
    const actual = ++generacion.current;
    const vigente = () => actual === generacion.current;
    const cambia = servicioIdRef.current !== id;
    setError(null);
    if (cambia) {
      setServicio(null);
      setPropietario(null);
      setResenas([]);
      setErrorResenas(null);
      setNoPublicado(false);
      setCargando(true);
    }

    try {
      const [servicioRes, categoriasRes, municipiosRes] = await Promise.all([
        getServicioById(id),
        getCategorias(),
        getMunicipios(),
      ]);
      if (!vigente()) return;

      if (!servicioPublicado(servicioRes.data)) {
        setServicio(null);
        setPropietario(null);
        setResenas([]);
        setErrorResenas(null);
        setNoPublicado(true);
        return;
      }

      const detalle = servicioRes.data as ServicioDetalle;
      setNoPublicado(false);
      setServicio(detalle);
      setCategorias(categoriasRes.data);
      setMunicipios(municipiosRes.data);

      const [resenasResultado, duenoResultado] = await Promise.allSettled([
        getResenasByServicio(detalle._id),
        detalle.usuario_id ? getUsuarioById(detalle.usuario_id) : Promise.resolve(null),
      ]);
      if (!vigente()) return;

      if (resenasResultado.status === 'fulfilled') {
        setResenas(resenasResultado.value.data);
        setErrorResenas(null);
      } else {
        setResenas([]);
        setErrorResenas(mensajeErrorUsuario(resenasResultado.reason, 'No hemos podido obtener las reseñas'));
      }
      setPropietario(duenoResultado.status === 'fulfilled' ? (duenoResultado.value?.data ?? null) : null);
    } catch (e) {
      if (!vigente()) return;
      logError('No se pudo cargar el detalle del servicio', e);
      setError(mensajeErrorUsuario(e, 'No hemos podido obtener los datos'));
    } finally {
      if (vigente()) setCargando(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  useEffect(() => {
    setIndiceFoto(0);
    setLimiteResenas(RESENAS_INICIALES);
  }, [id]);

  const ordenadas = useMemo(
    () => [...resenas].sort((a, b) => new Date(b.fecha ?? 0).getTime() - new Date(a.fecha ?? 0).getTime()),
    [resenas],
  );
  const promedio =
    ordenadas.length > 0 ? ordenadas.reduce((suma, resena) => suma + resena.calificacion, 0) / ordenadas.length : 0;
  const visibles = ordenadas.slice(0, limiteResenas);
  const ocultas = ordenadas.length - visibles.length;

  const categoriaNombre = nombreCatalogo(servicio?.categoria_id, categorias, servicio?.categoria_nombre);
  const municipio = nombreCatalogo(servicio?.municipio_id, municipios, servicio?.municipio_nombre);
  const municipioLineas = municipio ? municipio.split(',').map((parte) => parte.trim()).filter(Boolean) : [];
  const stickerFlotante = !!municipio && width >= 340;
  const lat = servicio?.latitud;
  const lng = servicio?.longitud;
  const hayCoordenadas = coordenadasValidas(lat, lng);
  const vista = useMemo(
    () => (lat !== undefined && lng !== undefined && hayCoordenadas ? { lat, lng, zoom: 16, token: 1 } : null),
    [lat, lng, hayCoordenadas],
  );
  const marcador = useMemo(
    () => (lat !== undefined && lng !== undefined && hayCoordenadas ? { lat, lng } : null),
    [lat, lng, hayCoordenadas],
  );
  const favorito = servicio ? esFavorito(servicio._id) : false;

  async function alternarFavorito() {
    if (!servicio || !puedeResenar) return;
    try {
      await toggleFavorito(servicio._id);
    } catch (e) {
      mostrarError(mensajeErrorUsuario(e, 'No se pudo actualizar el favorito'));
    }
  }

  function comoLlegar() {
    if (!servicio || !hayCoordenadas) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${servicio.latitud},${servicio.longitud}`;
    void Linking.openURL(url);
  }

  async function alPublicarResena() {
    if (!servicio) return;
    try {
      await cargarResenas(servicio._id);
      setErrorResenas(null);
    } catch (e) {
      logError('No se pudieron actualizar las reseñas', e);
      setErrorResenas(mensajeErrorUsuario(e, 'No hemos podido obtener las reseñas'));
    }
  }

  return (
    <FondoEscena>
      <View style={admin.screen}>
        <AdminSubHeader titulo="Detalle del servicio" volverA="/usuario/inicio" />

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={admin.content}
          keyboardShouldPersistTaps="handled">
          {cargando && !servicio && <Loader tipo="bloque" texto="Cargando servicio…" />}

          {!!error && (
            <View style={admin.errorCard}>
              <Text style={admin.errorText}>{error}</Text>
              <Button text="Volver a intentar" onPress={() => void cargar()} secondary />
            </View>
          )}

          {noPublicado && !error && (
            <View style={admin.emptyBox}>
              <Text style={admin.emptyTitle}>Servicio no publicado</Text>
              <Text style={admin.centerText}>Este servicio no está disponible para viajeros.</Text>
            </View>
          )}

          {!!servicio && (
            <>
              <GaleriaServicio
                imagenes={servicio.imagenes ?? []}
                categoria={categoriaNombre}
                indice={indiceFoto}
                onIndice={setIndiceFoto}
              />

              <View style={styles.tituloFila}>
                <View style={styles.tituloColumna}>
                  <Text style={admin.bigName}>{servicio.nombre}</Text>
                  <CategoriaSticker nombre={categoriaNombre} />
                </View>
                <View style={{ alignItems: 'flex-end', gap: spacing.sm }}>
                  {puedeResenar && (
                    <Pressable
                      style={styles.corazon}
                      onPress={() => void alternarFavorito()}
                      accessibilityRole="button"
                      accessibilityLabel={favorito ? 'Quitar de favoritos' : 'Guardar en favoritos'}>
                      <Ionicons
                        name={favorito ? 'heart' : 'heart-outline'}
                        size={22}
                        color={favorito ? colors.rojo : colors.azulOscuro}
                      />
                    </Pressable>
                  )}
                  <LetreroHorario horario={servicio.horario_atencion} />
                </View>
              </View>

              {ordenadas.length > 0 ? (
                <View style={styles.ratingFila} accessibilityLabel={`Calificación ${promedio.toFixed(1)} de 5, ${ordenadas.length} reseñas`}>
                  <StarRating value={Math.round(promedio)} readonly size={16} />
                  <Text style={styles.ratingNumero}>{promedio.toFixed(1)}</Text>
                  <Text style={styles.ratingMeta}>
                    · {ordenadas.length} {ordenadas.length === 1 ? 'reseña' : 'reseñas'}
                  </Text>
                </View>
              ) : (
                <Text style={styles.ratingMeta}>Aún no tiene reseñas</Text>
              )}

              <View style={[admin.detailBlock, !stickerFlotante && admin.detailBlockEstrecho]}>
                <InfoRow icono="location-outline" etiqueta="Municipio" valor={municipio} compacto />
                <InfoRow icono="navigate-outline" etiqueta="Dirección" valor={servicio.direccion} compacto />
                <InfoRow icono="call-outline" etiqueta="Teléfono" valor={servicio.telefono} compacto />
                <InfoRow icono="time-outline" etiqueta="Horario de atención" valor={servicio.horario_atencion} compacto />
                <InfoRow
                  icono="cash-outline"
                  etiqueta="Precio"
                  valor={servicio.precio !== undefined ? formatearPrecioCOP(servicio.precio) : undefined}
                  compacto
                />
                {!!municipio && (
                  <View
                    style={[admin.sticker, !stickerFlotante && admin.stickerFlujo]}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants">
                    <Ionicons name="location" size={16} color={colors.azul} />
                    {municipioLineas.map((linea) => (
                      <Text key={linea} style={admin.stickerText}>
                        {linea}
                      </Text>
                    ))}
                  </View>
                )}
              </View>

              <View style={{ gap: spacing.tight }}>
                <Text style={admin.sectionTitle}>Descripción</Text>
                <Text style={admin.bodyText}>{servicio.descripcion?.trim() || 'No especificado'}</Text>
              </View>

              {(servicio.imagenes?.length ?? 0) > 1 && (
                <View style={{ gap: spacing.base }}>
                  <Text style={admin.sectionTitle}>Imágenes</Text>
                  <TiraImagenes imagenes={servicio.imagenes ?? []} indice={indiceFoto} onSelect={setIndiceFoto} />
                </View>
              )}

              <View style={styles.resenasCaja}>
                <View style={styles.ratingFila}>
                  <Text style={admin.sectionTitle}>Reseñas</Text>
                  {ordenadas.length > 0 && (
                    <Text style={styles.ratingMeta}>
                      {ordenadas.length} {ordenadas.length === 1 ? 'reseña' : 'reseñas'}
                    </Text>
                  )}
                </View>
                {errorResenas ? (
                  <View style={admin.errorCard}>
                    <Text style={admin.errorText}>{errorResenas}</Text>
                    <Button text="Volver a intentar" onPress={() => void alPublicarResena()} secondary />
                  </View>
                ) : ordenadas.length === 0 ? (
                  <Text style={admin.centerText}>Aún no tiene reseñas</Text>
                ) : (
                  visibles.map((resena) => (
                    <ReviewItem
                      key={resena._id}
                      autor={nombreAutorResena(resena, user)}
                      calificacion={resena.calificacion}
                      fecha={resena.fecha}
                      comentario={resena.comentario}
                    />
                  ))
                )}
                {ocultas > 0 && (
                  <Pressable
                    style={styles.verMas}
                    onPress={() => setLimiteResenas((actual) => actual + RESENAS_PASO)}
                    accessibilityRole="button"
                    accessibilityLabel="Ver más reseñas">
                    <Text style={styles.verMasTexto}>Ver más reseñas</Text>
                  </Pressable>
                )}
              </View>

              {hayCoordenadas && (
                <View style={admin.mapFrame}>
                  <LocationPickerMap key={servicio._id} vista={vista} marcador={marcador} interactivo={false} height={220} />
                </View>
              )}

              <Text style={admin.sectionTitle}>Negocio propietario</Text>
              <View style={admin.sectionCard}>
                <InfoRow icono="storefront-outline" etiqueta="Nombre" valor={propietario?.nombre} />
                <InfoRow icono="mail-outline" etiqueta="Correo" valor={propietario?.email} />
                <InfoRow icono="call-outline" etiqueta="Teléfono" valor={propietario?.telefono} />
                {!!servicio.usuario_id && (
                  <Button
                    text="Ver negocio"
                    onPress={() => router.push(`/usuario/negocio/${servicio.usuario_id}`)}
                    secondary
                  />
                )}
              </View>
            </>
          )}
        </ScrollView>

        {!!servicio && (
          <View style={[styles.barra, { paddingBottom: insets.bottom + 8 }]} collapsable={false}>
            {puedeResenar && (
              <View style={[styles.boton, styles.botonResena]} collapsable={false}>
                <Pressable
                  onPress={() => setResenando(true)}
                  style={({ pressed }) => [styles.botonToque, pressed && styles.presionado]}
                  android_ripple={{ color: colors.azulRipple }}
                  accessibilityRole="button"
                  accessibilityLabel="Dejar reseña">
                  <Text style={styles.textoResena}>Dejar reseña</Text>
                </Pressable>
              </View>
            )}
            <View
              style={[styles.boton, styles.botonLlegar, !hayCoordenadas && styles.deshabilitado]}
              collapsable={false}>
              <Pressable
                onPress={comoLlegar}
                disabled={!hayCoordenadas}
                style={({ pressed }) => [styles.botonToque, pressed && hayCoordenadas && styles.presionado]}
                android_ripple={hayCoordenadas ? { color: colors.azulSuave } : undefined}
                accessibilityRole="button"
                accessibilityLabel="Cómo llegar"
                accessibilityState={{ disabled: !hayCoordenadas }}>
                <Text style={styles.textoLlegar}>Cómo llegar</Text>
              </Pressable>
            </View>
          </View>
        )}

        <ServicioReviewModal
          visible={resenando}
          servicio={servicio}
          categoria={categoriaNombre}
          puedeEnviar={puedeResenar}
          onClose={() => setResenando(false)}
          onPublicada={() => void alPublicarResena()}
        />
      </View>
    </FondoEscena>
  );
}

import { borderWidths, colors, fontSizes, fontWeights, radius, spacing } from '../styles/theme';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { getServicios, type Servicio } from '../api/servicio';

export default function ResenasSection() {
  const router = useRouter();
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    getServicios()
      .then(({ data }) => setServicios(data))
      .catch(() => setServicios([]));
  }, []);

  const resultados =
    query.trim().length === 0
      ? []
      : servicios.filter((s) => s.nombre.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Reseñas</Text>

      <TextInput
        style={styles.input}
        value={query}
        onChangeText={setQuery}
        placeholder="Busca un restaurante o lugar por nombre"
        placeholderTextColor={colors.placeholderGris}
      />

      {query.trim().length > 0 && (
        <FlatList
          data={resultados}
          keyExtractor={(item) => item._id}
          style={styles.resultsList}
          ListEmptyComponent={
            <Text style={styles.placeholder}>No se encontraron lugares con ese nombre</Text>
          }
          renderItem={({ item }) => (
            <Pressable style={styles.resultCard} onPress={() => router.push(`/usuario/servicio/${item._id}`)}>
              <Text style={styles.resultName}>{item.nombre}</Text>
              {!!item.direccion && <Text style={styles.resultSubtitle}>{item.direccion}</Text>}
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.base },
  sectionTitle: { fontSize: fontSizes.xl, fontWeight: fontWeights.bold, color: colors.azulTitulo },
  input: {
    borderRadius: radius.md,
    borderWidth: borderWidths.thick,
    borderColor: colors.bordeNeutro,
    backgroundColor: colors.cremaPapel,
    padding: spacing.inset,
    fontSize: fontSizes.lg,
    color: colors.textoNeutral,
  },
  resultsList: { maxHeight: 240 },
  placeholder: { color: colors.placeholderGris, fontSize: fontSizes.md, textAlign: 'center', marginVertical: spacing.md },
  resultCard: {
    borderRadius: radius.md,
    borderWidth: borderWidths.thick,
    borderColor: colors.bordeNeutro,
    backgroundColor: colors.cremaPapel,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  resultName: { fontSize: fontSizes.lg, fontWeight: fontWeights.semibold, color: colors.azulTitulo },
  resultSubtitle: { fontSize: fontSizes.sm, color: colors.placeholderGris, marginTop: spacing.xxs },
});
import { colors } from '../styles/theme';

export const MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: colors.cremaPapel }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: colors.textoMuted }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: colors.cremaPapel }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: colors.mapaParque }] },
  { featureType: 'poi.park', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: colors.superficieCalida }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: colors.bordeCalido }] },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: colors.azulMarca }, { weight: 0.6 }],
  },
  { featureType: 'road.arterial', elementType: 'labels.text.fill', stylers: [{ color: colors.grisEtiqueta }] },
  { featureType: 'road.local', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: colors.mapaAgua }] },
];
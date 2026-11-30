import { useCallback, useEffect, useRef, useState } from 'react';
import { getServicios, type Servicio } from '../api/servicio';
import { getCategorias, type Categoria } from '../api/categoria';
import { getMunicipios, type Municipio } from '../api/municipio';
import { getResenas, type Resena } from '../api/resena';
import { suscribirResenasCambiadas } from '../utils/resenasSync';
import { suscribirServiciosCambiados } from '../utils/serviciosSync';
import { logError } from '../utils/errorApp';

export function useMapaData() {
  const [servicios, setServicios] = useState<Servicio[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [municipios, setMunicipios] = useState<Municipio[]>([]);
  const [resenas, setResenas] = useState<Resena[]>([]);
  const recargaEnCursoRef = useRef(false);

  const recargarServicios = useCallback(async () => {
    if (recargaEnCursoRef.current) return;

    recargaEnCursoRef.current = true;
    try {
      const serviciosRes = await getServicios();
      setServicios(serviciosRes.data);
    } catch (e) {
      logError('No se pudieron recargar los servicios del mapa', e);
    } finally {
      recargaEnCursoRef.current = false;
    }
  }, []);

  useEffect(() => {
    let activo = true;

    async function cargarDatos() {
      try {
        const [serviciosRes, categoriasRes, municipiosRes, resenasRes] = await Promise.all([
          getServicios(),
          getCategorias(),
          getMunicipios(),
          getResenas(),
        ]);
        if (!activo) return;
        setServicios(serviciosRes.data);
        setCategorias(categoriasRes.data);
        setMunicipios(municipiosRes.data);
        setResenas(resenasRes.data);
      } catch (e) {
        logError('No se pudieron cargar los datos del mapa', e);
      }
    }

    cargarDatos();

    const unsuscribirServicios = suscribirServiciosCambiados(() => {
      if (activo) {
        recargarServicios();
      }
    });

    const unsuscribirResenas = suscribirResenasCambiadas(() => {
      if (!activo) return;
      void getResenas()
        .then((resenasRes) => {
          if (activo) setResenas(resenasRes.data);
        })
        .catch((e) => {
          logError('No se pudieron actualizar las reseñas del mapa', e);
        });
    });

    return () => {
      activo = false;
      unsuscribirServicios();
      unsuscribirResenas();
    };
  }, [recargarServicios]);

  return { servicios, categorias, municipios, resenas };
}

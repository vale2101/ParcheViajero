import { Redirect } from 'expo-router';
import Loader from '../src/components/Loader';
import { useAuth } from '../src/context/AuthContext';
import { hrefDeAviso, useAvisoInicial } from '../src/notificaciones/recepcionAvisos';


export default function Index() {
  const { user, isGuest } = useAuth();
  const aviso = useAvisoInicial();

  if (aviso.estado === 'espera') {
    return <Loader tipo="pantalla" texto="Cargando tu sesión…" />;
  }

  if (aviso.destino && user?.tipo_usuario === aviso.destino.rol) {
    return <Redirect href={hrefDeAviso(aviso.destino)} />;
  }

  if (!user && !isGuest) {
    return <Redirect href="/login" />;
  }

  if (isGuest) {
    return <Redirect href="/usuario/mapa" />;
  }

  if (user?.tipo_usuario === 'admin') {
    return <Redirect href="/admin/inicio" />;
  }

  if (user?.tipo_usuario === 'negocio') {
    return <Redirect href="/negocio/tabs/mapa" />;
  }

  return <Redirect href="/usuario/inicio" />;
}
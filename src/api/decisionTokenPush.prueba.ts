import {
  confirmaAlmacenamiento,
  confirmaDesvinculacion,
  decisionEnvioTokenPush,
} from './decisionTokenPush';

const TOKEN = 'ExpoPushToken[aaaaaaaaaaaaaaaaaaaa]';

function assert(condicion: boolean, mensaje: string): void {
  if (!condicion) {
    throw new Error(mensaje);
  }
}

function envio(): void {
  assert(
    decisionEnvioTokenPush(null, false).accion === 'omitir',
    'Un token null de un fallo no se envía.',
  );
  assert(
    decisionEnvioTokenPush('   ', false).accion === 'omitir',
    'Un token vacío no se envía.',
  );
  assert(
    decisionEnvioTokenPush('fcm-nativo', false).accion === 'omitir',
    'Un token que no es de Expo no se envía.',
  );

  const registro = decisionEnvioTokenPush(`  ${TOKEN}  `, false);
  assert(registro.accion === 'registrar' && registro.token === TOKEN, 'Un Expo Push Token válido sí se envía.');

  assert(
    decisionEnvioTokenPush(null, true).accion === 'desvincular',
    'El cierre de sesión puede desvincular con null.',
  );
  assert(
    decisionEnvioTokenPush(TOKEN, true).accion === 'registrar',
    'Un token válido no se convierte en desvinculación.',
  );
}

function confirmacion(): void {
  assert(
    confirmaAlmacenamiento(TOKEN, { message: 'Token de notificaciones actualizado' }),
    'HTTP 200 con mensaje de actualización confirma el almacenamiento.',
  );
  assert(
    !confirmaAlmacenamiento(TOKEN, { message: 'Token de notificaciones eliminado' }),
    'La respuesta de desvinculación no cuenta como registro.',
  );
  assert(!confirmaAlmacenamiento(TOKEN, {}), 'Un HTTP 200 sin confirmación no es un registro exitoso.');
  assert(
    !confirmaAlmacenamiento(null as unknown as string, {
      message: 'Token de notificaciones actualizado',
    }),
    'Sin token válido no hay registro exitoso.',
  );
  assert(
    confirmaDesvinculacion({ message: 'Token de notificaciones eliminado' }),
    'El cierre reconoce la desvinculación confirmada.',
  );
  assert(
    !confirmaDesvinculacion({ message: 'Token de notificaciones actualizado' }),
    'Una actualización no se interpreta como desvinculación.',
  );
}

envio();
confirmacion();
console.log('pruebas-decision-token-ok');

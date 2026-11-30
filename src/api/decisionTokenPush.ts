const TOKEN_EXPO = /^Expo(?:nent)?PushToken\[[^\]]+\]$/;

export type DecisionEnvioTokenPush =
  | { accion: 'registrar'; token: string }
  | { accion: 'desvincular' }
  | { accion: 'omitir'; motivo: 'token-nulo' | 'formato-no-expo' };

export function decisionEnvioTokenPush(
  tokenPush: string | null,
  desvincular: boolean,
): DecisionEnvioTokenPush {
  if (tokenPush === null) {
    return desvincular
      ? { accion: 'desvincular' }
      : { accion: 'omitir', motivo: 'token-nulo' };
  }

  const token = tokenPush.trim();
  if (!TOKEN_EXPO.test(token)) {
    return { accion: 'omitir', motivo: 'formato-no-expo' };
  }

  return { accion: 'registrar', token };
}

function mensaje(cuerpo: unknown): string | null {
  if (!cuerpo || typeof cuerpo !== 'object' || !('message' in cuerpo)) {
    return null;
  }

  const message = (cuerpo as { message: unknown }).message;
  return typeof message === 'string' ? message : null;
}

export function confirmaAlmacenamiento(tokenEnviado: string, cuerpo: unknown): boolean {
  if (!TOKEN_EXPO.test(tokenEnviado)) {
    return false;
  }

  const texto = mensaje(cuerpo);
  return texto !== null && /actualizado/i.test(texto) && !/eliminado/i.test(texto);
}

export function confirmaDesvinculacion(cuerpo: unknown): boolean {
  const texto = mensaje(cuerpo);
  return texto !== null && /eliminado/i.test(texto);
}

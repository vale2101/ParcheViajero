/** Formato oficial de Expo: ExpoPushToken[...] o el legado ExponentPushToken[...]. */
export const EXPO_PUSH_TOKEN = /^Expo(nent)?PushToken\[[^\]]+\]$/;

export function esTokenExpoValido(token: string): boolean {
  return EXPO_PUSH_TOKEN.test(token);
}

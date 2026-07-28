let Audio: typeof import('expo-av').Audio | null = null;

try {
  const expoAv = require('expo-av');
  if (expoAv && expoAv.Audio) {
    Audio = expoAv.Audio;
  }
} catch (error) {
  console.warn('[audioUtils] expo-av native module not available:', error);
}

export { Audio };

export const isAudioAvailable = (): boolean => {
  return Audio !== null;
};

import Constants from 'expo-constants';

/**
 * De dónde salen los MP4. Prioridad:
 *   1. EXPO_PUBLIC_VIDEO_BASE_URL (variable de entorno al compilar)
 *   2. extra.videoBaseUrl de app.json
 * Debe terminar en "/".
 */
export function videoBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_VIDEO_BASE_URL;
  const fromConfig = (Constants.expoConfig?.extra as { videoBaseUrl?: string } | undefined)
    ?.videoBaseUrl;
  const base = (fromEnv || fromConfig || '').trim();
  return base && !base.endsWith('/') ? base + '/' : base;
}

export function videoUrl(file: string): string {
  return videoBaseUrl() + encodeURIComponent(file);
}

export function isVideoSourceConfigured(): boolean {
  const base = videoBaseUrl();
  return base.length > 0 && !base.includes('CAMBIAME');
}

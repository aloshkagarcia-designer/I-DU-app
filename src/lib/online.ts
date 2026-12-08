import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * ¿Hay conexión a internet?
 *
 * La app necesita internet: los videos se descargan de un servidor, no viven
 * dentro del teléfono. Sin conexión se puede buscar (el índice sí viaja con la
 * app), pero el video no se puede reproducir.
 *
 * En web usamos navigator.onLine, que es lo que Safari y Chrome exponen.
 * En Android/iOS nativos no hay API sin dependencias extra: asumimos que sí
 * hay conexión y dejamos que el reproductor avise si falla.
 */
export function useIsOnline(): boolean {
  const [online, setOnline] = useState<boolean>(true);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const nav = window.navigator as Navigator | undefined;
    if (!nav || typeof nav.onLine !== 'boolean') return;

    setOnline(nav.onLine);
    const subir = () => setOnline(true);
    const bajar = () => setOnline(false);
    window.addEventListener('online', subir);
    window.addEventListener('offline', bajar);
    return () => {
      window.removeEventListener('online', subir);
      window.removeEventListener('offline', bajar);
    };
  }, []);

  return online;
}

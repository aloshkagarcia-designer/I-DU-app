import AsyncStorage from '@react-native-async-storage/async-storage';

const K_FAV = 'idu.favorites.v1';
const K_RECENT = 'idu.recents.v1';
const MAX_RECENT = 12;

async function readList(key: string): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

async function writeList(key: string, list: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Si falla el guardado la app sigue funcionando sin memoria.
  }
}

export const favorites = {
  get: () => readList(K_FAV),
  async toggle(id: string): Promise<string[]> {
    const cur = await readList(K_FAV);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur];
    await writeList(K_FAV, next);
    return next;
  },
};

export const recents = {
  get: () => readList(K_RECENT),
  async add(id: string): Promise<string[]> {
    const cur = await readList(K_RECENT);
    const next = [id, ...cur.filter((x) => x !== id)].slice(0, MAX_RECENT);
    await writeList(K_RECENT, next);
    return next;
  },
};

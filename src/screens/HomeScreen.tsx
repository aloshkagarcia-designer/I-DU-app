import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { theme } from '../lib/theme';
import { formatTime, search, type Hit, type Tutorial } from '../lib/search';
import { favorites, recents } from '../lib/store';

type Props = {
  tutorials: Tutorial[];
  categories: string[];
  onOpen: (tutorial: Tutorial, startAt: number) => void;
};

const SUGGESTIONS = [
  '¿Cómo borro una foto?',
  'No veo bien las letras',
  'Poner una alarma',
  'Pedir comida',
  'Subir una historia',
  'Proteger mi WhatsApp',
];

export default function HomeScreen({ tutorials, categories, onOpen }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [favIds, setFavIds] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [loadedLists, setLoadedLists] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([favorites.get(), recents.get()]).then(([f, r]) => {
      if (!alive) return;
      setFavIds(f);
      setRecentIds(r);
      setLoadedLists(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const hits = useMemo<Hit[]>(
    () => (query.trim().length >= 2 ? search(query, tutorials) : []),
    [query, tutorials],
  );

  const byId = useMemo(() => new Map(tutorials.map((t) => [t.id, t])), [tutorials]);

  const browse = useMemo(() => {
    if (category) return tutorials.filter((t) => t.category === category);
    const picked = [...recentIds, ...favIds]
      .map((id) => byId.get(id))
      .filter((t): t is Tutorial => Boolean(t));
    const seen = new Set(picked.map((t) => t.id));
    return [...picked, ...tutorials.filter((t) => !seen.has(t.id))];
  }, [category, tutorials, recentIds, favIds, byId]);

  const searching = query.trim().length >= 2;

  async function open(t: Tutorial, startAt: number) {
    setRecentIds(await recents.add(t.id));
    onOpen(t, startAt);
  }

  async function toggleFav(id: string) {
    setFavIds(await favorites.toggle(id));
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.brand}>I-DU</Text>
        <Text style={styles.tagline}>Pregunte y le mostramos el video</Text>
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          placeholder="Escriba su duda. Ej: borrar una foto"
          placeholderTextColor={theme.inkSoft}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel="Buscador de dudas"
          clearButtonMode="while-editing"
        />
        {query.length > 0 ? (
          <Pressable
            style={styles.clear}
            onPress={() => setQuery('')}
            accessibilityRole="button"
            accessibilityLabel="Borrar lo escrito"
          >
            <Text style={styles.clearText}>Borrar lo escrito</Text>
          </Pressable>
        ) : null}
      </View>

      {!searching ? (
        <Text style={styles.wifiHint} accessibilityRole="text">
          Los videos se ven por internet. Use wifi cuando pueda, así no gasta sus datos.
        </Text>
      ) : null}

      {!loadedLists ? (
        <ActivityIndicator style={{ marginTop: 32 }} size="large" color={theme.blue} />
      ) : searching ? (
        hits.length > 0 ? (
          <FlatList
            data={hits}
            keyExtractor={(h) => h.tutorial.id}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={
              <Text style={styles.resultCount}>
                {hits.length === 1 ? '1 video encontrado' : `${hits.length} videos encontrados`}
              </Text>
            }
            renderItem={({ item, index }) => (
              <ResultCard
                hit={item}
                best={index === 0}
                favorite={favIds.includes(item.tutorial.id)}
                onPress={() => open(item.tutorial, item.startAt)}
                onFavorite={() => toggleFav(item.tutorial.id)}
              />
            )}
          />
        ) : (
          <NoResults query={query} onPick={setQuery} />
        )
      ) : (
        <FlatList
          data={browse}
          keyExtractor={(t) => t.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View>
              <Text style={styles.sectionTitle}>Preguntas frecuentes</Text>
              <View style={styles.chips}>
                {SUGGESTIONS.map((s) => (
                  <Pressable
                    key={s}
                    style={styles.chip}
                    onPress={() => setQuery(s)}
                    accessibilityRole="button"
                  >
                    <Text style={styles.chipText}>{s}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.sectionTitle}>Temas</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <Pressable
                  style={[styles.cat, !category && styles.catOn]}
                  onPress={() => setCategory(null)}
                  accessibilityRole="button"
                >
                  <Text style={[styles.catText, !category && styles.catTextOn]}>Todos</Text>
                </Pressable>
                {categories.map((c) => (
                  <Pressable
                    key={c}
                    style={[styles.cat, category === c && styles.catOn]}
                    onPress={() => setCategory(category === c ? null : c)}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.catText, category === c && styles.catTextOn]}>{c}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Text style={styles.sectionTitle}>
                {category ?? (recentIds.length ? 'Siga donde se quedó' : 'Todos los tutoriales')}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <ResultCard
              hit={{ tutorial: item, score: 0, startAt: item.startAt, chapter: null }}
              best={false}
              favorite={favIds.includes(item.id)}
              onPress={() => open(item, 0)}
              onFavorite={() => toggleFav(item.id)}
            />
          )}
        />
      )}
    </View>
  );
}

function ResultCard({
  hit,
  best,
  favorite,
  onPress,
  onFavorite,
}: {
  hit: Hit;
  best: boolean;
  favorite: boolean;
  onPress: () => void;
  onFavorite: () => void;
}) {
  const t = hit.tutorial;
  const hasMoment = hit.score > 0 && hit.startAt > 0;
  return (
    <View style={[styles.card, best && styles.cardBest]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Ver ${t.title}`}
        style={styles.cardMain}
      >
        {best ? <Text style={styles.badgeBest}>La mejor respuesta</Text> : null}
        <Text style={styles.cardTitle}>{t.title}</Text>
        <Text style={styles.cardMeta}>
          {t.app} · {Math.round(t.duration)} segundos
        </Text>
        {hasMoment ? (
          <Text style={styles.moment}>
            ▶ Lo explica en el minuto {formatTime(hit.startAt)}
            {hit.chapter ? ` (${hit.chapter.label})` : ''}
          </Text>
        ) : (
          <Text style={styles.momentSoft}>▶ Ver desde el inicio</Text>
        )}
      </Pressable>
      <Pressable
        onPress={onFavorite}
        style={styles.fav}
        accessibilityRole="button"
        accessibilityLabel={favorite ? `Quitar ${t.title} de guardados` : `Guardar ${t.title}`}
      >
        <Text style={styles.favIcon}>{favorite ? '★' : '☆'}</Text>
      </Pressable>
    </View>
  );
}

function NoResults({ query, onPick }: { query: string; onPick: (q: string) => void }) {
  return (
    <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
      <Text style={styles.emptyTitle}>Todavía no tenemos un video sobre eso</Text>
      <Text style={styles.emptyBody}>
        No encontramos nada para “{query.trim()}”. Pruebe con menos palabras, por ejemplo solo
        “foto” o “alarma”.
      </Text>
      <Text style={styles.sectionTitle}>Pruebe con</Text>
      <View style={styles.chips}>
        {SUGGESTIONS.map((s) => (
          <Pressable key={s} style={styles.chip} onPress={() => onPick(s)} accessibilityRole="button">
            <Text style={styles.chipText}>{s}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  brand: { fontSize: theme.size.xl, fontWeight: '800', color: theme.blue, letterSpacing: 1 },
  tagline: { fontSize: theme.size.md, color: theme.inkSoft, marginTop: 2, marginBottom: 14 },
  input: {
    minHeight: 64,
    borderWidth: 2,
    borderColor: theme.blue,
    borderRadius: theme.radius,
    paddingHorizontal: 18,
    fontSize: theme.size.lg,
    color: theme.ink,
    backgroundColor: theme.bg,
  },
  clear: { minHeight: 44, justifyContent: 'center', paddingTop: 8 },
  clearText: { fontSize: theme.size.sm, color: theme.blue, fontWeight: '700' },
  list: { paddingHorizontal: 20, paddingBottom: 48 },
  resultCount: { fontSize: theme.size.sm, color: theme.inkSoft, marginBottom: 10 },
  sectionTitle: {
    fontSize: theme.size.md,
    fontWeight: '800',
    color: theme.ink,
    marginTop: 18,
    marginBottom: 10,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    backgroundColor: theme.blueSoft,
    borderRadius: 999,
    paddingHorizontal: 16,
    minHeight: 48,
    justifyContent: 'center',
  },
  chipText: { fontSize: theme.size.sm, color: theme.blue, fontWeight: '700' },
  cat: {
    borderWidth: 2,
    borderColor: theme.line,
    borderRadius: 999,
    paddingHorizontal: 18,
    minHeight: 48,
    justifyContent: 'center',
    marginRight: 10,
  },
  catOn: { backgroundColor: theme.blue, borderColor: theme.blue },
  catText: { fontSize: theme.size.sm, color: theme.ink, fontWeight: '700' },
  catTextOn: { color: '#fff' },
  card: {
    flexDirection: 'row',
    backgroundColor: theme.card,
    borderRadius: theme.radius,
    borderWidth: 2,
    borderColor: theme.line,
    marginBottom: 14,
    overflow: 'hidden',
  },
  cardBest: { borderColor: theme.blue, backgroundColor: theme.blueSoft },
  cardMain: { flex: 1, padding: 16, minHeight: 96, justifyContent: 'center' },
  badgeBest: {
    fontSize: theme.size.xs,
    fontWeight: '800',
    color: theme.green,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  cardTitle: { fontSize: theme.size.lg, fontWeight: '800', color: theme.ink },
  cardMeta: { fontSize: theme.size.xs, color: theme.inkSoft, marginTop: 4 },
  moment: { fontSize: theme.size.sm, color: theme.blue, fontWeight: '800', marginTop: 8 },
  momentSoft: { fontSize: theme.size.sm, color: theme.inkSoft, fontWeight: '700', marginTop: 8 },
  fav: { width: 64, alignItems: 'center', justifyContent: 'center' },
  favIcon: { fontSize: 32, color: theme.amber },
  wifiHint: {
    fontSize: theme.size.xs,
    color: theme.inkSoft,
    lineHeight: 22,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  emptyTitle: { fontSize: theme.size.lg, fontWeight: '800', color: theme.ink, marginTop: 8 },
  emptyBody: { fontSize: theme.size.sm, color: theme.inkSoft, marginTop: 8, lineHeight: 26 },
});

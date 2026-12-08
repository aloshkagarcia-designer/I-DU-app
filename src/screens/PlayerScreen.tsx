import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { theme } from '../lib/theme';
import { formatTime, type Chapter, type Tutorial } from '../lib/search';
import { isVideoSourceConfigured, videoUrl } from '../lib/videos';

type Props = {
  tutorial: Tutorial;
  /** Segundo exacto donde empieza la explicación buscada. */
  startAt: number;
  onBack: () => void;
};

const SPEEDS = [0.75, 1] as const;

export default function PlayerScreen({ tutorial, startAt, onBack }: Props) {
  const configured = isVideoSourceConfigured();
  const source = configured ? videoUrl(tutorial.file) : null;
  const [speed, setSpeed] = useState<number>(1);
  const [current, setCurrent] = useState<number>(startAt);
  const seeded = useRef(false);
  const [loadError, setLoadError] = useState(false);

  const player = useVideoPlayer(source, (p) => {
    p.timeUpdateEventInterval = 0.25;
    p.loop = false;
    if (startAt > 0) p.currentTime = startAt;
    p.play();
  });

  // Algunos reproductores ignoran el salto antes de cargar: lo repetimos una vez.
  useEffect(() => {
    if (!player || seeded.current || startAt <= 0) return;
    const id = setTimeout(() => {
      try {
        if (Math.abs(player.currentTime - startAt) > 1) player.currentTime = startAt;
      } catch {
        // el reproductor aún no está listo; el salto inicial ya quedó pedido
      }
      seeded.current = true;
    }, 450);
    return () => clearTimeout(id);
  }, [player, startAt]);

  // El video puede fallar aunque el teléfono diga que hay internet
  // (señal débil, servidor caído). Avisamos en vez de dejar la pantalla negra.
  useEffect(() => {
    if (!player) return;
    const sub = player.addListener(
      'statusChange',
      (e: { status: string; error?: unknown }) => {
        setLoadError(e.status === 'error');
      },
    );
    return () => sub.remove();
  }, [player]);

  useEffect(() => {
    if (!player) return;
    const sub = player.addListener('timeUpdate', (e: { currentTime: number }) => {
      setCurrent(e.currentTime);
    });
    return () => sub.remove();
  }, [player]);

  function seek(second: number) {
    if (!player) return;
    player.currentTime = Math.max(0, Math.min(second, tutorial.duration - 0.2));
    player.play();
  }

  function changeSpeed(next: number) {
    setSpeed(next);
    if (player) player.playbackRate = next;
  }

  const activeChapter: Chapter | undefined = tutorial.chapters.find(
    (c) => current >= c.start && current < c.end,
  );

  return (
    <View style={styles.root}>
      <Pressable
        onPress={onBack}
        style={styles.back}
        accessibilityRole="button"
        accessibilityLabel="Volver al buscador"
      >
        <Text style={styles.backText}>‹ Volver</Text>
      </Pressable>

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>{tutorial.title}</Text>
        <Text style={styles.meta}>
          {tutorial.app} · {Math.round(tutorial.duration)} segundos
          {tutorial.steps ? ` · ${tutorial.steps} pasos` : ''}
        </Text>

        {source ? (
          <View style={styles.videoWrap}>
            <VideoView
              style={styles.video}
              player={player}
              nativeControls
              allowsFullscreen
              contentFit="contain"
            />
          </View>
        ) : (
          <View style={styles.notice}>
            <Text style={styles.noticeTitle}>Falta indicar dónde están los videos</Text>
            <Text style={styles.noticeBody}>
              Configure EXPO_PUBLIC_VIDEO_BASE_URL o extra.videoBaseUrl en app.json con la
              dirección donde están publicados los MP4. El archivo de este tutorial es{' '}
              {tutorial.file}.
            </Text>
          </View>
        )}

        {loadError ? (
          <View style={styles.notice}>
            <Text style={styles.noticeTitle}>No se pudo cargar el video</Text>
            <Text style={styles.noticeBody}>
              Revise que tenga internet: conéctese al wifi o active los datos de su
              teléfono. Si ya está conectado, espere un momento y vuelva a intentar.
            </Text>
          </View>
        ) : null}

        {startAt > 0 ? (
          <Pressable
            style={styles.primary}
            onPress={() => seek(startAt)}
            accessibilityRole="button"
            accessibilityLabel={`Ver de nuevo desde el minuto ${formatTime(startAt)}`}
          >
            <Text style={styles.primaryText}>
              Ver de nuevo desde {formatTime(startAt)}
            </Text>
          </Pressable>
        ) : null}

        <View style={styles.row}>
          <Pressable
            style={styles.secondary}
            onPress={() => seek(current - 10)}
            accessibilityRole="button"
            accessibilityLabel="Retroceder diez segundos"
          >
            <Text style={styles.secondaryText}>↺ 10 seg</Text>
          </Pressable>
          <Pressable
            style={styles.secondary}
            onPress={() => seek(0)}
            accessibilityRole="button"
            accessibilityLabel="Ver desde el inicio"
          >
            <Text style={styles.secondaryText}>Desde el inicio</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Velocidad</Text>
        <View style={styles.row}>
          {SPEEDS.map((s) => (
            <Pressable
              key={s}
              style={[styles.speed, speed === s && styles.speedOn]}
              onPress={() => changeSpeed(s)}
              accessibilityRole="button"
              accessibilityLabel={s < 1 ? 'Velocidad más lenta' : 'Velocidad normal'}
            >
              <Text style={[styles.speedText, speed === s && styles.speedTextOn]}>
                {s < 1 ? 'Más lento' : 'Normal'}
              </Text>
            </Pressable>
          ))}
        </View>

        {tutorial.chapters.length > 1 ? (
          <>
            <Text style={styles.sectionTitle}>Partes del video</Text>
            {tutorial.chapters.map((c) => {
              const on = activeChapter?.start === c.start;
              return (
                <Pressable
                  key={`${c.label}-${c.start}`}
                  style={[styles.chapter, on && styles.chapterOn]}
                  onPress={() => seek(c.start)}
                  accessibilityRole="button"
                  accessibilityLabel={`${c.label}, empieza en ${formatTime(c.start)}`}
                >
                  <Text style={[styles.chapterLabel, on && styles.chapterLabelOn]}>{c.label}</Text>
                  <Text style={[styles.chapterTime, on && styles.chapterLabelOn]}>
                    {formatTime(c.start)}
                  </Text>
                </Pressable>
              );
            })}
          </>
        ) : (
          <Text style={styles.hint}>
            Este video es corto y se ve completo de una sola vez.
          </Text>
        )}

        <Text style={styles.sectionTitle}>También responde a</Text>
        {tutorial.questions.map((q) => (
          <Text key={q} style={styles.question}>
            • {q}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
  back: { minHeight: theme.tap, justifyContent: 'center', paddingHorizontal: 16 },
  backText: { fontSize: theme.size.md, color: theme.blue, fontWeight: '800' },
  body: { paddingHorizontal: 20, paddingBottom: 56 },
  title: { fontSize: theme.size.xl, fontWeight: '800', color: theme.ink },
  meta: { fontSize: theme.size.xs, color: theme.inkSoft, marginTop: 4, marginBottom: 14 },
  videoWrap: {
    width: '100%',
    aspectRatio: 9 / 16,
    backgroundColor: '#000',
    borderRadius: theme.radius,
    overflow: 'hidden',
  },
  video: { width: '100%', height: '100%' },
  notice: {
    padding: 18,
    borderRadius: theme.radius,
    borderWidth: 2,
    borderColor: theme.amber,
    backgroundColor: '#FFF7E6',
  },
  noticeTitle: { fontSize: theme.size.md, fontWeight: '800', color: theme.amber },
  noticeBody: { fontSize: theme.size.xs, color: theme.ink, marginTop: 8, lineHeight: 24 },
  primary: {
    marginTop: 16,
    minHeight: 64,
    borderRadius: theme.radius,
    backgroundColor: theme.blue,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryText: { fontSize: theme.size.md, color: '#fff', fontWeight: '800', textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12, marginTop: 12 },
  secondary: {
    flex: 1,
    minHeight: theme.tap,
    borderRadius: theme.radius,
    borderWidth: 2,
    borderColor: theme.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { fontSize: theme.size.sm, color: theme.blue, fontWeight: '800' },
  sectionTitle: {
    fontSize: theme.size.md,
    fontWeight: '800',
    color: theme.ink,
    marginTop: 22,
    marginBottom: 8,
  },
  speed: {
    flex: 1,
    minHeight: theme.tap,
    borderRadius: theme.radius,
    borderWidth: 2,
    borderColor: theme.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedOn: { backgroundColor: theme.blue, borderColor: theme.blue },
  speedText: { fontSize: theme.size.sm, color: theme.ink, fontWeight: '800' },
  speedTextOn: { color: '#fff' },
  chapter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: theme.tap,
    paddingHorizontal: 16,
    borderRadius: theme.radius,
    borderWidth: 2,
    borderColor: theme.line,
    backgroundColor: theme.card,
    marginBottom: 10,
  },
  chapterOn: { backgroundColor: theme.blueSoft, borderColor: theme.blue },
  chapterLabel: { fontSize: theme.size.sm, fontWeight: '800', color: theme.ink },
  chapterLabelOn: { color: theme.blue },
  chapterTime: { fontSize: theme.size.sm, color: theme.inkSoft, fontWeight: '700' },
  hint: { fontSize: theme.size.xs, color: theme.inkSoft, marginTop: 18, lineHeight: 24 },
  question: { fontSize: theme.size.sm, color: theme.ink, lineHeight: 30 },
});

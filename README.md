# I-DU Tutoriales

App móvil (Android y iPhone) para que un adulto mayor escriba su duda en
lenguaje natural y reciba **el video que la responde, abierto en el segundo
exacto** en que empieza la explicación.

> Escribe «no veo bien las letras» → abre *Hacer el texto más grande* en 0:06.

Una sola base de código con **React Native + Expo**, así que la misma app se
compila para Android (Play Store) y iOS (App Store).

---

## Lo que ya funciona

- **Buscador en español coloquial.** Ignora acentos y signos, entiende
  sinónimos («borrar» = «eliminar» = «quitar»), tolera errores de dedo
  («instagran», «wasap») y responde a preguntas completas.
  `npm run test:search` comprueba 20 preguntas reales: aciertan 20/20.
- **Salto al momento exacto.** Cada tutorial trae sus cortes reales, calculados
  con `ffprobe` sobre las partes del render (`p1.mp4`, `p2.mp4`, …). El
  buscador abre el video justo después de la introducción, donde empieza el
  paso a paso.
- **45 tutoriales indexados** en 15 temas (Accesibilidad, WhatsApp, Compras,
  Comida a domicilio, Fotos y video, Clima…).
- **Pensado para la vista y el pulso del usuario:** texto de 15 a 30 px,
  botones de 56 px de alto como mínimo, alto contraste, etiquetas de
  accesibilidad en todo lo pulsable, botón de velocidad «Más lento» y «↺ 10 seg».
- **Guardados y recientes** en el dispositivo (sin cuenta ni registro).

## Honestidad sobre los capítulos

- 31 de los 45 videos tienen **cortes reales** (sus partes de render existen);
  en ellos el salto es exacto al centésimo de segundo.
- Los 14 restantes (T001–T013 y los que se montaron con otra estructura) **no
  tienen partes guardadas**, así que se abren desde el inicio. No se inventaron
  tiempos.
- Los videos duran entre **12 y 35 segundos**, no minutos. El «minuto exacto»
  es en la práctica el segundo exacto, y la app lo muestra como `0:06`.
- Las etiquetas de los capítulos son «Introducción / Paso 1 / Paso 2 / Cierre»:
  salen de la estructura del render, no de una transcripción. Para tener
  títulos y frases por paso hay que transcribir la narración (ver más abajo).

## Puesta en marcha

```bash
npm install
npm start          # Expo: QR para abrir en el teléfono con Expo Go
npm run android    # emulador o dispositivo Android
npm run ios        # simulador de iPhone (requiere macOS)
```

### 1. Publicar los videos

Los MP4 (262 MB) **no van en el repositorio**. Se copian a una carpeta y se
suben a cualquier hosting estático:

```bash
python tools/export_videos.py --dest ./public/videos
```

Súbalos a Cloudflare R2, Backblaze B2, S3 o Firebase Storage y apunte la app a
esa dirección:

```bash
# .env  (o directamente extra.videoBaseUrl en app.json)
EXPO_PUBLIC_VIDEO_BASE_URL=https://videos.mi-dominio.com/tutorials/
```

Mientras no esté configurado, el reproductor lo avisa en pantalla en lugar de
fallar en silencio.

### 2. Regenerar el índice

Cada vez que agregue o rehaga un tutorial:

```bash
python tools/build_index.py --idu C:/Users/alosh/I-DU
```

Lee los MP4 finales y las partes del render, recalcula duraciones y cortes, y
reescribe `content/tutorials.json`. Las palabras clave y frases de búsqueda de
cada tutorial viven en `tools/topics.json`.

### 3. Compilar para las tiendas

```bash
npm install -g eas-cli
eas login
eas build --platform android    # .aab para Google Play
eas build --platform ios        # requiere cuenta de Apple Developer
```

Los identificadores ya están puestos: `com.idu.tutoriales`.

## Estructura

```
App.tsx                     raíz y navegación (inicio ↔ reproductor)
content/tutorials.json      índice generado: 45 tutoriales con cortes reales
src/lib/search.ts           buscador en español (sinónimos, errores de dedo)
src/lib/videos.ts           de dónde se cargan los MP4
src/lib/store.ts            guardados y recientes
src/lib/theme.ts            tipografía grande y tamaños mínimos de botón
src/screens/HomeScreen.tsx  buscador, sugerencias, temas, lista
src/screens/PlayerScreen.tsx reproductor con salto al segundo exacto
tools/build_index.py        genera el índice desde C:/Users/alosh/I-DU
tools/topics.json           palabras clave y frases por tutorial (editable)
tools/export_videos.py      copia los MP4 para publicarlos
tools/search_check.ts       prueba el buscador con preguntas reales
```

## Siguiente paso recomendado

Transcribir la narración de cada tutorial (`I-DU/t0xx/narration/narr_step*.mp3`)
con Whisper para obtener el **texto de cada paso**. Con eso el buscador podría
llevar a un paso concreto dentro del video y mostrar la frase que responde la
duda, en vez de llevar al inicio del paso a paso. Requiere instalar
`faster-whisper`, que hoy no está en este equipo.

## Licencia

MIT. Los videos tutoriales son contenido propio de I-DU y no se distribuyen con
este código.

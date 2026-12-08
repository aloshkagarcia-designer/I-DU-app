/**
 * Buscador en español pensado para adultos mayores:
 * - ignora acentos, mayúsculas y signos ("¿Cómo elimino una foto?")
 * - entiende sinónimos coloquiales ("borrar" = "eliminar" = "quitar")
 * - tolera errores de dedo ("instagran", "wasap")
 * - devuelve el segundo exacto donde empieza la explicación
 */

export type Chapter = { label: string; start: number; end: number };

export type Tutorial = {
  id: string;
  title: string;
  question: string;
  app: string;
  category: string;
  file: string;
  duration: number;
  steps: number;
  startAt: number;
  chapters: Chapter[];
  keywords: string[];
  questions: string[];
};

export type Hit = {
  tutorial: Tutorial;
  score: number;
  /** Segundo exacto al que debe saltar el video. */
  startAt: number;
  /** Capítulo real que contiene ese segundo, si el video tiene capítulos. */
  chapter: Chapter | null;
};

const STOPWORDS = new Set([
  'como','cómo','que','qué','cual','cuál','donde','dónde','para','por','con','sin',
  'una','uno','unas','unos','los','las','del','de','el','la','lo','en','mi','mis',
  'tu','tus','su','sus','se','le','me','te','y','o','a','al','es','son','hacer',
  'puedo','quiero','necesito','ayuda','favor','porfavor','telefono','teléfono',
  'celular','movil','móvil','iphone','aparato','aqui','aquí','esto','esta','este',
]);

/** Sinónimos: cada palabra de la izquierda se expande a las de la derecha. */
const SYNONYMS: Record<string, string[]> = {
  borrar: ['eliminar', 'quitar', 'remover'],
  eliminar: ['borrar', 'quitar', 'remover'],
  quitar: ['eliminar', 'borrar', 'desinstalar'],
  desinstalar: ['quitar', 'eliminar', 'app'],
  bloquear: ['quitar', 'privacidad', 'proteger'],
  dejar: ['quitar', 'eliminar'],
  persona: ['contacto', 'seguidor', 'alguien', 'amigo'],
  amigo: ['contacto', 'seguidor', 'persona'],
  seguidor: ['persona', 'contacto', 'instagram'],
  contacto: ['persona', 'numero'],
  foto: ['fotografia', 'imagen', 'camara', 'retrato'],
  fotos: ['fotografia', 'imagen', 'camara'],
  imagen: ['foto', 'fotografia'],
  video: ['grabar', 'filmar', 'camara'],
  grabar: ['video', 'filmar'],
  letra: ['texto', 'fuente', 'tipografia', 'tamano'],
  letras: ['texto', 'fuente', 'tamano'],
  texto: ['letra', 'fuente', 'tamano'],
  grande: ['agrandar', 'mas', 'tamano'],
  agrandar: ['grande', 'tamano', 'texto'],
  ver: ['mirar', 'revisar', 'consultar'],
  mirar: ['ver', 'revisar'],
  revisar: ['ver', 'consultar'],
  oscura: ['brillo', 'luz'],
  oscuro: ['brillo', 'luz'],
  luz: ['brillo'],
  brillo: ['luz', 'pantalla'],
  sonido: ['tono', 'volumen', 'sonar', 'notificacion'],
  sonar: ['sonido', 'tono'],
  tono: ['sonido', 'timbre', 'llamada'],
  timbre: ['tono', 'llamada', 'sonido'],
  volumen: ['sonido', 'oir', 'escuchar'],
  oir: ['escuchar', 'volumen', 'audifonos'],
  escuchar: ['oir', 'volumen'],
  app: ['aplicacion', 'programa'],
  aplicacion: ['app', 'programa'],
  apps: ['aplicacion', 'app'],
  bajar: ['descargar', 'instalar', 'obtener'],
  descargar: ['bajar', 'instalar', 'obtener'],
  instalar: ['descargar', 'bajar'],
  comprar: ['compra', 'carrito', 'amazon', 'producto'],
  carrito: ['comprar', 'compra', 'amazon'],
  comida: ['restaurante', 'pedido', 'didi', 'platillo'],
  pedido: ['comida', 'didi', 'restaurante'],
  pedir: ['pedido', 'comida', 'didi'],
  restaurante: ['comida', 'menu', 'didi'],
  menu: ['carta', 'platillos', 'restaurante'],
  wasap: ['whatsapp'],
  guasap: ['whatsapp'],
  whats: ['whatsapp'],
  historia: ['instagram', 'estado', 'story'],
  story: ['historia', 'instagram'],
  estado: ['historia', 'whatsapp'],
  privacidad: ['proteger', 'informacion', 'seguridad'],
  proteger: ['privacidad', 'seguridad'],
  seguridad: ['proteger', 'privacidad'],
  alarma: ['despertador', 'reloj'],
  despertador: ['alarma', 'reloj'],
  recordar: ['recordatorio', 'pendiente'],
  recordatorio: ['recordar', 'pendiente', 'tarea'],
  pendiente: ['recordatorio', 'tarea'],
  cita: ['calendario', 'agenda', 'fecha'],
  agenda: ['calendario', 'cita'],
  lluvia: ['clima', 'llover', 'tiempo'],
  llover: ['clima', 'lluvia', 'tiempo'],
  temperatura: ['clima', 'tiempo'],
  mapa: ['maps', 'lugar', 'direccion'],
  direccion: ['maps', 'lugar', 'mapa'],
  lugar: ['maps', 'direccion', 'mapa'],
  buscar: ['busqueda', 'encontrar', 'google'],
  encontrar: ['buscar', 'busqueda'],
  internet: ['google', 'navegar', 'busqueda'],
  memoria: ['espacio', 'almacenamiento', 'lleno'],
  espacio: ['memoria', 'almacenamiento'],
  lleno: ['espacio', 'memoria', 'almacenamiento'],
  teclado: ['escribir', 'teclas'],
  escribir: ['teclado', 'documento', 'texto'],
  documento: ['documentos', 'escribir', 'carta'],
  carta: ['documento', 'escribir', 'menu'],
  voz: ['siri', 'hablar'],
  hablar: ['siri', 'voz'],
  mover: ['acomodar', 'ordenar', 'cambiar'],
  acomodar: ['mover', 'ordenar'],
  colores: ['filtros', 'color', 'pantalla'],
  lupa: ['magnificador', 'agrandar', 'leer'],
  leer: ['lupa', 'texto', 'letra'],
};

export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokens(s: string): string[] {
  return normalize(s)
    .split(' ')
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

function expand(ws: string[]): string[] {
  const out = new Set(ws);
  for (const w of ws) {
    for (const syn of SYNONYMS[w] ?? []) out.add(syn);
    // plural / singular simple
    if (w.endsWith('s') && w.length > 4) out.add(w.slice(0, -1));
    else out.add(w + 's');
  }
  return [...out];
}

/** Distancia de edición, cortada en 2 para que sea rápida. */
function close(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length < 5 || b.length < 5) return false;
  let i = 0;
  let j = 0;
  let diff = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++diff > 1) return false;
    if (a.length === b.length) {
      i++;
      j++;
    } else if (a.length > b.length) i++;
    else j++;
  }
  return diff + (a.length - i) + (b.length - j) <= 1;
}

function hay(tutorial: Tutorial) {
  return {
    title: normalize(tutorial.title),
    app: normalize(tutorial.app),
    category: normalize(tutorial.category),
    questions: tutorial.questions.map(normalize),
    keywords: new Set(tutorial.keywords),
  };
}

export function chapterAt(tutorial: Tutorial, second: number): Chapter | null {
  return (
    tutorial.chapters.find((c) => second >= c.start && second < c.end) ??
    tutorial.chapters[0] ??
    null
  );
}

export function search(query: string, all: Tutorial[], limit = 12): Hit[] {
  const raw = tokens(query);
  if (!raw.length) return [];
  const want = expand(raw);
  const phrase = normalize(query);

  const hits: Hit[] = [];
  for (const t of all) {
    const h = hay(t);
    let score = 0;

    // Frase completa dentro de una pregunta del catálogo: señal muy fuerte.
    for (const q of h.questions) {
      if (q.includes(phrase) || phrase.includes(q)) score += 60;
    }
    if (h.title.includes(phrase)) score += 45;

    for (const w of raw) {
      if (h.title.includes(w)) score += 12;
      if (h.app.includes(w)) score += 14;
      if (h.category.includes(w)) score += 6;
      if (h.keywords.has(w)) score += 10;
      if (h.questions.some((q) => q.includes(w))) score += 8;
    }
    for (const w of want) {
      if (raw.includes(w)) continue;
      if (h.keywords.has(w)) score += 4;
      if (h.app.includes(w)) score += 5;
      if (h.questions.some((q) => q.includes(w))) score += 3;
    }
    // Errores de dedo
    for (const w of raw) {
      if (h.keywords.has(w)) continue;
      for (const k of h.keywords) {
        if (close(w, k)) {
          score += 6;
          break;
        }
      }
      if (close(w, h.app)) score += 8;
    }

    if (score <= 0) continue;
    // Cubrir varias palabras de la pregunta vale más que repetir una.
    const covered = raw.filter(
      (w) =>
        h.title.includes(w) ||
        h.app.includes(w) ||
        h.keywords.has(w) ||
        h.questions.some((q) => q.includes(w)),
    ).length;
    score += covered * 8;

    const startAt = t.startAt || 0;
    hits.push({ tutorial: t, score, startAt, chapter: chapterAt(t, startAt) });
  }

  return hits.sort((a, b) => b.score - a.score || a.tutorial.id.localeCompare(b.tutorial.id)).slice(0, limit);
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

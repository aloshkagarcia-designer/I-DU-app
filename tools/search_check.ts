/**
 * Prueba el buscador con preguntas reales de adultos mayores.
 * Uso: npx tsx tools/search_check.ts
 */
import { search, formatTime, type Tutorial } from '../src/lib/search';
import catalog from '../content/tutorials.json';

const all = catalog.tutorials as Tutorial[];

// pregunta -> id que debe salir primero
const CASES: Array<[string, string]> = [
  ['¿Cómo elimino una foto?', 'T005'],
  ['borrar fotos del celular', 'T005'],
  ['quitar una aplicacion', 'T024'],
  ['bajar una app', 'T002'],
  ['no veo bien las letras', 'T017'],
  ['la pantalla me lastima los ojos', 'T029'],
  ['poner el despertador', 'T004'],
  ['subir una historia a instagram', 'T015'],
  ['proteger mi wasap', 'T037'],
  ['quien ve mi foto en whatsapp', 'T038'],
  // T047 es el pedido completo: responde mejor que T031 (solo ver el restaurante).
  ['pedir comida a domicilio', 'T047'],
  ['ver el restaurante antes de pedir', 'T031'],
  ['eliminar una persona en instagram', 'T046'],
  ['pedir un taxi', 'T048'],
  ['ver el menu del restaurante', 'T032'],
  ['revisar mi carrito de amazon', 'T036'],
  ['va a llover hoy', 'T045'],
  ['no escucho bien las llamadas', 'T030'],
  ['el telefono esta lleno', 'T026'],
  ['buscar una direccion en el mapa', 'T023'],
  ['cambiar el timbre del telefono', 'T012'],
  ['hablarle al telefono', 'T010'],
  ['instagran explorar', 'T014'],
];

let ok = 0;
const fails: string[] = [];
for (const [q, expected] of CASES) {
  const hits = search(q, all);
  const top = hits[0];
  const pass = top?.tutorial.id === expected;
  if (pass) ok++;
  else fails.push(`  "${q}" -> ${top ? `${top.tutorial.id} ${top.tutorial.title}` : 'sin resultados'} (esperado ${expected})`);
  console.log(
    `${pass ? 'OK  ' : 'FALLA'} "${q}" -> ${top ? `${top.tutorial.id} ${top.tutorial.title} @ ${formatTime(top.startAt)}` : 'nada'}`,
  );
}

console.log(`\n${ok}/${CASES.length} preguntas aciertan al primer resultado`);
if (fails.length) {
  console.log('Fallos:\n' + fails.join('\n'));
  process.exit(1);
}

// Nadie debe quedar sin respuesta ante su propia pregunta del catálogo.
let selfOk = 0;
for (const t of all) {
  const hits = search(t.questions[0] ?? t.title, all);
  if (hits[0]?.tutorial.id === t.id) selfOk++;
  else console.log(`REVISAR ${t.id} "${t.questions[0]}" -> ${hits[0]?.tutorial.id ?? 'nada'}`);
}
console.log(`${selfOk}/${all.length} tutoriales se encuentran con su pregunta principal`);

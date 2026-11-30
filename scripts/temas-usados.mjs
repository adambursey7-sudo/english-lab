// Lista los temas (títulos) que ya usa cada examen del banco, para no repetirlos al generar los nuevos.
// Uso: node scripts/temas-usados.mjs > docs/loop-banco-40/temas-usados.txt     (no gasta cupo)
//      node scripts/temas-usados.mjs --json > salida/temas-usados.json         (para sembrar el registro del generador)
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { BANCO } = await vite.ssrLoadModule('/src/banco/index.ts');
await vite.close();

const TIPOS = ['c1', 'b2', 'b1', 'pau'];
/** Primera frase del texto cuando el ejercicio no tiene título: da una pista del asunto. */
function pista(e) {
  const texto = e.texto ?? e.secciones?.[0]?.texto ?? e.audio?.guion?.find((l) => 'texto' in l && l.quien !== 'supervisor' && l.texto.length > 60)?.texto ?? e.items?.[0]?.enunciado ?? e.items?.[0]?.interlocutor ?? '';
  return String(texto).replace(/\{\{\d+\}\}/g, '___').replace(/\s+/g, ' ').trim().slice(0, 90);
}

const porExamen = {};
for (const e of BANCO) {
  if (!TIPOS.includes(e.examen)) continue;
  const clave = `${e.examen} ${e.examenNumero ?? 'suelto'}`;
  (porExamen[clave] ??= []).push({ parte: `${e.destreza}/${e.parte}`, titulo: e.titulo ?? '', pista: e.titulo ? '' : pista(e) });
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(porExamen, null, 1));
} else {
  for (const tipo of TIPOS) {
    const claves = Object.keys(porExamen).filter((k) => k.startsWith(`${tipo} `)).sort((a, b) => (Number(a.split(' ')[1]) || 999) - (Number(b.split(' ')[1]) || 999));
    console.log(`\n==================== ${tipo.toUpperCase()} (${claves.filter((k) => !k.endsWith('suelto')).length} exámenes) ====================`);
    for (const k of claves) {
      console.log(`\n${k}`);
      for (const p of porExamen[k]) console.log(`  ${p.parte.padEnd(16)} ${p.titulo || `(sin título) ${p.pista}`}`);
    }
  }
}

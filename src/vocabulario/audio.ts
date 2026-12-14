// La voz de cada palabra: el mp3 de `public/vocab` y, si no se puede descargar, la voz del móvil.

import { nombreAudio, type Ficha } from './datos';

// Un solo reproductor para todas: el iPhone solo deja sonar sin toque al que ya sonó con un toque.
let reproductor: HTMLAudioElement | null = null;
let turno = 0;

export function decir(p: Ficha, lento = false): void {
  const mio = ++turno;
  callarVoz();
  reproductor ??= new Audio();
  const a = reproductor;
  a.src = `${import.meta.env.BASE_URL}vocab/${nombreAudio(p)}.mp3`;
  a.playbackRate = lento ? 0.7 : 1;
  a.defaultPlaybackRate = a.playbackRate;
  a.play().catch((e: unknown) => {
    // Ya suena otra, o el navegador pide un toque antes: no es un fallo del audio y la voz del móvil estorbaría.
    if (mio !== turno || (e instanceof DOMException && (e.name === 'AbortError' || e.name === 'NotAllowedError'))) return;
    vozDelMovil(p.dice, lento);
  });
}

export function callar(): void {
  turno++;
  reproductor?.pause();
  callarVoz();
}

function callarVoz(): void {
  try {
    speechSynthesis.cancel();
  } catch {
    // Sin voz del móvil: nada que parar.
  }
}

function vozDelMovil(texto: string, lento: boolean): void {
  try {
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = 'en-GB';
    u.rate = lento ? 0.6 : 0.9;
    speechSynthesis.speak(u);
  } catch {
    // Sin audio: la palabra se puede seguir leyendo al contestar.
  }
}

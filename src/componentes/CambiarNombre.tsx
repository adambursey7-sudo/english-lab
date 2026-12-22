import { useEffect, useState, type FormEvent } from 'react';
import { apodoLocal, cambiarApodo, pedirApodo, type MotivoNombre } from '../motor/apodo';
import type { Perfil } from '../motor/perfiles';

const AVISO: Record<MotivoNombre, string> = {
  corto: 'Too short: at least 3 letters or numbers.',
  largo: 'Too long: 16 characters at most.',
  raro: 'Only letters, numbers, spaces, dots, - and _.',
  real: 'That name belongs to someone else. Pick another one.',
  cogido: 'Someone already has that name. Pick another one.',
  vetado: 'Adam has switched this off for you. Ask him.',
  limite: 'Too many changes today. Try again tomorrow.',
  'sin-servidor': 'Adam’s computer is not answering right now. Try again later.',
};

/**
 * «Change my name»: el alumno elige el nombre que ven sus compañeros (clasificación) y con el que la app le saluda. Lo
 * guarda el servidor de Adam, que es quien dice si vale; Adam recibe un correo y ve siempre quién es quién.
 */
export function CambiarNombre({ perfil, onCerrar }: { perfil: Perfil; onCerrar: (cambiado: boolean) => void }) {
  const [actual, setActual] = useState(() => apodoLocal(perfil.id) ?? null);
  const [texto, setTexto] = useState(() => apodoLocal(perfil.id) ?? '');
  const [aviso, setAviso] = useState<MotivoNombre | null>(null);
  const [ocupado, setOcupado] = useState(false);

  // Lo que diga el servidor manda: puede que Adam se lo haya quitado desde la última vez.
  useEffect(() => {
    let vivo = true;
    void pedirApodo().then((r) => {
      if (!vivo || !r) return;
      setActual(r.nombre);
      setTexto((t) => (t === (apodoLocal(perfil.id) ?? '') || t === '' ? r.nombre ?? '' : t));
      if (r.vetado) setAviso('vetado');
    });
    return () => { vivo = false; };
  }, [perfil.id]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar(false);
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [onCerrar]);

  const mandar = async (nombre: string) => {
    if (ocupado) return;
    setOcupado(true);
    setAviso(null);
    const r = await cambiarApodo(nombre);
    setOcupado(false);
    if ('motivo' in r) return setAviso(r.motivo);
    onCerrar(true);
  };
  const guardar = (e: FormEvent) => {
    e.preventDefault();
    const limpio = texto.replace(/\s+/g, ' ').trim();
    if (limpio === '') return setAviso('corto');
    void mandar(limpio);
  };
  const vetado = aviso === 'vetado';

  return (
    <div className="confirmar-velo" role="dialog" aria-modal="true" aria-label="Change my name">
      <form className="confirmar cambiar-nombre" onSubmit={guardar}>
        <h2>Change my name</h2>
        <p>This is the name your classmates see in the rankings, and how the app says hello to you. Adam always knows who you are.</p>
        <label htmlFor="mi-nombre" className="silencio pequeno">{actual ? <>Now you are <b>{actual}</b>.</> : <>Now you are <b>{perfil.nombre}</b>, your real name.</>}</label>
        <input id="mi-nombre" className="campo" type="text" autoComplete="off" autoCapitalize="words" spellCheck={false} maxLength={16} placeholder="3 to 16 letters or numbers" value={texto} disabled={vetado} onChange={(e) => { setTexto(e.target.value); if (!vetado) setAviso(null); }} autoFocus />
        {aviso && <p className="aviso-pin mal" role="alert">{AVISO[aviso]}</p>}
        <button type="submit" className="btn" disabled={ocupado || vetado}>{ocupado ? 'Saving…' : 'Save'}</button>
        {actual && !vetado && <button type="button" className="btn sec" disabled={ocupado} onClick={() => void mandar('')}>Use my real name</button>}
        <button type="button" className="btn enlace" onClick={() => onCerrar(false)}>Cancel</button>
      </form>
    </div>
  );
}

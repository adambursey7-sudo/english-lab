import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { EXAMENES } from '../banco/tipos';
import { PERFILES, buscarPerfil, comprobarPin, credencialesActivas, elegirPerfil, etiquetaExamenes, examenesDe, olvidarPerfil, perfilActivo, perfilesDe, pinRecordado, recordados, salirPerfil } from './perfiles';

describe('perfiles con PIN', () => {
  it('la app no lleva nada del PIN: ni el número ni su huella', () => {
    // El repo y la app son públicos, y de la huella de cuatro cifras se saca el PIN en un momento.
    const fuente = readFileSync(new URL('./perfiles.ts', import.meta.url), 'utf8');
    expect(fuente).not.toMatch(/[0-9a-f]{32,}/);
    for (const p of PERFILES) expect(Object.keys(p), p.nombre).not.toContain('pin');
  });

  it('el PIN lo decide el servidor de Adam: se le pregunta con el alumno y el PIN en las cabeceras', async () => {
    const pedidos: { url: string; cabeceras: Record<string, string> }[] = [];
    const contesta = (estado: number) => (async (url: RequestInfo | URL, init?: RequestInit) => {
      pedidos.push({ url: String(url), cabeceras: init?.headers as Record<string, string> });
      return { status: estado } as Response;
    }) as typeof fetch;
    expect(await comprobarPin('eduardo', '1234', contesta(200))).toBe('bien');
    expect(pedidos[0].url).toMatch(/\/api\/entrar$/);
    expect(pedidos[0].cabeceras).toMatchObject({ 'X-Alumno': 'eduardo', 'X-Pin': '1234' });
    expect(await comprobarPin('eduardo', '1235', contesta(401))).toBe('mal');
    expect(await comprobarPin('eduardo', '1234', contesta(429))).toBe('espera');
  });

  it('si el servidor no contesta o falla, no se sabe: ni entra ni se le echa', async () => {
    expect(await comprobarPin('eduardo', '1234', (async () => { throw new TypeError('sin red'); }) as typeof fetch)).toBe('sin-servidor');
    for (const estado of [404, 500, 502]) expect(await comprobarPin('eduardo', '1234', (async () => ({ status: estado }) as Response) as typeof fetch)).toBe('sin-servidor');
  });
});

describe('qué examen ve cada uno', () => {
  it('cada alumno solo el suyo; Adam y el invitado, los dos', () => {
    for (const p of PERFILES) expect([...examenesDe(p)].sort()).toEqual([...EXAMENES].sort());
    // Los que prepara, los primeros.
    expect(examenesDe(PERFILES.find((p) => p.id === 'maria'))[0]).toBe('pau');
    expect(examenesDe(PERFILES.find((p) => p.id === 'alba')).slice(0, 2)).toEqual(['b1', 'b2']);
    expect(examenesDe(undefined)).toEqual([...EXAMENES]);
  });

  it('Alba sale en B1 y en B2 y en ningún otro examen', () => {
    expect(perfilesDe('b1').map((p) => p.id)).toEqual(['alba', 'maria-l', 'claudia']);
    // En B2, los tres de B1 y después los que solo preparan B2.
    expect(perfilesDe('b2').slice(0, 3)).toEqual(perfilesDe('b1'));
    expect(perfilesDe('b2').slice(3).map((p) => p.examenes ?? p.examen)).toEqual(['b2', 'b2', 'b2']);
    expect(perfilesDe('c1').map((p) => p.id)).not.toContain('alba');
    expect(perfilesDe('pau').map((p) => p.id)).not.toContain('alba');
    expect(etiquetaExamenes(PERFILES.find((p) => p.id === 'alba')!)).toBe('Cambridge B1 + B2');
    expect(etiquetaExamenes(PERFILES.find((p) => p.id === 'maria')!)).toBe('PAU · Inglés');
  });
});

describe('sesión', () => {
  it('guarda quién entró y con qué PIN; solo el nombre, o un PIN que no son cuatro cifras, no es una sesión', () => {
    const datos = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => void datos.set(k, v),
      removeItem: (k: string) => void datos.delete(k),
    });
    const perfil = PERFILES[0];
    try {
      elegirPerfil(perfil, '1234');
      expect(perfilActivo()).toBe(perfil);
      expect(credencialesActivas()).toEqual({ id: perfil.id, pin: '1234' });
      for (const mala of [perfil.id, `${perfil.id}:`, `${perfil.id}:12a4`, `${perfil.id}:12345`, 'nadie:1234']) {
        datos.set('english-lab.sesion', mala);
        expect(perfilActivo(), mala).toBeUndefined();
        expect(credencialesActivas(), mala).toBeUndefined();
      }
      datos.set('english-lab.perfil', 'viejo');
      perfilActivo();
      expect(datos.has('english-lab.perfil')).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('el móvil recuerda a quien ya entró', () => {
  const conAlmacen = (prueba: (datos: Map<string, string>) => void) => {
    const datos = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => void datos.set(k, v),
      removeItem: (k: string) => void datos.delete(k),
    });
    try {
      prueba(datos);
    } finally {
      vi.unstubAllGlobals();
    }
  };
  const [uno, otro] = PERFILES;

  it('al salir no se olvida: sigue en la lista y entra con el mismo PIN sin escribirlo', () => conAlmacen(() => {
    elegirPerfil(uno, '1234');
    salirPerfil();
    expect(perfilActivo()).toBeUndefined();
    expect(recordados()).toEqual([{ perfil: uno, pin: '1234' }]);
    expect(pinRecordado(uno.id)).toBe('1234');
    expect(pinRecordado(otro.id)).toBeUndefined();
  }));

  it('varios en el mismo móvil: cada uno con su PIN', () => conAlmacen(() => {
    elegirPerfil(uno, '1234');
    salirPerfil();
    elegirPerfil(otro, '5678');
    expect(recordados()).toEqual([{ perfil: uno, pin: '1234' }, { perfil: otro, pin: '5678' }]);
  }));

  it('quien ya estaba dentro antes de este cambio también queda recordado al salir', () => conAlmacen((datos) => {
    datos.set('english-lab.sesion', `${uno.id}:4321`);
    expect(recordados()).toEqual([{ perfil: uno, pin: '4321' }]);
    salirPerfil();
    expect(pinRecordado(uno.id)).toBe('4321');
  }));

  it('«Quitar» o un PIN que ya no vale: se olvida, y si era el que estaba dentro, sale', () => conAlmacen(() => {
    elegirPerfil(uno, '1234');
    salirPerfil();
    elegirPerfil(otro, '5678');
    olvidarPerfil(otro.id);
    expect(perfilActivo()).toBeUndefined();
    expect(recordados()).toEqual([{ perfil: uno, pin: '1234' }]);
    olvidarPerfil(uno.id);
    expect(recordados()).toEqual([]);
  }));

  it('una lista estropeada o escrita a mano no cuela a nadie', () => conAlmacen((datos) => {
    for (const mala of ['{', '[]', '"hola"', JSON.stringify({ nadie: '1234', [uno.id]: '12a4', [otro.id]: 1234 })]) {
      datos.set('english-lab.recordados', mala);
      expect(recordados(), mala).toEqual([]);
    }
  }));
});

describe('buscar usuario', () => {
  it('sin mayúsculas ni tildes, y también por el nombre que tenía antes', () => {
    expect(buscarPerfil('  maria  l ')?.id).toBe('maria-l');
    expect(buscarPerfil('gabi')?.id).toBe('gabriela');
    expect(buscarPerfil('Gabriela')?.id).toBe('gabriela');
    expect(buscarPerfil('')).toBeUndefined();
    expect(buscarPerfil('nadie')).toBeUndefined();
  });

  it('ningún nombre ni nombre de antes vale para dos alumnos', () => {
    const todos = PERFILES.flatMap((p) => [p.nombre, ...(p.otrosNombres ?? [])]);
    for (const n of todos) expect(PERFILES.filter((p) => buscarPerfil(n) === p), n).toHaveLength(1);
    expect(new Set(todos.map((n) => n.toLowerCase())).size).toBe(todos.length);
  });
});

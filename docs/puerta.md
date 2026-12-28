# La puerta: los 12 usuarios en cada módulo

**Cada módulo terminado se prueba con los 12 usuarios, uno por uno, en todo lo que hace.** La regla y los valores de cada celda están en el backend, `docs/qa/plan-de-pruebas.md` §4.11.

```bash
npm run puerta -- --modulo=identidad              # 2 runners
npm run puerta -- --modulo=identidad --runners=4  # el máximo
npm run puerta -- --modulo=identidad --usuarios=sistema --acciones=login,logout
npm run puerta -- --modulo=identidad --partes=llamadas   # o pantallas, o historias
```

Una sola puerta a la vez: la máquina es compartida. Lo que se deja afuera con `--usuarios`, `--acciones` o `--partes` sale "sin probar", así que esas corridas nunca dan verde: sirven para escribir escenarios.

## Qué hace

Una sola puerta a la vez en toda la máquina: al arrancar toma el candado `GET_LOCK('puerta-e2e')` de MySQL (no usa ninguna base) y lo tiene mientras corre. Si otra puerta lo tiene, espera avisando quién (módulo, carpeta, pid y hora). Si la corrida termina o se cae, la conexión se cierra y el candado se suelta solo.

1. Lee lo esperado del backend: `docs/qa/puertas/esperado/<modulo>.json`.
2. Le pide a Laravel sus rutas y corta el verde si una ruta del módulo no tiene fila, si una fila nombra una ruta que no existe, si no tiene escenario o si no nombra a los 12.
3. Reparte los usuarios entre los runners. Cada uno tiene su base (`avalautoparts_e2e_p<modulo><n>`) y su backend. Las bases salen de una copia tomada apenas termina el seed, nunca de una base que ya usó otra corrida: al guardarla se escribe su huella (`<copia>.huella.json`: commit del backend, hora y sha256 del volcado, que trae todas las tablas), y cada runner la verifica antes de cargarla y lo anota en su log. Si la copia no tiene huella o el sha256 no coincide, se borra y se siembra de nuevo (`migrate:fresh + E2eBaseSeeder` en `semilla.log`).
4. Por cada celda prepara datos propios, hace la acción con la sesión de ese usuario y comprueba el efecto por otro lado. Si después de una celda que no salió bien la sesión del usuario se cayó, entra de nuevo una vez; si no puede, o si algo de ese usuario corta (también el entrar en el navegador, que se reintenta una vez), lo que le faltaba queda "sin probar" con la causa y sigue el próximo usuario: uno roto no tira a los demás.
5. Con el mismo usuario entra en un navegador de verdad y mira cada acción con `pantalla: true`: a quien puede se le muestra y abre; a quien no, no le aparece, ni yendo por la dirección.
6. Al final corre las pruebas de `e2e-real/` marcadas con las historias del módulo, sobre otra base.
7. Guarda la grilla en `.e2e-real/informes/<modulo>_<fecha>_front-<commit>_backend-<commit>.md` (fuera de los repos), sin pisar nunca una anterior; una corrida recortada con `--usuarios`, `--acciones`, `--partes`, `PUERTA_REUSAR_BASE` o `PUERTA_ESPERADO_DIR` termina en `.parcial.md`. Solo una corrida completa escribe además el resumen en `docs/qa/puertas/<modulo>.md` del backend con que corrió (`E2E_BACKEND_DIR`): lo commitea quien coordina. Termina en error si algo no está en verde.

| Celda    | Verde solo si                                                                                                                                                                                |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `si`     | respondió 2xx y el cambio se vio leyendo por otro lado (o la lectura trajo el dato esperado)                                                                                                 |
| `no`     | respondió 401 o 403 y nada cambió. Un 401 con la sesión abierta es una sesión caída: falla                                                                                                   |
| `regla`  | respondió 422 con el `errors.regla` que nombra la fila y nada cambió                                                                                                                         |
| `vacio`  | respondió 200 y no trajo nada                                                                                                                                                                |
| `propio` | con lo de otra persona sembrado antes: no lo devolvió, quedó igual en la base y el código está en `respuestas`                                                                               |
| `oculto` | respondió 404, con el mismo código y el mismo cuerpo que a un id que no existe (pedido en la misma celda; el id de cada lado se iguala antes de comparar), y lo ajeno quedó igual en la base |

Un 404 donde se espera `no` es falla. Tampoco son verdes "sin probar" ni "sin definir".

En las pantallas hay un valor más, **"sin pantalla"**: el usuario puede hacer la llamada pero ninguna pantalla suya la usa. Se declara en la pantalla con `sinPantalla: { usuario: 'razón' }`, y se acepta solo si la llamada directa del mismo usuario y la misma acción quedó en `hizo`; si no, es falla. El informe las cuenta aparte, con la razón.

## Sumar un módulo

1. **Lo esperado** lo escribe alguien que no miró el código: `docs/qa/puertas/esperado/<modulo>.json`. Si el sistema lo contradice, se informa; no se cambia para que pase.
2. **Los escenarios**: `e2e-real/puertas/<modulo>.ts` exporta `escenarios`, con una entrada por `id` de lo esperado.

```ts
import { z } from 'zod'
import { datos } from '../../scripts/puerta/cliente.ts'
import type { Escenarios } from '../../scripts/puerta/escenario.ts'

const caso = z.object({ comentario: z.string().nullable() })

export const escenarios: Escenarios = {
  'caso-comentar': async ({ yo, mundo, unico }) => {
    const uuid = await casoNuevo(mundo) // datos propios de esta celda
    const administracion = await mundo.como('administracion')
    return {
      hacer: async () => [await yo.put(`/casos/${uuid}`, { comentario: unico })],
      quedoHecho: async () =>
        datos(await administracion.get(`/casos/${uuid}`), caso).comentario === unico,
    }
  },
}
```

- `yo` es el usuario en prueba; `mundo.como('sistema')` es la sesión de otro, para preparar y comprobar.
- **Lo que cambia algo** lleva `quedoHecho`: se mira antes (tiene que dar que no) y después. **Lo que solo mira** lleva `trajo`, que busca en la respuesta un dato que el escenario ya conoce.
- El escenario **no sabe qué se espera**: hace siempre lo mismo, con datos válidos y sobre algo que existe. Si el dato fuera inválido, un 422 taparía el permiso.
- `unico` cambia en cada celda: usalo en los nombres para que dos celdas no se crucen. Si hay que tocar algo compartido, `limpiar` lo repone.
- Si falta una condición (una sucursal de menos, otro administrador), se arma y se repone; no se saltea.
- Lo que de verdad hoy no se puede hacer va como `{ sinProbar: 'motivo' }`, o `siNoSePuede: 'motivo'` si los rechazos sí se pueden probar.
- Las llamadas de `hacer` tienen que pasar por todas las rutas de la fila.

Para armar datos ya están `scripts/puerta/personas.ts` (personas nuevas con su contraseña) y `e2e-real/puertas/identidad/datos.ts` (roles, permisos, horarios, sucursales).

3. **Las pantallas**: `e2e-real/puertas/<modulo>.pantallas.ts` exporta `pantallas`, con una entrada por acción con `pantalla: true`: en qué dirección está, qué control se usa y qué abre. Si el front todavía no la tiene, `{ sinProbar: 'motivo' }`.

```ts
export const pantallas: Pantallas = {
  'caso-crear': {
    camino: 'casos',
    entrada: 'Casos', // la del menú: a quien no puede no le tiene que aparecer
    pantallaEntera: true, // a quien no puede, la dirección le dice que no tiene permiso
    control: (page) => page.getByRole('button', { name: 'Dar de alta un caso' }),
    abre: (page) => page.getByRole('dialog', { name: 'Dar de alta un caso' }),
  },
}
```

4. **Las historias**: en el test de `e2e-real/` que la recorre, `{ tag: '@H-ADM-02' }`. Una historia la cierra el primer módulo que nombra en «Módulos que toca» y no solo lee, salvo que quien coordina haya declarado otro en `scripts/puerta/historiasDeclaradas.ts` (el dueño de la pantalla de destino; adónde abre cada persona lo decide identidad): el informe dice por qué. Sin test marcado sale "sin probar"; la que todavía no se puede recorrer está declarada ahí mismo con su causa, que es la que sale en la grilla.

Los enlaces de los correos de recuperación: el broker de Laravel no manda otro si ya creó uno hace menos de un minuto, y responde igual. El motor usa solo un enlace que llegó después de pedirlo; si no llega, espera ese minuto y lo pide de nuevo, y si tampoco llega la celda queda "sin probar" con esa causa. Nunca usa uno viejo.

El administrador de área no es uno de los 12: se prueba solo en las filas que lo nombran.

## Variables

Además de las de [e2e-real.md](e2e-real.md):

| Variable              | Para qué                                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------------------- |
| `PUERTA_ESPERADO_DIR` | Leer lo esperado de otra carpeta                                                                          |
| `PUERTA_INFORME_DIR`  | Dónde escribir el informe (por defecto, `.e2e-real/informes`)                                             |
| `PUERTA_REUSAR_BASE`  | No volver a sembrar la base, mientras se escriben escenarios. Va con `E2E_PASSWORD` fija y nunca da verde |

Los límites de intentos de entrada se levantan solo para los runners: frenarían a la puerta. El de pedidos por minuto de la API se levanta también para las historias, que corren muchas seguidas con el mismo usuario. Todo eso pasa solo en los backends que levanta la puerta, nunca en el `.env` de staging ni de producción. Que los límites funcionen lo prueban los tests del backend.

# Taquigrafía Gregg en español

Una página para aprender taquigrafía Gregg en español (adaptación latinoamericana). Escribís una palabra o una frase y la página la traza sonido por sonido, con un lápiz que avanza sobre el renglón.

## Qué tiene

Cada sección tiene su propia dirección, así se puede compartir un enlace directo y el botón Atrás del navegador funciona. El papel muestra también el renglón de arriba y el de abajo, para ver dónde cae cada trazo.

- **Alfabeto, siempre a mano:** en la computadora ocupa una columna pegada al borde izquierdo, sin correr el contenido central, y se puede colapsar. En el teléfono es un panel que se abre desde abajo. Incluye los signos de puntuación propios de Gregg. La página recuerda si lo dejaste abierto o cerrado.
- **Escribir** (`#escribir`): escribís cualquier palabra o frase, con puntuación, y se dibuja animada, con los sonidos de cada palabra. Al pasar el mouse por un trazo (o por un signo de puntuación), un cartelito dice qué signo es y qué regla le da esa forma; tocando una palabra se vuelve a trazar. Debajo aparece la lista de reglas que se usaron en ese texto, con las palabras donde se aplicó cada una; cada regla lleva su número y enlaza a su explicación en la sección Reglas. Hay dos opciones: animar desde cero o sobre el modelo (el trazo completo en gris), y escribir o no la o final sin acento.
- **Practicar** (`#practicar`), con tres ejercicios:
  - **Reconocer:** se dibuja un signo y elegís qué letra es.
  - **Leer:** se traza una palabra y tenés que escribirla. Si tu respuesta se escribe igual en Gregg (por ejemplo, con *s* en vez de *z*), también vale.
  - **Trazar:** escribís con el mouse o el dedo encima del modelo y después lo comparás con la animación, desde cero o sobre el modelo.
- **Reglas** (`#reglas`): las reglas que aplica la página, con ejemplos dibujados, y la lista de lo que todavía no hace.

## Probarla en tu computadora

No hace falta instalar nada: abrí `index.html` con el navegador. La única dependencia externa son las tipografías de Google Fonts; sin conexión, la página funciona igual pero con la letra del sistema.

## Publicarla en GitHub Pages

1. Creá un repositorio en GitHub y subí estos archivos a la rama `main`.
2. En el repositorio, entrá a **Settings → Pages**.
3. En **Build and deployment**, elegí **Deploy from a branch**, la rama `main` y la carpeta `/ (root)`. Guardá.
4. En uno o dos minutos la página queda publicada en `https://<tu-usuario>.github.io/<nombre-del-repo>/`.

El archivo `.nojekyll` le indica a GitHub Pages que publique los archivos como están, sin procesarlos con Jekyll.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `index.html` | La estructura de la página y las pestañas. |
| `estilos.css` | El aspecto: papel verde con renglones, tinta azul, margen rojo. Tiene modo claro y oscuro. |
| `app.js` | Todo el comportamiento: pasar palabras a sonidos, armar el trazo, animarlo y los ejercicios. |
| `REGLAS.md` | Las reglas del manual, con su párrafo y si la página ya las cumple. |

## Cómo funciona `app.js`

El archivo tiene dos partes: el **motor**, que convierte palabras en trazos y no toca la página, y la **interfaz**. Cada regla del motor está marcada con su párrafo del manual entre corchetes, como `[23]`.

- **`SIG`, `HOOK` y `VOW`** definen cada signo. Las consonantes (`SIG`) y los ganchos de *o* y *u* (`HOOK`) son trazos SVG relativos; las vocales circulares (`VOW`) se definen por su radio. Las variantes tienen su propia entrada: `s2` (la otra s), `y2` (la otra y/ll), `os` y `us` (ganchos acostados), `ai` y `ei` (círculos modificados).
- **`phon(palabra)`** pasa la palabra a sonidos: *queso* → k‑e‑s‑o, *llave* → y‑a‑v‑e. Además agrupa las vocales combinadas y aplica las supresiones: o final, l de *al-* y r del círculo invertido.
- **`resolve(sonidos)`** elige la forma de cada signo según sus vecinos: qué s, qué y/ll y si el gancho va acostado.
- **`circleTurn()`** decide hacia qué lado se traza cada círculo, y **`build()`** une todo en un solo trazo.
- **`layout()`** acomoda las palabras sobre el papel rayado, con su puntuación, y **`play()`** anima el trazo con el lápiz.

Para agregar o corregir un signo, se edita su entrada en `SIG`: `d` es el trazo SVG relativo, `e` es dónde termina, `dir` es la dirección con la que sale y `turn` indica hacia qué lado se curva.

## Fuentes y fidelidad

Las reglas siguen el manual *Taquigrafía Gregg* en español de 1923 (adaptación de Harriet M. Johnson y Louis A. Leslie), comparado con la adaptación chilena de Mardones y Guerrero (1952). Los dos están en [Internet Archive](https://archive.org/details/taq-gregg-esp-1923).

Los dibujos son aproximados. Todavía faltan, entre otras cosas, los gramálogos, las frases, los prefijos y sufijos, y las uniones suavizadas. El detalle de lo implementado y lo pendiente, con el párrafo del manual de cada regla, está en [REGLAS.md](REGLAS.md).

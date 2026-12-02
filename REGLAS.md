# Reglas de Gregg en español: qué dice el manual y qué hace la página

Este archivo junta las reglas que la página sigue, con el párrafo del manual de donde salen y su estado en el código. Sirve para seguir mejorando la fidelidad de a una regla por vez.

## Fuentes

- **Manual principal:** *Taquigrafía Gregg*, John Robert Gregg. Adaptación al español de Harriet M. Johnson y Louis A. Leslie. Gregg Publishing Company, 1921 y 1923. [Internet Archive](https://archive.org/details/taq-gregg-esp-1923). Los números entre corchetes, como [23], son párrafos de este libro.
- **Para comparar:** *Taquigrafía, una adaptación al español del sistema Gregg*, Samuel Mardones y Roberto Guerrero, 3.ª edición, Santiago de Chile, 1952. [Internet Archive](https://archive.org/details/taq-gregg-1952-mardones-guerrero).
- **Para buscar palabras:** *Diccionario de la Taquigrafía Gregg*, 1926. [Internet Archive](https://archive.org/details/diccionario1926).

Cada página del manual de 1923 se puede ver como imagen en `https://archive.org/download/taq-gregg-esp-1923/page/n{N}_w900.jpg`. N es el número de página del libro más 12; por ejemplo, la página 22 es `n34`. El escaneo original mide 726 px de ancho; no hay versión de mayor resolución.

Los dos manuales coinciden en todas las reglas que se pudieron comparar. Las ediciones posteriores (Aniversario, Simplificada, Centenaria) pueden diferir en detalles; no se consultaron.

## Implementadas

Cada regla está marcada en `app.js` con su párrafo entre corchetes.

| Regla | Párrafo |
|---|---|
| Se escribe según el sonido: *queso* → keso, *haga* → aga. | [1] |
| Pares de consonantes que se distinguen solo por el largo. | [2] |
| k, g, r, l, n, m, t, d de izquierda a derecha; t y d suben. p, b, f, v, ch, j bajan. | [2, 12] |
| Si la primera consonante baja, su base descansa sobre el renglón (también si la precede una s). | [15, nota del 23] |
| rr y ñ: rayita vertical debajo de r y n. | [2] |
| s, z y c suave comparten signo. | [30] |
| La i lleva un punto debajo del círculo. | [2, nota] |
| o: parte de abajo de la elipse. u: parte de arriba. | [16, 19] |
| La o se acuesta antes de n, m, r, l, salvo después de un signo que baja. | [17] |
| La u se acuesta después de n o m, y después de k o g seguidas de r o l. | [20] |
| u antes de vocal en medio de palabra: rayita debajo de la vocal que sigue. | [21] |
| Las dos s: junto a una curva, la que gira igual; con t, d, n, m, la que forma ángulo agudo; con ch o j, horaria. | [22–25] |
| Palabras de solo s, ll o y con círculos: sentido horario. | [26] |
| y y ll: horaria, salvo junto a o, r o l. | [27] |
| "so" al principio: la s como una coma. | [28] |
| "us" sin ángulo al principio, después de un signo que baja, o después de k o g. | [29] |
| Círculo dentro de la curva; fuera del ángulo entre signos que forman ángulo. | [3, 14] |
| Al principio o al final de una recta, o entre dos rectas en la misma dirección: sentido horario. | [4] |
| Entre dos curvas que no forman ángulo: dentro de la segunda. | [5] |
| La o final sin acento no se escribe (se puede desactivar). Solo en palabras de más de una sílaba. | [6] |
| *al* seguido de consonante al principio de palabra: se suprime la l. | [18] |
| Vocales combinadas en orden natural (au, ao, eo, eu, oa, oe, oi). | [35] |
| ie: círculo chico con rayita vertical. ea: círculo doble. ia: punto dentro del círculo grande. | [36] |
| ai, ae: círculo grande modificado; iai, además, punto debajo. | [38] |
| ei: círculo chico modificado; iei, además, punto debajo. | [39] |
| a, e, i seguidas de r: el círculo al revés reemplaza a la r. Casos (a) antes o después de rectas, o entre rectas en la misma dirección; y (c) entre un signo que baja y t, d, n, m. | [44] |
| Puntuación: punto `\`, interrogación `x`; si van juntos, solo la interrogación. Mayúsculas: dos rayitas oblicuas debajo. Paréntesis cruzados por una rayita. Los demás signos, como en la escritura común. | [11] |

### Cómo se interpretaron algunas reglas

- **"Forma un ángulo agudo" [24]:** la página calcula cuál de las dos s forma el ángulo más cerrado con la t, d, n o m vecina, y usa esa.
- **"Fuera del ángulo" [3, 14]:** se considera que dos signos forman ángulo si sus direcciones en la unión difieren en más de 30°. El círculo va del lado contrario al giro.
- **Inclinación de la t y la d:** la tabla de signos mayores y menores de la página 9 del manual muestra la t y la d subiendo acostadas, a unos 35° del renglón, y la ch y la j bajando casi paradas, a unos 70°. La d mide más o menos lo mismo que la m. Con esa diferencia, t + ch o d + j forman un ángulo claro (*techo*, *tacha*) en vez de volver por el mismo camino.
- **Tamaño de la s y de los círculos:** se midieron contra la m y la n en los ejemplos de la página 22 del manual (*mes, cena, sima, masa*). La s mide unas 14 unidades (la m, 38) y el círculo grande, unas 10 de diámetro. Con esas proporciones, una s seguida de a forma el "6" del manual (*risa, masa, camisa*) y la a ya no tapa la s.
- **Formas de los ganchos acostados y del círculo modificado:** se copiaron de los ejemplos de las páginas 14, 18 y 29 del manual. Son aproximadas.
- **Que los signos no se pisen:** el manual no tiene una regla escrita, pero sus ejemplos nunca se superponen, y pide que la s siga "el movimiento" del trazo [23]. Si dos signos quedan encima (o un círculo queda cruzado por el signo de al lado, o el punto de la i cae sobre otro trazo), la página gira un poco las curvitas (s, x, y/ll) y los ganchos, inclina levemente una consonante (las curvas hasta 35°, las rectas solo 12° para que una n no parezca una t), cambia dónde se apoya un círculo sin cambiar de qué lado va, o corre el punto de la i hacia un costado. Si una fila baja demasiado, la siguiente pasa a otro renglón. Medido sobre 7.229 palabras de los dos manuales, las palabras donde dos trazos se tocan bajaron de 1 de cada 4 a 1,6 %. Lo que queda son sobre todo la terminación -ción / -sión y una vocal pegada a un gancho (aún, superiores).
- **El punto de la i:** el manual lo pide solo cuando la i se puede confundir con la e o en palabras aisladas. La página lo pone siempre, porque es para aprender.

## Pendientes

### Círculo al revés, casos que faltan [44–46]

- **[44 b]** Entre un signo horizontal y uno que baja. No se implementó: según la geometría, el círculo "natural" ahí ya iría en sentido antihorario, y el manual dice que el invertido también es antihorario. Hay que mirar los ejemplos antes de decidir.
- **[45]** En *sar, ser, cer* antes de rectas, la r se omite y la s se escribe al revés.
- **[46]** Un círculo invertido en forma de lazada al final de una recta agrega una s (plural).
- **[47]** Otros casos en que se omite la r.

### Supresiones y terminaciones [6, 7]

- **[6]** La a final de los adjetivos. Hace falta saber qué palabras son adjetivos.
- **[7]** En los verbos, *-ido, -ida, -ado, -ada* se escriben con una d separada y un poco más baja.

### Uniones y combinaciones [13, 32, 40–42]

- **[13]** fr y fl se escriben sin ángulo.
- **[32]** ng (*mango*): n un poco inclinada hacia abajo. nc (*banco*): igual, un poco más larga.
- **[40]** Dos rectas que forman un ángulo obtuso se suavizan en una curva (ten, den, tem, dem, nt, nd).
- **[41]** d con f o v, y j con *ent* o *end*, se trazan de un solo rasgo.
- **[42]** man, men, min, mon, mun: una recta del largo de m y n juntas. sas, ses, sis, sos, sus: las dos s juntas. dad, tad: d y t juntas.

### Gramálogos, frases, prefijos y sufijos [9, 10, 33, 34]

Cada lección del manual trae su lista de **gramálogos** (signos de palabra) y de **frases**. Por ejemplo, la lección I incluye *que, con, en, no, a, esta, querer, cuanto, hora, ir, carta, el, leer, letra*, y frases como *a la, en la, en el, con la, de la, la hora, el que*. Las formas hay que copiarlas de las imágenes de cada lección, porque el texto escaneado está incompleto.

- **[33]** con, com: signo de k. En *en, in, em, im, es* seguidos de consonante se omite la vocal. ex se escribe como es.
- **[34]** -ción, -sión: rayita hacia abajo. -ista: es. -mente, -miento, -mental: m (salvo en verbos).

### Puntuación [11]

Falta el punto y aparte (`>`), el guion (dos rayitas oblicuas) y la raya (`=`).

### Proporciones

Los signos largos miden más o menos el doble que los cortos (página 9 del manual). La distancia entre renglones de la página (64 unidades, unas 1,7 veces el signo más largo) es una elección visual: el manual no la fija.

# Cambios

## v2.12

- **Eliges la última sílaba** cuando la jugada final sella varias a la vez (Edicto, Calar, Liebre, una misma Vigilia…). Sale en la pantalla de recompensa, para los tres héroes. Las cartas ofrecidas no cambian.
- **Viruta de Plata:** al jugarla, primero quita todo el Escudo de la sílaba y luego graba 3. Al ofrendarla sigue robando 1 carta.
- **Registro:** la Fogata escribe la Compostura que recuperas de verdad, no siempre +12. La recompensa indica qué sílabas se sellaron a la vez.
- `node scripts/test-cierres.mjs` comprueba los tres cambios.
- Simulación (bot buscador, 1500 expediciones con Viruta, ±2,5 puntos), v2.11 → v2.12: 52 % → 54 %.

## v2.11

- **La Tejedora y el Rastreanombres también se llevan carta y Nombre en los combates normales.** El Nombre es menor, como ya pasaba con el Tallanombres.
- **Pactos menores:** Espina graba 1. Eco pide 2 cartas o menos. Bruma roba 1 más solo los dos primeros turnos, sin Despiste. Brillo da 3 de Calma. Hurto da 1 de Esencia. Canto graba +1, sin castigo.
- **Reclutas menores:** la mitad de efecto (mínimo 1) y Ofrenda 1 en vez de 2.
- El Ciervo y «Otra voz» siguen dando la versión completa. Las expediciones empezadas conservan lo que ya tenían.
- `node scripts/test-menores.mjs` comprueba los números.
- Simulación (bot buscador, guardando el Nombre, ±3-4 puntos), siempre carta / siempre Nombre en v2.10 → v2.11: Tejedora 54 % / 64 % → 69 %; Rastreanombres 40 % / 50 % → 62 %.

## v2.10

- **Viruta de Plata** ya no se Agota al ofrendarla.
- **Afilar con Rocío** ya no se Agota al jugarla.
- Desaparecen sus versiones «+»: lo que daban ahora viene de serie.
- **Fogata del Tallanombres:** descansar, o repasar una talla menor para que grabe +3. Ya no mejora cartas.
- La Tejedora y el Rastreanombres conservan sus mejoras de Fogata, porque sus Nombres no mejoran cartas.
- Simulación (bot buscador, 1000 expediciones por caso, ±3 puntos), v2.9 → v2.10: con Viruta 40 % → 50 %; con Última Palabra 71 % → 74 %; guardando el Nombre 54 % → 54 %.

## v2.9

- **El Tallanombres se lleva carta y talla también en los combates normales.** Con «una u otra» casi nunca se tallaba.
- **Talla menor** (Zorro y Urraca): graba +1 y repite el Don al sellar. **Talla mayor** (Ciervo): sigue en +3.
- Una talla por carta, pero la mayor puede sustituir a una menor.
- «Otra voz» (Tu propio Nombre) sigue dando talla de +3, porque se paga con una sílaba.
- El registro indica la fuerza de cada talla: `talla Eco (+1)`.
- Sin cambios: la Tejedora y el Rastreanombres siguen eligiendo carta **o** Nombre hasta tener su versión menor. El jefe del Tallanombres sigue al 65 %.
- Simulación (bot buscador, 1000 expediciones por caso, ±3 puntos), eligiendo siempre carta en v2.8.2 → v2.9: guardando el Nombre 39 % → 55 %; con Última Palabra 60 % → 71 %; con Viruta de Plata 29 % → 39 %.

## v2.8.2

- **Registro de la expedición:** al ganar o morir puedes copiar la run entera: resumen, todos los combates turno a turno, las cartas ofrecidas y lo que elegiste en cada nodo. También se puede copiar a mitad, antes de abandonar.
- Decidido: la insignia sigue siendo manual, porque a veces interesa no usarla en el primer trazo.

## v2.8.1

- **Arreglado:** los trazos tallados no sumaban su +3 (el Don tallado sí funcionaba). `node scripts/test-tallas.mjs` lo comprueba en todas las combinaciones.
- El jefe de la expedición con el Tallanombres sube del 55 % al 65 % de su Voluntad. Con el +3 activo, el bot completa el 44 % de las expediciones (300 partidas). Con el fallo y el jefe al 55 % completaba el 24 %.
- Con el +3, elegir carta o Nombre rinde parecido: 44 % y 49 %.
- Texto más claro de la talla durante el combate.

## v2.8

### Expedición de prueba (pestaña nueva)
- Recorrido: Zorro → Urraca → Tu propio Nombre → Ciervo → Fogata → Jefe. Empiezas con el mazo inicial y arrastras la Compostura. Se guarda sola entre nodos.
- **La última sílaba que sellas decide qué te llevas.** Cada sílaba lo muestra durante el combate.
  - Tallanombres: talla un trazo. Graba +3 y, si sella, repite el Don de esa sílaba. Una talla por carta.
  - Tejedora: firma un pacto permanente, fuera del mazo y de las ranuras.
  - Rastreanombres: recluta a la criatura como Familiar (coste 1). La criatura decide cuándo actúa y la sílaba, qué hace.
- Combates normales: carta **o** Nombre. Élite: carta **y** Nombre.
- De las 3 cartas, una sigue al arquetipo que más llevas (si llevas alguno) y el resto son al azar.
- **Tu propio Nombre:** entregas una de tus 4 sílabas (Aliento, Sombra, Paso, Memoria) a cambio de un regalo, o lo guardas y recuperas 6 de Compostura.
- **Enemigo nuevo:** la Urraca Ladrona (34 de Voluntad).

### Provisional
- El jefe de la expedición tiene el 55 % de su Voluntad con el Tallanombres, el 85 % con el Rastreanombres y el 100 % con la Tejedora. El del banco de pruebas no cambia.

### Lo que dicen las simulaciones
- Se llega al jefe con 29-37 de Compostura y 12-14 cartas.
- Con el jefe completo, el bot gana el 1 % con el Tallanombres, el 58 % con la Tejedora y el 25 % con el Rastreanombres: los mazos iniciales están desequilibrados entre sí.
- `node scripts/simulate-run.mjs` simula expediciones enteras.

## v2.7

### Nuevo héroe: el Rastreanombres
- Antes «Explorador del Claro». Reglas y cartas completas en `docs/RASTREANOMBRES.md`.
- **Ranura de Familiar** (1), aparte de Equipo y Pactos. Bajar otro manda el anterior al descarte. Desgarro del Trono también lo devuelve al descarte.
- **Voluntad Etérea:** ignora el Escudo de Glamour. Si sale de un efecto automático (Búho, Familiar, ofrendas, Ceniza), **no cuenta como toque** contra el Olvido.
- **Pila de Agotadas:** solo cuentan tus cartas, no los Despistes.

### Simulador
- **Bot buscador** nuevo, el mismo para los tres héroes. Juega mejor que el clásico a casi todos los mazos y sirve para compararlos.
- Opción `--hp=30` para empezar el combate con menos Compostura.
- La simulación ya no congela la pantalla.

### Interfaz
- En móvil, las tres pestañas caben en la pantalla.

### Resultado contra el Señor de la Estación (bot buscador, 250 partidas por mazo)
- Tallanombres: Trazo Único 41 %, Ráfaga 42 %, Good Cards 35 %
- Tejedora: Arquitecta 48 %, Espejo 65 %, Híbrido 61 %
- Rastreanombres: Vínculo 59 %, Recuerdos 56 %, Good Cards 68 %

## v2.6

El Espadachín del Umbral pasa a ser el **Tallanombres**. Solo cambian textos: ningún efecto, coste ni número es distinto.

### Nombres
- Espada de Hierro Frío → Buril de Hierro Frío
- Hoja Única → Trazo Único · Aluvión de Acero → Ráfaga de Trazos
- Estocada de Hierro → Muesca de Hierro · Paso Firme → Pulso Firme
- Corte Fluido → Trazo Fluido · Tajo de Umbral → Surco del Umbral
- Vaina de Espino → Mango de Espino · Sentencia del Umbral → Última Palabra
- Pacto del Filo Único → Pacto del Trazo Único · Finta Veloz → Apunte Veloz
- Reflejo de Hoja → Viruta de Plata · Danza de Cuchillas → Danza de Buriles
- Guantelete de Viento → Guante de Viento · Paso Entre Sombras → Boceto entre Sombras

### Palabras de reglas (todos los héroes)
- «Inflige X de Voluntad» → «Graba X de Voluntad»
- «Ataque» del jugador → «trazo». El enemigo sigue atacando.
- «Perforar» → «Calar»
- «Golpear» una sílaba → «tocarla» (Olvido)

Los identificadores internos del código (`espadachin`, `estocada`, `perforar`...) no cambian.

## v2.5

### Reglas
- **Agrietada desaparece.** Las sílabas a medias ya no suman daño al enemigo.
- **Olvido (nueva regla global):** una sílaba abierta y empezada que no golpees en todo el turno pierde 4 de Voluntad (mínimo 0). Se aplica después del turno enemigo. Cuenta como golpe cualquier efecto tuyo que la alcance, aunque lo absorba el Escudo de Glamour, incluidos los contraataques durante el turno enemigo.
- **Anudar:** hasta el final del turno enemigo, la sílaba no sufre Olvido ni recibe Escudo de Glamour.
- **Espada de Hierro Frío (Insignia del Espadachín):** Activar (0): +1 de Voluntad a tu próximo ataque este turno. Si ese ataque sella una sílaba, robas 1 carta y el enemigo hace 3 menos de daño este turno.
- **Danza de Cuchillas** se queda sin tope, a propósito: los turnos locos son parte de la diversión.

### Interfaz
- Las sílabas que van a perder Voluntad muestran 🍂 y cuánto perderán.

### Arreglos
- Los saltos de línea rotos del zip v2.4 impedían arrancar la web y el simulador.

## Pendiente
- Cláusula de Silencio no se Agota si la sílaba se sella durante el turno enemigo.
- Los Dones de Esencia, Calma y próximo ataque se pierden si la sílaba se sella durante el turno enemigo.
- Equilibrar los mazos iniciales para que el jefe sea el mismo con los tres héroes.
- Más encuentros: la Audiencia y los Viejos conocidos.
- Good Cards del Rastreanombres gana más que sus mazos temáticos (68 %). Debería ser al revés.
- El Tallanombres queda por debajo de los otros dos con el bot buscador.

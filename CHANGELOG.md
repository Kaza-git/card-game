# Cambios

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
- Decidir con cuánta Compostura se llega al jefe y ajustar su dificultad con ese dato.
- Decidir si las recompensas favorecen el arquetipo que el jugador va montando.
- Revisar al Ciervo con el mazo inicial del Tallanombres.

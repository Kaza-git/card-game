# El Bosque de los Umbrales — Sandbox v2.11 & Simulador Monte Carlo

Prototipo web modular (ES Modules nativos, cero dependencias) y simulador Monte Carlo para **El Bosque de los Umbrales**, sincronizado con el **Documento de Diseño v2.8**:

- **3 héroes jugables y simulables:** **El Tallanombres**, **La Tejedora de Pactos** (con **Vigilia (X) de umbral compartido** y **Anudar**) y **El Rastreanombres** (Familiar, **Voluntad Etérea** y pila de Agotadas; ver `docs/RASTREANOMBRES.md`).
- **Expedición de prueba:** una run corta donde la última sílaba que sellas decide tu recompensa (ver `CHANGELOG.md`). Todos los combates dan carta y Nombre; en los normales, el Nombre es menor. Se puede copiar el registro entero.
- **Insignias de Clase preequipadas** en ranura propia desde el Turno 1 (*Buril de Hierro Frío*, *Cáliz de Rocío* y *Búho de Musgo*), inmunes a *Desgarro del Trono*.
- **Reglas globales v2.8:**
  - **Olvido:** toda sílaba abierta y empezada que no toques en todo el turno pierde **4 de Voluntad** (Anudar lo evita).
  - **Buril de Hierro Frío:** si su trazo sella, robas 1 carta y el enemigo hace **3 menos de daño** ese turno.
  - **Dones al Sellar:** recompensas tácticas al sellar (también se cobran si anulas la ruptura con *Ley de Silencio* o *Cláusula de Silencio*).
  - **Escudo de Glamour reactivo:** apunta siempre a la sílaba abierta con más Voluntad acumulada (desempata mayor máximo; ignora sílabas Anudadas).
  - **Reloj de Estación (Jefe Final):** *El Señor de la Estación* (92 Vol) gana **+2 de daño permanente** al completar cada ciclo de 3 turnos (T4: +2, T7: +4, T10: +6).
- **Simulador Monte Carlo v2.8** en navegador y en Node.js (`scripts/simulate.mjs`) con inspector de partidas turno a turno.
- **Dos bots:** el *clásico* (reglas a mano, rápido, solo Tallanombres y Tejedora) y el *buscador* (prueba turnos al azar, sirve para todos). Para comparar héroes usa `--bot=busqueda`.

## Estructura del proyecto

```text
bosque-de-los-umbrales-v2.8/
├── CHANGELOG.md             # Cambios por versión y pendientes
├── docs/RASTREANOMBRES.md   # Reglas y cartas del Rastreanombres
├── index.html               # App-Shell móvil/escritorio (HUD fijo)
├── styles.css               # Tema Fey luminoso + layout responsive
├── scripts/
│   ├── simulate.mjs         # Ejecutor Monte Carlo desde terminal (Node.js)
│   ├── simulate-run.mjs     # Simula expediciones completas
│   └── test-tallas.mjs      # Comprueba que cada talla graba +1 (menor) o +3 (mayor)
└── src/
    ├── data/
    │   ├── heroes.js        # Héroes e Insignias de Clase preequipadas
    │   ├── cards.js         # Catálogo v2.8: 3 héroes + Estados
    │   ├── enemies.js       # Zorro v2, Urraca, Ciervo de Ámbar y Señor de la Estación (92 Vol)
    │   ├── names.js         # Nombres: tallas, pactos firmados, reclutas y tu propio Nombre
    │   └── presets.js       # 12 mazos predefinidos (3 Iniciales + 9 Finales)
    ├── engine/
    │   ├── utils.js         # Barajado y helpers puros
    │   ├── combat.js        # Motor de combate v2.8 100% desacoplado del DOM
    │   ├── bot.js           # Bot clásico (Tallanombres + Tejedora) + Monte Carlo
    │   ├── run.js           # Lógica de la expedición (sin DOM)
    │   └── searchBot.js     # Bot buscador para cualquier héroe
    └── ui/
        ├── app.js           # Controlador principal y delegación de eventos
        ├── renderCombat.js  # Mesa, Insignia, HUD fijo, Vigilia, sílabas y mano
        ├── renderRun.js     # Pantallas de la expedición
        ├── renderDeck.js    # Constructor de mazos por héroe
        └── renderSim.js     # Vista del Simulador, tablas comparativas e Inspector
```

## Subir a GitHub y publicar en GitHub Pages

1. Descomprime el contenido en la raíz de tu repositorio `card-game` (`index.html`, `styles.css`, `src/`, `scripts/`, `README.md`) y sube los cambios:
   ```bash
   git add .
   git commit -m "v2.8: Expedicion y recompensa por ultima silaba"
   git push
   ```
2. En GitHub ve a **Settings → Pages → Build and deployment**: elige `Deploy from a branch`, rama `main` y carpeta `/ (root)`.
3. En ~1 minuto podrás jugar desde el móvil en `https://Kaza-git.github.io/card-game/`.

## Uso en local y simulador CLI

```bash
# Servidor local para jugar en navegador (ES Modules requieren HTTP)
python -m http.server 8000

# Simulador Monte Carlo en terminal (Node.js 18+)
node scripts/simulate.mjs --hero=all --runs=1000
node scripts/simulate.mjs --hero=all --runs=1000 --fogata
node scripts/simulate.mjs --hero=tejedora --enemy=ciervo --runs=1000
```

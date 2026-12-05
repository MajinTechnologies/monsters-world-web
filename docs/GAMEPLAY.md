# Gameplay — Monsters World Web

Sistemas implementados en la demo técnica **v0.1.0** (estado al 2026-12-04). Todos los valores están tomados del código.

## Flujo de partida

```
Home → Campaña → Eventos de la historia → Demo → nivel
     → Versus (2 s) → Batalla → victoria o abandono → selector de niveles
```

## Arena

| Propiedad | Valor |
|-----------|-------|
| Canvas lógico | 1080×1920 (portrait) |
| Escalado | `Phaser.Scale.FIT` + `CENTER_BOTH` |
| Fondo | `#1e1e2e` |
| Física | Matter, gravedad `(0, 0)` |
| Límites del mundo | `setBounds(60, 110, 960, 1700)` |
| Borde | rectángulo redondeado (radio 40), 5 px, blanco al 60 % |

## Jugador

| Propiedad | Valor |
|-----------|-------|
| Forma | círculo púrpura `#8b5cf6`, radio 36 |
| Spawn | `(540, 1610)` |
| `restitution` | 0.9 |
| `friction` | 0.001 |
| `frictionAir` | 0.02 |
| `density` | 0.001 |
| Rotación | fija |
| Radio de arrastre | 180 px alrededor de la bola |
| Velocidad máxima | 25 |
| Fórmula de lanzamiento | `min(distancia_arrastre × 0.15, 25)` |

El arrastre es tipo slingshot: la bola queda fija en el origen y se lanza en dirección opuesta al puntero. La velocidad baja se congela por debajo de 0.3 y habilita un nuevo arrastre.

## Daño

| Caso | Fórmula |
|------|---------|
| `speed < 3` | 0 (sin daño) |
| Sin llama | `max(1, floor(speed))` |
| Con llama activa | `max(1, floor(speed × 1.25))` |

- HP del boss: **100**. Al llegar a 0 se abre el modal de victoria.
- El daño se calcula con la velocidad de la bola al colisionar con el boss.
- El jugador no recibe daño del boss todavía (no existe derrota).

## Niveles

Definidos en `src/data/campaigns.ts`.

| Campaña | Nivel | Obstáculos | Boss | Extras |
|---------|-------|------------|------|--------|
| Demo | Nivel Vacío | ninguno | rombo | — |
| Demo | Nivel con Obstáculos | 8 tipo pinball | cuadrado | — |
| Demo | Nivel con Extras | los mismos 8 (copia) | estrella | booster + 3 corazones + 3 llamas |
| Historia principal | bloqueada | — | — | — |

### Obstáculos (Nivel con Obstáculos y Nivel con Extras)

| Forma | Posición | Tamaño |
|-------|----------|--------|
| Círculo | `(300, 520)` | r=42 |
| Círculo | `(540, 420)` | r=46 |
| Círculo | `(780, 520)` | r=42 |
| Círculo | `(260, 820)` | r=34 |
| Círculo | `(820, 820)` | r=34 |
| Círculo | `(540, 980)` | r=38 (kicker central) |
| Rectángulo | `(330, 1180)` | 220×26, +28° |
| Rectángulo | `(750, 1180)` | 220×26, -28° |

Son cuerpos estáticos de Matter con `restitution 0.95`. Se dibujan en cian (`#22d3ee` / `#0891b2`).

## Booster de velocidad

| Propiedad | Valor |
|-----------|-------|
| Zona | `(540, 1350)`, 140×36 |
| Efecto | duplica la velocidad (`×2`) **una sola vez** al entrar |
| Detección | por borde: solo dispara al pasar de fuera a dentro |
| Visual | verde `#22c55e` al 40 %, borde `#4ade80` |

No tiene cuerpo físico ni interviene en la predicción de rebotes. Al iniciar un nuevo arrastre se rearma.

## Power-ups (solo Nivel con Extras)

| Tipo | Posiciones | Efecto |
|------|------------|--------|
| Corazón | `(540, 1500)`, `(200, 1300)`, `(880, 1300)` | cura 25 HP (25 % de 100), tope 100; un solo uso |
| Llama | `(540, 700)`, `(200, 350)`, `(880, 350)` | +25 % de daño por 10 s; un solo uso |

- Recogida por distancia: **48 px** desde el centro de la bola.
- Dibujo: radio visual 28 px, con pulso de escala 1.06 cada 0.9 s.
- Una segunda llama **refresca** el temporizador de 10 s; no acumula porcentaje.

## Barra de vida

| Propiedad | Valor |
|-----------|-------|
| Forma | vertical, 26×1700 |
| Posición | `(21.5, 110)`, fuera del arena (el borde jugable empieza en `x=60`) |
| Fondo | `#0f172a` con borde blanco al 20 % |
| Margen interno | 3 px |
| Valor inicial | 100 % (`PLAYER_MAX_HP = 100`) |

| Porcentaje | Color |
|------------|-------|
| `> 50` | verde `#22c55e` |
| `> 20` y `≤ 50` | amarillo `#facc15` |
| `≤ 20` | rojo `#ef4444` |

> Como todavía no existe daño del boss ni condición de derrota, en partida la barra se mantiene llena salvo por la curación de corazones (que no puede superar 100).

## HUD de batalla

| Elemento | Detalle |
|----------|---------|
| Log de pickups | zona invisible de guía 300×100 en `(6, 4)` (sin relleno ni borde); hasta 3 entradas de 3 s; la más nueva abajo; solo se ve el texto |
| Texto del log | 22 px, Arial bold; corazón en `#22c55e`, llama en `#fb923c` |
| Mensajes | `Corazón +N HP`, `Corazón: vida al máximo`, `Llama: +25% fuerza (10s)` |
| Badge de fuerza | en `(316, 58)`, 22 px bold `#f97316`: `FUERZA +25% · Ns`; oculto sin llama activa |

## Puntería

- Línea predictiva blanca (3 px, 50 % de opacidad), punteada en segmentos de 15 px.
- Arranca a 6 px del borde de la bola y **escala con el arrastre**, con un máximo de **300 px**.
- Predice rebotes en paredes y obstáculos, hasta **2 rebotes**.
- Los obstáculos rotados usan raycast contra rectángulo rotado; los círculos, barrido círculo-círculo.
- Cada codo real se marca con un punto blanco de 4 px.
- La predicción es solo visual: la física de Matter no se modifica.

## Formas del boss

Helper: `src/scenes/bossShape.ts`.

| Nivel | Forma | Detalle |
|-------|-------|---------|
| Nivel Vacío | rombo | polígono 0-based de 4 puntos |
| Nivel con Obstáculos | cuadrado | lado `1.75r` |
| Nivel con Extras | estrella | 5 puntas, radio interior `0.58r` |

- En batalla, el boss está en `(540, 260)` con **hitbox circular r=48** en todos los casos.
- La forma es solo visual; el radio de colisión no cambia.
- Si el nivel no define forma, se usa rombo.

## UI y menú

- **Home:** fondo `src/img/homebg.png`, monedas/stamina, avatar y botones Campaña, Online y Mundial. Online y Mundial muestran el modal de obras.
- **Eventos de la historia:** lista de campañas; Demo desbloqueada e Historia principal con candado.
- **Selector de niveles:** muestra los 3 niveles de Demo.
- **Tabs:** Jugar y Config activos; Colección, Captura y Tienda bloqueados con `aria-disabled`, badge de candado y modal "Pasto recién cortado".
- **Loading:** oculto por defecto en el markup; en el arranque normal se muestra 3 s (barra CSS de 2.8 s). Al volver de una batalla no se muestra.
- **Modales de batalla:**
  - Salida (X): "Seguir Luchando" / "Abandonar" (vuelve al selector de niveles).
  - Victoria: "Repetir" reinicia el nivel actual con su campaña; "Salir" vuelve al selector.
- **Configuración:** sliders de volumen de sonido y música (0–100), toggle de vibración, cuenta y créditos v0.1.0.

## Verificación

`npm test` ejecuta la suite de Vitest (11 archivos / 78 tests): colores de la barra de vida, daño/curación, formato del log, formas de boss, datos de campañas/power-ups, tabs bloqueadas y pantallas de UI.

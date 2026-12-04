# Changelog

Histórico de cambios de **Monsters World Web**, derivado de `git log` (42 commits entre 2026-09-06 y 2026-12-04). Cada entrada usa el hash corto y el tipo de commit.

## 2026-09-06

| Hash | Tipo | Cambio |
|------|------|--------|
| `370983c` | feat | Setup inicial: menú completo (Loading, Home, Colección, Captura, Tienda, Configuración), 42 monstruos y sistema de gacha. |
| `d8b2ad5` | feat | Core gameplay: combate slingshot con daño por colisión. |
| `0ffb7a6` | merge | Merge del PR #1 (`Dev`) a `main`. |

## 2026-10-09

| Hash | Tipo | Cambio |
|------|------|--------|
| `949aed0` | ci | Integración del worker de CI (plantilla `kairos-worker-poc`). |

## 2026-10-10

| Hash | Tipo | Cambio |
|------|------|--------|
| `d9c5e0b` | test | Infra de Vitest + tests RED para los sliders de volumen. |
| `70ee93c` | feat | Configuración: los sliders de volumen de sonido/música reemplazan a los toggles. |
| `22d79fe`, `ca7c025`, `f8f6699`, `f526ce5`, `e09c18d` | ci/merge | Caller delgado + reusable público `kairos-ci` (v1.0.0 → v1.0.1); se elimina `.opencode` legacy. |

## 2026-10-12

| Hash | Tipo | Cambio |
|------|------|--------|
| `d2bc4a7` | ci | `worker_ref` a `kairos/v1.1.0` (multi-stage). |

## 2026-10-15

| Hash | Tipo | Cambio |
|------|------|--------|
| `1fc5f0c` | chore (breaking) | Migración del caller a v1.3.0 (`select` + `work` + `release`, reusable público `kairos-ci@v1.3.0`). |

## 2026-10-24

| Hash | Tipo | Cambio |
|------|------|--------|
| `04ab983` | fix | La línea de puntería arranca levemente separada del borde de la bola. |
| `4609cd4` | fix | Offset de la línea a 6 px del borde de la bola. |
| `8fde06d` | feat | Líneas de borde del estadio. |
| `5b589a2` | feat | Esquinas redondeadas del estadio. |
| `78c89b2` | feat | Modal de obras en Online/Mundial. |

## 2026-10-25

| Hash | Tipo | Cambio |
|------|------|--------|
| `f515619` | feat | Arena jugable reducida a 960×1700 y centrada; fix del modal de gacha y texto del modal de obras. |
| `b3d2a65` | feat | Botón X de salida fuera del arena con modal de confirmación; modal del menú fuera de `ui-inner`. |
| `02efed2` | feat | Bolas más grandes: jugador r=36, enemigo r=48. |
| `7c3724d` | feat | Modal de victoria con "Repetir" y "Salir". |
| `3dc6702` | feat | Nota de demo en el modal de victoria. |
| `799094c` | feat | `VersusScene` (Jugador vs Boss) antes de la batalla. |

## 2026-11-04

| Hash | Tipo | Cambio |
|------|------|--------|
| `3c1eab0` | fix | Sin frenado artificial; `frictionAir` más alto para una desaceleración natural. |
| `6089989` | feat | Daño proporcional a la velocidad de la bola. |
| `664af57` | fix | Canvas centrado en pantallas anchas. |
| `362db98` | fix | `pointerupoutside` para soltar la bola si el cursor sale del canvas. |
| `755c17e` | feat | Predicción de rebote en paredes en la línea de puntería. |
| `dcf660c` | merge | Merge de `Dev` a `main`. |

## 2026-11-05

| Hash | Tipo | Cambio |
|------|------|--------|
| `c5298a3` | feat | Selector de campañas/niveles ("Eventos de la historia") + nivel pinball con 8 obstáculos. |
| `6c10aef` | merge | Merge de `Dev` (selector + nivel pinball) a `main`. |

## 2026-11-29

| Hash | Tipo | Cambio |
|------|------|--------|
| `2ede20b` | feat | "Nivel con Extras": mismos obstáculos + booster de velocidad de un solo uso. |
| `d2e54af` | merge | Merge de `Dev` a `main`. |
| `ad7d470` | fix | Línea predictiva de 300 px con codos visibles. |
| `2d3351a` | fix | X de salida más grande y elevada en el arena. |
| `d0e3eb3` | feat | Fondo de Home (`src/img/homebg.png`). |

## 2026-12-03

| Hash | Tipo | Cambio |
|------|------|--------|
| `08e6af2` | fix | La línea predictiva escala con el arrastre hasta 300 px. |
| `ba20d92` | fix | Loading oculto por defecto para que no tape Home. |
| `c777541` | feat | Tabs Colección/Captura/Tienda bloqueadas con modal "Pasto recién cortado" y badge 🔒. |
| `2c8de5c` | feat | Forma de boss distinta por nivel (rombo/estrella/cuadrado, solo visual). |

## 2026-12-04

| Hash | Tipo | Cambio |
|------|------|--------|
| `ba79f29` | feat/fix | Barra de vida vertical, 3 corazones y 3 llamas, log de pickups; fix de "Repetir" para reiniciar el nivel actual. |

## Estado actual

- **Versión:** 0.1.0 (`package.json`).
- **Deploy:** Vercel, proyecto `monsters-world-web` → https://monsters-world-web.vercel.app (HTTP 200 verificado el 2026-12-04). Deploy manual: ver [DEPLOY.md](./DEPLOY.md).
- **Escenas activas:** `MainMenuScene` → `VersusScene` → `BattleScene`.
- **Campaña Demo:** 3 niveles (`Nivel Vacío`, `Nivel con Obstáculos`, `Nivel con Extras`); `Historia principal` bloqueada.
- **Tests:** 11 archivos / 78 tests (`npm test`).
- **Histórico:** 42 commits entre 2026-09-06 y 2026-12-04.

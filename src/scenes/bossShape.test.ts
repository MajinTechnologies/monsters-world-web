import { describe, it, expect, vi, beforeEach } from 'vitest';
import type Phaser from 'phaser';
import { addBossShape } from './bossShape';
import type { BossShape } from '../data/campaigns';

type ShapeAdd = {
  star: ReturnType<typeof vi.fn>;
  rectangle: ReturnType<typeof vi.fn>;
  polygon: ReturnType<typeof vi.fn>;
};

function makeScene() {
  const starObj = { kind: 'star' };
  const rectObj = { kind: 'rect' };
  const polyObj = { kind: 'poly' };
  const add: ShapeAdd = {
    star: vi.fn(() => starObj),
    rectangle: vi.fn(() => rectObj),
    polygon: vi.fn(() => polyObj),
  };
  const scene = { add } as unknown as Phaser.Scene;
  return { scene, add, starObj, rectObj, polyObj };
}

describe('addBossShape', () => {
  const x = 540;
  const y = 260;
  const radius = 48;
  const color = 0xef4444;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('star: llama scene.add.star con args correctos, no llama rectangle/polygon, devuelve el stub', () => {
    const { scene, add, starObj } = makeScene();

    const result = addBossShape(scene, x, y, radius, color, 'star');

    expect(add.star).toHaveBeenCalledTimes(1);
    expect(add.star).toHaveBeenCalledWith(540, 260, 5, 48 * 0.58, 48, 0xef4444);
    expect(add.rectangle).not.toHaveBeenCalled();
    expect(add.polygon).not.toHaveBeenCalled();
    expect(result).toBe(starObj);
  });

  it('square: llama scene.add.rectangle con 84x84, no llama star/polygon', () => {
    const { scene, add, rectObj } = makeScene();

    const result = addBossShape(scene, x, y, radius, color, 'square');

    expect(add.rectangle).toHaveBeenCalledTimes(1);
    expect(add.rectangle).toHaveBeenCalledWith(540, 260, 48 * 1.75, 48 * 1.75, 0xef4444);
    expect(add.star).not.toHaveBeenCalled();
    expect(add.polygon).not.toHaveBeenCalled();
    expect(result).toBe(rectObj);
  });

  it('diamond: llama scene.add.polygon con puntos 0-based, sin negativos y AABB 0..96 (guard BLOCKER)', () => {
    const { scene, add, polyObj } = makeScene();

    const result = addBossShape(scene, x, y, radius, color, 'diamond');

    expect(add.polygon).toHaveBeenCalledTimes(1);
    const [px, py, points, pcolor] = add.polygon.mock.calls[0] as [number, number, number[], number];
    expect(px).toBe(540);
    expect(py).toBe(260);
    expect(pcolor).toBe(0xef4444);
    expect(points).toEqual([48, 0, 96, 48, 48, 96, 0, 48]);
    // BLOCKER guard: old centered points had negatives; these must be 0-based.
    expect(points.every((v) => v >= 0)).toBe(true);
    expect(points.every((v) => v >= 0 && v <= 96)).toBe(true);
    expect(Math.min(...points)).toBe(0);
    expect(Math.max(...points)).toBe(96);
    expect(add.star).not.toHaveBeenCalled();
    expect(add.rectangle).not.toHaveBeenCalled();
    expect(result).toBe(polyObj);
  });

  it('default sin kind/diamond produce el polígono (misma rama)', () => {
    // explicit 'diamond' already covered above; verify default branch with no kind.
    const { scene: sceneNoKind, add: addNoKind, polyObj: polyNoKind } = makeScene();
    const resultNoKind = addBossShape(sceneNoKind, x, y, radius, color, undefined as unknown as BossShape);

    expect(addNoKind.polygon).toHaveBeenCalledTimes(1);
    expect(addNoKind.polygon.mock.calls[0][2]).toEqual([48, 0, 96, 48, 48, 96, 0, 48]);
    expect(resultNoKind).toBe(polyNoKind);

    const { scene: sceneDiamond, add: addDiamond } = makeScene();
    addBossShape(sceneDiamond, x, y, radius, color, 'diamond');
    expect(addDiamond.polygon).toHaveBeenCalledTimes(1);
  });
});

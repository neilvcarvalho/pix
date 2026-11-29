import assert from "node:assert/strict";
import { test } from "node:test";
import { encodeQr } from "../qr.js";

const render = (modules) => modules.map((row) => row.map((dark) => (dark ? "#" : ".")).join(""));

test("encodeQr matches a symbol confirmed with an independent decoder", () => {
  assert.deepEqual(render(encodeQr("PIX")), [
    "#######.......#######",
    "#.....#..##...#.....#",
    "#.###.#.#..##.#.###.#",
    "#.###.#.#..##.#.###.#",
    "#.###.#.#.#.#.#.###.#",
    "#.....#.#.##..#.....#",
    "#######.#.#.#.#######",
    "........###..........",
    "#.#####...##..#####..",
    "...##..########......",
    "...##.###...#.##.###.",
    "####.#..#..####..##..",
    "#######..#..#..#.##..",
    "........#...#..#...#.",
    "#######..#.#.#..#.##.",
    "#.....#.#......##.###",
    "#.###.#.####.#..#.#..",
    "#.###.#.##.####..#...",
    "#.###.#.#...#.##.....",
    "#.....#...#####..#...",
    "#######.#...#..#..##.",
  ]);
});

test("encodeQr picks the smallest version that fits the text", () => {
  // Version 1 holds 14 bytes at level M, and each version adds 4 modules per side.
  assert.equal(encodeQr("a".repeat(14)).length, 21);
  assert.equal(encodeQr("a".repeat(15)).length, 25);
  assert.equal(encodeQr("a".repeat(2331)).length, 177);
});

test("encodeQr counts multibyte characters by their encoded size", () => {
  assert.equal(encodeQr("ã".repeat(7)).length, 21);
  assert.equal(encodeQr("ã".repeat(8)).length, 25);
});

test("encodeQr rejects text beyond the largest version", () => {
  assert.throws(() => encodeQr("a".repeat(2332)), RangeError);
});

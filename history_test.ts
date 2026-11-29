import { assertEquals } from "@std/assert";
import { windowStats } from "./history.ts";

Deno.test("testValidNumbers", () => {
  const stats = windowStats([60, 70, 80]);
  assertEquals(stats, { min: 60, max: 80, avg: 70 });
});

Deno.test("testEmptyArray", () => {
  const stats = windowStats([]);
  assertEquals(stats, undefined);
});

Deno.test("testSoloNaN", () => {
  const stats = windowStats([60, NaN, 80]);
  assertEquals(stats, { min: 60, max: 80, avg: 70 });
});

Deno.test("testAllNaN", () => {
  const stats = windowStats([NaN, NaN, NaN]);
  assertEquals(stats, undefined);
});

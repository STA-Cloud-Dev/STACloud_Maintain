import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validate, recovered, ready } from "./docs/assets/config.js";

const config = JSON.parse(readFileSync("docs/maintenance.json", "utf8"));
const active = { ...config, status: "maintenance", services: { Portal: "maintenance" } };
const online = { ...active, status: "operational", services: { Portal: "operational" } };

test("published configuration", () => validate(config));
test("bilingual update with ETA", () => {
  const text = { vi: "Bảo trì", en: "Maintenance" };
  validate({ ...active, eta: "2030-01-01T12:00:00+07:00", message: text,
    timeline: [{ at: "2030-01-01T02:00:00Z", ...text }] });
});
test("reject incomplete or invalid updates", () => {
  for (const patch of [{status:"ok"}, {services:{}}, {eta:"no"}, {timeline:[{}]},
    {message:{vi:"test"}}, {autoRedirect:"false"}, {updatedAt:"2026-01-01"}]) {
    assert.throws(() => validate({ ...active, ...patch }));
  }
});
test("only redirect on confirmed recovery", () => {
  assert.ok(!recovered(undefined, online));
  assert.ok(!recovered(online, online));
  assert.ok(!ready({ ...online, services: { Portal: "unknown" } }));
  assert.ok(!recovered(active, { ...online, status: "degraded" }));
  assert.ok(recovered(active, online));
});

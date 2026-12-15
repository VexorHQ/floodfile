import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { matchPrograms, buildSteps } from "../recovery.js";
const pack = JSON.parse(await readFile(new URL("../packs/us-federal.json", import.meta.url), "utf8"));

test("missing declaration date: no deadline guessed, basis says so", () => {
  const ps = matchPrograms({ housing:"owner", insurance:"nfip", flood_date:"2026-12-01", documents:[] }, pack);
  const fema = ps.find(p => p.deadline.anchor === "declaration_date");
  if (fema) { assert.equal(fema.due, null); assert.match(fema.deadline_basis, /no deadline guessed/); }
});
test("expired deadline is flagged, not hidden", () => {
  const ps = matchPrograms({ housing:"owner", insurance:"nfip", flood_date:"2020-01-01", declaration_date:"2020-01-10", documents:[] }, pack);
  assert.ok(ps.some(p => p.expired === true));
});
test("conflicting answers rule programs out with a reason", () => {
  const ps = matchPrograms({ housing:"renter", insurance:"none", flood_date:"2026-12-01", declaration_date:"2026-12-05", documents:[] }, pack);
  for (const p of ps.filter(p => p.label === "missing"))
    assert.ok(p.reasons.some(r => r.includes("rules this out")), p.id);
  assert.ok(buildSteps({}, ps).every(s => !ps.find(p => p.label==="missing" && p.name===s.program)));
});
test("every program carries auditable reasons and deadline basis", () => {
  const ps = matchPrograms({ housing:"owner", insurance:"unsure", flood_date:"2026-12-01", documents:[] }, pack);
  assert.ok(ps.every(p => p.reasons.length && p.deadline_basis && p.source_url));
});

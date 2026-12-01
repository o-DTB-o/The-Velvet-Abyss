import assert from "node:assert/strict";
import {
  tables,
  choices,
  evaluate,
  lines,
  openRound,
  act,
  baccarat,
} from "../src/rules.mjs";
import {
  fresh,
  wager,
  move,
  transfer,
  buy,
  saveKey,
  recover,
  ready,
} from "../src/run.mjs";
assert.notEqual(saveKey, "va-v14");
assert.equal(new Set(lines.map((p) => p.join(""))).size, 25);
assert.equal(evaluate(Array(25).fill(6), 250).length, 25);
assert.equal(evaluate(Array(25).fill(7), 250).length, 0);
let run = fresh(11);
run.bank = 99;
assert.equal(wager(run, "slots", 100), false);
assert.equal(run.turns, 12);
run = fresh(11);
run.turns = 1;
run.items = [];
assert(wager(run, "bj", 250));
if (run.round) {
  const old = run.serial;
  assert.equal(wager(run, "slots", 100), false);
  run = recover(JSON.stringify(run));
  move(run, old, "stand");
  const bank = run.bank;
  move(run, old, "stand");
  assert.equal(run.bank, bank);
}
assert.equal(run.phase, "lost");
run = fresh(1);
for (let f = 0; f < 8; f++) {
  run.bank = run.quota + (f === 7 ? 0 : 1500);
  assert(ready(run));
  transfer(run);
  if (f < 7) {
    assert.equal(run.phase, "shop");
    buy(run, "Prism");
    run.phase = "floor";
  }
}
assert.equal(run.phase, "won");
for (const g of Object.keys(tables)) {
  run = fresh(1999);
  assert(wager(run, g, 100, choices[g]?.[0]));
  for (let i = 0; run.round && i < 20; i++) {
    const q = run.round,
      t = q.feature
        ? "bank"
        : g === "bj"
          ? "stand"
          : g === "crash"
            ? q.steps
              ? "cash"
              : "send"
            : g === "mines"
              ? q.safe.length
                ? "cash"
                : "tile-0"
              : q.card % 13 === 12
                ? "lower"
                : "higher";
    move(run, q.id, t);
  }
  assert(!run.round);
  assert(run.last.game === g);
  assert(Number.isSafeInteger(run.bank));
}
run = fresh(1999);
let total = 0,
  features = 0,
  hits = 0;
for (let i = 0; i < 100000; i++) {
  const q = { game: "slots", stake: 100 };
  openRound(run, q);
  if (q.feature) {
    features++;
    act(run, q, "bank");
  }
  if (q.hits.length) hits++;
  total += q.base;
}
const sims = {
  slotSpins: 100000,
  stake: 100,
  baseReturn: total / 1e7,
  lineHitRate: hits / 1e5,
  features,
};
let cleared = 0,
  victories = 0,
  floorsPaid = 0;
for (let i = 0; i < 2000; i++) {
  const r = fresh(i + 1);
  for (let j = 0; j < 260 && r.phase !== "lost" && r.phase !== "won"; j++) {
    if (ready(r)) {
      transfer(r);
      floorsPaid++;
      if (r.phase === "shop") {
        buy(r, "Prism");
        r.phase = "floor";
      }
      continue;
    }
    if (!r.turns || r.bank < 100) break;
    const games = ["sicbo", "wheel", "baccarat"];
    const g = games[j % 3];
    wager(r, g, r.bank >= 1000 ? 1000 : 100, choices[g]?.[0]);
  }
  if (r.floor > 0) cleared++;
  if (r.phase === "won") victories++;
}
console.log(
  JSON.stringify(
    {
      ...sims,
      economyRuns: 2000,
      firstFloorClears: cleared,
      floorsPaid,
      victories,
    },
    null,
    2,
  ),
);

// Independent reference checks for the release's most fragile transitions.
const { circuitMove, consume, contracts } = await import("../src/run.mjs");
run = fresh(22);
run.circuit = { pot: 150, hops: 0 };
const startingBank = run.bank;
circuitMove(run, "collect");
circuitMove(run, "collect");
assert.equal(run.bank, startingBank + 150);
assert.equal(run.circuit, null);
run = fresh(1234);
run.circuit = { pot: 150, hops: 0 };
const copy = recover(JSON.stringify(run));
circuitMove(run, "route");
circuitMove(copy, "route");
assert.deepEqual(run, copy);
run = fresh(7);
run.turns = 0;
consume(run, 0);
assert.equal(run.turns, 2);
run = fresh(42);
run.items = ["Fixer"];
consume(run, 0);
assert(run.boost);
run = fresh(4);
run.phase = "shop";
run.bank = 1850;
buy(run, "Battery");
assert.equal(run.bank, 1500);
buy(run, "Battery");
assert.equal(run.bank, 1500);
run = fresh(777);
run.contract = "Payload";
run.floor = 1; // Avoid the basement repeat-table curse when testing the raw 3× trigger.
run.bank = 100000;
for (let i = 0; i < 100 && !run.contractDone; i++) {
  run.turns = 10;
  wager(run, "wheel", 100);
}
assert(run.contractDone && run.circuit);
console.log(
  "Contract, seeded circuit reload, duplicate collection, inventory and reserve checks passed.",
);

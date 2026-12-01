import { tables, choices, openRound, act, random } from "./rules.mjs";
export const floors = [
  "Neon Basement",
  "Static Alley",
  "Chrome Lounge",
  "Glitch Syndicate",
  "Vault Row",
  "Zero Day Suite",
  "Null Penthouse",
  "Architect Core",
];
export const curses = [
  "Repeat-table profit halved",
  "Slots profit reduced by 15%",
  "Plinko profit reduced by 25%",
  "Wheel profit reduced by 25%",
  "25-chip toll on each wager",
  "Flat relic bonuses offline",
  "Contract reward halved",
  "Profit capped at 8,000",
];
export const relics = {
  Clover: "Add 35 chips to a profitable return.",
  Prism: "Multiply current profit by 1.25.",
  Modem: "Add 80 chips to current profit.",
};
export const supplies = {
  Battery: "Recover two turns.",
  Fixer: "Double the next profitable return.",
};
export const contracts = {
  Trace: "Profit at two distinct tables.",
  Payload: "Receive at least 3× stake.",
  Rebound: "Profit after a losing round.",
};
export const minimum = 100;
export function fresh(seed) {
  return {
    schema: 1,
    seed: seed || 1,
    bank: 5000,
    quota: 6500,
    floor: 0,
    turns: 12,
    phase: "floor",
    relics: ["Clover"],
    items: ["Battery"],
    boost: false,
    round: null,
    last: null,
    serial: 0,
    shoe: [],
    log: [],
    paid: 0,
    played: [],
    profitable: [],
    contract: null,
    contractDone: false,
    circuit: null,
    previous: null,
    lost: false,
    net: 0,
  };
}
export const reserve = (s) => (s.floor === 7 ? 0 : 1500);
export const ready = (s) => s.bank >= s.quota + reserve(s);
function note(s, line) {
  s.log.unshift(line);
  s.log.length = Math.min(100, s.log.length);
}
function check(s) {
  if (
    !s.round &&
    s.phase === "floor" &&
    !ready(s) &&
    !s.circuit &&
    (s.turns <= 0 || s.bank < minimum) &&
    !(s.items.includes("Battery") && s.bank >= minimum)
  )
    s.phase = "lost";
}
function settle(s) {
  const q = s.round;
  if (q?.base === undefined) return;
  let profit = Math.max(0, q.base - q.stake),
    before = profit;
  const effects = [];
  if (profit) {
    for (const r of s.relics) {
      const prev = profit;
      if (r === "Prism") profit = Math.round(profit * 1.25);
      else if (s.floor !== 5) profit += r === "Clover" ? 35 : 80;
      effects.push(r + " +" + (profit - prev));
    }
    if (s.boost) {
      profit *= 2;
      s.boost = false;
      effects.push("Fixer ×2");
    }
    const prev = profit;
    if (s.floor === 0 && s.previous === q.game) profit *= 0.5;
    if (s.floor === 1 && q.game === "slots") profit *= 0.85;
    if (
      (s.floor === 2 && q.game === "plinko") ||
      (s.floor === 3 && q.game === "wheel")
    )
      profit *= 0.75;
    if (s.floor === 7) profit = Math.min(8000, profit);
    profit = Math.round(profit);
    if (profit !== prev) effects.push("Floor " + (profit - prev));
  }
  q.returned = Math.min(q.stake, q.base) + profit;
  s.bank += q.returned;
  const win = q.returned > q.stake;
  if (win && !s.profitable.includes(q.game)) s.profitable.push(q.game);
  let bonus = 0;
  if (!s.played.includes(q.game)) {
    s.played.push(q.game);
    if (s.played.length === 3) {
      bonus += 500;
      s.turns++;
      effects.push("Three routes +500 and one turn");
    }
  }
  if (
    !s.contractDone &&
    ((s.contract === "Trace" && s.profitable.length >= 2) ||
      (s.contract === "Payload" && q.returned >= 3 * q.stake) ||
      (s.contract === "Rebound" && win && s.lost))
  ) {
    s.contractDone = true;
    s.circuit = { pot: 150, hops: 0 };
    effects.push("Glitch Circuit unlocked");
    const fee = s.floor === 6 ? 100 : 200;
    bonus += fee;
    effects.push("Contract +" + fee);
  }
  s.bank += bonus;
  q.effects = effects;
  q.adjust = profit - before;
  q.net = s.bank - q.before;
  s.net += q.net;
  s.previous = q.game;
  s.lost = q.returned < q.stake;
  s.last = q;
  s.round = null;
  note(
    s,
    "#" +
      q.id +
      " " +
      tables[q.game][0] +
      " · " +
      q.label +
      " · stake " +
      q.stake +
      " / base " +
      q.base +
      " / returned " +
      q.returned +
      " / net " +
      q.net +
      " / " +
      s.turns +
      " turns" +
      (effects.length ? " · " + effects.join(", ") : ""),
  );
  check(s);
}
export function wager(s, g, stake, choice) {
  if (
    !Object.hasOwn(tables, g) ||
    s.phase !== "floor" ||
    s.round ||
    s.turns <= 0 ||
    ![100, 250, 500, 1000].includes(stake) ||
    s.bank < stake ||
    (choices[g] && !choices[g].includes(choice))
  )
    return false;
  const q = { id: ++s.serial, game: g, stake, choice, before: s.bank };
  s.round = q;
  s.turns--;
  s.bank -= stake;
  if (s.floor === 4) s.bank = Math.max(0, s.bank - 25);
  note(s, "#" + q.id + " opened · " + tables[g][0] + " · " + stake + " chips");
  openRound(s, q);
  settle(s);
  return true;
}
export function move(s, id, action) {
  if (s.round && s.round.id === id) {
    act(s, s.round, action);
    settle(s);
  }
}
export function transfer(s) {
  if (s.phase !== "floor" || s.round || !ready(s)) return;
  s.bank -= s.quota;
  s.paid += s.quota;
  note(s, "Ransom paid · " + s.quota);
  if (s.floor === 7) {
    s.phase = "won";
    return;
  }
  s.floor++;
  s.phase = "shop";
  s.quota = 6500 + s.floor * 1400;
  s.bank += 4500 + s.floor * 1000;
  s.turns = 12;
  s.played = [];
  s.profitable = [];
  s.previous = null;
  s.lost = false;
  s.contract = null;
  s.contractDone = false;
  s.circuit = null;
}
// Optional contract prize. The run owns the pending pot across save/load.
export function circuitMove(s, action) {
  const circuit = s.circuit;
  if (!circuit || s.round || s.phase !== "floor") return;
  if (action === "collect") {
    s.bank += circuit.pot;
    note(s, "Glitch Circuit · cashed " + circuit.pot);
    s.circuit = null;
  } else if (action === "route") {
    const die = 1 + random(s, 6);
    if (die === 1) {
      note(s, "Glitch Circuit · trace detected. Pot lost.");
      s.circuit = null;
    } else {
      circuit.hops++;
      circuit.pot += die * 35;
      note(s, "Glitch Circuit · die " + die + " / pot " + circuit.pot);
      if (circuit.hops === 3) {
        s.bank += circuit.pot;
        note(s, "Glitch Circuit · auto-cashed " + circuit.pot);
        s.circuit = null;
      }
    }
  }
  check(s);
}
export const prices = {
  Clover: 400,
  Prism: 750,
  Modem: 600,
  Battery: 350,
  Fixer: 450,
};
export function buy(s, name) {
  if (
    s.phase !== "shop" ||
    !Object.hasOwn(prices, name) ||
    s.bank - prices[name] < 1500
  )
    return;
  const bag = Object.hasOwn(relics, name) ? s.relics : s.items;
  if (bag.length >= 6) return;
  bag.push(name);
  s.bank -= prices[name];
  note(s, "Black Market · " + name + " −" + prices[name]);
}
export function consume(s, i) {
  if (
    s.phase !== "floor" ||
    s.round ||
    !Number.isInteger(i) ||
    i < 0 ||
    i >= s.items.length
  )
    return;
  const name = s.items[i];
  if (name === "Fixer" && s.boost) return;
  s.items.splice(i, 1);
  if (name === "Battery") s.turns += 2;
  else s.boost = true;
  note(s, "Used " + name);
}
export const saveKey = "velvet-abyss-rewired-v1";
export function recover(text) {
  const s = JSON.parse(text);
  if (
    s?.schema !== 1 ||
    !Number.isSafeInteger(s.bank) ||
    s.bank < 0 ||
    !floors[s.floor] ||
    !Array.isArray(s.log) ||
    !Array.isArray(s.relics) ||
    !Array.isArray(s.items) ||
    !Array.isArray(s.shoe) ||
    !["floor", "shop", "won", "lost"].includes(s.phase)
  )
    throw Error("Invalid Rewired save");
  return s;
}

// All randomness advances the saved run seed. Rendering never calls this generator.
export function random(run, n) {
  let x = run.seed | 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  run.seed = x >>> 0;
  return Math.floor((run.seed / 4294967296) * n);
}
export const symbols = [
  "Key",
  "Tape",
  "Eye",
  "Phone",
  "Pearl",
  "Bust",
  "Wild",
  "Film",
];
export const pay = [4, 6, 7, 9, 12, 18, 30, 0];
export const lines = [
  "00000",
  "11111",
  "22222",
  "33333",
  "44444",
  "01234",
  "43210",
  "01210",
  "43234",
  "12321",
  "32123",
  "23432",
  "21012",
  "00100",
  "44344",
  "11211",
  "33233",
  "22122",
  "22322",
  "01110",
  "43334",
  "12221",
  "32223",
  "10101",
  "34343",
].map((s) => Array.from(s, Number));
export function evaluate(grid, stake) {
  // Each fixed line receives 1/25 of the total stake. Wilds substitute on the left.
  const hits = [];
  lines.forEach((line, id) => {
    const faces = line.map((r, c) => grid[c * 5 + r]);
    const symbol = faces.find((v) => v !== 6) ?? 6;
    if (symbol === 7) return;
    let count = 0;
    for (const v of faces) {
      if (v !== symbol && v !== 6) break;
      count++;
    }
    if (count >= 3)
      hits.push({
        id,
        symbol,
        count,
        amount: Math.round((stake / 25) * pay[symbol] * [1, 3, 8][count - 3]),
      });
  });
  return hits;
}
export const tables = {
  slots: [
    "Reelity Check",
    "Surveillance reels",
    "25 fixed lines. Three matching symbols from the left pay. Wilds substitute. Three Film symbols recover a feature award of 2× stake. Bank it or risk half on a 50/50 decrypt for an extra stake.",
  ],
  plinko: [
    "Packet Drop",
    "Peg exchange",
    "Eight independent left/right bounces. Nine bins return 12 / 4 / 1.8 / 0.85 / 0.45 / 0.85 / 1.8 / 4 / 12 times stake.",
  ],
  wheel: [
    "Wheel of Misfortune",
    "Prize terminal",
    "Eight equal wedges return 0 / 0.5 / 1 / 0 / 2 / 0.5 / 1 / 3 times stake.",
  ],
  bj: [
    "Midnight Blackjack",
    "Card room",
    "Hit or stand. Dealer stands on 17. Naturals pay 3:2. Equal totals push. A new shuffled deck starts each round.",
  ],
  crash: [
    "Carrier Lost",
    "Uplink terminal",
    "Each packet advances the multiplier by 0.40. Failure chance starts at 20% and rises by 4 points per packet, capped at 65%. Cash out after a successful packet.",
  ],
  mines: [
    "Icebox",
    "Security grid",
    "Three mines hide in sixteen tiles. Reveal safe tiles to increase the return, or cash out. The multiplier is 95% of fair odds.",
  ],
  hilo: [
    "Higher Protocol",
    "Prediction desk",
    "Call higher or lower, with ace low. Equal ranks push. A correct call returns 95% of fair odds excluding ties, plus the stake adjustment for pushes. Cards are independently drawn.",
  ],
  roulette: [
    "Velvet Roulette",
    "Single-zero wheel",
    "Choose red, black or zero. Colour wins return 2×, zero returns 36×. Zero loses colour bets.",
  ],
  sicbo: [
    "Signal Sic Bo",
    "Dice exchange",
    "Small (4–10) or big (11–17) returns 2×. Both lose on triples. Any triple returns 31×.",
  ],
  baccarat: [
    "Ghost Baccarat",
    "Private shoe",
    "Eight decks. Player wins return 2×, Banker 1.95×, Tie 9×. Player and Banker push on ties. Standard third-card tableau.",
  ],
};
export const wedges = [0, 0.5, 1, 0, 2, 0.5, 1, 3],
  bins = [12, 4, 1.8, 0.85, 0.45, 0.85, 1.8, 4, 12];
export const reds = [
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
];
export function shuffled(run, decks) {
  const deck = Array.from({ length: 52 * decks }, (_, i) => i % 52);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = random(run, i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
export function cardName(c) {
  return (
    "A23456789TJQK"[c % 13].replace("T", "10") + "♠♥♣♦"[Math.floor(c / 13)]
  );
}
export function blackjackTotal(hand) {
  let sum = hand.reduce((a, c) => a + Math.min((c % 13) + 1, 10), 0);
  return sum <= 11 && hand.some((c) => c % 13 === 0) ? sum + 10 : sum;
}
export function baccarat(run) {
  if (run.shoe.length < 6) run.shoe = shuffled(run, 8);
  const draw = () => run.shoe.pop(),
    p = [],
    b = [],
    total = (h) => h.reduce((a, c) => a + Math.min((c % 13) + 1, 10), 0) % 10;
  for (let i = 0; i < 2; i++) {
    p.push(draw());
    b.push(draw());
  }
  if (Math.max(total(p), total(b)) < 8) {
    const bt = total(b);
    let third = null;
    if (total(p) < 6) {
      p.push(draw());
      third = total(p.slice(-1));
    }
    if (
      third === null
        ? bt < 6
        : bt <= 2 ||
          (bt === 3 && third !== 8) ||
          (bt === 4 && third >= 2 && third <= 7) ||
          (bt === 5 && third >= 4 && third <= 7) ||
          (bt === 6 && [6, 7].includes(third))
    )
      b.push(draw());
  }
  return {
    p,
    b,
    winner:
      total(p) === total(b) ? "Tie" : total(p) > total(b) ? "Player" : "Banker",
  };
}
export const choices = {
  roulette: ["Red", "Black", "Zero"],
  sicbo: ["Small", "Big", "Any triple"],
  baccarat: ["Player", "Banker", "Tie"],
};
export function openRound(s, q) {
  const draw = (n) => random(s, n),
    g = q.game;
  function end(mult, label) {
    q.base = Math.round(q.stake * mult);
    q.label = label;
  }
  if (g === "slots") {
    const bag = [
      0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 6,
      6, 7,
    ];
    q.grid = Array.from({ length: 25 }, () => bag[draw(bag.length)]);
    q.hits = evaluate(q.grid, q.stake);
    q.lineWin = q.hits.reduce((a, h) => a + h.amount, 0);
    q.label = q.hits.length + " paying lines";
    if (q.grid.filter((v) => v === 7).length >= 3) q.feature = true;
    else q.base = q.lineWin;
  } else if (g === "plinko") {
    q.path = Array.from({ length: 8 }, () => draw(2));
    q.bin = q.path.reduce((a, b) => a + b, 0);
    end(bins[q.bin], "Bin " + (q.bin + 1) + " · " + bins[q.bin] + "×");
  } else if (g === "wheel") {
    q.index = draw(8);
    end(
      wedges[q.index],
      "Wedge " + (q.index + 1) + " · " + wedges[q.index] + "×",
    );
  } else if (g === "roulette") {
    q.number = draw(37);
    const colour = !q.number
      ? "Zero"
      : reds.includes(q.number)
        ? "Red"
        : "Black";
    end(
      q.choice === colour ? (q.number ? 2 : 36) : 0,
      q.number + " · " + colour,
    );
  } else if (g === "sicbo") {
    q.dice = Array.from({ length: 3 }, () => draw(6) + 1);
    const sum = q.dice.reduce((a, b) => a + b),
      win = q.dice.every((d) => d === q.dice[0])
        ? "Any triple"
        : sum <= 10
          ? "Small"
          : "Big";
    end(
      q.choice === win ? (win === "Any triple" ? 31 : 2) : 0,
      q.dice.join(" + ") + " · " + win,
    );
  } else if (g === "baccarat") {
    Object.assign(q, baccarat(s));
    end(
      q.choice === q.winner
        ? { Player: 2, Banker: 1.95, Tie: 9 }[q.winner]
        : q.winner === "Tie"
          ? 1
          : 0,
      q.p.map(cardName).join(" ") +
        " / " +
        q.b.map(cardName).join(" ") +
        " · " +
        q.winner,
    );
  } else if (g === "bj") {
    q.deck = shuffled(s, 1);
    q.p = [q.deck.pop(), q.deck.pop()];
    q.b = [q.deck.pop(), q.deck.pop()];
    const p = blackjackTotal(q.p),
      b = blackjackTotal(q.b);
    if (p === 21 || b === 21)
      end(p === b ? 1 : p === 21 ? 2.5 : 0, "Natural · " + p + " / " + b);
  } else if (g === "mines") {
    q.mines = [];
    while (q.mines.length < 3) {
      let i = draw(16);
      if (!q.mines.includes(i)) q.mines.push(i);
    }
    q.safe = [];
    q.mult = 1;
  } else if (g === "crash") {
    q.steps = 0;
    q.mult = 1;
  } else if (g === "hilo") q.card = draw(52);
}
export function act(s, q, action) {
  const end = (m, label) => {
    q.base = Math.round(m * q.stake);
    q.label = label;
  };
  if (q.feature && ["bank", "decrypt"].includes(action)) {
    const won = action === "decrypt" && random(s, 2);
    q.base = q.lineWin + q.stake * (action === "bank" ? 2 : won ? 3 : 1);
    q.label +=
      " · " +
      (action === "bank"
        ? "footage banked"
        : won
          ? "decrypt passed"
          : "decrypt failed");
    q.feature = false;
  } else if (q.game === "bj" && ["hit", "stand"].includes(action)) {
    if (action === "hit") q.p.push(q.deck.pop());
    const p = blackjackTotal(q.p);
    if (p > 21) end(0, "Player bust · " + p);
    else if (action === "stand" || p === 21) {
      while (blackjackTotal(q.b) < 17) q.b.push(q.deck.pop());
      const b = blackjackTotal(q.b);
      end(
        b > 21 || p > b ? 2 : p === b ? 1 : 0,
        "Player " + p + " / dealer " + b,
      );
    }
  } else if (q.game === "crash" && action === "send") {
    if (random(s, 100) < Math.min(65, 20 + 4 * q.steps)) end(0, "Carrier lost");
    else {
      q.steps++;
      q.mult = 1 + 0.4 * q.steps;
    }
  } else if (
    ["mines", "crash"].includes(q.game) &&
    action === "cash" &&
    q.mult > 1
  )
    end(q.mult, "Cashed at " + q.mult.toFixed(2) + "×");
  else if (q.game === "mines" && /^tile-\d+$/.test(action)) {
    const i = Number(action.slice(5));
    if (i > 15 || q.safe.includes(i)) return;
    if (q.mines.includes(i)) end(0, "Security ICE on tile " + (i + 1));
    else {
      const k = q.safe.length;
      q.safe.push(i);
      q.mult = ((k ? q.mult : 0.95) * (16 - k)) / (13 - k);
      if (q.safe.length === 13) end(q.mult, "All tiles cleared");
    }
  } else if (q.game === "hilo" && ["higher", "lower"].includes(action)) {
    let rank = q.card % 13,
      outs = action === "higher" ? 12 - rank : rank;
    if (!outs) return;
    q.next = random(s, 52);
    let next = q.next % 13,
      win = action === "higher" ? next > rank : next < rank;
    end(
      rank === next ? 1 : win ? (0.95 * 12) / outs : 0,
      cardName(q.card) + " → " + cardName(q.next),
    );
  }
}

// Cards, dice, and counting arrangements.

const CARD_SUITS = ["♠", "♥", "♦", "♣"];

const CARD_VALUES = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
];

export const RED_SUITS = ["♥", "♦"];

export function buildDeck() {
  return CARD_VALUES.flatMap((v) =>
    CARD_SUITS.map((s) => ({ value: v, suit: s })),
  );
}

export function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

export function rollDie() {
  return Math.floor(Math.random() * 6) + 1;
}

export function factorial(n) {
  if (n <= 1) return 1;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

export function C(n, r) {
  if (r > n || r < 0) return 0;
  return factorial(n) / (factorial(r) * factorial(n - r));
}

export function P(n, r) {
  if (r > n || r < 0) return 0;
  return factorial(n) / factorial(n - r);
}

export const SUM_COUNTS = {
  2: 1,
  3: 2,
  4: 3,
  5: 4,
  6: 5,
  7: 6,
  8: 5,
  9: 4,
  10: 3,
  11: 2,
  12: 1,
};

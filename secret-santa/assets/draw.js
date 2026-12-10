// The Secret Santa draw, with no Firebase and no DOM so the tests can run it in Node.
//
// Everyone ends up in one single circle (A gives to B, B to C, ... back to A): nobody gives
// to the person who gives to them, and no small group closes on itself. Nobody gets anyone
// they gave to in the last `lookback` years, nor a pair listed in `avoid` (either way).
//
// It shuffles until the circle passes every rule. Each valid circle is equally likely,
// because every circle order has the same chance of coming out of the shuffle.

// Uniform integer in [0, n), from the browser's or Node's crypto.
function randomInt(n) {
  const limit = Math.floor(0x100000000 / n) * n; // reject the top bit of the range: no bias
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % n;
}

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const key = (giver, recipient) => `${giver}→${recipient}`;

// The id a person's result is saved under: SHA-256 of the email in lowercase, as hex.
// The Firestore rules compute the same thing from the signed-in email.
export async function emailId(email) {
  const bytes = new TextEncoder().encode(email.trim().toLowerCase());
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Who may not give to whom: a Set of "giver→recipient" keys.
export function forbiddenPairs({ year, history, avoid = [] }, lookback = 2) {
  const out = new Set();
  for (let y = year - lookback; y < year; y++) {
    for (const [giver, recipient] of Object.entries(history[String(y)] ?? {})) {
      out.add(key(giver, recipient));
    }
  }
  for (const [a, b] of avoid) {
    out.add(key(a, b));
    out.add(key(b, a));
  }
  return out;
}

// Returns [{ giver, recipient }] with names, one per participant, in circle order.
export function drawCircle(names, forbidden, { rand = randomInt, maxTries = 200000 } = {}) {
  if (names.length < 3) throw new Error("Hacen falta al menos 3 personas.");
  for (let t = 0; t < maxTries; t++) {
    // Fixing the first person and shuffling the rest gives every circle once.
    const order = [names[0], ...shuffle(names.slice(1), rand)];
    const ok = order.every((g, i) => !forbidden.has(key(g, order[(i + 1) % order.length])));
    if (ok) return order.map((giver, i) => ({ giver, recipient: order[(i + 1) % order.length] }));
  }
  throw new Error("No encontré un sorteo que cumpla todas las reglas.");
}

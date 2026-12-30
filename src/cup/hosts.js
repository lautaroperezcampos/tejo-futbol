// Who plays at home in the knockout rounds. A tie is { a, b, ... } and `a` is the host: the
// ground of a single match, and of the second leg of a two-legged one.
const started = (m) => m.winner || m.l1 || (m.ag !== null && m.ag !== undefined);

// The better-placed side of each tie goes in `a`. order: the club ids, best first (the ones
// not in it count as last). Ties already started stay as they are.
export function hostBest(ties, order) {
  const place = (id) => (order.includes(id) ? order.indexOf(id) : order.length);
  for (const m of ties) {
    if (!started(m) && place(m.b) < place(m.a)) [m.a, m.b] = [m.b, m.a];
  }
  return ties;
}

// The finals are played on neutral ground, with both sets of fans. (kind: the leagues'
// ties; Uruguay's semi-final is a round of one tie too.)
export function isNeutral(round, m) {
  return m.kind === 'final' || (round.length === 1 && m.kind !== 'semi');
}

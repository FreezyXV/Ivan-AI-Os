/**
 * Séries en mouvement : la dernière variation est-elle inhabituelle au regard de l'historique ?
 * Score z de la dernière variation par rapport aux variations précédentes de la même série.
 */
const MIN_POINTS = 6;
const Z_ALERT = 2;

export function seriesMoves(observations) {
  const bySeries = new Map();
  for (const o of observations) {
    if (o.kind !== 'value') continue;
    const key = `${o.source}|${o.series}`;
    bySeries.set(key, [...(bySeries.get(key) ?? []), o]);
  }
  const moves = [];
  for (const points of bySeries.values()) {
    const sorted = [...new Map(points.map(p => [p.period, p])).values()].sort((a, b) => (a.period < b.period ? -1 : 1));
    if (sorted.length < MIN_POINTS) continue;
    const diffs = sorted.slice(1).map((p, i) => p.value - sorted[i].value);
    const last = diffs.at(-1);
    const history = diffs.slice(0, -1);
    const mean = history.reduce((s, d) => s + d, 0) / history.length;
    const std = Math.sqrt(history.reduce((s, d) => s + (d - mean) ** 2, 0) / history.length);
    const z = std > 0 ? (last - mean) / std : 0;
    if (Math.abs(z) < Z_ALERT) continue;
    const [prev, now] = sorted.slice(-2);
    moves.push({ source: now.source, series: now.series, zone: now.zone, unit: now.unit, period: now.period,
      previous: prev.value, value: now.value, z: Math.round(z * 10) / 10 });
  }
  return moves.sort((a, b) => Math.abs(b.z) - Math.abs(a.z));
}

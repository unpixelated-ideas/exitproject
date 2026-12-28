import test from 'node:test';
import assert from 'node:assert/strict';
import manifest from './manifest.json' with { type: 'json' };
import { tabulateStation } from './tabulation.mjs';
function fixture(n, coords = {}) {
 const exits = Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));
 const period = { id: 'test', startsAt: '2027-01-01T00:00:00Z', closesAt: '2027-01-08T00:00:00Z', stations: { s: exits }, coordinates: Object.fromEntries(exits.map((id, i) => [id, coords[id] ?? { latitude: i, longitude: 0 }])) };
 const ballot = permutation => ({ period_id: 'test', submitted_at: '2027-01-02T00:00:00Z', ballot_json: JSON.stringify({ s: Object.fromEntries(exits.map((id, i) => [id, permutation[i]])) }) });
 return { period, ballot };
}
test('one, two and many exits have unique complete results', () => {
 for (const n of [1, 2, 8]) {
  const { period, ballot } = fixture(n);
  const result = tabulateStation(period, 's', [ballot(Array.from({ length: n }, (_, i) => i + 1))]);
  assert.equal(result.assignments.length, n);
  assert.equal(new Set(Object.values(result.winning)).size, n);
 }
});
test('greedy order follows strongest eligible pair and never revisits it', () => {
 const { period, ballot } = fixture(4, { A: { latitude: 10, longitude: 0 }, B: { latitude: 3, longitude: 0 }, C: { latitude: 2, longitude: 0 }, D: { latitude: 1, longitude: 0 } });
 const votes = [[1,2,3,4],[1,2,3,4],[1,2,3,4],[1,2,4,3],[2,1,3,4]];
 const result = tabulateStation(period, 's', votes.map(ballot));
 assert.equal(result.assignments[0].exitId, 'A');
 assert.equal(result.assignments[0].number, 1);
 assert.equal(result.assignments.length, 4);
});
function tallyNorthToSouth(votes) {
 const { period, ballot } = fixture(votes[0].length);
 period.stations.s.forEach((exitId, i) => { period.coordinates[exitId].latitude = 40 - i; });
 return tabulateStation(period, 's', votes.map(ballot));
}
test('a tied pair is skipped if it would leave the final exit with zero support', () => {
 const result = tallyNorthToSouth([[1,3,2], [3,2,1]]);
 assert.deepEqual(result.winning, { A: 1, B: 3, C: 2 });
 assert.equal(result.counts.B[2], 1);
 assert.equal(result.counts.C[3], 0);
});
test('a five-vote pair yields to the strongest viable choice without changing earlier winners', () => {
 const result = tallyNorthToSouth([
  ...Array(2).fill([4,2,3,1]),
  ...Array(3).fill([1,4,3,2]),
  ...Array(4).fill([1,2,4,3]),
 ]);
 assert.equal(result.counts.C[3], 5);
 assert.deepEqual(result.assignments.map(({ exitId, number, votes }) => [exitId, number, votes]), [
  ['A', 1, 7], ['B', 2, 6], ['C', 4, 4], ['D', 3, 4],
 ]);
});
test('the remaining exits must have distinct supported numbers available together', () => {
 // After A1, choosing B2 would leave C and D both needing 3, with E able to take 4 or 5.
 // Every exit and every number still has support in isolation.
 const votes = [[1,4,3,2,5], [5,2,1,3,4]];
 const result = tallyNorthToSouth(votes);
 assert.deepEqual(result.winning, { A: 1, B: 4, C: 3, D: 2, E: 5 });
 assert.deepEqual(tallyNorthToSouth(votes.toReversed()), result);
});
test('a viable tie winner stands even when a different result has higher total support', () => {
 // A2, B1, C3 has five votes across its pairs. A2, B3, C1 has six, but B1 wins its tie.
 const result = tallyNorthToSouth([[1,2,3], [2,3,1], [2,3,1], [3,1,2], [3,1,2]]);
 assert.deepEqual(result.winning, { A: 2, B: 1, C: 3 });
});
test('northern, eastern, number, and identifier ties are deterministic', () => {
 const { period, ballot } = fixture(2, { A: {latitude: 1, longitude: 1}, B: {latitude: 2, longitude: 0} });
 assert.equal(tabulateStation(period, 's', [ballot([1,2])]).assignments[0].exitId, 'B');
 period.coordinates.B.latitude = 1; period.coordinates.B.longitude = 2;
 assert.equal(tabulateStation(period, 's', [ballot([1,2])]).assignments[0].exitId, 'B');
 period.coordinates.B.longitude = 1;
 assert.equal(tabulateStation(period, 's', [ballot([2,1])]).assignments[0].number, 1);
 assert.equal(tabulateStation(period, 's', [ballot([1,2])]).assignments[0].exitId, 'A');
});
test('invalid or unsupported ballots prevent publication', () => {
 const { period, ballot } = fixture(2);
 assert.throws(() => tabulateStation(period, 's', [ballot([1,1])]), /invalid_ballot/);
 assert.throws(() => tabulateStation(period, 's', []), /no_valid_ballots/);
});
test('all calendar cutoffs including overlaps, special period and DST are independent', () => {
 const p = manifest.periods;
 for (const id of ['2027-01-01','2027-04-01','2027-12-27']) assert.ok(p[id]);
 assert.ok(Date.parse(p['2027-01-01'].closesAt) > Date.parse(p['2027-01-04'].startsAt));
 assert.equal(p['2027-04-01'].id, '2027-04-01');
 assert.equal(p['2027-12-27'].closesAt, '2028-01-03T05:00:00.000Z');
 assert.ok(Object.values(p).some(v => Date.parse(v.closesAt)-Date.parse(v.startsAt) !== 7*86400000));
});

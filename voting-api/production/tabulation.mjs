import { validateBallot } from './validation.mjs';
export const ALGORITHM_VERSION = 'greedy-geographic-v2';

// Keep one possible completion indexed by number. Reserving a pair frees the
// exit's previous number and may displace another exit. An augmenting path
// to the free number exists exactly when the proposed pair can be locked in.
function completionAfter({ exitId, number }, completion, counts) {
 const next = completion.slice();
 const displaced = next[number];
 next[number] = undefined;
 if (displaced === exitId) return next;

 const free = next.indexOf(exitId);
 const seen = new Set();
 function relocate(id) {
  if (counts[id][free] > 0) {
   next[free] = id;
   return true;
  }
  for (let n = 1; n < next.length; n++) {
   if (next[n] === undefined || seen.has(n) || !counts[id][n]) continue;
   seen.add(n);
   if (relocate(next[n])) {
    next[n] = id;
    return true;
   }
  }
  return false;
 }
 return relocate(displaced) ? next : undefined;
}

export function tabulateStation(period, stationId, submissions) {
 const exits = period.stations[stationId];
 if (!Array.isArray(exits) || !exits.length) throw new Error('invalid_station');
 const counts = Object.fromEntries(exits.map(id => [id, Object.fromEntries(exits.map((_, i) => [i + 1, 0]))]));
 let ballots = 0;
 // Any valid ballot proves that a complete supported numbering exists.
 // This working copy only tests feasibility. Counts and tie rules rank pairs.
 let completion = [];
 for (const submission of submissions) {
  if (submission.period_id !== period.id || Date.parse(submission.submitted_at) < Date.parse(period.startsAt) || Date.parse(submission.submitted_at) >= Date.parse(period.closesAt)) continue;
  let ballot;
  try { ballot = JSON.parse(submission.ballot_json); } catch { throw new Error('invalid_ballot'); }
  if (!validateBallot(period, ballot)) throw new Error('invalid_ballot');
  if (!ballots) for (const id of exits) completion[ballot[stationId][id]] = id;
  ballots++;
  for (const id of exits) counts[id][ballot[stationId][id]]++;
 }
 if (!ballots) throw new Error('no_valid_ballots');
 const remainingExits = new Set(exits), remainingNumbers = new Set(exits.map((_, i) => i + 1));
 const assignments = [], winning = {};
 while (remainingExits.size) {
  const candidates = [...remainingExits].flatMap(exitId => [...remainingNumbers].filter(number => counts[exitId][number] > 0).map(number => ({ exitId, number, votes: counts[exitId][number] })));
  candidates.sort((a, b) => b.votes - a.votes
   || period.coordinates[b.exitId].latitude - period.coordinates[a.exitId].latitude
   || period.coordinates[b.exitId].longitude - period.coordinates[a.exitId].longitude
   || a.number - b.number || a.exitId.localeCompare(b.exitId));
  const tied = [], skipped = [];
  let next;
  for (const candidate of candidates) {
   if (next && candidate.votes < tied[0].votes) break;
   const possible = completionAfter(candidate, completion, counts);
   if (!possible) {
    if (!next) skipped.push(candidate);
    continue;
   }
   next ??= possible;
   tied.push(candidate);
  }
  if (!next) throw new Error('incomplete_supported_assignment');
  completion = next;
  const [winner, runner] = tied;
  const tiebreakers = tied.length < 2 ? [] : [
   ...(tied.some(c => period.coordinates[c.exitId].latitude !== period.coordinates[winner.exitId].latitude) ? ['latitude'] : []),
   ...(tied.some(c => period.coordinates[c.exitId].latitude === period.coordinates[winner.exitId].latitude && period.coordinates[c.exitId].longitude !== period.coordinates[winner.exitId].longitude) ? ['longitude'] : []),
   ...(tied.some(c => c.exitId === winner.exitId && c.number !== winner.number) ? ['number'] : []),
   ...(runner && runner.number === winner.number && period.coordinates[runner.exitId].latitude === period.coordinates[winner.exitId].latitude && period.coordinates[runner.exitId].longitude === period.coordinates[winner.exitId].longitude ? ['exitId'] : []),
  ];
  assignments.push({ round: assignments.length + 1, ...winner, tiebreakers, skipped });
  winning[winner.exitId] = winner.number;
  remainingExits.delete(winner.exitId); remainingNumbers.delete(winner.number);
 }
 if (new Set(Object.values(winning)).size !== exits.length) throw new Error('invalid_assignment');
 return { stationId, periodId: period.id, winning, ballots, counts, assignments, algorithmVersion: ALGORITHM_VERSION, finalized: true };
}

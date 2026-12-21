import { validateBallot } from './validation.mjs';
export const ALGORITHM_VERSION = 'greedy-geographic-v1';

export function tabulateStation(period, stationId, submissions) {
 const exits = period.stations[stationId];
 if (!Array.isArray(exits) || !exits.length) throw new Error('invalid_station');
 const counts = Object.fromEntries(exits.map(id => [id, Object.fromEntries(exits.map((_, i) => [i + 1, 0]))]));
 let ballots = 0;
 for (const submission of submissions) {
  if (submission.period_id !== period.id || Date.parse(submission.submitted_at) < Date.parse(period.startsAt) || Date.parse(submission.submitted_at) >= Date.parse(period.closesAt)) continue;
  let ballot;
  try { ballot = JSON.parse(submission.ballot_json); } catch { throw new Error('invalid_ballot'); }
  if (!validateBallot(period, ballot)) throw new Error('invalid_ballot');
  ballots++;
  for (const id of exits) counts[id][ballot[stationId][id]]++;
 }
 if (!ballots) throw new Error('no_valid_ballots');
 const remainingExits = new Set(exits), remainingNumbers = new Set(exits.map((_, i) => i + 1));
 const assignments = [], winning = {};
 while (remainingExits.size) {
  const candidates = [...remainingExits].flatMap(exitId => [...remainingNumbers].filter(number => counts[exitId][number] > 0).map(number => ({ exitId, number, votes: counts[exitId][number] })));
  if (!candidates.length) throw new Error('incomplete_supported_assignment');
  candidates.sort((a, b) => b.votes - a.votes
   || period.coordinates[b.exitId].latitude - period.coordinates[a.exitId].latitude
   || period.coordinates[b.exitId].longitude - period.coordinates[a.exitId].longitude
   || a.number - b.number || a.exitId.localeCompare(b.exitId));
  const winner = candidates[0], runner = candidates[1];
  const tied = candidates.filter(c => c.votes === winner.votes);
  const tiebreakers = tied.length < 2 ? [] : [
   ...(tied.some(c => period.coordinates[c.exitId].latitude !== period.coordinates[winner.exitId].latitude) ? ['latitude'] : []),
   ...(tied.some(c => period.coordinates[c.exitId].latitude === period.coordinates[winner.exitId].latitude && period.coordinates[c.exitId].longitude !== period.coordinates[winner.exitId].longitude) ? ['longitude'] : []),
   ...(tied.some(c => c.exitId === winner.exitId && c.number !== winner.number) ? ['number'] : []),
   ...(runner && runner.number === winner.number && period.coordinates[runner.exitId].latitude === period.coordinates[winner.exitId].latitude && period.coordinates[runner.exitId].longitude === period.coordinates[winner.exitId].longitude ? ['exitId'] : []),
  ];
  assignments.push({ round: assignments.length + 1, ...winner, tiebreakers });
  winning[winner.exitId] = winner.number;
  remainingExits.delete(winner.exitId); remainingNumbers.delete(winner.number);
 }
 if (new Set(Object.values(winning)).size !== exits.length) throw new Error('invalid_assignment');
 return { stationId, periodId: period.id, winning, ballots, counts, assignments, algorithmVersion: ALGORITHM_VERSION, finalized: true };
}

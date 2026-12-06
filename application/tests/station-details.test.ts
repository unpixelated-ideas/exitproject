import test from 'node:test';
import assert from 'node:assert/strict';
import { availableLanguages } from '../src/data/languages';
import { availableVotingPeriods, finalBallotDate, periodCutoff, votingState } from '../src/data/schedule';
import { archiveRows, finalizedStationAssignments, findStationDetail, stationVotingState } from '../src/domain/stationDetails';
import en from '../src/locales/en.json';
import es from '../src/locales/es.json';
import ko from '../src/locales/ko.json';

const opening = (date: string) => Date.parse(availableVotingPeriods[date].startsAt);
const close = (date: string) => periodCutoff(availableVotingPeriods[date]);
const day = 86_400_000;

test('every Archive route resolves to the existing scheduled station or complex', () => {
    const ids = new Set<string>();
    for (const row of archiveRows) {
        const detail = findStationDetail(row.id);
        assert.equal(detail?.row, row);
        assert.equal(detail.date, row.votingDate);
        assert.ok(detail.station, row.id);
        assert.ok(!ids.has(detail.station.id), row.id);
        assert.equal(detail.station.id, row.stationIds.length === 1 ? row.stationIds[0] : row.id);
        ids.add(detail.station.id);
    }
    assert.equal(ids.size, archiveRows.length);
    assert.equal(findStationDetail('missing'), undefined);
    const duplicates = archiveRows.filter(row => row.name === 'Broadway');
    assert.ok(duplicates.length > 1);
    assert.equal(new Set(duplicates.map(row => findStationDetail(row.id)?.station?.id)).size, duplicates.length);
});

test('Hunter College includes the researched stair in the Archive count and uses its existing ballot ID', () => {
    const detail = findStationDetail('complex-399');
    assert.equal(detail?.row.exits, 7);
    const exits = detail?.station?.exits;
    assert.equal(exits?.filter(exit => exit.type !== 'Elevator').length, detail?.row.exits);
    assert.equal(exits?.find(exit => exit.id === '399-40.768410--73.963875')?.type, 'Stair');
});

test('future, month, countdown, active and closed states follow existing disclosure and precise boundaries', () => {
    const date = '2027-03-08';
    const opens = opening(date);
    assert.deepEqual(stationVotingState(date, null), { kind: 'future' });
    assert.deepEqual(stationVotingState(date, opens - 40 * day), { kind: 'future' });
    assert.equal(stationVotingState(date, opens - 21 * day).kind, 'month');
    assert.equal(stationVotingState(date, opens - 7 * day - 1).kind, 'month');
    assert.deepEqual(stationVotingState(date, opens - 7 * day), {
        kind: 'countdown', opens, remaining: { days: 7, hours: 0, minutes: 0, seconds: 0 },
    });
    assert.equal(stationVotingState(date, opens - 1).kind, 'countdown');
    assert.equal(stationVotingState(date, opens).kind, 'active');
    assert.equal(stationVotingState(date, opens + 167 * 3_600_000 - 1).kind, 'active');
    assert.deepEqual(stationVotingState(date, close(date)), { kind: 'pending' });
});

test('special concealment, overlapping periods and January 2028 cutoff use the authoritative windows', () => {
    const special = '2027-04-01';
    assert.deepEqual(stationVotingState(special, opening(special) - 1), { kind: 'future' });
    assert.equal(stationVotingState(special, opening(special)).kind, 'active');
    for (const [older, newer] of [
        ['2027-01-01', '2027-01-04'], ['2027-03-29', special], [special, '2027-04-05'],
    ]) {
        const now = opening(newer);
        assert.equal(votingState(now).featured, newer);
        assert.equal(stationVotingState(older, now).kind, 'active');
        assert.equal(stationVotingState(newer, now).kind, 'active');
    }
    assert.equal(stationVotingState(finalBallotDate, Date.parse('2028-01-02T23:59:59-05:00')).kind, 'active');
    assert.equal(stationVotingState(finalBallotDate, Date.parse('2028-01-03T00:00:00-05:00')).kind, 'pending');
});

test('only a complete, finalized and exactly matched result can appear after closing', () => {
    const { station, date } = findStationDetail('complex-438')!;
    assert.ok(station && date);
    const numbered = station.exits.filter(exit => exit.type !== 'Elevator');
    const winning = Object.fromEntries(numbered.map((exit, index) => [exit.id, index + 1]));
    const record = { stationId: station.id, ballots: 1, winning, finalized: true };
    const parse = (...records: unknown[]) => finalizedStationAssignments({ [date]: records }, date, station);
    assert.deepEqual(parse(record), winning);
    assert.equal(parse({ ...record, finalized: false }), undefined);
    assert.equal(parse({ ...record, finalized: undefined }), undefined);
    assert.equal(parse({ ...record, stationId: 'wrong' }), undefined);
    assert.equal(parse({ ...record, winning: {} }), undefined);
    assert.equal(parse({ ...record, winning: { ...winning, unknown: 7 } }), undefined);
    assert.equal(parse({ ...record, winning: { ...winning, [numbered[0].id]: 2 } }), undefined);
    assert.equal(parse(record, record), undefined);
    assert.equal(finalizedStationAssignments(null, date, station), undefined);
    assert.equal(stationVotingState(date, close(date) - 1, winning).kind, 'active');
    assert.deepEqual(stationVotingState(date, close(date), winning), { kind: 'results', results: winning });
});

test('all enabled translation resources cover the station detail keys and exit types', () => {
    const resources = new Map([['en', en], ['es', es], ['ko', ko]]);
    const strings = (value: unknown, path = ''): string[] => typeof value === 'string' && value
        ? [path]
        : Object.entries(value as object).flatMap(([key, child]) => strings(child, `${path}.${key}`));
    for (const language of availableLanguages) {
        const resource = resources.get(language);
        assert.ok(resource, language);
        assert.deepEqual(strings(resource.stationDetail).sort(), strings(en.stationDetail).sort());
        assert.deepEqual(strings(resource.entranceTypes).sort(), strings(en.entranceTypes).sort());
    }
});

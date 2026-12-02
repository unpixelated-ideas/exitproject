import assert from 'node:assert/strict';
import test from 'node:test';
import { launchCountdown, launchTime, launchTimeZone } from '../src/data/launch';
import { availableVotingPeriods } from '../src/data/schedule';
import { stationProvider } from '../src/data/stations';

test('preview countdown ends at midnight in New York, regardless of device time zone', () => {
    assert.equal(new Date(launchTime).toISOString(), '2027-01-01T05:00:01.000Z');
    const eastern = new Intl.DateTimeFormat('en-US', {
        timeZone: launchTimeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit',
    });
    assert.equal(eastern.format(launchTime), '00:00');
    assert.deepEqual(launchCountdown(launchTime - 90_061_000), { days: 1, hours: 1, minutes: 1, seconds: 1 });
    assert.deepEqual(launchCountdown(launchTime - 1000), { days: 0, hours: 0, minutes: 0, seconds: 1 });
    assert.deepEqual(launchCountdown(launchTime - 1), { days: 0, hours: 0, minutes: 0, seconds: 1 });
    assert.deepEqual(launchCountdown(launchTime), { days: 0, hours: 0, minutes: 0, seconds: 0 });
    assert.deepEqual(launchCountdown(launchTime + 1000), launchCountdown(launchTime));
});

test('opening station has four practice exits and remains on the full opening ballot', () => {
    const period = availableVotingPeriods['2027-01-01'];
    const [station] = stationProvider.getStations(period.stationIds);
    assert.equal(station.id, '438');
    assert.deepEqual(station.services, ['2', '3']);
    assert.equal(station.exits.filter(exit => exit.type !== 'Elevator').length, 4);
    assert.equal(period.stationIds.length, 9);
    assert.equal(Date.parse(period.startsAt), launchTime);
    assert.equal(period.endsAt, '2027-01-08T04:59:59.000Z');
    assert.equal(availableVotingPeriods['2027-01-04'].startsAt, '2027-01-04T05:00:00.000Z');
});

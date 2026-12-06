import assert from 'node:assert/strict';
import { test } from 'node:test';
import { publishedExitLabel, usableExitLabel } from '../src/data/exitLabels';
import { stationProvider } from '../src/data/stations';
import pilot from '../research/exit-labels/pilot.json';

test('the pilot ledger covers each existing votable exit exactly once and agrees with the published labels', () => {
    const votable = stationProvider.getStations(['438', '145', '300', '235', '1'])
        .flatMap(station => station.exits.filter(exit => exit.type !== 'Elevator'));
    assert.deepEqual(pilot.map(row => row.exitId).sort(), votable.map(exit => exit.id).sort());
    for (const row of pilot) {
        const point = votable.find(exit => exit.id === row.exitId)?.coordinates;
        assert.ok(point);
        assert.ok(Math.abs(point.latitude - row.coordinates.latitude) < .000001);
        assert.ok(Math.abs(point.longitude - row.coordinates.longitude) < .000001);
        const published = publishedExitLabel(row.exitId);
        if (row.approvedForPublication) {
            assert.equal(row.verificationStatus, 'accepted');
            assert.deepEqual(published, {
                label: row.label,
                primarySource: { name: row.primarySource.name, url: row.primarySource.url },
            });
        } else {
            assert.equal(published, undefined);
        }
    }
});

test('a public label requires text and safe, named source evidence', () => {
    const valid = { label: 'Jay St & York St', primarySource: { name: 'NYC DOT', url: 'https://example.org/record' } };
    assert.equal(usableExitLabel(valid), valid);
    assert.equal(usableExitLabel({ ...valid, label: ' ' }), undefined);
    for (const url of ['', '/relative', 'javascript:alert(1)']) {
        assert.equal(usableExitLabel({ ...valid, primarySource: { ...valid.primarySource, url } }), undefined);
    }
    assert.equal(publishedExitLabel('toString'), undefined);
});

test('2027 validation covers the schedule and publishes only accepted exit labels', async () => {
    const { availableVotingPeriods } = await import('../src/data/schedule');
    const { default: january } = await import('../research/exit-labels/january.json');
    const { default: februaryMarch } = await import('../research/exit-labels/feb-march.json');
    const { default: aprilJune } = await import('../research/exit-labels/apr-jun.json');
    const { default: julyDecember } = await import('../research/exit-labels/jul-dec.json');
    const ids = Object.entries(availableVotingPeriods)
        .filter(([date]) => date.startsWith('2027-'))
        .flatMap(([, period]) => period.stationIds);
    const votable = stationProvider.getStations(ids).flatMap(station => station.exits.filter(exit => exit.type !== 'Elevator'));
    const reviewed = [...january, ...februaryMarch, ...aprilJune, ...julyDecember];
    assert.deepEqual(reviewed.map(row => row.exitId).sort(), votable.map(exit => exit.id).sort());
    for (const row of reviewed) {
        const published = publishedExitLabel(row.exitId);
        if (!row.approvedForPublication) {
            assert.equal(published, undefined, row.exitId);
            continue;
        }
        assert.equal(row.verificationStatus, 'accepted', row.exitId);
        assert.equal(published?.label, row.label, row.exitId);
        assert.equal(published?.primarySource.url, row.primarySource?.url, row.exitId);
    }
});

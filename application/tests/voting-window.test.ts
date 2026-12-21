import test from 'node:test';
import assert from 'node:assert/strict';
import { nextVotingBoundary, nextVotingOpening, votingState } from '../src/data/schedule';
import { launchCountdown } from '../src/data/launch';
import { availableLanguages } from '../src/data/languages';
import en from '../src/locales/en.json';
import es from '../src/locales/es.json';
import ko from '../src/locales/ko.json';

const scenarios = [
    ['2027-01-01T05:00:00Z', undefined, undefined],
    ['2027-01-01T05:00:01Z', '01-01', undefined],
    ['2027-01-03T12:00:00Z', '01-01', undefined],
    ['2027-01-04T05:00:00Z', '01-04', '01-01'],
    ['2027-01-08T04:59:59.999Z', '01-04', '01-01'],
    ['2027-01-08T05:00:00Z', '01-04', undefined],
    ['2027-03-31T12:00:00Z', '03-29', undefined],
    ['2027-04-01T04:00:00Z', '03-29', undefined],
    ['2027-04-01T04:00:01Z', '04-01', '03-29'],
    ['2027-04-05T03:59:59.999Z', '04-01', '03-29'],
    ['2027-04-05T04:00:00Z', '04-05', '04-01'],
    ['2027-04-08T03:59:59.999Z', '04-05', '04-01'],
    ['2027-04-08T04:00:00Z', '04-05', undefined],
    ['2027-12-31T12:00:00Z', '12-27', undefined],
    ['2028-01-01T05:00:00Z', '12-27', undefined, true],
    ['2028-01-03T04:59:59.999Z', '12-27', undefined, true],
    ['2028-01-03T05:00:00Z', undefined, undefined, false, true],
] as const;

test('all exceptional transitions separate featured and eligible ballots', () => {
    for (const [iso, featured, additional, reminder, concluded] of scenarios) {
        const now = Date.parse(iso);
        const state = votingState(now);
        assert.deepEqual(state.open, [featured, additional].filter(Boolean).map(date => `2027-${date}`), iso);
        assert.equal(state.featured, featured && `2027-${featured}`, iso);
        assert.deepEqual(state.additional, additional ? [`2027-${additional}`] : [], iso);
        assert.equal(state.finalReminder, !!reminder, iso);
        assert.equal(state.concluded, !!concluded, iso);
        assert.ok(nextVotingBoundary(now) > now, iso);
    }
    assert.equal(nextVotingBoundary(Date.parse(scenarios[7][0])), Date.parse(scenarios[8][0]));
});

test('final countdown targets the first instant voting is closed', () => {
    const now = Date.parse('2028-01-01T05:00:00Z');
    const { finalCutoff } = votingState(now);
    assert.equal(finalCutoff, Date.parse('2028-01-03T05:00:00Z'));
    assert.equal(launchCountdown(now, finalCutoff).days, 2);
    assert.equal(launchCountdown(finalCutoff - 1, finalCutoff).seconds, 1);
    assert.equal(launchCountdown(finalCutoff + 1000, finalCutoff).seconds, 0);
});

test('all enabled languages provide every voting-window string and interpolation', () => {
    const resources = { en, es, ko };
    assert.deepEqual(Object.keys(resources).sort(), [...availableLanguages].sort());
    function compare(source: Record<string, unknown>, localized: Record<string, unknown>) {
        assert.deepEqual(Object.keys(localized).sort(), Object.keys(source).sort());
        for (const [key, value] of Object.entries(source)) {
            const translation = localized[key];
            if (typeof value === 'string') {
                assert.equal(typeof translation, 'string', key);
                assert.ok((translation as string).trim());
                assert.doesNotMatch(translation as string, /—/);
                assert.deepEqual((translation as string).match(/{{\w+}}/g)?.sort(), value.match(/{{\w+}}/g)?.sort(), key);
            } else compare(value as Record<string, unknown>, translation as Record<string, unknown>);
        }
    }
    for (const locale of Object.values(resources)) compare(en.votingWindow, locale.votingWindow);
});

test('confirmation counts down to the next opening, skipping closing times', () => {
    assert.equal(nextVotingOpening(Date.parse('2027-01-01T05:00:01Z')), Date.parse('2027-01-04T05:00:00Z'));
    assert.equal(nextVotingOpening(Date.parse('2027-01-04T05:00:00Z')), Date.parse('2027-01-11T05:00:00Z'));
    assert.equal(nextVotingOpening(Date.parse('2027-03-31T12:00:00Z')), Date.parse('2027-04-01T04:00:01Z'));
    assert.equal(nextVotingOpening(Date.parse('2027-12-27T05:00:00Z')), undefined);
});

import { ballotOpeningTime, easternMidnight } from './launch';
import { stations, january4Stations, april1Stations, remainingStations } from './stations';
import type { ScheduleProvider, VotingPeriod } from '../domain/types';
export const demoPeriod: VotingPeriod = { id: 'demo-ballot-v2', title: { en: 'Number the exits', ko: '출구 번호 정하기' }, ...periodWindow('2027-01-01'), stationIds: stations.map(station => station.id), mock: true };
// All nine January 1 stations are available in this opening ballot.
export const openingStationCount = demoPeriod.stationIds.length;
export const scheduleProvider: ScheduleProvider = {
    getActivePeriod: () => demoPeriod,
    getArchive: () => [{ period: { id: 'demo-archive-v1', title: { en: 'Previous voting period', ko: '이전 투표 기간' }, startsAt: '2025-12-01T00:00:00Z', endsAt: '2025-12-10T00:00:00Z', stationIds: ['mock-alder'], mock: true }, results: [{ stationId: 'mock-alder', winning: { 'alder-portal-a': 1, 'alder-portal-b': 2, 'alder-portal-c': 3, 'alder-portal-d': 4 }, ballots: 128, percentage: 62.5, alternatives: [] }] }]
};

// Every scheduled date has a complete ballot; April 1 is a separate special event.
export const votingPeriodDates = ['2027-01-01', '2027-04-01', ...Array.from({ length: 52 }, (_, week) => new Date(Date.UTC(2027, 0, 4 + week * 7)).toISOString().slice(0, 10))].sort();

export const january4Period: VotingPeriod = {
    id: 'ballot-2027-01-04-v1', title: demoPeriod.title,
    ...periodWindow('2027-01-04'),
    stationIds: january4Stations.map(station => station.id), mock: true,
};
export const april1Period: VotingPeriod = {
    id: 'ballot-2027-04-01-v1', title: { en: 'April 1 special · Number the exits', ko: '4월 1일 특별 투표 · 출구 번호 정하기' },
    ...periodWindow('2027-04-01'),
    stationIds: april1Stations.map(station => station.id), specialEvent: { kind: 'april-fools' }, mock: true,
};
export const availableVotingPeriods: Record<string, VotingPeriod> = {
    '2027-01-01': demoPeriod, '2027-01-04': january4Period, '2027-04-01': april1Period,
};

for (const date of votingPeriodDates) {
    if (availableVotingPeriods[date]) continue;
    const stationIds = remainingStations.filter(station => station.metadata?.votingDate === date).map(station => station.id);
    if (!stationIds.length) throw new Error(`Missing ballot stations for ${date}`);
    availableVotingPeriods[date] = {
        id: `ballot-${date}-v1`, title: demoPeriod.title,
        ...periodWindow(date),
        stationIds, mock: true,
    };
}

function periodWindow(date: string) {
    const endDate = new Date(Date.parse(`${date}T00:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
    return {
        startsAt: new Date(ballotOpeningTime(date)).toISOString(),
        endsAt: new Date(easternMidnight(endDate) - 1000).toISOString(),
    };
}

export function periodCutoff(period: VotingPeriod) {
    return Date.parse(period.endsAt) + 1000;
}

export function periodStatus(period: VotingPeriod, now: number) {
    if (now < Date.parse(period.startsAt)) return 'upcoming';
    return now < periodCutoff(period) ? 'open' : 'closed';
}

export const finalBallotDate = votingPeriodDates.at(-1)!;
const finalCutoff = periodCutoff(availableVotingPeriods[finalBallotDate]);
const finalReminder = easternMidnight('2028-01-01');

export function votingState(now: number) {
    const open = votingPeriodDates.filter(date => periodStatus(availableVotingPeriods[date], now) === 'open').reverse();
    const [featured, ...additional] = open;
    return { open, featured, additional, concluded: now >= finalCutoff,
        finalReminder: now >= finalReminder && now < finalCutoff, finalCutoff };
}

const openings = votingPeriodDates.map(date => Date.parse(availableVotingPeriods[date].startsAt));

export function nextVotingOpening(now: number) {
    return openings.find(opening => opening > now);
}

const boundaries = votingPeriodDates.flatMap(date => {
    const period = availableVotingPeriods[date];
    return [Date.parse(period.startsAt), periodCutoff(period)];
}).concat(finalReminder).sort((a, b) => a - b);

export function nextVotingBoundary(now: number) {
    return boundaries.find(boundary => boundary > now) ?? Infinity;
}

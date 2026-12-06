import directory from '../data/archive-directory.json';
import { launchCountdown } from '../data/launch';
import { availableVotingPeriods, periodStatus } from '../data/schedule';
import { allScheduledStations } from '../data/stations';
import type { ArchiveRow } from './archive';
import { archiveDateVisibility } from './archiveDates';
import type { Assignments, Station } from './types';
import { isComplete } from './voting';

export const archiveRows: ArchiveRow[] = directory.rows;
const stationsById = new Map(allScheduledStations.map(station => [station.id, station]));
const rowsById = new Map(archiveRows.map(row => [row.id, row]));
const datesByStation = new Map(Object.entries(availableVotingPeriods)
    .flatMap(([date, period]) => period.stationIds.map(id => [id, date] as const)));

export function findStationDetail(id: string) {
    const row = rowsById.get(id);
    if (!row) return;
    const station = stationsById.get(row.id) ??
        (row.stationIds.length === 1 ? stationsById.get(row.stationIds[0]) : undefined);
    return { row, station, date: station && datesByStation.get(station.id) };
}

export function stationVotingState(date: string | undefined, now: number | null, results?: Assignments) {
    const period = date && Object.hasOwn(availableVotingPeriods, date) ? availableVotingPeriods[date] : undefined;
    if (!date || !period || now === null) return { kind: 'future' } as const;
    const status = periodStatus(period, now);
    if (status === 'open') return { kind: 'active', date, closes: Date.parse(period.endsAt) } as const;
    if (status === 'closed') return results ? { kind: 'results', results } as const : { kind: 'pending' } as const;

    const visibility = archiveDateVisibility(date, new Date(now));
    if (visibility === 'hidden') return { kind: 'future' } as const;
    const opens = Date.parse(period.startsAt);
    if (visibility === 'full' && opens - now <= 7 * 86_400_000) {
        return { kind: 'countdown', opens, remaining: launchCountdown(now, opens) } as const;
    }
    return { kind: 'month', opens } as const;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function finalizedStationAssignments(publication: unknown, date: string, station: Station): Assignments | undefined {
    if (!isRecord(publication) || !Object.hasOwn(publication, date)) return;
    const records = publication[date];
    if (!Array.isArray(records)) return;
    const matches = records.filter(record => isRecord(record) && record.stationId === station.id);
    if (matches.length !== 1) return;
    const { finalized, winning } = matches[0];
    if (finalized !== true || !isRecord(winning)) return;
    const numberedExits = station.exits.filter(exit => exit.type !== 'Elevator');
    const assignments: Assignments = {};
    for (const exit of numberedExits) {
        const number = Object.hasOwn(winning, exit.id) ? winning[exit.id] : undefined;
        if (typeof number !== 'number') return;
        assignments[exit.id] = number;
    }
    if (Object.keys(winning).length === numberedExits.length &&
        isComplete({ ...station, exits: numberedExits }, assignments)) return assignments;
}

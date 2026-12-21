import type { Assignments } from './types';

export type Place = { name: string; address: string };
export function publicPlaces(payload: unknown, assignments: Assignments): Map<string, Place> {
    const places = new Map<string, Place>();
    if (!payload || typeof payload !== 'object' || !('environment' in payload) || payload.environment !== 'production'
        || !('places' in payload) || !Array.isArray(payload.places)) return places;
    for (const row of payload.places) {
        if (!row || typeof row.exitId !== 'string' || !Object.hasOwn(assignments, row.exitId)
            || typeof row.name !== 'string' || !row.name.trim() || typeof row.address !== 'string' || !row.address.trim()) continue;
        places.set(row.exitId, { name: row.name, address: row.address });
    }
    return places;
}

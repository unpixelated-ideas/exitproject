// Generate authoritative validation data from the existing voting calendar.
// This prepares data only. It does not deploy or open voting.
import { writeFileSync } from 'node:fs';
import { launchTimeZone } from '../../application/src/data/launch.ts';
import { availableVotingPeriods, periodCutoff } from '../../application/src/data/schedule.ts';
import { stationProvider } from '../../application/src/data/stations.ts';
const periods = Object.fromEntries(Object.entries(availableVotingPeriods).map(([date, period]) => [date, {
    id: date,
    startsAt: period.startsAt,
    // Existing endsAt values are inclusive to the final second. Use an exclusive
    // midnight boundary so the final 999 milliseconds also remain eligible.
    closesAt: new Date(periodCutoff(period)).toISOString(),
    stations: Object.fromEntries(stationProvider.getStations(period.stationIds).map(station => [station.id,
        station.exits.filter(exit => exit.type !== 'Elevator').map(exit => exit.id)])),
    coordinates: Object.fromEntries(stationProvider.getStations(period.stationIds).flatMap(station =>
        station.exits.filter(exit => exit.type !== 'Elevator').map(exit => [exit.id, exit.coordinates]))),
}]));
writeFileSync(new URL('./manifest.json', import.meta.url), JSON.stringify({ timeZone: launchTimeZone, periods }, null, 2) + '\n');

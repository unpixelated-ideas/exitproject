import { availableVotingPeriods } from '../../src/data/schedule';
import { stationProvider } from '../../src/data/stations';

const months = process.argv.slice(2);
const inventory = Object.entries(availableVotingPeriods)
    .filter(([date]) => months.length ? months.includes(date.slice(0, 7)) : date.startsWith('2027-01-'))
    .sort(([left], [right]) => left.localeCompare(right))
    .flatMap(([date, period]) => stationProvider.getStations(period.stationIds).map(station => ({
        date,
        ...station,
        exits: station.exits.filter(exit => exit.type !== 'Elevator'),
    })));

console.log(JSON.stringify(inventory, null, 2));

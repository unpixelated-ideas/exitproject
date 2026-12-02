export const launchTimeZone = 'America/New_York';

const easternOffset = new Intl.DateTimeFormat('en', {
    timeZone: launchTimeZone, timeZoneName: 'shortOffset',
});

// These ballot boundaries are at Eastern midnight, away from DST clock changes.
export function easternMidnight(date: string): number {
    const midnight = Date.parse(`${date}T00:00:00Z`);
    const offset = easternOffset.formatToParts(midnight).find(part => part.type === 'timeZoneName')!.value;
    return midnight - Number(offset.slice(3)) * 3_600_000;
}

export function ballotOpeningTime(date: string): number {
    const delayed = date === '2027-01-01' || date === '2027-04-01';
    return easternMidnight(date) + (delayed ? 1000 : 0);
}

export const launchTime = ballotOpeningTime('2027-01-01');

export function launchCountdown(now: number, deadline = launchTime) {
    const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
    return {
        days: Math.floor(seconds / 86400),
        hours: Math.floor(seconds / 3600) % 24,
        minutes: Math.floor(seconds / 60) % 60,
        seconds: seconds % 60,
    };
}

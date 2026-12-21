export type LocalizedText = {
    en: string;
    ko: string;
    es?: string;
};
export interface Exit {
    accessDirection?: "entranceOnly" | "exitOnly";
    type?: "Stair" | "Elevator" | "Ramp" | "Station House" | "Stair/Escalator" | "Escalator" | "Easement - Street" | "Easement - Passage" | "Underpass" | "Walkway" | "Overpass" | "Stair/Ramp" | "Stair/Ramp/Walkway";
    id: string;
    description: LocalizedText;
    coordinates?: {
        latitude: number;
        longitude: number;
    };
    accessibility?: {
        stepFree?: boolean;
        notes?: string;
    };
    metadata?: Record<string, unknown>;
}
export interface Station {
    stationId?: string;
    gtfsStopId?: string;
    id: string;
    name: LocalizedText;
    services: string[];
    exits: Exit[];
    metadata?: Record<string, unknown>;
}
export interface VotingPeriod {
    id: string;
    title: LocalizedText;
    sequence?: number;
    startsAt: string;
    endsAt: string;
    stationIds: string[];
    specialEvent?: {
        kind: string;
    };
    mock: boolean;
}
export type Assignments = Record<string, number>;
export type Ballot = Record<string, Assignments>;
export interface StationResult {
    stationId: string;
    winning: Assignments;
    ballots: number;
    percentage?: number;
    distributions?: Record<string, Record<number, number>>;
    alternatives?: {
        assignments: Assignments;
        percentage: number;
    }[];
}
export interface ArchivePeriod {
    period: VotingPeriod;
    results: StationResult[];
}
export interface StationProvider {
    getStations(ids: string[]): Station[];
}
export interface ScheduleProvider {
    getActivePeriod(): VotingPeriod;
    getArchive(): ArchivePeriod[];
}
export type NominationEntry = { stationId: string; name: string };
export type NominationSender = (entries: NominationEntry[]) => Promise<'saved' | 'closed' | 'conflict' | 'failed'>;
export interface SubmissionService {
    submit(period: VotingPeriod, stations: Station[], ballot: Ballot, turnstileToken?: string): Promise<{
        receipt: string;
        nominate?: NominationSender;
    }>;
}

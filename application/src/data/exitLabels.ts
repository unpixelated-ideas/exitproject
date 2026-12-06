import openStreetMapLabels from './openstreetmap-exit-labels.json';
import publishedLabels from './published-exit-labels.json';

export interface ExitLabelSource {
    name: string;
    url: string;
    originalText?: string;
    recordId?: string;
}

export interface PublishedExitLabel {
    label: string;
    primarySource: Pick<ExitLabelSource, 'name' | 'url'>;
}

// Keep the research ledger outside the client bundle. Publication is an
// explicit export of accepted and approved records into this allowlist.
export interface ExitLabelResearch extends PublishedExitLabel {
    exitId: string;
    primarySource: ExitLabelSource;
    supplementarySources: ExitLabelSource[];
    verificationStatus: 'accepted' | 'needs review' | 'unresolved';
    verificationMethod: string;
    lastVerified: string;
    researchNotes: string;
    approvedForPublication: boolean;
}

const published: Readonly<Record<string, PublishedExitLabel>> = { ...publishedLabels, ...openStreetMapLabels.labels };

export function usableExitLabel(record?: PublishedExitLabel): PublishedExitLabel | undefined {
    if (!record?.label.trim() || !record.primarySource?.name.trim()) return;
    try {
        const { protocol } = new URL(record.primarySource.url);
        if (protocol === 'https:' || protocol === 'http:') return record;
    } catch {
        // Missing or invalid evidence suppresses the entire label.
    }
}

export function publishedExitLabel(exitId: string) {
    return Object.hasOwn(published, exitId) ? usableExitLabel(published[exitId]) : undefined;
}

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { availableVotingPeriods } from '../data/schedule';
import { stationProvider } from '../data/stations';
import { publishedExitLabel, type PublishedExitLabel } from '../data/exitLabels';
import type { Assignments } from '../domain/types';
import { ExitEditor } from './ExitEditor';
import { StationMap } from './StationMap';
import januaryLabels from '../../research/exit-labels/january.json';
import februaryMarchLabels from '../../research/exit-labels/feb-march.json';
import aprilJuneLabels from '../../research/exit-labels/apr-jun.json';
import julyDecemberLabels from '../../research/exit-labels/jul-dec.json';
import './exit-label-preview.css';

const scheduledStationIds = Object.entries(availableVotingPeriods)
    .filter(([date]) => date.startsWith('2027-'))
    .sort(([left], [right]) => left.localeCompare(right))
    .flatMap(([, period]) => period.stationIds);
const previewStations = stationProvider.getStations([...new Set([...scheduledStationIds, '145', '300', '235', '1'])]);

const manualStationIds = new Set(
    [...januaryLabels, ...februaryMarchLabels, ...aprilJuneLabels, ...julyDecemberLabels]
        .filter(record => record.approvedForPublication && publishedExitLabel(record.exitId)
            && (record.primarySource?.name === 'Independently researched'
                || record.primarySource?.name === 'Google Maps'
                || record.verificationMethod?.startsWith('Manual review of independently documented')))
        .map(record => record.stationId),
);
const manualStations = previewStations.filter(station => manualStationIds.has(station.id));

type ReviewDecision = 'approved' | 'flagged';
type ReviewDecisions = Partial<Record<string, ReviewDecision>>;
const reviewKey = 'exit-label-preview-reviews';

export default function ExitLabelPreview() {
    const { t, i18n } = useTranslation();
    const [scenario, setScenario] = useState('all');
    const [rtl, setRtl] = useState(false);
    const [manualOnly, setManualOnly] = useState(false);
    const reviewStations = manualOnly ? manualStations : previewStations;
    const [decisions, setDecisions] = useState<ReviewDecisions>(() => {
        try {
            return JSON.parse(localStorage.getItem(reviewKey) ?? '{}') ?? {};
        } catch {
            return {};
        }
    });
    const [storageFailed, setStorageFailed] = useState(false);
    const [stationId, setStationId] = useState(() => {
        const requested = new URLSearchParams(window.location.hash.split('?')[1]).get('station');
        return previewStations.find(item => item.id === requested)?.id ?? previewStations.find(item => !decisions[item.id])?.id ?? scheduledStationIds[0];
    });
    const station = previewStations.find(item => item.id === stationId)!;
    const [selected, setSelected] = useState<string | undefined>(station.exits.find(exit => exit.type !== 'Elevator')?.id);
    const [assignments, setAssignments] = useState<Assignments>({});
    const accepted = station.exits.flatMap(exit => {
        const label = publishedExitLabel(exit.id);
        return exit.type !== 'Elevator' && label ? [{ ...label, exitId: exit.id }] : [];
    });
    const sample = accepted[0];
    const scenarios: Record<string, Readonly<Record<string, PublishedExitLabel>>> = {
        all: Object.fromEntries(accepted.map(row => [row.exitId, row])),
        mixed: sample ? { [sample.exitId]: sample } : {},
        none: {},
        long: sample ? { [sample.exitId]: { ...sample, label: `${sample.label}, between the station entrance and the adjoining public plaza along the avenue` } } : {},
        duplicate: sample ? Object.fromEntries(station.exits.filter(exit => exit.type !== 'Elevator').slice(0, 2).map(exit => [exit.id, sample])) : {},
    };
    const previewLabels = scenarios[scenario];
    const localizedStation = useMemo(() => ({
        ...station,
        exits: station.exits.filter(exit => exit.type !== 'Elevator').map(exit => ({
            ...exit,
            description: {
                en: exit.description.en.replace(/ · [A-Z]+$/, ''),
                ko: exit.description.ko.replace(/ · [A-Z]+$/, ''),
                es: t(`entranceTypes.${exit.type}`),
            },
        })),
    }), [station, t]);
    const stationIndex = reviewStations.indexOf(station);
    const nextStation = reviewStations[stationIndex + 1];
    const flaggedCount = reviewStations.filter(item => decisions[item.id] === 'flagged').length;
    const approvedCount = reviewStations.filter(item => decisions[item.id] === 'approved').length;

    function selectStation(next: typeof station) {
        setStationId(next.id);
        setAssignments({});
        setSelected(next.exits.find(exit => exit.type !== 'Elevator')?.id);
        setScenario('all');
    }

    function filterManualStations(enabled: boolean) {
        setManualOnly(enabled);
        if (enabled && !manualStationIds.has(stationId)) {
            const next = manualStations.find(item => !decisions[item.id]) ?? manualStations[0];
            selectStation(next);
        }
    }

    function saveDecisions(updated: ReviewDecisions) {
        setDecisions(updated);
        try {
            localStorage.setItem(reviewKey, JSON.stringify(updated));
            setStorageFailed(false);
        } catch {
            setStorageFailed(true);
        }
    }

    function resetReview() {
        if (Object.keys(decisions).length && !window.confirm('Clear all station approvals and flags?')) return;
        saveDecisions({});
        selectStation(reviewStations[0]);
        window.scrollTo(0, 0);
    }

    function recordDecision(decision: ReviewDecision) {
        saveDecisions({ ...decisions, [stationId]: decision });
        if (nextStation) {
            selectStation(nextStation);
            window.scrollTo(0, 0);
        }
    }

    return <section className="ballot-panel exit-label-preview">
        <div className="exit-preview-heading">
            <h2>Exit label preview</h2>
            <details className="exit-preview-settings" onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
            }} onKeyDown={event => {
                if (event.key !== 'Escape' || !event.currentTarget.open) return;
                event.currentTarget.open = false;
                event.currentTarget.querySelector('summary')?.focus();
            }}>
                <summary aria-label="Preview settings" title="Preview settings">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 7h16M4 12h16M4 17h16M8 5v4m8 1v4m-6 1v4"/>
                    </svg>
                </summary>
                <div className="exit-preview-controls exit-preview-settings-panel">
                    <label>Scenario
                        <select value={scenario} onChange={event => setScenario(event.target.value)}>
                            <option value="mixed">Labeled and unlabeled exits</option>
                            <option value="all">All validated labels</option>
                            <option value="none">No labels</option>
                            <option value="long">Long sample label</option>
                            <option value="duplicate">Duplicate sample labels</option>
                        </select>
                    </label>
                    <label><input type="checkbox" checked={rtl} onChange={event => setRtl(event.target.checked)}/> Right-to-left layout</label>
                    <label><input type="checkbox" checked={manualOnly} disabled={!manualStations.length}
                        onChange={event => filterManualStations(event.target.checked)}/> Manually resolved stations only</label>
                    <button type="button" className="exit-preview-reset" onClick={resetReview}>Reset review progress</button>
                </div>
            </details>
        </div>
        <p>Validated labels · Local number selections</p>
        <div className="exit-preview-controls">
            <label>Station
                <select value={stationId} onChange={event => {
                    const next = reviewStations.find(item => item.id === event.target.value);
                    if (next) selectStation(next);
                }}>
                    {reviewStations.map(item => <option value={item.id} key={item.id}>
                        {item.name.en} ({item.services.join(', ')}){decisions[item.id] === 'flagged' ? ' · Flagged' : decisions[item.id] === 'approved' ? ' · Approved' : ''}
                    </option>)}
                </select>
            </label>
        </div>
        <div className="voting-grid" dir={rtl ? 'rtl' : i18n.dir()}>
            <StationMap station={localizedStation} assignments={assignments} selectedExitId={selected}
                onSelectExit={setSelected} previewLabels={previewLabels}/>
            <ExitEditor station={localizedStation} assignments={assignments} selected={selected}
                onSelect={setSelected} previewLabels={previewLabels} practice
                onAssign={(id, number) => setAssignments(previous => {
                    const next = { ...previous };
                    if (number === undefined) delete next[id];
                    else next[id] = number;
                    return next;
                })}/>
        </div>
        <div className="exit-preview-review" role="group" aria-label="Station review">
            <button type="button" className="exit-preview-flag" aria-label="Flag for review" title="Flag for review"
                onClick={() => recordDecision('flagged')}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
            </button>
            <div role="status">
                <div>Station {stationIndex + 1} of {reviewStations.length}</div>
                <small>{approvedCount} approved · {flaggedCount} flagged
                    {!nextStation && decisions[stationId] && ' · End of list'}</small>
                {storageFailed && <div>Decisions will last until you leave this page.</div>}
            </div>
            <button type="button" className="exit-preview-approve" aria-label="Approve station" title="Approve station"
                onClick={() => recordDecision('approved')}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>
            </button>
        </div>
    </section>;
}

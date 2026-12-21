import { productionApi } from '../services/productionVoting';
import { memo, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { launchTimeZone } from '../data/launch';
import { useRecognition } from '../state/useRecognition';
import type { Place } from '../domain/recognition';
import { votingState } from '../data/schedule';
import { groupArchiveServices } from '../domain/archive';
import { finalizedStationAssignments, findStationDetail, stationVotingState } from '../domain/stationDetails';
import type { Assignments, Exit, Station } from '../domain/types';
import type { VotingClock } from '../state/useVotingClock';
import { ExitLabel } from './ExitLabel';
import { InterfaceIcon } from './InterfaceIcon';
import { Countdown } from './LaunchPreview';
import { ServiceBullet } from './ServiceBullet';
import { StationMap } from './StationMap';
import { detailExitIcon, detailExitText, stationText } from './stationExitDisplay';
import './station-detail.css';

const unnumbered: Assignments = {};
const icons = { future: 'calendar', month: 'calendar', countdown: 'clock', active: 'ballot', pending: 'clock', results: 'check' } as const;

function useFinalizedResults(station: Station | undefined, date: string | undefined, closed: boolean) {
    const [results, setResults] = useState<Assignments>();
    useEffect(() => {
        if (!station || !date || !closed) return;
        const controller = new AbortController();
        let retry: ReturnType<typeof setTimeout>;
        async function load(station: Station, date: string) {
            try {
                const response = await fetch(`${productionApi}/results?periodId=${encodeURIComponent(date)}&stationId=${encodeURIComponent(station.id)}`, {
                    cache: 'no-cache', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]),
                });
                const data = response.ok ? await response.json() : undefined;
                const results = data?.result ? finalizedStationAssignments({ [date]: [data.result] }, date, station) : undefined;
                if (controller.signal.aborted) return;
                if (results) {
                    setResults(results);
                    return;
                }
            } catch {
                // A publication may be temporarily unavailable.
            }
            if (!controller.signal.aborted) retry = setTimeout(() => void load(station, date), 60_000);
        }
        void load(station, date);
        return () => { controller.abort(); clearTimeout(retry); };
    }, [station, date, closed]);
    return results;
}

export default function StationDetail({ id, clock }: { id: string; clock: VotingClock }) {
    const { t, i18n } = useTranslation();
    const detail = useMemo(() => findStationDetail(id), [id]);
    const station = detail?.station;
    const locale = i18n.resolvedLanguage;
    const [copied, setCopied] = useState('');
    async function shareStation() {
        const url = location.href;
        try {
            if (navigator.share) await navigator.share({ title: document.title, url });
            else {
                await navigator.clipboard.writeText(url);
                setCopied(url);
            }
        } catch (error) {
            if (!(error instanceof DOMException && error.name === 'AbortError')) window.prompt(t('controls.shareLink'), url);
        }
    }
    const name = station ? stationText(station.name, locale) : detail?.row.name;
    const [selected, setSelected] = useState<string>();
    const sample = import.meta.env.DEV && station?.id === '443' &&
        new URLSearchParams(location.search).get('recognition') === 'sample';
    const now = sample ? Date.UTC(2028, 1) : clock.now;
    const offline = clock.offline;
    const date = detail?.date;
    const closed = stationVotingState(date, now).kind === 'pending';
    const published = useFinalizedResults(station, date, closed && !sample);
    const example = useMemo(() => {
        if (!sample || !station || !date) return;
        const exits = station.exits.filter(e => e.type !== 'Elevator');
        const winning = Object.fromEntries(exits.map((e,i) => [e.id, exits.length - i]));
        return {
            results: finalizedStationAssignments({ [date]: [{ stationId: station.id, finalized: true, winning }] }, date, station),
            places: new Map([[exits[0].id, { name: 'Corner Books', address: '1 Sample Street, Bronx' }]]),
        };
    }, [sample, station, date]);
    const results = example?.results ?? published;
    const state = stationVotingState(date, now, results);
    const places = useRecognition(date, station?.id, state.kind === 'results' ? published : undefined);
    const assignments = state.kind === 'results' ? state.results : unnumbered;

    useEffect(() => {
        const brand = t('brand');
        const title = name ? t('stationDetail.title', { station: name, brand }) : t('stationDetail.defaultTitle', { brand });
        const description = name ? t('stationDetail.shareDescription', { station: name }) : t('stationDetail.defaultTitle', { brand });
        document.title = title;
        for (const [selector, value] of [
            ['meta[property="og:title"]', title], ['meta[name="twitter:title"]', title],
            ['meta[name="description"]', description], ['meta[property="og:description"]', description],
            ['meta[name="twitter:description"]', description],
        ]) document.querySelector(selector)?.setAttribute('content', value);
    }, [name, t]);

    const back = <a className="text-link station-detail-back" href="#/archive">
        <InterfaceIcon name="arrow" />{t('stationDetail.back')}
    </a>;
    if (!detail || !name) return <section className="content-panel">{back}<h1>{t('stationDetail.notFound')}</h1></section>;

    const stationName = `\u2068${name}\u2069`;
    const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: launchTimeZone });
    const month = state.kind === 'month' ? new Intl.DateTimeFormat(locale, { month: 'long', timeZone: launchTimeZone }).format(state.opens) : undefined;
    const day = state.kind === 'countdown' ? dateFormat.format(state.opens) : undefined;
    const kind = state.kind;
    const featured = kind === 'active' && now !== null && votingState(now).featured === state.date;
    const services = [...new Set([...detail.row.regularServices, ...detail.row.nightServices, ...(station?.services ?? [])])];
    return <article className="content-panel station-detail">
        {sample && <p role="note">{t('nomination.sample')}</p>}
        <div className="station-links">{back}
            <button onClick={shareStation} aria-live="polite">{t(copied === location.href ? 'controls.copied' : 'controls.shareLink')}</button>
        </div>
        <div className="station-detail-heading">
            <h1><bdi>{name}</bdi></h1>
            <span className="archive-services" dir="ltr">
                {groupArchiveServices(services).map(group => <span className="archive-service-group" key={group.join('')}>
                    {group.map(service => <ServiceBullet key={service} id={service} />)}
                </span>)}
            </span>
        </div>
        <div className={`station-detail-status state-${kind}`} role="status">
            <InterfaceIcon name={icons[kind]} />
            <span>{t(`stationDetail.${kind}.status`, { month })}</span>
            {kind === 'active' && <span className="muted">{t('stationDetail.closes', { date: dateFormat.format(state.closes) })}</span>}
        </div>
        <div className="station-detail-grid">
            <section className={`station-detail-notice state-${kind}`} aria-labelledby="station-voting-notice">
                <InterfaceIcon name={icons[kind]} />
                <div>
                    <h2 id="station-voting-notice">{t(`stationDetail.${kind}.heading`, { station: stationName, month })}</h2>
                    <p>{t(`stationDetail.${kind}.body`, { station: stationName, month, date: day })}</p>
                    {now === null && <p className="muted" role="status">{t(offline ? 'productionVoting.unavailable' : 'votingWindow.loading')}</p>}
                    {kind === 'countdown' && now !== null && <Countdown now={now} deadline={state.opens} label={t('stationDetail.countdown.label')} />}
                    {kind === 'active' && <a className="primary station-detail-vote" href={featured ? '#/' : `#/ballot/${state.date}`}>
                        {t('stationDetail.active.action')}
                    </a>}
                    {kind === 'results' && <p className="muted">{t('stationDetail.results.disclaimer')}</p>}
                </div>
            </section>
            <div className="station-detail-map">
                {station ? <StationMap station={station} assignments={assignments} selectedExitId={selected} readOnly detail
                    onSelectExit={exitId => {
                        setSelected(exitId);
                        document.getElementById(`location-${exitId}`)?.focus();
                    }} /> : <p>{t('mapUnavailable')}</p>}
            </div>
            <StationExitList places={kind === 'results' ? example?.places ?? places : undefined} station={station} assignments={assignments} selected={selected} onSelect={setSelected} />
        </div>
    </article>;
}

const StationExitList = memo(function StationExitList({ station, assignments, selected, onSelect, places }: {
    places?: Map<string, Place>;
    station?: Station;
    assignments: Assignments;
    selected?: string;
    onSelect: (id: string) => void;
}) {
    const { t, i18n } = useTranslation();
    const formatter = new Intl.NumberFormat(i18n.resolvedLanguage);
    const locations = station?.exits ?? [];
    const elevators = locations.filter(exit => exit.type === 'Elevator');
    const exits = locations.filter(exit => exit.type !== 'Elevator').sort((a, b) =>
        (assignments[a.id] ?? Number.MAX_SAFE_INTEGER) - (assignments[b.id] ?? Number.MAX_SAFE_INTEGER));
    const hasOpenStreetMapLabels = locations.some(exit =>
        detailExitText(exit, t, i18n.resolvedLanguage).location?.primarySource.name === 'OpenStreetMap');

    function renderLocations(items: Exit[]) {
        return <ul role="list">{items.map(exit => {
            const number = assignments[exit.id];
            const { description, location, accessibleName } = detailExitText(exit, t, i18n.resolvedLanguage, number);
            const place = number === undefined ? undefined : places?.get(exit.id);
            const directions = place && exit.coordinates && new URLSearchParams({
                api: '1', origin: exit.coordinates.latitude + ',' + exit.coordinates.longitude,
                destination: place.address, travelmode: 'walking',
            });
            const keyboardTarget = Boolean(exit.coordinates);
            const contents = <>
                <span className={`station-detail-exit-badge${number === undefined ? '' : ' numbered'}`} aria-hidden="true">
                    {number === undefined ? <InterfaceIcon name={detailExitIcon(exit)} /> : <bdi>{formatter.format(number)}</bdi>}
                </span>
                <span dir="auto">{description}{location && <bdi className="station-detail-location">{location.label}</bdi>}</span>
            </>;
            return <li key={exit.id} className={selected === exit.id ? 'is-selected' : undefined}>
                {keyboardTarget
                    ? <button type="button" id={`location-${exit.id}`} className="station-detail-exit"
                        aria-pressed={selected === exit.id} aria-label={accessibleName} onClick={() => onSelect(exit.id)}>{contents}</button>
                    : <span className="station-detail-exit" aria-label={accessibleName}>{contents}</span>}
                {location && <ExitLabel {...location} sourceOnly />}
                {place && <div className="station-recognition">
                    <strong><bdi>{place.name}</bdi></strong>
                    <bdi>{place.address}</bdi>
                    {directions && <a href={'https://www.google.com/maps/dir/?' + directions}
                        target="_blank" rel="noopener noreferrer"
                        aria-label={t('nomination.walkTo', { name: place.name })}>{t('nomination.route')} ↗</a>}
                </div>}
            </li>;
        })}</ul>;
    }

    return <div className="station-detail-exits">
        <section aria-labelledby="station-exit-locations">
            <h2 id="station-exit-locations">{t('exitLocations')}</h2>
            {!!places?.size && <p className="muted">{t('nomination.credit')}</p>}
            {exits.length ? renderLocations(exits) : <p className="muted">{t('stationDetail.noExits')}</p>}
        </section>
        {elevators.length > 0 && <section aria-labelledby="station-elevators">
            <h2 id="station-elevators">{t('directory.columns.elevators')}</h2>
            {renderLocations(elevators)}
        </section>}
        {hasOpenStreetMapLabels && <p className="exit-label-credits">
            <a href="https://www.openstreetmap.org/copyright">{t('exitLabel.osmCredit')}</a>
        </p>}
    </div>;
});

import { Nomination, invalidName, type Draft } from './Nomination';
import type { VotingClock } from '../state/useVotingClock';
import { VoteVerification } from './VoteVerification';
import { VotingNotice } from './VotingNotice';
import type { NominationSender, Station, VotingPeriod } from '../domain/types';
import { ServiceBullet } from './ServiceBullet';
import { memo, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { availableVotingPeriods, nextVotingOpening, periodStatus, scheduleProvider, votingState } from '../data/schedule';
import { launchTime, launchTimeZone } from '../data/launch';
import { stationProvider } from '../data/stations';
import { assignNumber, isComplete, validBallot } from '../domain/voting';
import { storage } from '../services/storage';
import { createTestSubmissionService, isLocalTestMode } from '../services/testSubmission';
import { createProductionSubmission, productionApi, productionMode, savedReceipt, VotingError } from '../services/productionVoting';
import { useBallot } from '../state/useBallot';
import { publishedExitLabel } from '../data/exitLabels';
import { StationMap } from './StationMap';
import { ExitEditor } from './ExitEditor';
import { InterfaceIcon } from './InterfaceIcon';
import { IntroModal, type IntroAppearanceProps } from './IntroModal';
import { Countdown, LaunchBanner, PracticeCompletion } from './LaunchPreview';

const testMode = isLocalTestMode(import.meta.env.DEV, window.location.href);
const testService = testMode ? createTestSubmissionService() : null;

const productionService = createProductionSubmission();
const opening = scheduleProvider.getActivePeriod();
const practiceStation = stationProvider.getStations(['438'])[0];
const practicePeriod = { ...opening, id: 'preview-135-st-v1', stationIds: [practiceStation.id] };

// Keep the station list stable across voting clock ticks so Leaflet retains its map.
const sample = import.meta.env.DEV && new URLSearchParams(location.search).get('nominations');
const nominationPreview = sample && ['108', '443', 'complex-611', 'all'].includes(sample) ? {
    ...opening,
    id: 'nomination-preview-' + sample,
    mock: true,
    stationIds: sample === 'all' ? ['108', '443', 'complex-611'] : [sample],
} : null;

export function BallotView({ clock, date, ...preferences }: IntroAppearanceProps & { clock: VotingClock; date?: string }) {
    const { t, i18n } = useTranslation();
    const { now, confirmed, offline, refresh } = clock;
    const [invite, setInvite] = useState<{ code: string; period: VotingPeriod }>();
    const [denied, setDenied] = useState(false);
    if (productionMode && !date && new URLSearchParams(location.search).has('rehearsal')) {
        if (invite) return <>
            <p className="content-panel">Private rehearsal · This vote will not count. Closes {new Date(invite.period.endsAt).toLocaleString()}.</p>
            <PeriodBallot {...preferences} period={invite.period} rehearsalCode={invite.code} preview={false} unlocked onSubmitFinished={refresh} />
        </>;
        return <form className="content-panel" onSubmit={async event => {
            event.preventDefault();
            const code = String(new FormData(event.currentTarget).get('code')).trim();
            try {
                const response = await fetch(productionApi + '/rehearsal', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ code }), signal: AbortSignal.timeout(15000)
                });
                if (!response.ok) throw new Error();
                const data = await response.json();
                if (data.id !== 'combined-2026') throw new Error();
                setInvite({ code, period: { ...opening, mock: false, id: data.id, startsAt: data.startsAt, endsAt: data.closesAt } });
            } catch { setDenied(true); }
        }}>
            <label>Private rehearsal code <input name="code" type="password" required autoComplete="off" /></label>
            <button className="primary">Open rehearsal</button>
            {denied && <p role="alert">Check your code and rehearsal window, then try again.</p>}
        </form>;
    }
    if (!date && nominationPreview) {
        return <PeriodBallot {...preferences} key={nominationPreview.id} period={nominationPreview} preview={false} unlocked onSubmitFinished={refresh} />;
    }
    if (testMode && !date) {
        const period = { ...opening, id: 'test-opening-v1' };
        return <PeriodBallot {...preferences} key={period.id} period={period} preview={false} unlocked onSubmitFinished={refresh} />;
    }
    if (now === null) {
        return <section className="content-panel" role="status">
            {t(offline ? 'productionVoting.unavailable' : 'votingWindow.loading')}
        </section>;
    }
    const state = votingState(now);
    const scheduled = date && Object.hasOwn(availableVotingPeriods, date) ? availableVotingPeriods[date] : undefined;
    const status = scheduled ? periodStatus(scheduled, now) : undefined;
    if (date && (!scheduled || status === 'upcoming')) {
        return <section className="content-panel"><h1>{t('votingWindow.inaccessible')}</h1><a href="#/">{t('backVote')}</a></section>;
    }
    if (!date && state.concluded) {
        return <section className="content-panel"><h1>{t('votingWindow.concluded')}</h1><a href="#/archive">{t('archive')}</a></section>;
    }
    const preview = !date && now < launchTime;
    const periodDate = date ?? state.featured;
    const period = periodDate ? { ...availableVotingPeriods[periodDate], id: periodDate, mock: false } : practicePeriod;
    const unlocked = !!periodDate && state.open.includes(periodDate) && confirmed.includes(periodDate);
    const language = i18n.resolvedLanguage === 'ko' ? 'ko' : 'en';
    return <>
        {preview && <LaunchBanner now={now} station={practiceStation.name[language]} />}
        {!date && state.additional.map(additional => <VotingNotice key={additional} date={additional} now={now} />)}
        {!date && state.finalReminder && <VotingNotice deadline={state.finalCutoff} now={now} />}
        {(date || !preview && !unlocked) && <div className="ballot-panel voting-route-status">
            {date && <a className="text-link" href="#/">{t('backVote')}</a>}
            {status === 'closed' ? <p role="status">{t('votingWindow.closed')}</p> : !unlocked && <p role="status">
                {t(offline || !productionMode ? 'productionVoting.unavailable' : 'votingWindow.loading')}
            </p>}
        </div>}
        <PeriodBallot {...preferences} key={period.id} period={period} now={now} preview={preview} unlocked={unlocked} onSubmitFinished={refresh} />
    </>;
}

const PeriodBallot = memo(function PeriodBallot({ period, now, unlocked, preview, rehearsalCode, onSubmitFinished, ...preferences }: IntroAppearanceProps & { period: VotingPeriod; now?: number; rehearsalCode?: string; unlocked: boolean; preview: boolean; onSubmitFinished: () => void }) {
    const { t, i18n } = useTranslation();
    // Temporarily exclude elevators from ballot rows, maps, numbering and submission.
    // Keep the source data intact so they can be restored later.
    const stations = useMemo(() => stationProvider.getStations(period.stationIds).map(station => ({
        ...station,
        exits: station.exits.filter(exit => exit.type !== 'Elevator').map(exit => ({
            ...exit,
            // Generated letters reflect inventory order, not official entrance labels.
            description: {
                en: exit.description.en.replace(/ · [A-Z]+$/, ''),
                ko: exit.description.ko.replace(/ · [A-Z]+$/, ''),
                es: exit.type ? i18n.t(`entranceTypes.${exit.type}`, { lng: 'es' }) : exit.description.en,
            },
        })),
    })), [period.stationIds, i18n]);
    const lang = i18n.language === 'ko' ? 'ko' : 'en';
    const demo = import.meta.env.DEV && period.mock && period.id.startsWith('nomination-preview-');
    const liveNominations = productionMode && !testMode && !preview && !period.mock;
    const [status, setStatus] = useState<Awaited<ReturnType<NominationSender>> | 'sending'>();
    const retry = useRef<(() => Promise<void>) | null>(null);
    const [drafts, setDrafts] = useState<Record<string, Draft>>({});
    const partial = Object.values(drafts).some(draft => draft.name && invalidName(draft.name));
    const { ballot, assign, reset, restore } = useBallot(period.id, stations, !preview && !demo);
    function sendNominations(send: NominationSender) {
        const entries = stations.flatMap(({ id }) => {
            const name = drafts[id]?.name;
            return name && !invalidName(name) ? [{ stationId: id, name }] : [];
        });
        if (!entries.length) return;
        async function attempt() {
            setStatus('sending');
            const outcome = await send(entries).catch(() => 'failed' as const);
            setStatus(outcome);
            if (outcome !== 'failed') retry.current = null;
        }
        retry.current = attempt;
        void attempt();
    }
    function nomination(item: Station) {
        return <Nomination key={item.id} draft={drafts[item.id]}
            change={value => setDrafts(previous => ({ ...previous, [item.id]: value }))} />;
    }
    const [reviewMap, setReviewMap] = useState<string>();
    const [editingReview, setEditingReview] = useState(false);
    const [index, setIndex] = useState(0);
    const [selected, setSelected] = useState<string | undefined>(() => initialExit(stations[0]));
    const [screen, setScreen] = useState<'vote' | 'review' | 'done'>(() => !period.mock && savedReceipt(period.id) ? 'done' : 'vote');
    const introKey = `intro:${testMode ? period.id : '2027-01-01'}`;
    const [intro, setIntro] = useState(() => !demo && storage.read(introKey) !== true && storage.read(`intro:${period.id}`) !== true);
    const [pending, setPending] = useState(false);
    const [turnstileToken, setTurnstileToken] = useState('');
    const [verificationAttempt, setVerificationAttempt] = useState(0);
    const needsVerification = productionMode && !testMode;
    const [error, setError] = useState('');
    const [receipt, setReceipt] = useState(() => !period.mock ? savedReceipt(period.id) ?? '' : '');
    
    const heading = useRef<HTMLHeadingElement>(null);
    const station = stations[index];
    const assignments = ballot[station.id] ?? {};
    const completed = stations.filter(s => isComplete(s, ballot[s.id])).length;
    const periodTitle = t(period.specialEvent ? 'votingWindow.specialName' : 'exitList');
    const formattedCount = new Intl.NumberFormat(i18n.resolvedLanguage).format(stations.length);
    const readOnly = !unlocked && !preview;
    const periodDate = !preview && !testMode && !demo ? new Intl.DateTimeFormat(i18n.resolvedLanguage, {
        month: 'long', day: 'numeric', timeZone: launchTimeZone,
    }).format(Date.parse(period.startsAt)) : '';
    const showNavigatorTitle = periodTitle !== t('exitList');

    function initialExit(item: (typeof stations)[number], draft = ballot) {
        return (item.exits.find(exit => draft[item.id]?.[exit.id] === undefined) ?? item.exits[0])?.id;
    }

    function go(i: number, draft = ballot) {
        if (receipt && !period.mock || preview && i !== 0) return;
        setEditingReview(screen === 'review');
        setIndex(i);
        setSelected(initialExit(stations[i], draft));
        setScreen('vote');
        requestAnimationFrame(() => heading.current?.focus());
    }
    function assignExit(id: string, number?: number) {
        if (readOnly || pending) return;
        const other = number === undefined ? undefined : Object.keys(assignments).find(key => key !== id && assignments[key] === number);
        const first = assignments[id];
        if (other && number !== undefined && first !== undefined) {
            if (!window.confirm(t('controls.confirmSwap', {first, second: number}))) return;
            restore({...ballot, [station.id]: {...assignments, [id]: number, [other]: first}});
            setSelected(undefined);
            document.getElementById(`select-${id}`)?.focus();
            return;
        }
        const next = assignNumber(station, assignments, id, number);
        if (next === assignments) return;
        assign(station, id, number);
        if (number === undefined || assignments[id] === number) return;
        const exitIndex = station.exits.findIndex(exit => exit.id === id);
        const inOrder = [...station.exits.slice(exitIndex + 1), ...station.exits.slice(0, exitIndex)];
        const nextExit = inOrder.find(exit => next[exit.id] === undefined);
        const focusTarget = nextExit?.id ?? id;
        setSelected(nextExit?.id);
        requestAnimationFrame(() => document.getElementById(`select-${focusTarget}`)?.focus());
    }

    function resetVoting() { setDrafts({}); reset(); setReceipt(''); setError(''); go(0, {}); }
    function review() { if (!unlocked || receipt && !period.mock) return; setScreen('review'); requestAnimationFrame(() => heading.current?.focus()); }
    async function submit() {
        if (demo) {
            setScreen('done');
            requestAnimationFrame(() => heading.current?.focus());
            return;
        }
        if (!unlocked || pending || (needsVerification && !turnstileToken))
        return; setPending(true); setError(''); try {
        const service = rehearsalCode ? createProductionSubmission(fetch, storage, rehearsalCode) : testService ?? productionService;
        const result = await service.submit(period, stations, ballot, turnstileToken || undefined);
        setReceipt(result.receipt);
        if (liveNominations && result.nominate) sendNominations(result.nominate);
        
        setScreen('done');
        requestAnimationFrame(() => heading.current?.focus());
    }
    catch (error) {
        setTurnstileToken('');
        setVerificationAttempt(value => value + 1);
        setError(error instanceof VotingError ? error.code : 'unavailable');
    }
    finally {
        setPending(false);
        onSubmitFinished();
    } }
    return <>
        {demo && <p className="save-note" role="note">{t('nomination.preview')}</p>}
        {testMode && <section className="content-panel test-voting-notice" role="note">
            <h2>{t('testVoting.title')}</h2>
            <p>{t('testVoting.notice')}</p>
        </section>}
        {intro && !readOnly && <IntroModal {...preferences} practiceStation={preview ? practiceStation.name[lang] : undefined} onClose={() => {
            storage.write(introKey, true);
            setIntro(false);
        }} />}
        <section className="station-navigator" aria-labelledby="period-title">
            <div className="period-panel">
                <div>
                    <h1 id="period-title">{periodTitle}</h1>
                    {periodDate && !period.specialEvent && <p className="muted">{t('votingWindow.periodName', { date: periodDate })}</p>}
                    {preview && <span className="preview-badge">{t('launch.badge')}</span>}
                    <p className="muted">
                        {testMode && <>{t('testVoting.fixture')} <span className="separator">/</span> </>}
                        {t(preview ? 'launch.stationCount' : 'stationCount', { count: stations.length, formattedCount })}
                    </p>
                </div>
                <div className="period-actions">
                    <button className="reset-button" type="button"
                        disabled={readOnly || pending || (!period.mock && !!savedReceipt(period.id))} onClick={() => {
                            if (!Object.values(ballot).some(item => Object.keys(item).length) || window.confirm(t('controls.clearBallot'))) resetVoting();
                        }}>{t('reset')}</button>
                    <a className="text-link" href="#/faq">{t('how')} <span aria-hidden="true">↗</span></a>
                </div>
            </div>
            <div className="navigator-heading">
                <div>
                    {showNavigatorTitle && <h2>{t('exitList')}</h2>}
                    {screen === 'vote' && <p className="muted">{t('stationPosition', { current: index + 1, total: stations.length })}</p>}
                </div>
                <div className="progress-block">
                    <strong aria-live="polite">{t('ballotProgress', { done: completed, total: stations.length })}</strong>
                    <progress value={completed} max={stations.length} aria-label={t(preview ? 'launch.progress' : 'weeklyProgressLabel')} />
                </div>
            </div>
            <div className="ballot-steps">
                {stations.map((item, position) => {
                    const current = screen === 'vote' && index === position;
                    const complete = isComplete(item, ballot[item.id]);
                    const disabled = !!receipt && !period.mock || (preview && position !== 0) || pending ||
                        (!readOnly && screen !== 'review' && position > index && !stations.slice(0, position).every(prior => isComplete(prior, ballot[prior.id])));
                    return <button key={item.id} aria-current={current ? 'step' : undefined} disabled={disabled}
                        onClick={() => go(position)}>
                        <span className="step-number">{position + 1}</span>
                        <span className="step-label" dir="auto">{item.name[lang]}</span>
                        {complete && <span className="step-complete"><InterfaceIcon name="check"/><span className="sr-only">{t('stationComplete')}</span></span>}
                    </button>;
                })}
                {!preview && <button className="step-review" aria-current={screen === 'review' ? 'step' : undefined}
                    disabled={!!receipt && !period.mock || !unlocked || !validBallot(stations, ballot) || pending} onClick={review}>
                    <span className="step-number"><InterfaceIcon name="review"/></span><span className="step-label">{t('review')}</span>
                </button>}
            </div>
        </section>
        {screen === 'vote' ? <section className="ballot-panel">
            <div className="station-heading">
                <h2 ref={heading} tabIndex={-1}>{station.name[lang]} <span className="services">
                    {station.services.map(service => <ServiceBullet id={service} key={service}/>)}
                </span></h2>
                <div className="progress-block">
                    <strong aria-live="polite">{t('exitProgress', { done: Object.keys(assignments).length, total: station.exits.length })}</strong>
                    <progress value={Object.keys(assignments).length} max={station.exits.length} aria-label={t('stationProgressLabel')}/>
                </div>
            </div>
            <div className="instruction">
                <h3>{t('instructions')}</h3>
                <p>{t('instructionBody')}</p>
                <a className="skip-link" href="#exit-list-title" onClick={event => {
                    event.preventDefault();
                    document.getElementById('exit-list-title')?.focus();
                }}>{t('skipToExitList')}</a>
            </div>
            <div className="voting-grid">
                <StationMap station={station} assignments={assignments} selectedExitId={selected} onSelectExit={id => {
                    setSelected(id);
                    requestAnimationFrame(() => document.getElementById(`select-${id}`)?.focus());
                }}/>
                <ExitEditor allowSwap station={station} assignments={assignments} selected={selected} onSelect={setSelected} onAssign={assignExit} practice={preview} readOnly={readOnly}/>
            </div>
            {!readOnly && <div className="edit-actions">
                <button disabled={pending || !Object.keys(assignments).length} onClick={() => {
                    if (!window.confirm(t('controls.clearStation', { station: station.name[lang] }))) return;
                    restore({ ...ballot, [station.id]: {} });
                    const first = station.exits[0]?.id;
                    setSelected(first);
                    requestAnimationFrame(() => document.getElementById(`select-${first}`)?.focus());
                }}>{t('controls.redo')}</button>
                {editingReview && index !== stations.length - 1 && <button disabled={!isComplete(station, assignments)} onClick={review}>{t('review')}</button>}
            </div>}
            {(demo || (liveNominations && unlocked)) && nomination(station)}
            {!preview && <div className="ballot-actions">
                <button disabled={index === 0} onClick={() => go(index - 1)}>← {t('previous')}</button>
                <div>
                    {!readOnly && !isComplete(station, assignments) && <span className="muted">{t('completeHint')}</span>}
                    <button className="primary" disabled={readOnly ? index === stations.length - 1 : !unlocked || !isComplete(station, assignments)}
                        onClick={() => index === stations.length - 1 ? review() : go(index + 1)}>
                        {t(!readOnly && index === stations.length - 1 ? 'review' : 'next')} →
                    </button>
                </div>
            </div>}
        </section> : screen === 'review' ? <section className="ballot-panel review-panel">
            <h2 ref={heading} tabIndex={-1}>{t('review')}</h2>
            <p>{t('reviewHelp')}</p>
            {stations.map((item, position) => <article className="review-station" key={item.id}>
                <div className="row-between">
                    <h3>{item.name[lang]}</h3>
                    <button disabled={pending} onClick={() => go(position)}>{t('edit')}</button>
                </div>
                <button aria-expanded={reviewMap === item.id} onClick={() => setReviewMap(reviewMap === item.id ? undefined : item.id)}>
                    {t('mapNote')}
                </button>
                {reviewMap === item.id && <StationMap station={item} assignments={ballot[item.id] ?? {}} readOnly />}
                <ul>{item.exits.map(exit => <li key={exit.id}>
                    <strong className="review-number">{ballot[item.id]?.[exit.id]}</strong>
                    {publishedExitLabel(exit.id)?.label && <bdi>{publishedExitLabel(exit.id)?.label} · </bdi>}
                    {exit.description[i18n.language === 'es' ? 'es' : lang] ?? exit.description.en}
                </li>)}</ul>
                {(demo || liveNominations) && drafts[item.id]?.name && <fieldset className="nomination-review" disabled={pending || !unlocked}>{nomination(item)}</fieldset>}
            </article>)}
            {!demo && <p className="vote-privacy-note">{testMode ? t('testVoting.notice') :
                <a href={`#/privacy?lang=${i18n.resolvedLanguage}`}>{t('legal.voteNotice')}</a>}</p>}
            {needsVerification && unlocked && <VoteVerification key={verificationAttempt} onToken={setTurnstileToken} />}
            {error && <p role="alert">{t(testMode ? 'testVoting.error' : `productionVoting.${error}`)}</p>}
            <button className="primary" disabled={!unlocked || pending || (needsVerification && !turnstileToken) || !validBallot(stations, ballot)} onClick={() => void submit()}>
                {t(pending ? 'submitting' : demo ? partial ? 'nomination.skip' : 'nomination.finish' : liveNominations && partial ? 'nomination.submitWithout' : testMode ? 'testVoting.submit' : 'submit')} →
            </button>
        </section> : <section className="ballot-panel confirmation">
            <div className="success-symbol" aria-hidden="true">✓</div>
            <h2 ref={heading} tabIndex={-1}>{t(demo ? 'nomination.done' : 'thanks')}</h2>
            {demo ? <p>{t('nomination.preview')}</p> : <SubmissionDetails receipt={receipt} now={now} />}
            {status && <p role="status">{t(`nomination.${status}`)}</p>}
            {status === 'failed' && <button type="button" onClick={() => void retry.current?.()}>{t('nomination.retry')}</button>}
            {(demo || testMode) && <button className="primary" onClick={resetVoting}>{t('again')} →</button>}
        </section>}
        {preview && completed === stations.length && <PracticeCompletion station={station.name[lang]} onReset={resetVoting} />}
    </>;
});

function SubmissionDetails({ receipt, now }: { receipt: string; now?: number }) {
    const { t } = useTranslation();
    const [visible, setVisible] = useState(false);
    const opening = now == null ? undefined : nextVotingOpening(now);
    const label = t('nextBallotOpens');
    const action = t(visible ? 'hideReceipt' : 'showReceipt');
    return <>
        <p>{t(testMode ? 'testVoting.saved' : 'thanksBody')}{receipt && <>&nbsp;<button
            type="button" className="receipt-toggle" aria-label={action} title={action}
            aria-expanded={visible} aria-controls="ballot-receipt"
            onClick={() => setVisible(value => !value)}
            onKeyDown={event => { if (event.key === 'Escape') setVisible(false); }}>
            <InterfaceIcon name="info" />
        </button></>}</p>
        <p id="ballot-receipt" hidden={!visible}>
            {t(testMode ? 'testVoting.receipt' : 'productionVoting.receipt', { receipt })}
        </p>
        {opening !== undefined && now != null && <div className="next-ballot">
            <h3>{label}</h3>
            <Countdown now={now} deadline={opening} label={label} />
        </div>}
    </>;
}

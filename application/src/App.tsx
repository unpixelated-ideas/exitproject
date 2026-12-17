import { PreferenceMenu } from './components/PreferenceMenu';
import { appearanceIcons, appearances, globe } from './components/InterfaceIcon';
import { LegalPage } from './components/LegalPage';
import { ThemeSelector } from './components/ThemeSelector';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BallotView } from './components/BallotView';
import { Archive, ContentPage, pageKeys } from './components/Pages';
import { useAppearance, type Appearance } from './state/usePreferences';
import { availableLanguages, languageOptions } from './data/languages';

import { useVotingClock } from './state/useVotingClock';

const StationDetail = lazy(() => import('./components/StationDetail'));
const DisplayBoard = lazy(() => import('./components/DisplayBoard'));
const ExitLabelPreview = import.meta.env.DEV ? lazy(() => import('./components/ExitLabelPreview')) : null;
const VotingPlanner = lazy(() => import('./components/VotingPlanner'));

export default function App() {
const { t, i18n } = useTranslation();
const [appearance, setAppearance] = useAppearance();
const [fragment, setRoute] = useState(() => location.hash.slice(2) || '');
const [requestedRoute, query] = fragment.split('?', 2);
const route = requestedRoute === 'display-board' ? 'arrivals-board' : requestedRoute;
useEffect(() => {
    if (/^#\/display-board(?:\?|$)/.test(location.hash)) {
        history.replaceState(null, '', location.hash.replace('#/display-board', '#/arrivals-board'));
    }
}, [fragment]);
const clock = useVotingClock(route);
const stationId = route.startsWith('station/') ? route.slice('station/'.length) : undefined;
useEffect(() => {
    const [path, search] = location.hash.split('?', 2);
    const params = new URLSearchParams(search);
    const language = i18n.resolvedLanguage;
    if (!language || !(params.has('lang') || ['about', 'faq', 'lifelong', 'feedback', 'privacy', 'terms'].includes(route))) return;
    if (params.get('lang') === language) return;
    params.set('lang', language);
    history.replaceState(null, '', `${path}?${params}`);
}, [route, fragment, i18n.resolvedLanguage]);
 useEffect(() => { if (stationId !== undefined) return; const description = route === 'privacy' || route === 'terms' ? t(`legal.${route}.description`) : t('introBody'); for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) document.querySelector(selector)?.setAttribute('content', description); for (const selector of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) document.querySelector(selector)?.setAttribute('content', `${t(route === 'privacy' || route === 'terms' ? route : 'brand')} · ${t('brand')}`); }, [route, stationId, t]); useEffect(() => { const update = () => { const next = location.hash.slice(2); const requested = new URLSearchParams(next.split('?', 2)[1]).get('lang'); if (requested && availableLanguages.has(requested) && requested !== i18n.resolvedLanguage) void i18n.changeLanguage(requested); setRoute(next); window.scrollTo(0, 0); requestAnimationFrame(() => document.getElementById('main')?.focus()); }; window.addEventListener('hashchange', update); return () => window.removeEventListener('hashchange', update); }, [i18n]); useEffect(() => { if (stationId !== undefined) return; document.title = `${route === 'arrivals-board' ? t('arrivalsBoard') : route === 'voting-planner' ? t('planner.title') : t(route === 'archive' ? 'archive' : pageKeys.some(k => k === route) ? route : 'vote')} · The Exit Project`; }, [route, stationId, t]); useEffect(() => { if (route !== 'voting-planner' && route !== 'arrivals-board') return; const meta = document.createElement('meta'); meta.name = 'robots'; meta.content = 'noindex, nofollow'; document.head.appendChild(meta); return () => meta.remove(); }, [route]); return <><a className="skip-link" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus(); }}>{t('skip')}</a><header><div className="header-inner"><a className="brand" href="#/"><span className="brand-mark" aria-hidden="true">↗</span>{t('brand')}</a><nav aria-label={t('brand')}><a href="#/" aria-current={!route || route.startsWith('ballot/') ? 'page' : undefined}>{t('vote')}</a><a href="#/archive" aria-current={route === 'archive' || stationId !== undefined ? 'page' : undefined}>{t('archive')}</a>
    <a href="#/arrivals-board" aria-current={route === 'arrivals-board' ? 'page' : undefined}>{t('arrivalsBoard')}</a>
</nav><div className="settings"><PreferenceMenu label={t('language')} icon={globe} value={i18n.resolvedLanguage ?? 'en'}
    options={languageOptions}
    onSelect={value => void i18n.changeLanguage(value)} />
<PreferenceMenu label={t('appearance')} icon={appearanceIcons[appearance]} value={appearance} selectedLabel={t(appearance)}
    options={appearances.map(value => ({ value, label: t(value) }))}
    onSelect={value => setAppearance(value as Appearance)} /><ThemeSelector /></div></div></header><main id="main" tabIndex={-1} className={route === 'arrivals-board' ? 'board-page' : undefined}>{route === 'exit-label-preview' && ExitLabelPreview ? <Suspense fallback={null}><ExitLabelPreview /></Suspense> : route === 'arrivals-board' ? <Suspense fallback={<p>{t('board.loading')}</p>}><DisplayBoard key={query ?? ''} query={query} /></Suspense> : !route || route.startsWith('ballot/') ? <BallotView appearance={appearance} setAppearance={setAppearance} clock={clock} date={route ? route.slice(7) : undefined} /> : stationId !== undefined ? <Suspense fallback={<p role="status">{t('stationDetail.loading')}</p>}><StationDetail key={stationId} id={stationId} clock={clock} /></Suspense> : route === 'archive' ? <Archive now={clock.now} /> : route === 'privacy' || route === 'terms' ? <LegalPage page={route} /> : route === 'voting-planner' ? <Suspense fallback={<p>{t('planner.loading')}</p>}><VotingPlanner /></Suspense> : <ContentPage page={route}/>}</main><footer><div className="footer-top"><a className="brand" href="#/">{t('brand')} <span aria-hidden="true">↗</span></a><span>{t('footerNote')}</span></div><nav>{['about', 'faq', 'archive', 'arrivals-board', 'lifelong', 'updates', 'privacy', 'terms', 'feedback'].map(key => ['about', 'faq', 'lifelong', 'feedback', 'updates', 'archive', 'arrivals-board', 'privacy', 'terms'].includes(key) ? <a key={key} href={`#/${key}${['about', 'faq', 'lifelong', 'feedback', 'privacy', 'terms'].includes(key) ? `?lang=${i18n.resolvedLanguage}` : ''}`} aria-current={route === key ? 'page' : undefined}>{t(key === 'arrivals-board' ? 'arrivalsBoard' : key)}</a> : <span key={key} role="link" aria-disabled="true" className="footer-link-disabled">{t(key)}</span>)}</nav><p>{t('disclaimer')}</p></footer></>; }

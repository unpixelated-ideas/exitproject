import osmDataUrl from '../data/openstreetmap-exit-labels.json?url&no-inline';
import { useTranslation } from 'react-i18next';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
const ArchiveTable = lazy(() => import('./ArchiveTable').then(module => ({ default: module.ArchiveTable })));
import { updates } from '../data/updates';
export const pageKeys = ['about', 'faq', 'lifelong', 'updates', 'privacy', 'terms'] as const;
function AboutPage() {
    const { t } = useTranslation();
    return <article className="content-panel informational-page about-page">
        <h1>{t('aboutPage.title')}</h1>
        {['why', 'participate', 'results'].map((topic, index) => (
            <section key={topic}>
                <h2>{t(`aboutPage.${topic}`)}</h2>
                <p>{t(`pages.about.${index}`)}</p>
            </section>
        ))}
        <dl>
            <div><dt>{t('aboutPage.creator')}</dt><dd>Frederick G. B. McNulty</dd></div>
            <div><dt>{t('aboutPage.advisor')}</dt><dd>James Y. Wang</dd></div>
        </dl>
        <div className="about-sources" role="group" aria-label={t('exitLabel.sources')}>
            <a href="https://www.openstreetmap.org/copyright">{t('exitLabel.osmCredit')}</a>
            <a href={osmDataUrl} download="openstreetmap-exit-labels.json">{t('exitLabel.osmData')} (JSON)</a>
        </div>
    </article>;
}

export function ContentPage({ page }: {
    page: string;
}) { const { t, i18n } = useTranslation(); if (page === 'about') return <AboutPage />; const known = pageKeys.some(k => k === page); return <section className={`content-panel${['faq', 'lifelong'].includes(page) ? ' informational-page' : ''}`}>{page === 'lifelong' ?
    <div className="essay-heading">
        <h1>{t('lifelong')}</h1>
        <CopyLink key={i18n.resolvedLanguage} label={t('lifelong')} />
    </div> : <h1>{t(known ? page : 'notFound')}</h1>}{page === 'faq' ? <Faq /> : page === 'lifelong' ? <div className="editorial-copy">{(t('pages.lifelong', { returnObjects: true }) as string[]).map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div> : page === 'updates' ? <ol className="update-log">{[...updates].sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)).map(update=><li key={update.id}><h2>{update.version}</h2><time dateTime={update.publishedAt}>{new Intl.DateTimeFormat(i18n.language,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(update.publishedAt))}</time><ul>{(t(`updateNotes.${update.version.replaceAll('.', '_')}`, { returnObjects: true, defaultValue: update.changes }) as string[]).map(change => <li key={change}>{change}</li>)}</ul></li>)}</ol> : known ? <p>{t(`pages.${page}`)}</p> : <a href="#/">{t('backVote')}</a>}</section>; }
export function Archive({ now }: { now: number | null }) {
    const { t } = useTranslation();
    return <Suspense fallback={<section className="content-panel" aria-busy="true"><h1>{t('archive')}</h1><p role="status">{t('directory.loading')}</p></section>}><ArchiveTable now={now} /></Suspense>;
}


type Question = { id: string; q: string; paragraphs: string[]; linkPage?: string; linkText?: string };

function Faq() {
    const { t } = useTranslation();
    const questions = t('questions', { returnObjects: true }) as Question[];
    const selected = new URLSearchParams(location.hash.split('?')[1]).get('q');
    return questions.map(item => <FaqItem key={item.id} item={item} selected={selected} />);
}

function FaqItem({ item, selected }: { item: Question; selected: string | null }) {
    const { t, i18n } = useTranslation();
    const details = useRef<HTMLDetailsElement>(null);
    const lang = i18n.resolvedLanguage;
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const element = details.current;
        if (!element || selected !== item.id) return;
        element.open = true;
        const frame = requestAnimationFrame(() => {
            element.querySelector('summary')?.focus({ preventScroll: true });
            element.scrollIntoView({ block: 'start' });
        });
        return () => cancelAnimationFrame(frame);
    }, [selected, item.id]);

    return <details ref={details} className="faq-item" onToggle={event => setOpen(event.currentTarget.open)}>
        <summary>{item.q}</summary>
        {open && <CopyLink key={lang} label={item.q} questionId={item.id} />}
        {item.id === 'nominations' ? <div className="faq-answer">
            {[
                ['participationTitle', 'participation', 'incentives'],
                ['eligibleTitle', 'eligibility', 'access', 'fees', 'examples'],
                ['excludedTitle', 'excluded', 'other', 'private'],
                ['selectionTitle', 'selection', 'limits', 'recognition'],
            ].map(([heading, ...items]) => <section key={heading}>
                <h3>{t('nomination.' + heading)}</h3>
                <ul>{items.map(k => <li key={k}>{t('nomination.' + k)}</li>)}</ul>
            </section>)}
        </div> : <div className="faq-answer">
            {item.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            {item.linkPage && <p><a href={`#/${item.linkPage}?lang=${lang}`}>{item.linkText}</a></p>}
        </div>}
    </details>;
}

function CopyLink({ label, questionId }: { label: string; questionId?: string }) {
    const { t, i18n } = useTranslation();
    const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
    const lang = i18n.resolvedLanguage;
    const hash = questionId ? `#/faq?lang=${lang}&q=${questionId}` : `#/lifelong?lang=${lang}`;
    const url = new URL(hash, location.origin + location.pathname).href;

    useEffect(() => {
        if (status !== 'copied') return;
        const timer = setTimeout(() => setStatus('idle'), 2000);
        return () => clearTimeout(timer);
    }, [status]);

    async function copy() {
        try {
            await navigator.clipboard.writeText(url);
            setStatus('copied');
        } catch {
            setStatus('manual');
        }
    }

    return <>
        <button type="button" className="page-copy" onClick={copy} title={t('board.copyLink')}
            aria-label={`${t('board.copyLink')} · ${label}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={status === 'copied' ? 'M4 12l5 5L20 6' :
                    'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7'} />
            </svg>
        </button>
        <span role="status" className="sr-only">{status === 'copied' && t('board.linkCopied')}</span>
        {status === 'manual' && <label>{t('faqManual')}<input readOnly value={url} onFocus={e => e.target.select()} /></label>}
    </>;
}

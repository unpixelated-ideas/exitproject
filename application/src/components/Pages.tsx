import osmDataUrl from '../data/openstreetmap-exit-labels.json?url&no-inline';
import { useTranslation } from 'react-i18next';
import { lazy, Suspense } from 'react';
const ArchiveTable = lazy(() => import('./ArchiveTable').then(module => ({ default: module.ArchiveTable })));
import { updates } from '../data/updates';
export const pageKeys = ['about', 'faq', 'lifelong', 'updates', 'feedback', 'privacy', 'terms'] as const;
export function ContentPage({ page }: {
    page: string;
}) { const { t, i18n } = useTranslation(); const known = pageKeys.some(k => k === page); return <section className={`content-panel${['about', 'faq', 'lifelong'].includes(page) ? ' informational-page' : ''}`}><h1>{t(known ? page : 'notFound')}</h1>{page === 'faq' ? <>{(t('questions', { returnObjects: true }) as {
    q: string;
    paragraphs: string[];
    linkPage?: string;
    linkText?: string;
}[]).map(item => <details key={item.q}><summary>{item.q}</summary><div className="faq-answer">{item.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}{item.linkPage && <p><a href={`#/${item.linkPage}?lang=${i18n.resolvedLanguage}`}>{item.linkText}</a></p>}</div></details>)}
    <details>
        <summary>{t('nomination.faq')}</summary>
        <div className="faq-answer">
            {[
                ['participationTitle', 'participation', 'incentives'],
                ['eligibleTitle', 'eligibility', 'access', 'fees', 'examples'],
                ['excludedTitle', 'excluded', 'other', 'private'],
                ['selectionTitle', 'selection', 'limits', 'recognition'],
            ].map(([heading, ...items]) => <section key={heading}>
                <h3>{t('nomination.' + heading)}</h3>
                <ul>{items.map(k => <li key={k}>{t('nomination.' + k)}</li>)}</ul>
            </section>)}
        </div>
    </details>
</> : page === 'about' || page === 'lifelong' ? <div className="editorial-copy">{(t(`pages.${page}`, { returnObjects: true }) as string[]).map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    {page === 'about' && <section>
        <h2>{t('exitLabel.sources')}</h2>
        <p><a href="https://www.openstreetmap.org/copyright">{t('exitLabel.osmCredit')}</a></p>
        <p><a href={osmDataUrl} download="openstreetmap-exit-labels.json">{t('exitLabel.osmData')} (JSON)</a></p>
    </section>}
</div> : page === 'updates' ? <ol className="update-log">{[...updates].sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)).map(update=><li key={update.id}><h2>{update.version}</h2><time dateTime={update.publishedAt}>{new Intl.DateTimeFormat(i18n.language,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(update.publishedAt))}</time><ul>{(t(`updateNotes.${update.version.replaceAll('.', '_')}`, { returnObjects: true, defaultValue: update.changes }) as string[]).map(change => <li key={change}>{change}</li>)}</ul></li>)}</ol> : known ? <p>{t(`pages.${page}`)}</p> : <a href="#/">{t('backVote')}</a>}</section>; }
export function Archive({ now }: { now: number | null }) {
    const { t } = useTranslation();
    return <Suspense fallback={<section className="content-panel" aria-busy="true"><h1>{t('archive')}</h1><p role="status">{t('directory.loading')}</p></section>}><ArchiveTable now={now} /></Suspense>;
}

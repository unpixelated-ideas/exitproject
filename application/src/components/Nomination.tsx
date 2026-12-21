import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InterfaceIcon } from './InterfaceIcon';
import './nomination.css';

export type Draft = { name: string };
export const invalidName = (name: string) => !name.trim() || /[\p{Cc}\p{Cs}\u2028\u2029\u202a-\u202e\u2066-\u2069]/u.test(name);

function Guidelines() {
    const { t } = useTranslation();
    const id = useId();
    const panel = useRef<HTMLDivElement>(null);
    const rules = useRef<HTMLDialogElement>(null);
    const pinned = useRef(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const [open, setOpen] = useState(false);
    function position() {
        const anchor = trigger.current?.getBoundingClientRect();
        const popup = panel.current;
        if (!anchor || !popup?.matches(':popover-open')) return;
        const { clientWidth, clientHeight } = document.documentElement;
        const above = anchor.top > clientHeight - anchor.bottom;
        popup.style.maxHeight = Math.max(80, Math.min(clientHeight * .55,
            (above ? anchor.top : clientHeight - anchor.bottom) - 12)) + 'px';
        popup.style.left = Math.max(12, Math.min(clientWidth - popup.offsetWidth - 12,
            anchor.left + anchor.width / 2 - popup.offsetWidth / 2)) + 'px';
        popup.style.top = (above ? anchor.top - popup.offsetHeight : anchor.bottom) + 'px';
    }
    useEffect(() => {
        if (!open) return;
        window.addEventListener('resize', position);
        window.addEventListener('scroll', position, true);
        return () => {
            window.removeEventListener('resize', position);
            window.removeEventListener('scroll', position, true);
        };
    }, [open]);
    return <div className="nomination-help"
        onPointerEnter={event => {
            if (!rules.current?.open && event.pointerType === 'mouse') { panel.current?.showPopover(); position(); }
        }}
        onPointerLeave={() => {
            if (!pinned.current && !panel.current?.matches(':focus-within')) panel.current?.hidePopover();
        }}
        onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) panel.current?.hidePopover();
        }}>
        <button ref={trigger} type="button" aria-label={t('nomination.rules')} popoverTarget={id}
            onClick={event => {
                // A click after hovering keeps the guidelines open for reading.
                event.preventDefault();
                const popup = panel.current;
                if (!popup) return;
                if (pinned.current && popup.matches(':popover-open')) {
                    popup.hidePopover();
                    return;
                }
                pinned.current = true;
                if (!popup.matches(':popover-open')) popup.showPopover();
                position();
            }}>
            <span aria-hidden="true">!</span>
        </button>
        <div id={id} ref={panel} popover="auto" role="region" tabIndex={0}
            aria-label={t('nomination.rules')} onToggle={event => {
                setOpen(event.newState === 'open');
                if (event.newState === 'closed') pinned.current = false;
            }}>
            <div className="nomination-brief">
                <strong>{t('nomination.limit')}</strong>
                <dl>
                    <dt>{t('nomination.distanceLabel')}</dt>
                    <dd>{t('nomination.distance')}</dd>
                    <dt>{t('nomination.eligibleLabel')}</dt>
                    <dd>{t('nomination.public')}</dd>
                    <dt>{t('nomination.excludedLabel')}</dt>
                    <dd>{t('nomination.excluded')}</dd>
                </dl>
            </div>
            <button type="button" className="nomination-more" aria-haspopup="dialog" onClick={() => {
                panel.current?.hidePopover();
                trigger.current?.focus({ preventScroll: true });
                rules.current?.showModal();
            }}>
                {t('nomination.full')} <InterfaceIcon name="arrow" />
            </button>
        </div>
        <dialog ref={rules} aria-label={t('nomination.rules')}>
            <div className="nomination-bar">
                <h2>{t('nomination.rules')}</h2>
                <button type="button" onClick={() => rules.current?.close()}>{t('nomination.close')}</button>
            </div>
            <div className="nomination-body" tabIndex={0}>
                {[
                    ['eligibleTitle', 'eligibility', 'examples', 'access', 'fees'],
                    ['excludedTitle', 'excluded', 'other', 'private'],
                    ['participationTitle', 'participation', 'incentives'],
                    ['selectionTitle', 'selection', 'limits', 'recognition'],
                ].map(([title, ...items]) => <section key={title}>
                    <h3>{t(`nomination.${title}`)}</h3>
                    <ul>{items.map(key => <li key={key}>{t(`nomination.${key}`)}</li>)}</ul>
                </section>)}
            </div>
        </dialog>
    </div>;
}

export function Nomination({ draft = { name: '' }, change, review = false, stationName }: {
    stationName?: string;
    review?: boolean;
    draft?: Draft;
    change: (value: Draft) => void;
}) {
    const { t } = useTranslation();
    const hint = useId();
    const input = useRef<HTMLInputElement>(null);
    const [edit, setEdit] = useState<string>();
    const name = edit ?? draft.name;
    const issue = name && invalidName(name);
    if (review && edit === undefined && !issue) return <div className="nomination-summary">
        {name && <bdi>{name}</bdi>}
        <button type="button" aria-label={name ? t('nomination.edit') + ' ' + name : t('nomination.add') + ' · ' + stationName} onClick={() => setEdit(name)}>
            {t(name ? 'nomination.edit' : 'nomination.add')}
        </button>
    </div>;
    const fields = <>
        <label>{t('nomination.name')}
            <input ref={input} type="text" dir="auto" autoComplete="off" maxLength={160} value={name} autoFocus={review}
                aria-describedby={issue ? hint : undefined}
                onChange={event => review ? setEdit(event.target.value) : change({ name: event.target.value })} />
        </label>
        <p id={hint} role="status">{issue && t('nomination.needName')}</p>
        {review && <>
            <button type="submit" disabled={invalidName(name)}>{t('nomination.save')}</button>
            <button type="button" onClick={() => setEdit(undefined)}>{t('nomination.cancel')}</button>
        </>}
        {draft.name && <button type="button" onClick={() => {
            change({ name: '' });
            if (review) setEdit(undefined);
            else input.current?.focus();
        }}>{t('nomination.remove')}</button>}
    </>;
    if (review) return <form className="nomination compact-nomination" onSubmit={event => {
        event.preventDefault();
        if (invalidName(name)) return;
        change({ name: name.trim() });
        setEdit(undefined);
    }} onKeyDown={event => {
        if (event.key === 'Escape') setEdit(undefined);
    }}>{fields}</form>;
    return <details className="nomination" open>
        <summary>{t('nomination.title')} <span className="muted">({t('nomination.optional')})</span></summary>
        <div className="nomination-heading">
            <p className="muted">{t('nomination.walk')}</p>
            <Guidelines />
        </div>
        {fields}
    </details>;
}

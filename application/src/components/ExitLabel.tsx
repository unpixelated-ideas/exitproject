import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { PublishedExitLabel } from '../data/exitLabels';
import { InterfaceIcon } from './InterfaceIcon';

export function ExitLabel({ label, primarySource, sourceOnly = false }: PublishedExitLabel & { sourceOnly?: boolean }) {
    const { t } = useTranslation();
    const id = useId();
    const trigger = useRef<HTMLButtonElement>(null);
    const panel = useRef<HTMLSpanElement>(null);
    const pointer = useRef(false);
    const [open, setOpen] = useState(false);

    function show() {
        const anchor = trigger.current;
        const popup = panel.current;
        if (!anchor || !popup) return;
        if (!popup.matches(':popover-open')) popup.showPopover();
        positionSource(anchor, popup);
    }

    useEffect(() => {
        if (!open) return;
        function reposition() {
            const anchor = trigger.current;
            const popup = panel.current;
            if (anchor && popup?.matches(':popover-open')) positionSource(anchor, popup);
        }
        window.addEventListener('resize', reposition);
        window.addEventListener('scroll', reposition, true);
        return () => {
            window.removeEventListener('resize', reposition);
            window.removeEventListener('scroll', reposition, true);
        };
    }, [open]);

    function hide() {
        if (panel.current?.matches(':popover-open')) panel.current.hidePopover();
    }

    return <span className="exit-label">
        {!sourceOnly && <><bdi aria-hidden="true">{label}</bdi>{' '} </>}
        <span className="exit-label-source"
            onKeyDown={event => {
                if (event.key !== 'Escape' || !panel.current?.matches(':popover-open')) return;
                event.preventDefault();
                hide();
                trigger.current?.focus({ preventScroll: true });
            }}
            onPointerEnter={event => { if (event.pointerType === 'mouse') { pointer.current = true; show(); } }}
            onPointerLeave={event => {
                if (event.pointerType !== 'mouse') return;
                pointer.current = false;
                if (!panel.current?.contains(document.activeElement)) hide();
            }}
            onBlur={event => {
                if (!pointer.current && !event.currentTarget.contains(event.relatedTarget)) hide();
            }}>
            <button type="button" ref={trigger} className="exit-label-source-button" aria-expanded={open}
                aria-controls={id} aria-label={t('exitLabel.showSource', { label })}
                onClick={() => { if (!panel.current?.matches(':popover-open')) show(); else if (!pointer.current) hide(); }}>
                <InterfaceIcon name="source"/>
            </button>
            <span ref={panel} id={id} className="exit-label-popover" popover="auto"
                onToggle={event => setOpen(event.newState === 'open')}>
                {t('exitLabel.source')}{' '}
                {primarySource.name.toLowerCase() === 'independently researched'
                    ? <bdi>{primarySource.name}</bdi>
                    : <a href={primarySource.url} target="_blank" rel="noopener noreferrer">
                        <bdi>{primarySource.name}</bdi> <span aria-hidden="true">↗</span>
                    </a>}
            </span>
        </span>

        </span>;
}

function positionSource(anchor: HTMLButtonElement, popup: HTMLSpanElement) {
    const rect = anchor.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    if (rect.bottom < 0 || rect.top > clientHeight) {
        popup.hidePopover();
        return;
    }
    const left = anchor.matches(':dir(rtl)') ? rect.right - popup.offsetWidth : rect.left;
    popup.style.left = `${Math.max(8, Math.min(left, clientWidth - popup.offsetWidth - 8))}px`;
    popup.style.top = rect.bottom + popup.offsetHeight + 8 <= clientHeight
        ? `${rect.bottom}px`
        : `${Math.max(8, rect.top - popup.offsetHeight)}px`;
}

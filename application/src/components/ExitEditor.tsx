import { useTranslation } from 'react-i18next';
import osmDataUrl from '../data/openstreetmap-exit-labels.json?url&no-inline';
import { ExitLabel } from './ExitLabel';
import { publishedExitLabel, type PublishedExitLabel } from '../data/exitLabels';
import { InterfaceIcon } from './InterfaceIcon';
import type { Assignments, Station } from '../domain/types';
export function ExitEditor({ station, assignments, selected, onSelect, onAssign, allowSwap = false, practice = false, readOnly = false, previewLabels }: {
    station: Station;
    previewLabels?: Readonly<Record<string, PublishedExitLabel>>;
    assignments: Assignments;
    selected: string | undefined;
    allowSwap?: boolean;
    practice?: boolean;
    readOnly?: boolean;
    onSelect: (id: string | undefined) => void;
    onAssign: (id: string, n?: number) => void;
}) {
    const { t, i18n } = useTranslation();
    const lang = i18n.resolvedLanguage ?? 'en';
    const labels = station.exits.map(exit => previewLabels ? previewLabels[exit.id] : publishedExitLabel(exit.id));
    const hasOpenStreetMapLabels = labels.some(label => label?.primarySource.name === 'OpenStreetMap');
    return <section className="exit-editor" aria-labelledby="exit-list-title">
        <h3 id="exit-list-title" tabIndex={-1}>{t('exitLocations')}</h3>
        <p className="muted">{t(readOnly ? 'votingWindow.readOnly' : practice ? 'launch.listHelp' : 'listHelp')}</p>
        <div className="exit-rows">{station.exits.map((exit, index) => {
            const active = selected === exit.id;
            const number = assignments[exit.id];
            const typeLabel = exit.description[lang as keyof typeof exit.description] ?? exit.description.en;
            const description = exit.accessDirection
                ? `${typeLabel} · ${t(`accessDirection.${exit.accessDirection}`)}`
                : typeLabel;
            const label = labels[index];
            const value = number ? t('exit', { number }) : readOnly ? null : t('pick');
            const content = <>
                <span className={`exit-badge ${number ? 'filled' : ''}`} aria-hidden="true">{number ? <InterfaceIcon name="check"/> : '+'}</span>
                <span className="exit-row-description"><span dir="auto" aria-hidden={label ? true : undefined}>{description}</span>
                    {label && <ExitLabel {...label}/>}
                    <span className="exit-row-value" aria-hidden={label ? true : undefined}>{value}</span>
                </span>
                <span className="exit-chevron"><InterfaceIcon name="chevron"/></span>
            </>;
            const trigger = <button type="button" className="exit-row-trigger" id={`select-${exit.id}`}
                    aria-expanded={active} aria-controls={`picker-${exit.id}`}
                    onClick={() => onSelect(active ? undefined : exit.id)}>
                    {label
                        ? <span className="sr-only">{description}. {label.label}. {value}</span>
                        : content}
                </button>;
            return <div key={exit.id} className={`exit-row ${active ? 'active' : ''}`}>
                {label ? <div className="exit-row-with-label">
                    {trigger}
                    <div className="exit-row-label-content">{content}</div>
                </div> : trigger}
                <div id={`picker-${exit.id}`} className="number-picker" hidden={!active}
                    role="group" aria-label={t('numberLabel', { description })}>
                    <div className="number-buttons">{station.exits.map((_, i) => {
                        const n = i + 1;
                        const used = Object.entries(assignments).some(([id, value]) => id !== exit.id && value === n);
                        const swap = used && allowSwap && number !== undefined;
                        const action = swap ? t('controls.swap', { first: number, second: n }) : undefined;
                        return <button type="button" key={n} title={action} className={swap ? 'swap-option' : undefined}
                            aria-label={action ?? t(used ? 'numberUsed' : 'exit', { number: n })}
                            aria-pressed={number === n} disabled={readOnly || (used && !swap)}
                            onClick={() => onAssign(exit.id, n)}>{n}{swap && <span aria-hidden="true"> ⇄</span>}</button>;
                    })}</div>
                    {!readOnly && number !== undefined && <button type="button" className="clear" onClick={() => {
                        onAssign(exit.id);
                        document.getElementById(`select-${exit.id}`)?.focus();
                    }}>{t('clear')}</button>}
                </div>
            </div>;
        })}</div>
        {hasOpenStreetMapLabels && <p className="exit-label-credits">
            <a href="https://www.openstreetmap.org/copyright">{t('exitLabel.osmCredit')}</a>
            {' · '}<a href={osmDataUrl}>{t('exitLabel.osmData')}</a>
        </p>}
    </section>;
}

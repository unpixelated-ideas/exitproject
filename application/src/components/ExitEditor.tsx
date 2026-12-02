import { useTranslation } from 'react-i18next';
import { InterfaceIcon } from './InterfaceIcon';
import type { Assignments, Station } from '../domain/types';
export function ExitEditor({ station, assignments, selected, onSelect, onAssign, practice = false, readOnly = false }: {
    station: Station;
    assignments: Assignments;
    selected: string | undefined;
    practice?: boolean;
    readOnly?: boolean;
    onSelect: (id: string | undefined) => void;
    onAssign: (id: string, n?: number) => void;
}) {
    const { t, i18n } = useTranslation();
    const lang = i18n.language === 'es' || i18n.language === 'ko' ? i18n.language : 'en';
    return <section className="exit-editor" aria-labelledby="exit-list-title">
        <h3 id="exit-list-title" tabIndex={-1}>{t('exitLocations')}</h3>
        <p className="muted">{t(readOnly ? 'votingWindow.readOnly' : practice ? 'launch.listHelp' : 'listHelp')}</p>
        <div className="exit-rows">{station.exits.map(exit => {
            const active = selected === exit.id;
            const number = assignments[exit.id];
            const description = exit.description[lang] ?? exit.description.en;
            return <div key={exit.id} className={`exit-row ${active ? 'active' : ''}`}>
                <button type="button" className="exit-row-trigger" id={`select-${exit.id}`}
                    aria-expanded={active} aria-controls={`picker-${exit.id}`}
                    onClick={() => onSelect(active ? undefined : exit.id)}>
                    <span className={`exit-badge ${number ? 'filled' : ''}`} aria-hidden="true">{number ? <InterfaceIcon name="check"/> : '+'}</span>
                    <span className="exit-row-description"><span dir="auto">{description}</span><span className="exit-row-value">{number ? t('exit', { number }) : readOnly ? null : t('pick')}</span></span>
                    <span className="exit-chevron"><InterfaceIcon name="chevron"/></span>
                </button>
                <div id={`picker-${exit.id}`} className="number-picker" hidden={!active}
                    role="group" aria-label={t('numberLabel', { description })}>
                    <div className="number-buttons">{station.exits.map((_, i) => {
                        const n = i + 1;
                        const used = Object.entries(assignments).some(([id, value]) => id !== exit.id && value === n);
                        return <button type="button" key={n}
                            aria-label={t(used ? 'numberUsed' : 'exit', { number: n })}
                            aria-pressed={number === n} disabled={readOnly || used}
                            onClick={() => onAssign(exit.id, n)}>{n}</button>;
                    })}</div>
                    {!readOnly && number !== undefined && <button type="button" className="clear" onClick={() => {
                        onAssign(exit.id);
                        document.getElementById(`select-${exit.id}`)?.focus();
                    }}>{t('clear')}</button>}
                </div>
            </div>;
        })}</div>
    </section>;
}

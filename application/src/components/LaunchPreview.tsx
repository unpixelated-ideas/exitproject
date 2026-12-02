import { useTranslation } from 'react-i18next';
import { launchCountdown, launchTime, launchTimeZone } from '../data/launch';
import { InterfaceIcon } from './InterfaceIcon';

export function LaunchBanner({ now, station }: { now: number; station: string }) {
    const { t, i18n } = useTranslation();
    const locale = i18n.resolvedLanguage;
    const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: launchTimeZone }).format(launchTime);

    return <section className="ballot-panel launch-banner" aria-labelledby="launch-heading">
        <div className="launch-summary">
            <div>
                <span className="eyebrow">{t('launch.soon')}</span>
                <h2 id="launch-heading">{t('launch.opens', { date })}</h2>
                <p className="muted">{t('launch.midnight')}</p>
            </div>
            <Countdown now={now} deadline={launchTime} label={t('launch.countdown')} />
        </div>
        <div className="launch-practice">
            <InterfaceIcon name="info" />
            <div>
                <h3>{t('launch.try')}</h3>
                <p>{t('launch.practice', { station })}</p>
            </div>
        </div>
    </section>;
}

export function Countdown({ now, deadline, label }: { now: number; deadline: number; label: string }) {
    const { i18n } = useTranslation();
    const digits = new Intl.NumberFormat(i18n.resolvedLanguage, { minimumIntegerDigits: 2, useGrouping: false });
    const units = ['days', 'hours', 'minutes', 'seconds'] as const;
    const values = launchCountdown(now, deadline);
    return <div className="launch-countdown" role="timer" aria-live="off" aria-label={label}>
        {units.map(unit => {
            const value = values[unit];
            const formatted = new Intl.NumberFormat(i18n.resolvedLanguage, { style: 'unit', unit: unit.slice(0, -1), unitDisplay: 'long' }).formatToParts(value);
            return <div key={unit}>
                <strong>{digits.format(value)}</strong>
                <span>{formatted.find(part => part.type === 'unit')?.value}</span>
            </div>;
        })}
    </div>;
}

export function PracticeCompletion({ station, onReset }: { station: string; onReset: () => void }) {
    const { t, i18n } = useTranslation();
    const date = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
        month: 'long', day: 'numeric', timeZone: launchTimeZone,
    }).format(launchTime);

    return <section className="ballot-panel practice-completion" aria-labelledby="practice-done">
        <InterfaceIcon name="check" />
        <div role="status">
            <h2 id="practice-done">{t('launch.ready')}</h2>
            <p>{t('launch.complete', { station })}</p>
            <p>{t('launch.return', { date })}</p>
        </div>
        <button type="button" onClick={onReset}>{t('launch.again')}</button>
    </section>;
}

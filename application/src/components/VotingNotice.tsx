import { useTranslation } from 'react-i18next';
import { launchTimeZone } from '../data/launch';
import { availableVotingPeriods } from '../data/schedule';
import { Countdown } from './LaunchPreview';
import { InterfaceIcon } from './InterfaceIcon';

export function VotingNotice({ date, deadline, now }: { date?: string; deadline?: number; now: number }) {
    const { t, i18n } = useTranslation();
    const locale = i18n.resolvedLanguage;
    const period = date ? availableVotingPeriods[date] : undefined;
    const shortDate = new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', timeZone: launchTimeZone });
    const opening = period ? shortDate.format(Date.parse(period.startsAt)) : '';
    const closes = period ? shortDate.format(Date.parse(period.endsAt)) : '';
    const kind = deadline !== undefined ? 'final' : period?.specialEvent ? 'special' : 'regular';
    const finalDate = deadline === undefined ? '' : new Intl.DateTimeFormat(locale, {
        dateStyle: 'long', timeZone: launchTimeZone,
    }).format(deadline - 1000);
    const finalTime = deadline === undefined ? '' : new Intl.DateTimeFormat(locale, {
        timeStyle: 'medium', timeZone: launchTimeZone,
    }).format(deadline - 1000);

    return <section className="ballot-panel voting-notice" aria-labelledby={`notice-${date ?? 'final'}`}>
        <InterfaceIcon name="clock" />
        <div className="voting-notice-copy">
            <h2 id={`notice-${date ?? 'final'}`}>{t(`votingWindow.${kind}.heading`)}</h2>
            <p>{t(`votingWindow.${kind}.body`, { opening, closes, date: finalDate, time: finalTime })}</p>
            {date && <a className="text-link voting-notice-link" href={`#/ballot/${date}`}>
                {t(`votingWindow.${kind}.action`, { opening })}<InterfaceIcon name="arrow" />
            </a>}
        </div>
        {deadline !== undefined && <Countdown now={now} deadline={deadline} label={t('votingWindow.final.countdown')} />}
    </section>;
}

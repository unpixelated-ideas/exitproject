import { useTranslation } from 'react-i18next';
import directory from '../data/archive-directory.json';
import { buildVotingPlan } from '../domain/planner';

const plan = buildVotingPlan(directory.rows);
const allowedDates = new Set(plan.map(day => day.date));
const outside = directory.rows.filter(row => row.votingDate && !allowedDates.has(row.votingDate));

export default function VotingPlanner() {
  const { t, i18n } = useTranslation();
  const format = new Intl.DateTimeFormat(i18n.language, { month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' });
  const totals = (exits: number, stations: number) => t('planner.totals', {
    exits: t('planner.exits', { count: exits }),
    stations: t('stationCount', { count: stations }),
  });
  return <section className="content-panel voting-planner" aria-labelledby="planner-heading">
    <h1 id="planner-heading">{t('planner.title')}</h1>
    {outside.length > 0 && <p role="status">{t('planner.outside', { entries: outside.map(row => `${row.name} (${row.votingDate})`).join('; ') })}</p>}
    <table className="planner-table">
      <thead><tr><th scope="col">{t('directory.columns.votingDate')}</th><th scope="col">{t('planner.columns')}</th></tr></thead>
      <tbody>{plan.map(day => <tr key={day.date} className={day.date === '2027-04-01' ? 'planner-special' : undefined}>
        <th scope="row">
          <time dateTime={day.date}>{format.format(new Date(`${day.date}T12:00:00Z`))}</time>
          {day.date === '2027-04-01' && <small>{t('planner.aprilSpecial')}</small>}
          {day.date === '2027-01-01' && <small>{t('planner.opening')}</small>}
        </th>
        <td>{day.stations.length ? <details>
          <summary>{totals(day.exits, day.stations.length)}{day.unknown > 0 && <small>{t('planner.unknownCounts', { count: day.unknown })}</small>}</summary>
          <ul>{day.stations.map(row => <li key={row.id}>{row.name} · {t(`directory.boroughs.${row.borough}`)} <span>({row.exits == null ? t('planner.unknownExits') : t('planner.exits', { count: row.exits })})</span></li>)}</ul>
        </details> : <span className="planner-empty">{totals(0, 0)}</span>}</td>
      </tr>)}</tbody>
    </table>
  </section>;
}

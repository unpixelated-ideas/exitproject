import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ServiceBullet } from './ServiceBullet';

type ServiceOption = { value: string; routes: string[]; label?: string };

export function BoardServicePicker({ value, groups, routes, onSelect }: {
  value: string;
  groups: ServiceOption[];
  routes: string[];
  onSelect: (value: string) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const all = { value: 'all', routes: [], label: t('board.allServices') };
  const individual = routes.map(route => ({ value: route, routes: [route] }));
  const current = [all, ...groups, ...individual].find(option => option.value === value) ?? all;

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event: PointerEvent | KeyboardEvent) {
      if (event instanceof KeyboardEvent && event.key !== 'Tab') return;
      if (event.target instanceof Node && !picker.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keyup', dismissOutside);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keyup', dismissOutside);
    };
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  function optionContent(option: ServiceOption) {
    return <>
      <span className="board-picker-bullets">{option.routes.map(route => <ServiceBullet key={route} id={route} />)}</span>
      {option.label && <span>{option.label}</span>}
    </>;
  }

  function optionButton(option: ServiceOption) {
    return <button key={option.value} type="button" aria-pressed={option.value === current.value}
      onClick={() => { onSelect(option.value); close(); }}>{optionContent(option)}</button>;
  }

  return <div className="board-service-field">
    <span id="board-service-label">{t('board.service')}</span>
    <div className="board-service-picker" ref={picker} onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        event.preventDefault();
        close();
      }
    }}>
      <button className="board-service-trigger" type="button" ref={trigger}
        aria-labelledby="board-service-label board-service-value" aria-expanded={open}
        aria-controls="board-service-options" onClick={() => setOpen(previous => !previous)}>
        <span id="board-service-value">{optionContent(current)}</span>
      </button>
      <div className="board-service-options" id="board-service-options" hidden={!open}>
        {optionButton(all)}
        {groups.length > 0 && <div role="group" aria-label={t('board.platformGroups')}>
          <div className="board-picker-group-label">{t('board.platformGroups')}</div>
          {groups.map(optionButton)}
        </div>}
        {individual.length > 0 && <div role="group" aria-label={t('board.individualServices')}>
          <div className="board-picker-group-label">{t('board.individualServices')}</div>
          {individual.map(optionButton)}
        </div>}
      </div>
    </div>
  </div>;
}

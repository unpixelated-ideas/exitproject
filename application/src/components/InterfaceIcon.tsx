import type { ReactNode } from 'react';

export const appearances = ['system', 'light', 'dark'] as const;
export const appearanceIcons = {
    system: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M12 17v4m-4 0h8" /></>,
    light: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
    dark: <path d="M20.9 13a9 9 0 1 1-9.9-9.9A7.4 7.4 0 0 0 20.9 13Z" />,
};
export const globe = <><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" /></>;

export const palette = <><path d="M12 3a9 9 0 1 0 0 18h1a1.5 1.5 0 0 0 1.1-2.5 1.5 1.5 0 0 1 1.1-2.5H17a4 4 0 0 0 4-4 9 9 0 0 0-9-9Z"/><path d="M7.5 11h.01M10 7.5h.01m4 0h.01m3 3h.01" strokeWidth="2.5"/></>;

export const stationMarkerIconPaths = {
    portal: 'M5 20V5h14v15M9 20V9h6v11M3 20h18',
    elevator: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 7 2-2 2 2m0 4 2 2 2-2',
    entranceDoor: 'M12 4h7v16h-7M3 12h11m-4-4 4 4-4 4',
    exitDoor: 'M12 4H5v16h7m-2-8h11m-4-4 4 4-4 4',
};

const icons = {
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
    ballot: <><path d="M4 11v9h16v-9l-3-3H7l-3 3h16M9 15h6"/><path d="m9 5 2 2 4-4"/></>,
    portal: <path d={stationMarkerIconPaths.portal}/>,
    elevator: <path d={stationMarkerIconPaths.elevator}/>,
    entranceDoor: <path d={stationMarkerIconPaths.entranceDoor}/>,
    exitDoor: <path d={stationMarkerIconPaths.exitDoor}/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
    source: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5m0 4h.01"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    chevron: <path d="m6 9 6 6 6-6"/>,
    review: <><path d="M8 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="8" y="2" width="8" height="6" rx="2"/><path d="m8 14 3 3 5-5"/></>,
} satisfies Record<string, ReactNode>;

export function InterfaceIcon({ name }: { name: keyof typeof icons }) {
    return <svg className="interface-icon" viewBox="0 0 24 24" aria-hidden="true">{icons[name]}</svg>;
}

import type { TFunction } from 'i18next';
import type { Exit, LocalizedText } from '../domain/types';
import { publishedExitLabel } from '../data/exitLabels';

export function stationText(text: LocalizedText, language?: string) {
    return text[language as keyof LocalizedText] ?? text.en;
}

export function detailExitText(exit: Exit, t: TFunction, language?: string, number?: number) {
    const type = exit.type ? t(`entranceTypes.${exit.type}`) : stationText(exit.description, language);
    const direction = exit.accessDirection ? t(`accessDirection.${exit.accessDirection}`) : undefined;
    const location = publishedExitLabel(exit.id);
    const description = direction ? t('stationDetail.directedExit', { type, direction }) : type;
    const details = location ? t('stationDetail.labeledExit', { description, label: `\u2068${location.label}\u2069` }) : description;
    const accessibleName = number === undefined ? details : t('stationDetail.numberedExit', {
        details, number: new Intl.NumberFormat(language).format(number),
    });
    return { type, direction, location, description, accessibleName };
}

export function detailExitIcon(exit: Exit) {
    if (exit.type === 'Elevator') return 'elevator';
    if (exit.accessDirection === 'exitOnly') return 'exitDoor';
    if (exit.accessDirection === 'entranceOnly') return 'entranceDoor';
    return 'portal';
}

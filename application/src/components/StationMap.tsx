import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import { stationMarkerIconPaths } from './InterfaceIcon';
import { detailExitIcon, detailExitText, stationText } from './stationExitDisplay';
import 'leaflet/dist/leaflet.css';
import { publishedExitLabel, type PublishedExitLabel } from '../data/exitLabels';
import type { Assignments, Station } from '../domain/types';

export interface StationMapProps {
    station: Station;
    previewLabels?: Readonly<Record<string, PublishedExitLabel>>;
    assignments: Assignments;
    selectedExitId?: string;
    onSelectExit?: (id: string) => void;
    readOnly?: boolean;
    detail?: boolean;
}

export function StationMap({ station, assignments, selectedExitId, onSelectExit, readOnly = false, detail = false, previewLabels }: StationMapProps) {
    const { t, i18n } = useTranslation();
    const lang = i18n.language === 'ko' ? 'ko' : 'en';
    const container = useRef<HTMLDivElement>(null);
    const mapRef = useRef<L.Map | null>(null);
    const markers = useRef(new Map<string, L.Marker>());
    const select = useRef(onSelectExit);
    const [tileError, setTileError] = useState(false);
    useEffect(() => { select.current = onSelectExit; }, [onSelectExit]);

    useEffect(() => {
        if (!container.current || !station.exits.some(e => e.coordinates)) return;
        const map = L.map(container.current, { maxZoom: 21, scrollWheelZoom: false });
        mapRef.current = map;
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxNativeZoom: 19, maxZoom: 21,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
        }).on('tileerror', () => setTileError(true)).addTo(map);
        const points: L.LatLngTuple[] = [];
        const currentMarkers = markers.current;
        for (const entrance of station.exits) {
            if (!entrance.coordinates) continue;
            const { latitude, longitude } = entrance.coordinates;
            const point: L.LatLngTuple = [latitude, longitude];
            points.push(point);
            const marker = L.marker(point, {
                icon: L.divIcon({ className: 'entrance-marker', html: detail ? '' : '+', iconSize: [44, 44], iconAnchor: [22, 22] }),
                keyboard: detail || !readOnly, interactive: detail || !readOnly, riseOnHover: true,
            }).addTo(map);
            if (detail || !readOnly) marker.on('click', () => select.current?.(entrance.id));
            currentMarkers.set(entrance.id, marker);
        }
        const fit = () => {
            map.invalidateSize();
            map.fitBounds(L.latLngBounds(points), { padding: [36, 36], maxZoom: 20, animate: false });
        };
        fit();
        const observer = new ResizeObserver(fit);
        observer.observe(container.current);
        return () => { observer.disconnect(); currentMarkers.clear(); mapRef.current = null; map.remove(); };
    }, [station, readOnly, detail]);

    useEffect(() => {
        const numberFormat = new Intl.NumberFormat(i18n.resolvedLanguage);
        for (const entrance of station.exits) {
            const marker = markers.current.get(entrance.id);
            const element = marker?.getElement();
            if (!element || !marker) continue;
            const number = assignments[entrance.id];
            const selected = selectedExitId === entrance.id;
            if (selected && !detail) mapRef.current?.panInside(marker.getLatLng(), {padding: [32, 32], animate: false});
            const badge = document.createElement('span');
            if (detail && number === undefined) {
                const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                const path = document.createElementNS(svg.namespaceURI, 'path');
                svg.setAttribute('viewBox', '0 0 24 24');
                svg.classList.add('interface-icon');
                path.setAttribute('d', stationMarkerIconPaths[detailExitIcon(entrance)]);
                svg.append(path);
                badge.append(svg);
            } else {
                badge.textContent = number === undefined ? '+' : detail ? numberFormat.format(number) : String(number);
            }
            badge.setAttribute('aria-hidden', 'true');
            element.replaceChildren(badge);
            element.classList.toggle('numbered', number !== undefined);
            element.classList.toggle('is-selected', selected);
            const detailText = detail ? detailExitText(entrance, t, i18n.resolvedLanguage, number) : undefined;
            const description = detailText?.description ?? entrance.description[i18n.language === 'es' ? 'es' : lang] ?? entrance.description.en;
            const exitLabel = previewLabels ? previewLabels[entrance.id] : publishedExitLabel(entrance.id);
            const details = exitLabel ? `${description}. ${exitLabel.label}` : description;
            const label = detailText?.accessibleName ?? `${details}. ${number === undefined ? t('unassigned') : t('exit', { number })}`;
            element.setAttribute('aria-label', label);
            element.title = label;
            if (detail || !readOnly) {
                element.setAttribute('role', 'button');
                element.setAttribute('aria-pressed', String(selected));
                element.setAttribute('aria-controls', detail ? `location-${entrance.id}` : `picker-${entrance.id}`);
                element.onkeydown = event => {
                    if (event.key === ' ') { event.preventDefault(); select.current?.(entrance.id); }
                };
            }
            marker.setZIndexOffset(selected ? 1000 : 0);
            const tooltip = document.createElement('span');
            tooltip.textContent = description;
            if (exitLabel) {
                const labelLine = document.createElement('bdi');
                labelLine.className = 'station-map-exit-label';
                labelLine.textContent = exitLabel.label;
                tooltip.append(labelLine);
            }
            if (marker.getTooltip()) marker.setTooltipContent(tooltip);
            else marker.bindTooltip(tooltip, { direction: 'top', offset: [0, -18] });
            if (selected) marker.openTooltip(); else marker.closeTooltip();
        }
    }, [station, assignments, selectedExitId, lang, i18n.language, t, readOnly, detail, previewLabels]);

    useEffect(() => {
        const map = mapRef.current;
        if (!detail || !map || !selectedExitId) return;
        const marker = markers.current.get(selectedExitId);
        if (marker && !map.getBounds().pad(-0.12).contains(marker.getLatLng())) {
            map.panTo(marker.getLatLng(), { animate: false });
        }
    }, [detail, selectedExitId, station]);

    useEffect(() => {
        if (!detail || !container.current) return;
        for (const [selector, key] of [['in', 'zoomIn'], ['out', 'zoomOut']]) {
            const control = container.current.querySelector(`.leaflet-control-zoom-${selector}`);
            control?.setAttribute('aria-label', t(`stationDetail.${key}`));
            control?.setAttribute('title', t(`stationDetail.${key}`));
        }
    }, [detail, station, t]);

    const hasOpenStreetMapLabels = !detail && station.exits.some(exit => {
        const label = previewLabels ? previewLabels[exit.id] : publishedExitLabel(exit.id);
        return label?.primarySource.name === 'OpenStreetMap';
    });
    const hasCoordinates = station.exits.some(e => e.coordinates);
    return <div className={detail ? "map-wrap detail-map" : "map-wrap"}>
        {hasCoordinates ? <div ref={container} className="station-map" role="region" aria-label={detail ? t('stationDetail.mapTitle', { station: stationText(station.name, i18n.resolvedLanguage) }) : `${station.name[lang]} · ${t('mapLabel')}`} /> : <p>{t('mapUnavailable')}</p>}
        {detail && <div className="map-caption"><span>{t("mapNote")}</span></div>}
        {hasOpenStreetMapLabels && <p className="exit-label-credits">
            <a href="https://www.openstreetmap.org/copyright">{t('exitLabel.osmCredit')}</a>
        </p>}
        {tileError && <p className="muted" role="status">{t('mapTileError')}</p>}
    </div>;
}

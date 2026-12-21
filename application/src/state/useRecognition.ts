import { useEffect, useState } from 'react';
import { productionApi, productionMode } from '../services/productionVoting';
import { publicPlaces, type Place } from '../domain/recognition';
import type { Assignments } from '../domain/types';

export function useRecognition(period: string | undefined, station: string | undefined, results?: Assignments) {
    const [places, setPlaces] = useState(new Map<string, Place>());
    useEffect(() => {
        if (!productionMode || !period || !station || !results) return;
        const url = productionApi + '/recognition?' + new URLSearchParams({ period, station });
        let current: AbortController | undefined;
        async function refresh() {
            current?.abort();
            if (document.hidden) return;
            const controller = new AbortController();
            current = controller;
            try {
                const response = await fetch(url, {
                    credentials: 'omit', cache: 'no-store',
                    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
                });
                const data = response.ok ? await response.json() : undefined;
                if (!controller.signal.aborted) setPlaces(publicPlaces(data, results!));
            } catch {
                if (!controller.signal.aborted) setPlaces(new Map());
            }
        }
        void refresh();
        const timer = setInterval(refresh, 60000);
        document.addEventListener('visibilitychange', refresh);
        window.addEventListener('pageshow', refresh);
        return () => {
            current?.abort();
            clearInterval(timer);
            document.removeEventListener('visibilitychange', refresh);
            window.removeEventListener('pageshow', refresh);
        };
    }, [period, station, results]);
    return places;
}

import { useEffect, useRef, useState } from 'react';
import { nextVotingBoundary } from '../data/schedule';
import { openProductionPeriods, productionMode, type OpenPeriodSnapshot } from '../services/productionVoting';

export function useVotingClock(route: string) {
    const sample = useRef<{ snapshot: OpenPeriodSnapshot; sampledAt: number } | null>(null);
    const [now, setNow] = useState<number | null>(() => productionMode ? null : Date.now());
    const [confirmed, setConfirmed] = useState<string[]>([]);
    const [offline, setOffline] = useState(false);
    const refreshRef = useRef<() => void>(() => {});

    useEffect(() => {
        function update() {
            const current = sample.current;
            if (current) setNow(Math.floor(current.snapshot.serverNow + performance.now() - current.sampledAt));
            else if (!productionMode) setNow(Date.now());
        }
        let timer: ReturnType<typeof setTimeout>;
        let controller: AbortController | undefined;
        let disposed = false;
        async function refresh() {
            update();
            if (!productionMode || controller || disposed) return;
            clearTimeout(timer);
            const request = new AbortController();
            controller = request;
            const timeout = setTimeout(() => request.abort(), 10_000);
            let delay = 30_000;
            try {
                const snapshot = await openProductionPeriods(request.signal);
                if (disposed) return;
                sample.current = { snapshot, sampledAt: performance.now() };
                setConfirmed(snapshot.periods.map(period => period.id));
                setOffline(false);
                update();
                delay = Math.min(delay, nextVotingBoundary(snapshot.serverNow) - snapshot.serverNow);
            } catch {
                if (disposed) return;
                setConfirmed([]);
                setOffline(true);
            } finally {
                clearTimeout(timeout);
                controller = undefined;
                if (!disposed) timer = setTimeout(() => void refresh(), delay);
            }
        }
        const wake = () => { if (!document.hidden) void refresh(); };
        refreshRef.current = () => void refresh();
        document.addEventListener('visibilitychange', wake);
        window.addEventListener('pageshow', wake);
        const tick = setInterval(update, 1000);
        return () => {
            disposed = true;
            controller?.abort();
            clearTimeout(timer);
            clearInterval(tick);
            document.removeEventListener('visibilitychange', wake);
            window.removeEventListener('pageshow', wake);
        };
    }, []);
    useEffect(() => { refreshRef.current(); }, [route]);

    return { now, confirmed, offline, refresh: () => refreshRef.current() };
}

export type VotingClock = ReturnType<typeof useVotingClock>;

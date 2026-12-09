import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

type Turnstile = {
    render(container: HTMLElement, options: {
        sitekey: string;
        action: string;
        appearance: 'interaction-only';
        language: string;
        callback: (token: string) => void;
        'expired-callback': () => void;
        'error-callback': () => void;
    }): string;
    remove(id: string): void;
};

let scriptLoad: Promise<Turnstile> | undefined;

function loadTurnstile() {
    if (!scriptLoad) {
        scriptLoad = new Promise<Turnstile>((resolve, reject) => {
            const script = document.createElement('script');
            const fail = () => {
                script.remove();
                reject(new Error('Turnstile script unavailable'));
            };
            const timeout = window.setTimeout(fail, 10000);
            script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
            script.async = true;
            script.onload = () => {
                window.clearTimeout(timeout);
                const api = (window as Window & { turnstile?: Turnstile }).turnstile;
                if (api) resolve(api);
                else fail();
            };
            script.onerror = () => {
                window.clearTimeout(timeout);
                fail();
            };
            document.head.append(script);
        }).catch(error => {
            scriptLoad = undefined;
            throw error;
        });
    }
    return scriptLoad;
}

export function VoteVerification({ onToken }: { onToken: (token: string) => void }) {
    const { t, i18n } = useTranslation();
    const container = useRef<HTMLDivElement>(null);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
    const language = i18n.resolvedLanguage ?? 'auto';

    useEffect(() => {
        if (!siteKey) return;
        let active = true;
        let removeWidget: (() => void) | undefined;
        const fail = () => {
            if (!active) return;
            onToken('');
            setFailed(true);
        };
        void loadTurnstile().then(api => {
            if (!active || !container.current) return;
            const widget = api.render(container.current, {
                sitekey: siteKey,
                action: 'vote',
                appearance: 'interaction-only',
                language,
                callback: token => {
                    if (!active) return;
                    onToken(token);
                    setFailed(false);
                },
                'expired-callback': () => { if (active) onToken(''); },
                'error-callback': fail,
            });
            removeWidget = () => api.remove(widget);
        }).catch(fail);
        return () => {
            active = false;
            onToken('');
            removeWidget?.();
        };
    }, [attempt, language, onToken, siteKey]);

    return <>
        <div ref={container} />
        {!siteKey && <p role="alert">{t('productionVoting.unavailable')}</p>}
        {failed && <>
            <p role="alert">{t('productionVoting.verificationFailed')}</p>
            <button type="button" onClick={() => { setFailed(false); setAttempt(value => value + 1); }}>
                {t('productionVoting.retryVerification')}
            </button>
        </>}
    </>;
}

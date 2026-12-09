const namespace = 'exit-project:v2';
const legacyNamespace = 'mta-exit:v2';

export const storage = {
    read(key: string): unknown {
        try {
            const currentKey = `${namespace}:${key}`;
            const current = localStorage.getItem(currentKey);
            if (current !== null) return JSON.parse(current);

            const legacyKey = `${legacyNamespace}:${key}`;
            const legacy = localStorage.getItem(legacyKey);
            if (legacy === null) return null;
            const value: unknown = JSON.parse(legacy);
            try {
                localStorage.setItem(currentKey, legacy);
                if (localStorage.getItem(currentKey) === legacy && localStorage.getItem(legacyKey) === legacy) {
                    localStorage.removeItem(legacyKey);
                }
            } catch {
                // A failed migration leaves the legacy key available on the next read.
            }
            return value;
        } catch {
            return null;
        }
    },
    write(key: string, value: unknown) {
        try {
            localStorage.setItem(`${namespace}:${key}`, JSON.stringify(value));
        } catch {
            // Callers that require persistence verify the saved value.
        }
    }
};

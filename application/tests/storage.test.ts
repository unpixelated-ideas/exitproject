import assert from 'node:assert/strict';
import test from 'node:test';
import { storage } from '../src/services/storage';

test('migrates stored voting state and preferences without replacing current values', () => {
    const values = new Map<string, string>();
    let writable = true;
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
            getItem: (key: string) => values.get(key) ?? null,
            setItem(key: string, value: string) {
                if (!writable) throw new Error('Storage quota exceeded');
                values.set(key, value);
            },
            removeItem: (key: string) => values.delete(key),
        },
    });

    const uuid = 'acb7d9a3-5448-44ca-8558-7855043f8634';
    const legacyKey = 'mta-exit:v2:production:browserId';
    const newKey = 'exit-project:v2:production:browserId';
    values.set(legacyKey, JSON.stringify(uuid));
    writable = false;
    assert.equal(storage.read('production:browserId'), uuid);
    assert.equal(values.get(legacyKey), JSON.stringify(uuid));
    assert.equal(values.has(newKey), false);

    writable = true;
    assert.equal(storage.read('production:browserId'), uuid);
    assert.equal(values.has(legacyKey), false);
    assert.equal(values.get(newKey), JSON.stringify(uuid));
    assert.equal(storage.read('production:browserId'), uuid);

    values.set('mta-exit:v2:language', '"ko"');
    storage.write('language', 'es');
    assert.equal(storage.read('language'), 'es');
});

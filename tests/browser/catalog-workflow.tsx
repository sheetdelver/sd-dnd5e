import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { createMockSdkContext, MockSDKProvider } from '@sheet-delver/sdk/testing';
import type { PreparedActorData } from '@sheet-delver/sdk';
import Sheet from '../../src/ui/Sheet';
import { DnD5eAdapter } from '../../src/logic/adapter';

const root = createRoot(document.getElementById('root')!);
const adapter = new DnD5eAdapter();
const fixture = {
    failAppearance: false,
    actor: null as PreparedActorData | null,
    worldId: 'appearance-world',
    writes: [] as string[],
    calls: [] as Array<{type: string; key: string; formula: string | null; options:unknown}>,
    render(actor: PreparedActorData, isOwner = true) {
        fixture.actor = actor;
        flushSync(() => root.render(<MockSDKProvider context={{...sdk, worldId: fixture.worldId}}>
            <Sheet actor={actor} isOwner={isOwner} onUpdate={async path => { fixture.writes.push(path); throw Error('Unexpected source write'); }}
                onRoll={async (type, key, options) => {
                    fixture.calls.push({type, key, formula: adapter.getRollData(actor, type, key, options)?.formula ?? null, options});
                }}/>
        </MockSDKProvider>));
    },
};
const sdk = createMockSdkContext({moduleId: 'dnd5e', overrides: {
    fetchWithAuth: async () => { throw Error('Unexpected server request'); },
}});
const originalMutate = sdk.documents.mutate.bind(sdk.documents);
sdk.documents.mutate = type => ({ ...originalMutate(type), patch: async (id, updates) => {
    if (type !== 'Actor' || id !== (fixture.actor?.id ?? fixture.actor?._id)) throw Error('Unexpected character write');
    if (fixture.failAppearance) throw Error('Appearance save failed');
    for (const [path, value] of Object.entries(updates)) {
        if (!['flags._sheet_delver.theme', 'flags._sheet_delver.appearance'].includes(path)) throw Error('Unexpected source write');
        fixture.writes.push(`${id}:${path}`);
        const actor = fixture.actor!;
        actor.flags ??= {};
        const flags = actor.flags as Record<string, any>;
        flags._sheet_delver = { ...flags._sheet_delver, [path.split('.').at(-1)!]: value };
    }
    return fixture.actor!;
} });
declare global { interface Window { catalogFixture: typeof fixture } }
window.catalogFixture = fixture;

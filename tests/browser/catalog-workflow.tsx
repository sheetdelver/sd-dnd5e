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
    calls: [] as Array<{type: string; key: string; formula: string | null; options:unknown}>,
    render(actor: PreparedActorData, isOwner = true) {
        flushSync(() => root.render(<MockSDKProvider context={sdk}>
            <Sheet actor={actor} isOwner={isOwner} onUpdate={async () => { throw Error('Unexpected source write'); }}
                onRoll={async (type, key, options) => {
                    fixture.calls.push({type, key, formula: adapter.getRollData(actor, type, key, options)?.formula ?? null, options});
                }}/>
        </MockSDKProvider>));
    },
};
const sdk = createMockSdkContext({moduleId: 'dnd5e', overrides: {
    fetchWithAuth: async () => { throw Error('Unexpected server request'); },
}});
declare global { interface Window { catalogFixture: typeof fixture } }
window.catalogFixture = fixture;

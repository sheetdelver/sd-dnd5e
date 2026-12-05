import { SdkError, type SystemAdapter } from '@sheet-delver/sdk';
import info from '../../../info.json';
import { INVENTORY_TYPES } from '../../rules/shared/inventory';
import { itemSummary, itemDetail } from '../../logic/content/projection';
import { documentIdentity, record } from '../../logic/native/6.0.6/source';
import { assertSameRulesContext, resolveRulesContext, type RulesContext } from '../../logic/rules-context';

export type CallerContentRuntime = Parameters<NonNullable<SystemAdapter['getSystemDataForUser']>>[0];
const declared = new Set(info.compendiumPacks.packs.filter(pack => pack.type === 'Item' && pack.hydrate).map(pack => pack.id));
function begin(runtime: CallerContentRuntime) {
    if (!runtime.access || !runtime.world) throw new SdkError('not_ready', 'Caller content access and world context are required');
    const context = resolveRulesContext(runtime.world.snapshot());
    if (context.status !== 'supported') throw new SdkError('out_of_scope', 'Content requires D&D 6.0.6+ / Foundry 14.367+ and an available rule profile');
    const setting = context.settings['dnd5e.packSourceConfiguration'];
    if (!setting || setting.status === 'unavailable') throw new SdkError('not_ready', 'Native content source policy is unavailable');
    return { context, policy: record(setting.value)! };
}
function revalidate(runtime: CallerContentRuntime, reviewed: RulesContext) {
    if (!runtime.world) throw new SdkError('not_ready', 'World context is unavailable');
    try {
        runtime.world.assertRevision(reviewed.identity!.contextRevision);
        assertSameRulesContext(reviewed, resolveRulesContext(runtime.world.snapshot()));
    } catch { throw new SdkError('conflict', 'World context changed; reload content'); }
}
function allowed(runtime: CallerContentRuntime, packId: string) {
    return runtime.access?.canReadPack(packId) === true && runtime.access.packs().some(pack => pack.id === packId && pack.type === 'Item');
}
// packs() projects native permissions for the whole inventory. Snapshot once per
// synchronous phase, never per Item; refresh after each await, not across requests.
function readablePacks(runtime: CallerContentRuntime) {
    return runtime.access!.packs().filter(pack => pack.type === 'Item' && runtime.access!.canReadPack(pack.id));
}
export async function callerCatalog(runtime: CallerContentRuntime, options: { page?: number; pageSize?: number; packId?: string; inventoryOnly?: boolean; search?: string; worldOnly?: boolean } = {}) {
    const page = options.page ?? 1, pageSize = options.pageSize ?? 50;
    if (!Number.isSafeInteger(page) || page < 1 || page > 10000 || !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 100) throw new SdkError('validation', 'Invalid content page');
    if (options.search !== undefined && (typeof options.search !== 'string' || options.search.length > 200)) throw new SdkError('validation', 'Search must be at most 200 characters');
    if (options.worldOnly && options.packId) throw new SdkError('validation', 'Choose one content source');
    const search = (options.search ?? '').trim().toLocaleLowerCase('en');
    const matches = (summary: ReturnType<typeof itemSummary>) => (!options.inventoryOnly || summary.identified && INVENTORY_TYPES.has(String(summary.type)))
        && (!search || summary.name.toLocaleLowerCase('en').includes(search));
    const { context, policy } = begin(runtime);
    const selected = options.packId;
    const initialPacks = readablePacks(runtime);
    if (selected && !initialPacks.some(pack => pack.id === selected)) throw new SdkError('permission_denied', 'Content source unavailable');
    const packs = initialPacks.map(pack => ({
        id: pack.id, label: pack.label, type: pack.type,
        availability: policy[pack.id] === false ? 'excluded-by-native-policy' : declared.has(pack.id) ? 'declared' : 'external-dependency-E01',
    }));
    const readable = new Set(packs.filter(pack => !options.worldOnly && pack.availability === 'declared' && (!selected || pack.id === selected)).map(pack => pack.id));
    // Public reader is static declared scope. No fallback reads, privileged adapter
    // cache, guessed pack IDs, persistent index or second world lifecycle.
    const raw = readable.size ? await runtime.compendium.findAll('Item') : [];
    revalidate(runtime, context);
    const afterRead = new Set(readablePacks(runtime).map(pack => pack.id));
    const unavailable: Array<{ uuid: string; reason: string }> = [];
    const counts = new Map<string, number>();
    for (const row of raw) if (typeof row.uuid === 'string') counts.set(row.uuid, (counts.get(row.uuid) ?? 0) + 1);
    const items = raw.flatMap(row => {
        const uuid = typeof row.uuid === 'string' ? row.uuid : '';
        const identity = documentIdentity(uuid);
        if (identity?.kind !== 'catalog' || !identity.packId || !readable.has(identity.packId) || !afterRead.has(identity.packId)) return [];
        if (counts.get(uuid)! > 1) {
            if (!unavailable.some(entry => entry.uuid === uuid)) unavailable.push({ uuid, reason: 'duplicate-source-identity' });
            return [];
        }
        try {
            const summary = itemSummary(row, uuid);
            if (!matches(summary)) return [];
            return [{ ...summary, defaultSelected: summary.edition === '2024' }];
        } catch {
            unavailable.push({ uuid, reason: 'invalid-content-source' });
            return []; // Invalid identities are never repaired by name or array position.
        }
    }).sort((a, b) => a.name.localeCompare(b.name, 'en') || a.uuid.localeCompare(b.uuid, 'en'));
    // World Items need detail-level permission; parent/list visibility is not enough.
    // Filter authorized metadata before paging. SDK list pages are zero-based;
    // using the public reader's unpaged result also avoids searching just one page.
    const world = selected ? { rows: [], total: 0 } : await runtime.documents.list('Item', undefined, { minOwnership: 'observer' });
    const worldItems = world.rows.flatMap(row => {
        if (typeof row._id !== 'string') return [];
        try { const summary=itemSummary(row, `Item.${row._id}`);return matches(summary) ? [summary] : []; } catch { return []; }
    }).sort((a, b) => a.name.localeCompare(b.name, 'en') || a.uuid.localeCompare(b.uuid, 'en'));
    revalidate(runtime, context);
    const finalAccess = new Set(readablePacks(runtime).map(pack => pack.id));
    const visibleItems = items.filter(row => finalAccess.has(documentIdentity(row.uuid)!.packId!));
    return {
        context: { identity: context.identity, profile: context.profile },
        packs: packs.filter(pack => finalAccess.has(pack.id)),
        catalog: { rows: visibleItems.slice((page - 1) * pageSize, page * pageSize),
            total: visibleItems.length, page, pageSize,
            unavailable: unavailable.filter(row => finalAccess.has(documentIdentity(row.uuid)!.packId!)) },
        world: { rows: worldItems.slice((page - 1) * pageSize, page * pageSize), total: worldItems.length, page, pageSize },
        limitations: ['E01: optional undeclared packs cannot be read through the current public contract', 'Metadata only; native descriptions and creation choices are not implemented'],
    };
}
export async function callerItemSource(runtime: CallerContentRuntime, uuid: string) {
    const identity = documentIdentity(uuid);
    if (!identity) throw new SdkError('validation', 'Canonical Item UUID required');
    const { context, policy } = begin(runtime);
    if (identity.kind === 'catalog') {
        if (!allowed(runtime, identity.packId!)) throw new SdkError('permission_denied', 'Content source unavailable');
        if (policy[identity.packId!] === false) throw new SdkError('out_of_scope', 'Source excluded by native policy');
        if (!declared.has(identity.packId!)) throw new SdkError('out_of_scope', 'E01: dynamic authorized full reads unavailable');
    }
    const row = identity.kind === 'catalog' ? await runtime.compendium.getById('Item', uuid)
        : identity.kind === 'world' ? await runtime.documents.get('Item', identity.id, { minOwnership: 'observer' })
            : await runtime.documents.fetchByUuid(uuid, { minOwnership: 'observer' });
    revalidate(runtime, context);
    if (identity.kind === 'catalog' && !allowed(runtime, identity.packId!)) throw new SdkError('permission_denied', 'Content source unavailable');
    if (!row) throw new SdkError('not_found', 'Item unavailable');
    // Reject mismatched receipts; a same-name row from another pack/copy is never a substitute.
    if (row._id !== identity.id || identity.kind === 'catalog' && row.uuid !== uuid
        || typeof row.uuid === 'string' && row.uuid !== uuid) throw new SdkError('conflict', 'Content identity changed; reload');
    return { context: { identity: context.identity, profile: context.profile }, source: row };
}
/** Raw source stays server-only; public detail remains a deliberate projection. */
export async function callerItemDetail(runtime: CallerContentRuntime, uuid: string) {
    const result = await callerItemSource(runtime, uuid);
    return { context: result.context, item: itemDetail(result.source, uuid) };
}

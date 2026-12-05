'use client';

import {DeveloperDiagnosticsProvider} from './components/shared/DeveloperDiagnostics';
import React, { useState, useEffect, useId } from 'react';
import {PreparationDiagnostics,PreparationDiagnosticScope} from './components/shared/PreparationDiagnostics';
import type { ActorSheetData, FoundryItem } from '@sheet-delver/sdk';
import { useDocumentMutation, useSDKComponents, useSDK } from '@sheet-delver/sdk/react';
import type { RuleEdit } from '../rules/model';
import type { ActorSheetProps } from '@sheet-delver/sdk/react';
// The platform injects the declared `stylesheet` (info.json manifest) via a <link> to
// /api/modules/dnd5e/assets/... (ADR-0027 decision 27) — no bundler CSS import needed.

// Layout views
import StandardView from './components/layout/StandardView';
import MobileView from './components/layout/MobileView';
import CatalogView from './components/layout/CatalogView';
import type { CharacterRulesModel } from '../rules/model';

// Sheet-level context (actor + onUpdate)
import { SheetProvider } from './components/shared/SheetContext';

/**
 * Sheet — top-level character sheet component for D&D 5e.
 * Receives actor data from ActorPage, derives computed values,
 * categorizes items, and delegates rendering to the appropriate
 * layout view based on viewport width.
 *
 * StandardView: >= 1024px (desktop/tablet landscape)
 * MobileView:   < 1024px (mobile/tablet portrait)
 */

// Breakpoint for switching between standard and mobile layouts
const LAYOUT_BREAKPOINT = 1024;

// The presentational sheet is the only thing this module ships for the actor surface.
// The platform supplies the controller props (ADR-0027 decision 16): the actor, the
// owner flag, the resolved Foundry URL, and host-owned roll/update handlers.
type Props = ActorSheetProps<ActorSheetData & Record<string, any>>;

export default function Sheet({ actor, onRoll, onUpdate, foundryUrl, isOwner }: Props) {
    const { PageHeader } = useSDKComponents();
    const { registerBottomNavigation } = useSDK();
    const mutations = useDocumentMutation('Actor');
    const saveSource = async (edit: RuleEdit, value: string | number | boolean) => {
        if (!isOwner) throw new Error('Owner permission is required.');
        const id = actor._id ?? actor.id;
        if (!id) throw new Error('Character identity is unavailable.');
        if (edit.itemId) await mutations.embedded.update(id, edit.itemId, { [edit.path]: value });
        else await mutations.patch(id, { [edit.path]: value });
    };
    const diagnosticsId='dnd5e-diagnostics-'+useId().replace(/[^a-zA-Z0-9-]/g,'');
    // --- Viewport detection ---
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        // Check initial width
        const check = () => setIsMobile(window.innerWidth < LAYOUT_BREAKPOINT);
        check();

        // Listen for resize events
        window.addEventListener('resize', check);
        return () => window.removeEventListener('resize', check);
    }, []);

    // --- Derive computed values from actor data ---
    const derived = (actor.derived ?? {}) as Record<string, any>;
    const catalogModel = derived.catalogCharacter as CharacterRulesModel | undefined;
    const items: FoundryItem[] = actor.items ?? [];

    // --- Categorize items ---
    const weapons  = items.filter(i => i.type === 'weapon');
    const spells   = items.filter(i => i.type === 'spell');
    const features = items.filter(i => ['feat', 'class', 'subclass', 'background', 'race'].includes(i.type));
    const gear     = items.filter(i => ['equipment', 'consumable', 'tool', 'loot','container'].includes(i.type));

    // --- Shared props for both layout views ---
    const viewProps = {
        actor,
        derived,
        items,
        weapons,
        spells,
        features,
        gear,
        onRoll,
        onUpdate,
        foundryUrl,
        isOwner,
    };

    // --- Render the appropriate layout ---
    return (
        <DeveloperDiagnosticsProvider><SheetProvider
            actor={actor}
            onUpdate={onUpdate}
            isOwner={isOwner}
            foundryUrl={foundryUrl}
        >
            <PageHeader context={actor.name} />
            {catalogModel?.schema === 1 ? <CatalogView registerBottomNavigation={registerBottomNavigation} key={actor._id ?? actor.id} model={catalogModel} foundryUrl={foundryUrl} onRoll={onRoll} onEdit={saveSource} isOwner={isOwner} /> : <PreparationDiagnosticScope.Provider value={diagnosticsId}>
                <PreparationDiagnostics actor={actor} id={diagnosticsId}/>
                {isMobile ? <MobileView {...viewProps} /> : <StandardView {...viewProps} />}
            </PreparationDiagnosticScope.Provider>}
        </SheetProvider></DeveloperDiagnosticsProvider>
    );
}

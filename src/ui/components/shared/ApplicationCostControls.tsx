'use client';
import React from 'react';
import type {RuleConsumption} from '../../../rules/model';
import type {ConsumptionPlan,EffectUseChoices} from '../../../rules/activities/consumption';
export const emptyApplicationUse=():EffectUseChoices=>({slot:'',castLevel:'',scaling:'',cause:'',weaponChoice:''});
export interface ApplicationCostPreview {resources?:RuleConsumption;use:EffectUseChoices;payment:ConsumptionPlan}
export default function ApplicationCostControls({preview,use,onChange,disabled}:{preview:ApplicationCostPreview;use:EffectUseChoices;onChange:(next:EffectUseChoices)=>void;disabled:boolean}){
    const value=preview.resources,method=value?.causes?.find(row=>row.value===use.cause);
    const levels=method?.value?method.castLevels:value?.castLevels,scaling=method?.value?method.scaling:value?.scaling;
    const change=(patch:Partial<EffectUseChoices>)=>onChange({...use,...patch});
    return <>
        {value?.causes&&<label>Casting method <select value={use.cause} disabled={disabled} onChange={event=>change({cause:event.target.value,castLevel:'',scaling:''})}>{value.causes.map(row=><option key={row.value} value={row.value}>{row.label}</option>)}</select></label>}
        {value?.requiresSlot&&<label>Spell slot <select value={use.slot||preview.use.slot} disabled={disabled} onChange={event=>change({slot:event.target.value})}>{value.slots.map(row=><option key={row.value} value={row.value}>{row.label}</option>)}</select></label>}
        {!!levels?.length&&!method?.fixed&&<label>Cast level <select value={use.castLevel||preview.use.castLevel} disabled={disabled} onChange={event=>change({castLevel:event.target.value})}>{levels.map(row=><option key={row.value} value={row.value}>{row.label}</option>)}</select></label>}
        {!!scaling?.values.length&&!method?.fixed&&<label>Amount <select value={use.scaling||preview.payment.scaling} disabled={disabled} onChange={event=>change({scaling:event.target.value})}>{scaling.values.map(value=><option key={value} value={value}>{value}</option>)}</select></label>}
        {value?.weaponChoices&&<label>Weapon setup <select value={use.weaponChoice||preview.use.weaponChoice} disabled={disabled} onChange={event=>change({weaponChoice:event.target.value})}>{value.weaponChoices.map(row=><option key={row.value} value={row.value}>{row.label}</option>)}</select></label>}
        {!!(preview.payment.changes.length||preview.payment.deletions?.length||preview.payment.rolls.length)&&<section><h3>Cost</h3><ul>{preview.payment.changes.map((row,index)=><li key={index}>{row.label}: {String(row.before??'—')} → {row.after}</li>)}{preview.payment.deletions?.map(row=><li key={row.itemId}>{row.label} will be consumed.</li>)}{preview.payment.rolls.map(row=><li key={row.key}>{row.label}: {row.formula}</li>)}</ul></section>}
        {!!preview.payment.issues.length&&<p role="alert">The required resources are unavailable for these choices.</p>}
    </>;
}

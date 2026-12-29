/** Native D20RollModificationField paths shared by initial and final projection. */
const scope = /^system\.(?:abilities\.(?:str|dex|con|int|wis|cha)\.(?:check|save|attack)\.roll|(?:skills|tools)\.[a-zA-Z0-9_-]+\.roll|attributes\.(?:init|death|concentration)\.roll|rolls\.ability\.(?:check|save|skill|tool)|rolls\.attack(?:\.(?:mwak|rwak|msak|rsak))?)$/;
export function rollFieldTarget(key: string, fields: readonly string[]): boolean {
    const parts = key.split('.');
    return !parts.some(part => ['__proto__', 'prototype', 'constructor'].includes(part))
        && fields.includes(parts.pop()!) && scope.test(parts.join('.'));
}
export const rollModeTarget = (key: string) => rollFieldTarget(key, ['mode']);
export const rollBoundTarget = (key: string) => rollFieldTarget(key, ['min', 'max']);

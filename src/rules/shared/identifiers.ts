import {record,text} from './source';
/** Native formatIdentifier fallback for ASCII names. Explicit identifiers always
 * win; non-ASCII transliteration needs native character-map qualification. */
export function fallbackIdentifier(name:unknown):string|null {
    if(typeof name!=='string'||/[^\x20-\x7e]/.test(name))return null;
    const symbols:Record<string,string>={'$':'dollar','%':'percent','&':'and','<':'less','>':'greater','|':'or'};
    return name.replaceAll(/(\w+)([\\|/])(\w+)/g,'$1-$3').replace(/[$%&<>|]/g,char=>symbols[char]).trim().toLowerCase().replace(/[\s-]+/g,'-').replace(/[^a-z0-9-]/g,'')||null;
}
export function itemIdentifier(item:unknown):string|null {return text(record(record(item).system).identifier)??fallbackIdentifier(record(item).name);}

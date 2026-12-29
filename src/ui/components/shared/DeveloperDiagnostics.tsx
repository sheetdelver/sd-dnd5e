'use client';
import React,{createContext,useContext,useEffect,useState} from 'react';
import {playerMessage} from '../../preparationIssues';
const DiagnosticContext=createContext(false);
/** Explicit, local presentation opt-in. Never an authorization or data-access gate. */
export function DeveloperDiagnosticsProvider({children}:{children:React.ReactNode}){
    const [enabled,setEnabled]=useState(false);
    useEffect(()=>{
        const read=()=>setEnabled(new URLSearchParams(window.location.search).get('dnd5eDiagnostics')==='1');
        read();window.addEventListener('popstate',read);return()=>window.removeEventListener('popstate',read);
    },[]);
    return <DiagnosticContext.Provider value={enabled}>{children}</DiagnosticContext.Provider>;
}
export const useDeveloperDiagnostics=()=>useContext(DiagnosticContext);
export function DeveloperOnly({children}:{children:React.ReactNode}){
    return useDeveloperDiagnostics()?<>{children}</>:null;
}
export function useDiagnosticText(){
    const enabled=useDeveloperDiagnostics();
    return (message?:string)=>enabled?message:playerMessage(message);
}

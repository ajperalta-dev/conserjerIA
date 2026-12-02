'use client';
import {useState} from 'react';
import Link from 'next/link';
import {CopilotChat} from './chat';
export function CopilotPanel(){const [open,setOpen]=useState(false);return <><button aria-expanded={open} aria-controls="copilot-panel" onClick={()=>setOpen(!open)}>Copilot</button>{open&&<aside id="copilot-panel" aria-label="Panel Copilot" style={{position:'fixed',right:0,top:60,bottom:0,width:'min(440px,100vw)',overflowY:'auto',zIndex:50,background:'var(--surface, #fff)',color:'var(--text, #0f172a)',padding:20,boxShadow:'0 0 24px #0002'}}><button onClick={()=>setOpen(false)} aria-label="Cerrar Copilot">Cerrar</button><Link href="/dashboard/inteligencia-artificial">Abrir página completa e historial</Link><CopilotChat/></aside>}</>;}

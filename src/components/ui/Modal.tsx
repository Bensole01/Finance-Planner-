import { useEffect,useRef,type ReactNode } from 'react';
export function Modal({open,title,children,onClose}:{open:boolean;title:string;children:ReactNode;onClose:()=>void}){
 const ref=useRef<HTMLDivElement>(null);const trigger=useRef<HTMLElement|null>(null);
 useEffect(()=>{if(!open)return;trigger.current=document.activeElement as HTMLElement;const el=ref.current;el?.querySelector<HTMLElement>('button,input,[tabindex="0"]')?.focus();const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape')onClose();
   if(e.key==='Tab'&&el){const nodes=[...el.querySelectorAll<HTMLElement>('button,input,select,textarea,[tabindex="0"]')];if(!nodes.length)return;const first=nodes[0]!,last=nodes[nodes.length-1]!;if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}
 };document.addEventListener('keydown',key);return()=>{document.removeEventListener('keydown',key);trigger.current?.focus();}},[open,onClose]);
 if(!open)return null;
 return <div className="modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><div ref={ref} className="glass-panel glass-elevated modal" role="dialog" aria-modal="true" aria-label={title}><div className="modal-head"><h2>{title}</h2><button className="icon-button" aria-label="Close" onClick={onClose}>×</button></div>{children}</div></div>
}

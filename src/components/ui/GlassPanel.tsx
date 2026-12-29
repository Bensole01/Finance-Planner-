import type { HTMLAttributes, ReactNode } from 'react';
interface Props extends HTMLAttributes<HTMLDivElement>{children:ReactNode;elevated?:boolean}
export function GlassPanel({children,elevated=false,className='',...props}:Props){return <div className={`glass-panel ${elevated?'glass-elevated':'glass-base'} ${className}`} {...props}>{children}</div>}

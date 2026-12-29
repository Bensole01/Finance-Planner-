import type { ReactNode } from 'react';
import { DesktopIconRail } from './DesktopIconRail';
import { MobileFloatingPillNav } from './MobileFloatingPillNav';
export function AppShell({children,onNavigate,onAdd}:{children:ReactNode;onNavigate:(route:string)=>void;onAdd:()=>void}){return <div className="app-shell"><DesktopIconRail onNavigate={onNavigate} onAdd={onAdd}/><main className="main-content">{children}</main><MobileFloatingPillNav onNavigate={onNavigate} onAdd={onAdd}/></div>}

import type { ReactNode } from 'react';
import { DesktopIconRail } from './DesktopIconRail';
import { MobileFloatingPillNav } from './MobileFloatingPillNav';
export function AppShell({children,onNavigate,onAdd,activeRoute}:{children:ReactNode;onNavigate:(route:string)=>void;onAdd:()=>void;activeRoute:string}){return <div className="app-shell"><DesktopIconRail activeRoute={activeRoute} onNavigate={onNavigate} onAdd={onAdd}/><main className="main-content">{children}</main><MobileFloatingPillNav activeRoute={activeRoute} onNavigate={onNavigate} onAdd={onAdd}/></div>}

import type { ReactNode } from 'react';
export function Card({children,className=''}:{children:ReactNode;className?:string}){return <section className={`glass-panel glass-base card ${className}`}>{children}</section>}

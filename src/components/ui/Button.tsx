import type { ButtonHTMLAttributes, ReactNode } from 'react';
export function Button({children,variant='primary',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{children:ReactNode;variant?:'primary'|'ghost'}){return <button className={`button ${variant}`} {...props}>{children}</button>}

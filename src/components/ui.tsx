import type { ReactNode } from 'react';

const paths = {
    mark: <><path d="M2 12h3m14 0h3M8 12h8"/><rect x="5" y="6" width="3" height="12" rx="1"/><rect x="16" y="6" width="3" height="12" rx="1"/></>,
    home: <><path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-7h6v7"/></>,
    routines: <><rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 11h6m-6 5h6"/></>,
    history: <><path d="M4.6 6.6A9 9 0 1 1 3 14m.5-11v4.5H8M12 7v5l3 2"/></>,
    scale: <><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 10a5 5 0 0 1 10 0H7zm5 0 2-2"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m9 3-.8 2.4-2.4 1-2.4-.7-2 3.4 1.8 1.7v2.4l-1.8 1.7 2 3.4 2.4-.7 2.4 1L9 21h6l.8-2.4 2.4-1 2.4.7 2-3.4-1.8-1.7v-2.4l1.8-1.7-2-3.4-2.4.7-2.4-1L15 3z" transform="translate(1.2 1.2) scale(.9)"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
    chevron: <path d="m9 6 6 6-6 6"/>,
    down: <path d="m6 9 6 6 6-6"/>,
    up: <path d="m6 15 6-6 6 6"/>,
    close: <path d="m6 6 12 12M6 18 18 6"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></>,
    upload: <><path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/></>,
    archive: <><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8m-9 4h4"/></>,
    edit: <><path d="m14 6 4 4M4 20l5-1L21 7l-4-4L5 15z"/></>,
    trash: <><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></>,
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
    return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export function PageHeader({ title, action }: { title: string; action?: ReactNode }) {
    return <header className="page-heading"><h1>{title}</h1>{action}</header>;
}

export function Empty({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
    return <div className="empty">
        <span className="icon-tile"><Icon name={icon} /></span>
        <div><h3>{title}</h3>{children}</div>
    </div>;
}

export function Status({ error, loading }: { error?: string; loading?: boolean }) {
    if (error) return <p className="error" role="alert">{error}</p>;
    if (loading) return <p className="muted" role="status">Loading…</p>;
    return null;
}

export function formatDate(date: Date) {
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatStart(date: Date) {
    return date.toLocaleString(undefined, {
        month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
    });
}

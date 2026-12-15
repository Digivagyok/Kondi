import { useRef, useState } from 'react';
import { useAction } from '../../app/hooks';
import { Icon, PageHeader, Status } from '../../components/ui';
import { downloadFile, localDate, makeBackup, parseBackup, restoreBackup } from '../../services/portability';
import { ExportCard } from './ExportCard';

export function SettingsPage() {
    const backup = useAction();
    const restore = useAction();
    const input = useRef<HTMLInputElement>(null);
    const [message, setMessage] = useState('');

    return <>
        <PageHeader title="Data & settings" />
        <div className="stack">
            <ExportCard />
            <div className="card padded data-row">
                <span className="icon-tile"><Icon name="download" /></span>
                <div><h2>Full backup</h2><p className="muted">Download a JSON copy of all your Kondi data.</p>
                    <Status error={backup.error} />
                </div>
                <button className="button button-outline" disabled={backup.busy || restore.busy} onClick={() => void backup.run(async () => {
                    downloadFile(`kondi-backup-${localDate(new Date())}.json`, await makeBackup(), 'application/json');
                })}>Download backup</button>
            </div>
            <div className="card padded data-row">
                <span className="icon-tile"><Icon name="upload" /></span>
                <div><h2>Restore backup</h2><p className="muted">Replace the data in this browser with a Kondi JSON backup.</p>
                    <Status error={restore.error} />
                    {message && <p className="success" role="status">{message}</p>}
                </div>
                <input ref={input} hidden type="file" accept=".json,application/json" onChange={event => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (!file) return;
                    setMessage('');
                    void restore.run(async () => {
                        const data = parseBackup(await file.text());
                        if (window.confirm('Replace all Kondi data in this browser with the selected backup?')) {
                            await restoreBackup(data);
                            setMessage('Backup restored.');
                        }
                    });
                }} />
                <button className="button button-outline" disabled={restore.busy || backup.busy} onClick={() => input.current?.click()}>
                    {restore.busy ? 'Reading backup…' : 'Choose backup'}
                </button>
            </div>
            <section className="card padded data-row storage-card">
                <span className="icon-tile"><Icon name="lock" /></span>
                <div><h2>Local storage</h2><p className="muted">Your data stays in this browser. Download a backup before clearing site data or moving to another device.</p></div>
            </section>
        </div>
    </>;
}

import { useAction } from '../../app/hooks';
import { Icon, Status } from '../../components/ui';
import { downloadFile, localDate, makeCsv } from '../../services/portability';

export function ExportCard() {
    const action = useAction();
    return <div className="card padded data-row">
        <span className="icon-tile"><Icon name="download" /></span>
        <div><h2>Workout CSV</h2><p className="muted">Download one row per set for spreadsheets and analysis.</p>
            <Status error={action.error} />
        </div>
        <button className="button button-outline" disabled={action.busy} onClick={() => void action.run(async () => {
            downloadFile(`kondi-sets-${localDate(new Date())}.csv`, await makeCsv(), 'text/csv;charset=utf-8');
        })}>Export CSV</button>
    </div>;
}

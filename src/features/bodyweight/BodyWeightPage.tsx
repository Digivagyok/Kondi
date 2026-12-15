import { useState } from 'react';
import { useAction, useQuery } from '../../app/hooks';
import { Empty, Icon, PageHeader, Status, formatDate } from '../../components/ui';
import { localDate } from '../../services/portability';
import { parseWeight } from '../../domain/setValues';
import { bodyWeight } from '../../services/training';

export function BodyWeightPage() {
    const records = useQuery(bodyWeight.list);
    const action = useAction();
    const [weight, setWeight] = useState('');
    const [date, setDate] = useState(() => localDate(new Date()));
    const [message, setMessage] = useState('');
    const sources = { manual: 'Manual', csv: 'CSV', 'apple-health': 'Apple Health', 'health-connect': 'Health Connect' };

    return <>
        <PageHeader title="Bodyweight" />
        <form className="card padded editor" onSubmit={event => {
            event.preventDefault();
            setMessage('');
            void action.run(async () => {
                const weightKg = parseWeight(weight);
                if (weightKg === undefined) throw new Error('Enter a valid bodyweight in kilograms.');
                const now = new Date();
                const measuredAt = date === localDate(now) ? now : new Date(`${date}T12:00:00`);
                await bodyWeight.add(weightKg, measuredAt);
                setWeight('');
                setMessage('Measurement recorded.');
            });
        }}>
            <h2>Record bodyweight</h2>
            <div className="form-row">
                <label className="field">Weight (kg)<input required inputMode="decimal" value={weight}
                    onChange={event => setWeight(event.target.value)} placeholder="e.g. 80.5" /></label>
                <label className="field">Date<input required type="date" value={date} onChange={event => setDate(event.target.value)} /></label>
                <button className="button button-primary" disabled={action.busy || !weight.trim() || !date}><Icon name="plus" /> Record weight</button>
            </div>
            <Status error={action.error} />
            {message && <p className="success" role="status">{message}</p>}
        </form>
        <section className="section-spaced">
            <div className="section-heading"><h2>Measurements</h2></div>
            <Status {...records} />
            {records.value?.length === 0 && <div className="card"><Empty icon="scale" title="No measurements yet" /></div>}
            {records.value && records.value.length > 0 && <ul className="card list">{records.value.map(record =>
                <li className="list-item" key={record.id}>
                    <span className="icon-tile"><Icon name="scale" /></span>
                    <span className="list-label"><strong>{record.weightKg} kg</strong><span>{formatDate(record.measuredAt)}</span></span>
                    <span className="muted">{sources[record.source]}</span>
                </li>,
            )}</ul>}
        </section>
    </>;
}

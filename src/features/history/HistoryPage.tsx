import { useQuery } from '../../app/hooks';
import { Empty, Icon, PageHeader, Status, formatDate, formatStart } from '../../components/ui';
import { workouts } from '../../services/training';

export function HistoryPage() {
    const history = useQuery(workouts.history);
    return <>
        <PageHeader title="History" />
        <Status {...history} />
        {history.value?.length === 0 && <div className="card"><Empty icon="history" title="No workouts yet">
            <p>Finished workouts will appear here.</p>
        </Empty></div>}
        {history.value && history.value.length > 0 && <ul className="card list">{history.value.map(workout =>
            <li key={workout.id}><a className="list-link" href={`#/history/${workout.id}`}>
                <span className="icon-tile"><Icon name="mark" /></span>
                <span className="list-label"><strong>{workout.routineNameSnapshot ?? 'Workout'}</strong>
                    <span>{formatDate(workout.startedAt)}</span></span>
                <Icon name="chevron" size={17} />
            </a></li>,
        )}</ul>}
    </>;
}

export function HistoryDetail({ id }: { id: string }) {
    const detail = useQuery(() => workouts.get(id), id);
    const workout = detail.value?.workout;
    const exercises = detail.value?.exercises.filter(item => item.sets.length) ?? [];

    return <>
        <a className="back-link" href="#/history">‹ History</a>
        <PageHeader title={workout?.routineNameSnapshot ?? 'Workout'} />
        <Status {...detail} />
        {!detail.loading && !detail.error && !workout?.completedAt && <p className="muted">Completed workout unavailable.</p>}
        {workout?.completedAt && <>
            <p className="page-meta">{formatStart(workout.startedAt)} <span aria-hidden="true">·</span> Finished</p>
            {workout.comment && <p>{workout.comment}</p>}
            {exercises.length === 0 && <div className="card"><Empty icon="mark" title="No sets were recorded" /></div>}
            <div className="stack">{exercises.map(({ exercise, sets }) =>
                <section key={exercise.id} className="card padded">
                    <h2>{exercise.exerciseNameSnapshot}</h2>
                    <table className="history-table">
                        <thead><tr><th scope="col">Set</th><th scope="col">KG</th><th scope="col">Reps</th></tr></thead>
                        <tbody>{sets.map(set => <tr key={set.id}><td>{set.setNumber}</td><td>{set.weightKg}</td><td>{set.reps}</td></tr>)}</tbody>
                    </table>
                </section>,
            )}</div>
        </>}
    </>;
}

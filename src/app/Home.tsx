import { useAction, useQuery } from './hooks';
import { navigate } from './router';
import { Empty, Icon, PageHeader, Status, formatDate, formatStart } from '../components/ui';
import { catalog, workouts } from '../services/training';

export function Home() {
    const active = useQuery(workouts.active);
    const routines = useQuery(catalog.routines);
    const exercises = useQuery(catalog.exercises);
    const history = useQuery(workouts.history);
    const action = useAction();
    const available = routines.value?.filter(item => !item.routine.archivedAt) ?? [];
    const exerciseIds = new Set(exercises.value?.filter(item => !item.archivedAt).map(item => item.id));
    const today = new Date();
    const start = (routineId?: string) => void action.run(async () => {
        const workout = await workouts.start(routineId);
        navigate(`/workout/${workout.id}`);
    });

    return <>
        <PageHeader title="Training" action={<span className="today">{formatDate(today)}</span>} />
        <Status error={active.error || action.error} />
        <section className="workout-hero" aria-label="Active workout">
            <div className="hero-art" aria-hidden="true"><Icon name="mark" size={330} /></div>
            <div className="hero-content">
                <div className="hero-label"><span className="hero-status" /> {active.value ? 'Unfinished workout' : 'Workout'}</div>
                {active.value ? <>
                    <h2>{active.value.routineNameSnapshot ?? 'Workout'}</h2>
                    <p>Started {formatStart(active.value.startedAt)}</p>
                    <div className="hero-actions">
                        <a className="button button-accent" href={`#/workout/${active.value.id}`}>Continue workout <Icon name="arrow" size={18} /></a>
                        <button className="button button-dark" disabled={action.busy} onClick={() => {
                            const workout = active.value;
                            if (workout && window.confirm('Discard this unfinished workout and all its recorded sets?')) {
                                void action.run(() => workouts.discard(workout.id));
                            }
                        }}>Discard</button>
                    </div>
                </> : <>
                    <h2>Start a workout</h2>
                    <p>Log sets as you train, in any order.</p>
                    <button className="button button-accent" disabled={active.loading || action.busy || !!active.error}
                        onClick={() => start()}><Icon name="plus" size={20} /> New workout</button>
                </>}
            </div>
        </section>

        <div className="home-grid">
            <section>
                <div className="section-heading"><h2>Routines</h2><a href="#/routines">Manage routines <Icon name="chevron" size={15} /></a></div>
                <Status error={routines.error || exercises.error} loading={routines.loading || exercises.loading} />
                {routines.value && !available.length && <div className="card">
                    <Empty icon="routines" title="No routines yet">
                        <p>Group your exercises into a reusable routine.</p>
                        <a className="button button-outline" href="#/routines/new"><Icon name="plus" size={16} /> Create routine</a>
                    </Empty>
                </div>}
                {available.length > 0 && <ul className="card list">{available.map(({ routine, exerciseIds: assigned }) => {
                    const count = assigned.filter(id => exerciseIds.has(id)).length;
                    return <li key={routine.id} className="list-item">
                        <span className="icon-tile"><Icon name="routines" /></span>
                        <span className="list-label"><strong>{routine.name}</strong><span>{count} {count === 1 ? 'exercise' : 'exercises'}</span></span>
                        <button className="button button-outline compact" aria-label={`Start ${routine.name}`}
                            onClick={() => start(routine.id)} disabled={active.loading || action.busy || !!active.value || !!active.error}>Start</button>
                    </li>;
                })}</ul>}
            </section>
            <section>
                <div className="section-heading"><h2>Recent workouts</h2><a href="#/history">History <Icon name="chevron" size={15} /></a></div>
                <Status {...history} />
                {history.value?.length === 0 && <div className="card">
                    <Empty icon="history" title="No workouts yet"><p>Finished workouts will appear here.</p></Empty>
                </div>}
                {history.value && history.value.length > 0 && <ul className="card list">{history.value.slice(0, 3).map(workout =>
                    <li key={workout.id}><a className="list-link" href={`#/history/${workout.id}`}>
                        <span className="icon-tile"><Icon name="mark" /></span>
                        <span className="list-label"><strong>{workout.routineNameSnapshot ?? 'Workout'}</strong>
                            <span>{formatDate(workout.startedAt)}</span></span>
                        <Icon name="chevron" size={17} />
                    </a></li>,
                )}</ul>}
            </section>
        </div>

        <div className="home-links">
            <a className="card quick-link" href="#/exercises"><Icon name="mark" /><strong>Exercises</strong><Icon name="chevron" size={16} /></a>
            <a className="card quick-link" href="#/bodyweight"><Icon name="scale" /><strong>Bodyweight</strong><Icon name="chevron" size={16} /></a>
            <a className="card quick-link" href="#/settings"><Icon name="download" /><strong>Data & settings</strong><Icon name="chevron" size={16} /></a>
        </div>
    </>;
}

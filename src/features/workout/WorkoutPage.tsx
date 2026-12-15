import { useState } from 'react';
import { useAction, useQuery } from '../../app/hooks';
import { navigate } from '../../app/router';
import { Empty, Icon, PageHeader, Status, formatStart } from '../../components/ui';
import { catalog, workouts } from '../../services/training';
import { SetTable } from './SetTable';

export function WorkoutPage({ id }: { id: string }) {
    const detail = useQuery(() => workouts.get(id), id);
    const exercises = useQuery(catalog.exercises);
    const [showPicker, setShowPicker] = useState(false);
    const [selected, setSelected] = useState('');
    const [writes, setWrites] = useState(0);
    const action = useAction();
    const workout = detail.value;

    if (!workout) {
        return <><PageHeader title="Workout" /><Status {...detail} />
            {!detail.loading && !detail.error && <Empty icon="mark" title="Workout unavailable"><a href="#/">Back to Home</a></Empty>}
        </>;
    }
    if (workout.workout.completedAt) {
        return <><PageHeader title={workout.workout.routineNameSnapshot ?? 'Workout'} />
            <Empty icon="check" title="Workout finished"><a href={`#/history/${id}`}>View in history</a></Empty></>;
    }

    const added = new Set(workout.exercises.map(item => item.exercise.exerciseId));
    const choices = exercises.value?.filter(exercise => !exercise.archivedAt && !added.has(exercise.id)) ?? [];
    const title = workout.workout.routineNameSnapshot ?? 'Workout';

    return <>
        <a className="back-link" href="#/">‹ Home</a>
        <PageHeader title={title} action={
            <button type="button" className="button button-primary" disabled={action.busy || writes > 0}
                onClick={() => void action.run(async () => {
                    await workouts.finish(id);
                    navigate(`/history/${id}`);
                })}><Icon name="check" size={18} /> Finish workout</button>
        } />
        <p className="page-meta"><span className="status-dot" /> In progress <span aria-hidden="true">·</span> {formatStart(workout.workout.startedAt)}</p>
        <Status error={action.error} />
        <div className="stack workout-stack">
            {workout.exercises.length === 0 && <div className="card">
                <Empty icon="mark" title="No exercises in this workout" />
            </div>}
            {workout.exercises.map(item => <SetTable key={item.exercise.id} {...item} onWrite={change => setWrites(count => count + change)} />)}
            {showPicker ? <form className="card padded inline-form" onSubmit={event => {
                event.preventDefault();
                if (selected) void action.run(async () => {
                    await workouts.addExercise(id, selected);
                    setSelected('');
                    setShowPicker(false);
                });
            }}>
                <Status error={exercises.error} loading={exercises.loading} />
                {choices.length > 0 && <div className="form-row">
                    <label className="field">Exercise
                        <select required value={selected} onChange={event => setSelected(event.target.value)}>
                            <option value="">Choose an exercise</option>
                            {choices.map(exercise => <option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}
                        </select>
                    </label>
                    <button className="button button-primary" disabled={!selected || action.busy}>Add exercise</button>
                </div>}
                {!exercises.loading && !exercises.error && choices.length === 0 && <p className="muted">No other exercises available.</p>}
                <div className="form-actions">
                    <a className="button button-outline" href={`#/exercises/new?workout=${id}`}>Create exercise</a>
                    <button className="button button-subtle" type="button" onClick={() => setShowPicker(false)}>Cancel</button>
                </div>
            </form> : <button className="button button-outline add-exercise" onClick={() => setShowPicker(true)}>
                <Icon name="plus" /> Add exercise
            </button>}
        </div>
    </>;
}

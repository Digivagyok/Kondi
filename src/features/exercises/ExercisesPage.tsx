import { useState } from 'react';
import { useAction, useQuery } from '../../app/hooks';
import { navigate } from '../../app/router';
import { Empty, Icon, PageHeader, Status } from '../../components/ui';
import type { Exercise, Muscle } from '../../domain/models';
import { catalog, workouts } from '../../services/training';
import { getMuscleChoices } from './muscleChoices';

export function ExercisesPage() {
    const exercises = useQuery(catalog.exercises);
    const muscles = useQuery(catalog.muscles);
    const active = exercises.value?.filter(exercise => !exercise.archivedAt) ?? [];
    const archived = exercises.value?.filter(exercise => exercise.archivedAt) ?? [];
    const names = new Map(muscles.value?.map(muscle => [muscle.id, muscle.name]));

    return <>
        <PageHeader title="Exercises" action={<a className="button button-primary" href="#/exercises/new"><Icon name="plus" /> New exercise</a>} />
        <Status error={exercises.error || muscles.error} loading={exercises.loading} />
        {exercises.value && !active.length && <div className="card">
            <Empty icon="mark" title="No exercises yet"><p>Create an exercise to start logging sets.</p></Empty>
        </div>}
        {active.length > 0 && <ul className="card list">{active.map(exercise =>
            <li key={exercise.id}><a className="list-link" href={`#/exercises/${exercise.id}`}>
                <span className="icon-tile"><Icon name="mark" /></span>
                <span className="list-label"><strong>{exercise.name}</strong>
                    <span>{exercise.primaryMuscleIds.map(id => names.get(id)).filter(Boolean).join(', ') || 'No primary muscles'}</span>
                </span>
                <Icon name="chevron" size={17} />
            </a></li>,
        )}</ul>}
        {archived.length > 0 && <details className="card disclosure"><summary>Archived exercises ({archived.length})</summary>
            <ul className="plain-list">{archived.map(exercise => <li key={exercise.id}>{exercise.name}</li>)}</ul>
        </details>}
        <MuscleManager />
    </>;
}

function MuscleManager() {
    const muscles = useQuery(catalog.muscles);
    const action = useAction();
    const [name, setName] = useState('');
    const [editing, setEditing] = useState<string>();
    const available = muscles.value?.filter(muscle => !muscle.archivedAt) ?? [];

    return <section className="section-spaced">
        <div className="section-heading"><h2>Muscles</h2></div>
        <div className="card padded">
            <form className="form-row" onSubmit={event => {
                event.preventDefault();
                void action.run(async () => {
                    await catalog.saveMuscle(name, editing);
                    setName('');
                    setEditing(undefined);
                });
            }}>
                <label className="field">{editing ? 'Edit muscle name' : 'Muscle name'}
                    <input required value={name} onChange={event => setName(event.target.value)} />
                </label>
                <button className="button button-outline" disabled={action.busy || !name.trim()}>{editing ? 'Save muscle' : 'Add muscle'}</button>
                {editing && <button className="button button-subtle" type="button" onClick={() => {
                    setName('');
                    setEditing(undefined);
                }}>Cancel</button>}
            </form>
            <Status error={action.error || muscles.error} loading={muscles.loading} />
            {available.length > 0 && <ul className="list muscle-list">{available.map(muscle => <li className="list-item" key={muscle.id}>
                <span className="list-label"><strong>{muscle.name}</strong></span>
                <button className="icon-button" disabled={action.busy} aria-label={`Rename ${muscle.name}`} onClick={() => {
                    setName(muscle.name);
                    setEditing(muscle.id);
                }}><Icon name="edit" size={17} /></button>
                <button className="icon-button" disabled={action.busy} aria-label={`Archive ${muscle.name}`} onClick={() => {
                    if (window.confirm(`Archive ${muscle.name}?`)) void action.run(async () => {
                        await catalog.archiveMuscle(muscle.id);
                        if (editing === muscle.id) {
                            setEditing(undefined);
                            setName('');
                        }
                    });
                }}><Icon name="archive" size={17} /></button>
            </li>)}</ul>}
        </div>
    </section>;
}

export function ExerciseEditor({ id, workoutId }: { id?: string; workoutId?: string }) {
    const exercises = useQuery(catalog.exercises);
    const muscles = useQuery(catalog.muscles);
    const existing = exercises.value?.find(exercise => exercise.id === id && !exercise.archivedAt);
    const waiting = muscles.loading || (!!id && exercises.loading);
    const error = muscles.error || (id ? exercises.error : undefined);
    const back = workoutId ? `/workout/${workoutId}` : '/exercises';

    return <>
        <a className="back-link" href={`#${back}`}>‹ {workoutId ? 'Workout' : 'Exercises'}</a>
        <PageHeader title={id ? 'Edit exercise' : 'New exercise'} />
        <Status error={error} loading={waiting} />
        {!waiting && !error && (id && !existing
            ? <p className="muted">Exercise unavailable.</p>
            : <ExerciseForm exercise={existing} muscles={muscles.value ?? []} workoutId={workoutId} back={back} />)}
    </>;
}

function ExerciseForm({ exercise, muscles, workoutId, back }: {
    exercise?: Exercise; muscles: Muscle[]; workoutId?: string; back: string;
}) {
    const [name, setName] = useState(exercise?.name ?? '');
    const [createdId, setCreatedId] = useState<string>();
    const [muscleSearch, setMuscleSearch] = useState('');
    const [assignments, setAssignments] = useState<Record<string, string>>(() => Object.fromEntries([
        ...(exercise?.primaryMuscleIds ?? []).map(id => [id, 'primary']),
        ...(exercise?.secondaryMuscleIds ?? []).map(id => [id, 'secondary']),
    ]));
    const action = useAction();
    const canSearch = muscles.some(muscle => !muscle.archivedAt);
    const { visibleMuscles, noMatches } = getMuscleChoices(muscles, assignments, muscleSearch);
    return <form className="card padded editor" onSubmit={event => {
        event.preventDefault();
        void action.run(async () => {
            const ids = (role: string) => Object.keys(assignments).filter(id => assignments[id] === role);
            const id = await catalog.saveExercise({
                name, primaryMuscleIds: ids('primary'), secondaryMuscleIds: ids('secondary'),
            }, exercise?.id ?? createdId);
            setCreatedId(id);
            if (workoutId) await workouts.addExercise(workoutId, id);
            navigate(back);
        });
    }}>
        <label className="field">Exercise name<input required value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Bench Press" /></label>
        <fieldset>
            <legend>Muscles</legend>
            {canSearch ? <>
                <input type="search" aria-label="Search muscle groups" placeholder="Search muscle groups"
                    value={muscleSearch} onChange={event => setMuscleSearch(event.target.value)}
                    onKeyDown={event => {
                        if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault();
                    }} />
                <p className="muted muscle-search-status" role="status">{noMatches && 'No matching muscle groups.'}</p>
            </> : <p className="muted">Create muscles from the Exercises page to assign them here.</p>}
            {visibleMuscles.length > 0 && <div className="muscle-choices">{visibleMuscles.map(muscle =>
                <label key={muscle.id} className="muscle-choice">
                    <span>{muscle.name}{muscle.archivedAt && ' (archived)'}</span>
                    <select aria-label={`Role for ${muscle.name}`} value={assignments[muscle.id] ?? ''}
                        onChange={event => {
                            const role = event.target.value;
                            setAssignments(current => ({ ...current, [muscle.id]: role }));
                        }}>
                        <option value="">Unassigned</option>
                        <option value="primary">Primary</option>
                        <option value="secondary">Secondary</option>
                    </select>
                </label>,
            )}</div>}
        </fieldset>
        <Status error={action.error} />
        <div className="form-actions">
            <button className="button button-primary" disabled={action.busy || !name.trim()}>{workoutId ? 'Create and add exercise' : 'Save exercise'}</button>
            <a className="button button-subtle" href={`#${back}`}>Cancel</a>
            {exercise && <button type="button" className="button button-danger" disabled={action.busy} onClick={() => {
                if (window.confirm(`Archive ${exercise.name}? Past workouts will keep this exercise.`)) {
                    void action.run(async () => {
                        await catalog.archiveExercise(exercise.id);
                        navigate(back);
                    });
                }
            }}><Icon name="archive" size={17} /> Archive exercise</button>}
        </div>
    </form>;
}

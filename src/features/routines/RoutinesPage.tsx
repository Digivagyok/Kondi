import { useState } from 'react';
import { useAction, useQuery } from '../../app/hooks';
import { navigate } from '../../app/router';
import { Empty, Icon, PageHeader, Status } from '../../components/ui';
import type { Exercise, RoutineDetail } from '../../domain/models';
import { catalog } from '../../services/training';

export function RoutinesPage() {
    const routines = useQuery(catalog.routines);
    const exercises = useQuery(catalog.exercises);
    const exerciseIds = new Set(exercises.value?.filter(exercise => !exercise.archivedAt).map(exercise => exercise.id));
    const active = routines.value?.filter(item => !item.routine.archivedAt) ?? [];
    const archived = routines.value?.filter(item => item.routine.archivedAt) ?? [];
    return <>
        <PageHeader title="Routines" action={<a className="button button-primary" href="#/routines/new"><Icon name="plus" /> New routine</a>} />
        <Status error={routines.error || exercises.error} loading={routines.loading || exercises.loading} />
        {routines.value && !active.length && <div className="card">
            <Empty icon="routines" title="No routines yet"><p>Create a routine to start workouts with your usual exercises.</p></Empty>
        </div>}
        {active.length > 0 && <ul className="card list">{active.map(({ routine, exerciseIds: assigned }) => {
            const count = assigned.filter(id => exerciseIds.has(id)).length;
            return <li key={routine.id}><a className="list-link" href={`#/routines/${routine.id}`}>
                <span className="icon-tile"><Icon name="routines" /></span>
                <span className="list-label"><strong>{routine.name}</strong><span>{count} {count === 1 ? 'exercise' : 'exercises'}</span></span>
                <Icon name="chevron" size={17} />
            </a></li>;
        })}</ul>}
        {archived.length > 0 && <details className="card disclosure">
            <summary>Archived routines ({archived.length})</summary>
            <ul className="plain-list">{archived.map(({ routine }) => <li key={routine.id}>{routine.name}</li>)}</ul>
        </details>}
    </>;
}

export function RoutineEditor({ id }: { id?: string }) {
    const routines = useQuery(catalog.routines);
    const exercises = useQuery(catalog.exercises);
    const existing = routines.value?.find(item => item.routine.id === id && !item.routine.archivedAt);
    const waiting = exercises.loading || (!!id && routines.loading);
    const error = exercises.error || (id ? routines.error : undefined);
    return <>
        <a className="back-link" href="#/routines">‹ Routines</a>
        <PageHeader title={id ? 'Edit routine' : 'New routine'} />
        <Status error={error} loading={waiting} />
        {!waiting && !error && (id && !existing
            ? <p className="muted">Routine unavailable.</p>
            : <RoutineForm existing={existing} exercises={exercises.value ?? []} />)}
    </>;
}

function RoutineForm({ existing, exercises }: { existing?: RoutineDetail; exercises: Exercise[] }) {
    const [name, setName] = useState(existing?.routine.name ?? '');
    const [ordered, setOrdered] = useState(existing?.exerciseIds ?? []);
    const [selected, setSelected] = useState('');
    const action = useAction();
    const choices = exercises.filter(exercise => !exercise.archivedAt && !ordered.includes(exercise.id));
    const byId = new Map(exercises.map(exercise => [exercise.id, exercise]));

    function move(index: number, step: number) {
        const updated = [...ordered];
        const destination = index + step;
        [updated[destination], updated[index]] = [updated[index], updated[destination]];
        setOrdered(updated);
    }

    return <form className="card padded editor" onSubmit={event => {
        event.preventDefault();
        void action.run(async () => {
            await catalog.saveRoutine(name, ordered, existing?.routine.id);
            navigate('/routines');
        });
    }}>
        <label className="field">Routine name<input required value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Push" /></label>
        <fieldset>
            <legend>Exercises</legend>
            <p className="muted">This order is used when opening a workout.</p>
            {ordered.length > 0 && <ol className="list ordered-list">{ordered.map((id, index) => {
                const exercise = byId.get(id);
                const name = exercise?.name ?? 'Exercise';
                return <li className="list-item" key={id}>
                    <span className="set-number">{index + 1}</span><strong className="list-label">{name}{exercise?.archivedAt && ' (archived)'}</strong>
                    <button type="button" className="icon-button" aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => move(index, -1)}><Icon name="up" size={17} /></button>
                    <button type="button" className="icon-button" aria-label={`Move ${name} down`} disabled={index === ordered.length - 1} onClick={() => move(index, 1)}><Icon name="down" size={17} /></button>
                    <button type="button" className="icon-button" aria-label={`Remove ${name}`} onClick={() => setOrdered(ordered.filter(item => item !== id))}><Icon name="close" size={17} /></button>
                </li>;
            })}</ol>}
            {choices.length > 0 && <div className="form-row">
                <label className="field">Add exercise<select value={selected} onChange={event => setSelected(event.target.value)}>
                    <option value="">Choose an exercise</option>
                    {choices.map(exercise => <option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}
                </select></label>
                <button type="button" className="button button-outline" disabled={!selected} onClick={() => {
                    setOrdered([...ordered, selected]);
                    setSelected('');
                }}><Icon name="plus" size={18} /> Add</button>
            </div>}
            {!choices.length && !ordered.length && <p className="muted">Create an exercise in the Exercises library first.</p>}
        </fieldset>
        <Status error={action.error} />
        <div className="form-actions">
            <button className="button button-primary" disabled={action.busy || !name.trim()}>Save routine</button>
            <a className="button button-subtle" href="#/routines">Cancel</a>
            {existing && <button type="button" className="button button-danger" disabled={action.busy} onClick={() => {
                if (window.confirm(`Archive ${existing.routine.name}? Past workouts will keep this routine.`)) {
                    void action.run(async () => {
                        await catalog.archiveRoutine(existing.routine.id);
                        navigate('/routines');
                    });
                }
            }}><Icon name="archive" size={17} /> Archive routine</button>}
        </div>
    </form>;
}

import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../components/ui';
import type { ID, SetRecord, WorkoutExercise } from '../../domain/models';
import { errorMessage, useQuery } from '../../app/hooks';
import { parseReps, parseWeight } from '../../domain/setValues';
import { workouts } from '../../services/training';

interface SetRowProps {
    id: ID;
    exercise: WorkoutExercise;
    record?: SetRecord;
    number: number;
    suggestedWeight?: number;
    onError: (message: string) => void;
    onWrite: (change: number) => void;
    onNext: () => void;
}

function SetRow({ id, exercise, record, number, suggestedWeight, onError, onWrite, onNext }: SetRowProps) {
    const [weightInput, setWeightInput] = useState<string>();
    const [repsInput, setRepsInput] = useState<string>();
    const [pendingWrites, setPendingWrites] = useState(0);
    const weight = weightInput ?? (record?.weightKg ?? suggestedWeight)?.toString() ?? '';
    const reps = repsInput ?? record?.reps.toString() ?? '';
    const weightRef = useRef<HTMLInputElement>(null);
    const repsRef = useRef<HTMLInputElement>(null);
    const focusTimer = useRef<number>(undefined);
    const pendingCreate = useRef<Promise<void>>(undefined);
    const created = useRef(false);

    useEffect(() => () => window.clearTimeout(focusTimer.current), []);

    useEffect(() => {
        if (!record || pendingWrites) return;
        if (document.activeElement !== weightRef.current && parseWeight(weight) === record.weightKg) {
            setWeightInput(undefined);
        }
        if (document.activeElement !== repsRef.current && parseReps(reps) === record.reps) {
            setRepsInput(undefined);
        }
    }, [record, pendingWrites, weight, reps]);

    async function update(field: 'weightKg' | 'reps', raw: string) {
        const nextWeight = parseWeight(field === 'weightKg' ? raw : weight);
        const nextReps = parseReps(field === 'reps' ? raw : reps);
        const value = field === 'weightKg' ? nextWeight : nextReps;
        if (value === undefined) return;
        const edit = record || pendingCreate.current || created.current;
        if (!edit && (nextWeight === undefined || nextReps === undefined)) return;

        onWrite(1);
        setPendingWrites(count => count + 1);
        onError('');
        try {
            if (edit) {
                await pendingCreate.current;
                await workouts.editSet(id, exercise.id, { [field]: value });
            } else if (nextWeight !== undefined && nextReps !== undefined) {
                const operation = workouts.saveSet(id, exercise.id, { weightKg: nextWeight, reps: nextReps });
                pendingCreate.current = operation;
                try {
                    await operation;
                    created.current = true;
                } finally {
                    pendingCreate.current = undefined;
                }
            }
        } catch (issue) {
            onError(errorMessage(issue));
        } finally {
            onWrite(-1);
            setPendingWrites(count => count - 1);
        }
    }

    async function remove() {
        onWrite(1);
        setPendingWrites(count => count + 1);
        onError('');
        try {
            await workouts.removeSet(id, exercise.id);
        } catch (issue) {
            onError(errorMessage(issue));
        } finally {
            onWrite(-1);
            setPendingWrites(count => count - 1);
        }
    }

    const label = `${exercise.exerciseNameSnapshot}, set ${number}`;
    return <div className={`set-row ${record ? 'set-record' : 'set-draft'}`} data-set-id={id}
        data-draft={!record || undefined} data-untouched={!record && !weightInput && !repsInput || undefined}>
        <span className="set-number">{number}</span>
        <input ref={weightRef} data-field="weight" inputMode="decimal" enterKeyHint="next" value={weight}
            autoComplete="off" placeholder="—" aria-label={`${label}: weight in kilograms`}
            onChange={event => {
                const raw = event.target.value;
                setWeightInput(raw);
                void update('weightKg', raw);
                window.clearTimeout(focusTimer.current);
                if (!record && parseWeight(raw) !== undefined && !/[.,]$/.test(raw)) {
                    focusTimer.current = window.setTimeout(() => {
                        if (document.activeElement === weightRef.current) repsRef.current?.focus();
                    }, 900);
                }
            }}
            onBlur={() => {
                window.clearTimeout(focusTimer.current);
                if (record && (!pendingWrites || parseWeight(weight) === undefined)) setWeightInput(undefined);
            }}
            onKeyDown={event => {
                if (event.key === 'Enter' && parseWeight(weight) !== undefined) {
                    event.preventDefault();
                    repsRef.current?.focus();
                }
            }}
        />
        <input ref={repsRef} data-field="reps" inputMode="numeric" enterKeyHint="next" value={reps}
            autoComplete="off" placeholder="—" aria-label={`${label}: reps`}
            onChange={event => {
                setRepsInput(event.target.value);
                void update('reps', event.target.value);
            }}
            onBlur={() => {
                if (record && (!pendingWrites || parseReps(reps) === undefined)) setRepsInput(undefined);
            }}
            onKeyDown={event => {
                if (event.key === 'Enter' && (record || created.current) && parseReps(reps) !== undefined) {
                    event.preventDefault();
                    onNext();
                }
            }}
        />
        {record
            ? <button className="icon-button delete-set" aria-label={`Remove set ${number} for ${exercise.exerciseNameSnapshot}`}
                title="Remove set" disabled={pendingWrites > 0} onClick={() => void remove()}><Icon name="trash" size={16} /></button>
            : <span className="draft-dot" aria-hidden="true">·</span>}
    </div>;
}

export function SetTable({ exercise, sets, onWrite }: {
    exercise: WorkoutExercise; sets: SetRecord[]; onWrite: (change: number) => void;
}) {
    const previous = useQuery(() => workouts.previousSets(exercise.exerciseId, exercise.workoutId), exercise.id);
    const [draftIds, setDraftIds] = useState<ID[]>(() => [crypto.randomUUID()]);
    const [error, setError] = useState('');
    const table = useRef<HTMLDivElement>(null);

    const savedIds = new Set(sets.map(set => set.id));
    const remaining = draftIds.filter(id => !savedIds.has(id));
    useEffect(() => {
        if (remaining.length === draftIds.length) return;
        setDraftIds(ids => {
            const drafts = ids.filter(id => !savedIds.has(id));
            return drafts.length ? drafts : [crypto.randomUUID()];
        });
    }, [sets, draftIds.length, remaining.length]);

    function focusDraft(id?: ID) {
        const row = table.current?.querySelector(id ? `[data-set-id="${id}"]` : '[data-draft="true"]');
        const field = row?.querySelector<HTMLInputElement>('[data-field="weight"]');
        const target = field?.value ? row?.querySelector<HTMLInputElement>('[data-field="reps"]') : field;
        target?.focus();
        return !!target;
    }

    function addRow() {
        const existing = table.current?.querySelector<HTMLElement>('[data-untouched="true"]')?.dataset.setId;
        if (existing && focusDraft(existing)) return;
        const id = crypto.randomUUID();
        setDraftIds(ids => [...ids, id]);
        window.requestAnimationFrame(() => focusDraft(id));
    }

    const last = sets.at(-1);
    const rows = [
        ...sets.map(record => ({ id: record.id, record, number: record.setNumber })),
        ...remaining.map((id, index) => ({ id, record: undefined, number: (last?.setNumber ?? 0) + index + 1 })),
    ];

    return <section className="card exercise-card" aria-label={exercise.exerciseNameSnapshot}>
        <div className="exercise-heading">
            <span className="icon-tile"><Icon name="mark" /></span>
            <h2>{exercise.exerciseNameSnapshot}</h2>
        </div>
        <div className="previous">
            <span><Icon name="clock" size={15} /> Previous</span>
            {previous.error
                ? <span className="muted">Couldn’t load previous sets</span>
                : previous.value?.length
                    ? <div className="previous-values">{previous.value.map(set =>
                        <span className="chip" key={set.id}>{set.weightKg} × {set.reps}</span>,
                    )}</div>
                    : <span className="muted">{previous.loading ? 'Loading…' : 'No previous sets'}</span>}
        </div>
        <div ref={table} className="set-table">
            <div className="set-labels" aria-hidden="true"><span>Set</span><span>KG</span><span>Reps</span><span /></div>
            {rows.map(row => <SetRow key={row.id} {...row} exercise={exercise}
                suggestedWeight={last?.weightKg} onError={setError} onWrite={onWrite} onNext={() => focusDraft()} />)}
            {error && <p className="error" role="alert">{error}</p>}
        </div>
        <button className="button button-subtle add-set" onClick={addRow}><Icon name="plus" size={18} /> Add set</button>
    </section>;
}

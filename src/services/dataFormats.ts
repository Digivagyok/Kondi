import { z } from 'zod';
import type { RepositoryData } from '../domain/models';

const id = z.string().regex(/^[a-zA-Z0-9_-]+$/);
const name = z.string().trim().min(1);
const timestamp = z.iso.datetime({ offset: true }).transform(value => new Date(value))
    .refine(value => Number.isFinite(value.getTime()), 'Invalid timestamp');
const position = z.number().int().nonnegative();
const namedEntity = z.object({ id, name, createdAt: timestamp, archivedAt: timestamp.optional() });
const backupSchema = z.object({
    format: z.literal('gym-tracker-backup'),
    version: z.literal(1),
    exportedAt: timestamp,
    data: z.object({
        muscles: z.array(namedEntity),
        exercises: z.array(namedEntity.extend({
            primaryMuscleIds: z.array(id), secondaryMuscleIds: z.array(id),
        })),
        routines: z.array(namedEntity),
        routineExercises: z.array(z.object({ id, routineId: id, exerciseId: id, position })),
        workouts: z.array(z.object({
            id, routineId: id.optional(), routineNameSnapshot: name.optional(),
            startedAt: timestamp, completedAt: timestamp.optional(), comment: z.string().optional(),
        })),
        workoutExercises: z.array(z.object({
            id, workoutId: id, exerciseId: id, exerciseNameSnapshot: name, position,
        })),
        sets: z.array(z.object({
            id, workoutExerciseId: id, setNumber: z.number().int().positive(),
            weightKg: z.number().nonnegative(), reps: z.number().int().positive(),
            rpe: z.number().optional(), rir: z.number().optional(), comment: z.string().optional(),
            completedAt: timestamp,
        })),
        bodyWeights: z.array(z.object({
            id, weightKg: z.number().positive(), measuredAt: timestamp,
            source: z.enum(['manual', 'csv', 'apple-health', 'health-connect']),
        })),
    }),
});

export function parseBackup(text: string): RepositoryData {
    let json: unknown;
    try {
        json = JSON.parse(text);
    } catch {
        throw new Error('That file is not valid JSON.');
    }

    const result = backupSchema.safeParse(json);
    if (!result.success) {
        const issue = result.error.issues[0];
        throw new Error(`Unsupported or invalid Kondi backup (${issue.path.join('.') || 'file'}).`);
    }

    const { data } = result.data;
    const ids = (records: { id: string }[]) => new Set(records.map(record => record.id));
    if (Object.values(data).some(records => ids(records).size !== records.length)) {
        throw new Error('The backup contains duplicate record IDs.');
    }
    const muscles = ids(data.muscles);
    const exercises = ids(data.exercises);
    const routines = ids(data.routines);
    const workouts = ids(data.workouts);
    const workoutExercises = ids(data.workoutExercises);
    if (
        data.exercises.some(item => [...item.primaryMuscleIds, ...item.secondaryMuscleIds].some(id => !muscles.has(id))) ||
        data.routineExercises.some(item => !routines.has(item.routineId) || !exercises.has(item.exerciseId)) ||
        data.workouts.some(item => item.routineId !== undefined && !routines.has(item.routineId)) ||
        data.workoutExercises.some(item => !workouts.has(item.workoutId) || !exercises.has(item.exerciseId)) ||
        data.sets.some(item => !workoutExercises.has(item.workoutExerciseId))
    ) {
        throw new Error('The backup contains records that refer to missing data.');
    }
    if (data.workouts.filter(workout => !workout.completedAt).length > 1) {
        throw new Error('The backup contains more than one unfinished workout.');
    }
    if (
        new Set(data.routineExercises.map(item => JSON.stringify([item.routineId, item.exerciseId]))).size !== data.routineExercises.length ||
        new Set(data.workoutExercises.map(item => JSON.stringify([item.workoutId, item.exerciseId]))).size !== data.workoutExercises.length ||
        new Set(data.sets.map(item => JSON.stringify([item.workoutExerciseId, item.setNumber]))).size !== data.sets.length
    ) {
        throw new Error('The backup contains duplicate exercise assignments or set numbers.');
    }
    return data;
}

export function localDate(date: Date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

function csvCell(value: string | number | undefined) {
    let text = String(value ?? '');
    // Preserve numeric fields and keep user-entered text from running as spreadsheet formulas.
    if (typeof value === 'string' && (/^\s*[=+\-@＝＋－＠]/.test(value) || /^[\t\r\n]/.test(value))) {
        text = `'${value}`;
    }
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function buildCsv(data: RepositoryData) {
    const header = 'workout_id,date,routine,exercise,exercise_id,set,weight_kg,reps,rpe,rir,comment';
    const workouts = new Map(data.workouts.map(workout => [workout.id, workout]));
    const exercises = new Map(data.workoutExercises.map(exercise => [exercise.id, exercise]));
    const rows = data.sets.flatMap(set => {
        const exercise = exercises.get(set.workoutExerciseId);
        const workout = exercise && workouts.get(exercise.workoutId);
        return exercise && workout ? [{ set, exercise, workout }] : [];
    }).sort((a, b) => a.workout.startedAt.getTime() - b.workout.startedAt.getTime()
        || a.workout.id.localeCompare(b.workout.id)
        || a.exercise.position - b.exercise.position
        || a.set.setNumber - b.set.setNumber);

    return [header, ...rows.map(({ set, exercise, workout }) => [
        workout.id, localDate(workout.startedAt), workout.routineNameSnapshot,
        exercise.exerciseNameSnapshot, exercise.exerciseId, set.setNumber,
        set.weightKg, set.reps, set.rpe, set.rir, set.comment,
    ].map(csvCell).join(','))].join('\r\n') + '\r\n';
}

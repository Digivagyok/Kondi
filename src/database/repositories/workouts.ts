import type { ID, SetRecord, Workout } from '../../domain/models';
import type { WorkoutRepository } from '../../domain/repositories';
import { db } from '../database';

function findActive() {
    // IndexedDB does not index missing values.
    return db.workouts.orderBy('startedAt').reverse().filter(workout => !workout.completedAt).first();
}

async function ensureActive(id: ID) {
    const workout = await db.workouts.get(id);
    if (!workout || workout.completedAt) throw new Error('This workout is no longer active.');
}

async function ensureActiveExercise(id: ID) {
    const exercise = await db.workoutExercises.get(id);
    if (!exercise) throw new Error('Exercise unavailable in this workout.');
    await ensureActive(exercise.workoutId);
}

const workoutTables = [db.workouts, db.workoutExercises, db.sets];

export const workoutRepository: WorkoutRepository = {
    async start(routineId) {
        return db.transaction('rw', [db.workouts, db.workoutExercises, db.routines, db.routineExercises, db.exercises], async () => {
            const active = await findActive();
            if (active) return active;

            const workout: Workout = { id: crypto.randomUUID(), startedAt: new Date() };
            if (routineId) {
                const routine = await db.routines.get(routineId);
                if (!routine || routine.archivedAt) throw new Error('Routine unavailable.');
                workout.routineId = routine.id;
                workout.routineNameSnapshot = routine.name;
                const assignments = await db.routineExercises.where('routineId').equals(routineId).sortBy('position');
                const exercises = await db.exercises.bulkGet(assignments.map(item => item.exerciseId));
                await db.workoutExercises.bulkAdd(exercises.flatMap((exercise, position) => {
                    if (!exercise || exercise.archivedAt) return [];
                    return [{
                        id: crypto.randomUUID(), workoutId: workout.id, exerciseId: exercise.id,
                        exerciseNameSnapshot: exercise.name, position,
                    }];
                }));
            }
            await db.workouts.add(workout);
            return workout;
        });
    },

    active: findActive,

    async get(id) {
        return db.transaction('r', workoutTables, async () => {
            const workout = await db.workouts.get(id);
            if (!workout) return undefined;
            const exercises = await db.workoutExercises.where('workoutId').equals(id).sortBy('position');
            const records = await db.sets.where('workoutExerciseId').anyOf(exercises.map(item => item.id)).toArray();
            const byExercise = new Map<ID, SetRecord[]>();
            for (const record of records) {
                const sets = byExercise.get(record.workoutExerciseId) ?? [];
                sets.push(record);
                byExercise.set(record.workoutExerciseId, sets);
            }
            return {
                workout,
                exercises: exercises.map(exercise => ({
                    exercise,
                    sets: (byExercise.get(exercise.id) ?? []).sort((a, b) => a.setNumber - b.setNumber),
                })),
            };
        });
    },

    history: () => db.workouts.orderBy('completedAt').reverse().toArray(),

    async addExercise(workoutId, exerciseId) {
        await db.transaction('rw', [db.workouts, db.workoutExercises, db.exercises], async () => {
            await ensureActive(workoutId);
            const exercise = await db.exercises.get(exerciseId);
            if (!exercise || exercise.archivedAt) throw new Error('Exercise unavailable.');
            const items = await db.workoutExercises.where('workoutId').equals(workoutId).sortBy('position');
            if (items.some(item => item.exerciseId === exerciseId)) return;
            await db.workoutExercises.add({
                id: crypto.randomUUID(), workoutId, exerciseId,
                exerciseNameSnapshot: exercise.name,
                position: (items.at(-1)?.position ?? -1) + 1,
            });
        });
    },

    async discard(id) {
        await db.transaction('rw', workoutTables, async () => {
            await ensureActive(id);
            const items = await db.workoutExercises.where('workoutId').equals(id).toArray();
            await db.sets.where('workoutExerciseId').anyOf(items.map(item => item.id)).delete();
            await db.workoutExercises.where('workoutId').equals(id).delete();
            await db.workouts.delete(id);
        });
    },

    async finish(id) {
        await db.transaction('rw', db.workouts, async () => {
            await ensureActive(id);
            await db.workouts.update(id, { completedAt: new Date() });
        });
    },

    async previousSets(exerciseId, workoutId) {
        return db.transaction('r', workoutTables, async () => {
            const exercises = await db.workoutExercises.where('exerciseId').equals(exerciseId).toArray();
            const candidates = exercises.filter(item => item.workoutId !== workoutId);
            const workouts = await db.workouts.bulkGet(candidates.map(item => item.workoutId));
            const ordered = candidates.flatMap((item, index) => {
                const completedAt = workouts[index]?.completedAt;
                return completedAt ? [{ id: item.id, time: completedAt.getTime() }] : [];
            }).sort((a, b) => b.time - a.time);
            for (const item of ordered) {
                const records = await db.sets.where('workoutExerciseId').equals(item.id).sortBy('setNumber');
                if (records.length) return records;
            }
            return [];
        });
    },

    async saveSet(id, workoutExerciseId, values) {
        await db.transaction('rw', workoutTables, async () => {
            await ensureActiveExercise(workoutExerciseId);
            const sets = await db.sets.where('workoutExerciseId').equals(workoutExerciseId).sortBy('setNumber');
            await db.sets.add({
                id, workoutExerciseId, ...values,
                setNumber: (sets.at(-1)?.setNumber ?? 0) + 1,
                completedAt: new Date(),
            });
        });
    },

    async editSet(id, workoutExerciseId, values) {
        await db.transaction('rw', workoutTables, async () => {
            await ensureActiveExercise(workoutExerciseId);
            const set = await db.sets.get(id);
            if (set?.workoutExerciseId !== workoutExerciseId) throw new Error('Set unavailable.');
            await db.sets.update(id, values);
        });
    },

    async removeSet(id, workoutExerciseId) {
        await db.transaction('rw', workoutTables, async () => {
            await ensureActiveExercise(workoutExerciseId);
            const sets = await db.sets.where('workoutExerciseId').equals(workoutExerciseId).sortBy('setNumber');
            const index = sets.findIndex(set => set.id === id);
            if (index < 0) return;
            await db.sets.delete(id);
            for (const set of sets.slice(index + 1)) {
                await db.sets.update(set.id, { setNumber: set.setNumber - 1 });
            }
        });
    },
};

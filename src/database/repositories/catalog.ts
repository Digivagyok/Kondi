import type { ID } from '../../domain/models';
import type { CatalogRepository } from '../../domain/repositories';
import { db } from '../database';

export const catalogRepository: CatalogRepository = {
    muscles: () => db.muscles.orderBy('name').toArray(),

    async saveMuscle(name, id) {
        return db.transaction('rw', db.muscles, async () => {
            const matching = await db.muscles.filter(muscle =>
                muscle.id !== id && muscle.name.toLowerCase() === name.toLowerCase(),
            ).first();
            if (matching) throw new Error('A muscle with that name already exists.');

            if (id) {
                if (!await db.muscles.update(id, { name })) throw new Error('Muscle unavailable.');
                return id;
            }
            return db.muscles.add({ id: crypto.randomUUID(), name, createdAt: new Date() });
        });
    },

    async archiveMuscle(id) {
        await db.muscles.update(id, { archivedAt: new Date() });
    },

    exercises: () => db.exercises.orderBy('name').toArray(),

    async saveExercise(input, id) {
        return db.transaction('rw', [db.exercises, db.muscles], async () => {
            const existing = id ? await db.exercises.get(id) : undefined;
            if (id && (!existing || existing.archivedAt)) throw new Error('Exercise unavailable.');
            const previousIds = [...(existing?.primaryMuscleIds ?? []), ...(existing?.secondaryMuscleIds ?? [])];
            const selectedIds = [...input.primaryMuscleIds, ...input.secondaryMuscleIds];
            const muscles = await db.muscles.bulkGet(selectedIds);
            if (muscles.some(muscle => !muscle || (muscle.archivedAt && !previousIds.includes(muscle.id)))) {
                throw new Error('A selected muscle is unavailable. Reopen this editor and try again.');
            }
            const exerciseId = id ?? crypto.randomUUID();
            return db.exercises.put({
                ...input,
                id: exerciseId,
                createdAt: existing?.createdAt ?? new Date(),
            });
        });
    },

    async archiveExercise(id) {
        await db.exercises.update(id, { archivedAt: new Date() });
    },

    async routines() {
        return db.transaction('r', [db.routines, db.routineExercises], async () => {
            const [routines, assignments] = await Promise.all([
                db.routines.orderBy('name').toArray(), db.routineExercises.orderBy('position').toArray(),
            ]);
            const exerciseIds = new Map<ID, ID[]>();
            for (const assignment of assignments) {
                const list = exerciseIds.get(assignment.routineId) ?? [];
                list.push(assignment.exerciseId);
                exerciseIds.set(assignment.routineId, list);
            }
            return routines.map(routine => ({ routine, exerciseIds: exerciseIds.get(routine.id) ?? [] }));
        });
    },

    async saveRoutine(name, exerciseIds, id) {
        return db.transaction('rw', [db.routines, db.routineExercises, db.exercises], async () => {
            const routine = id ? await db.routines.get(id) : undefined;
            if (id && (!routine || routine.archivedAt)) throw new Error('Routine unavailable.');
            const routineId = id ?? crypto.randomUUID();
            const saved = await db.routineExercises.where('routineId').equals(routineId).toArray();
            const assignments = new Map(saved.map(item => [item.exerciseId, item.id]));
            const exercises = await db.exercises.bulkGet(exerciseIds);
            if (exercises.some(exercise => !exercise || (exercise.archivedAt && !assignments.has(exercise.id)))) {
                throw new Error('A selected exercise is unavailable. Reopen this editor and try again.');
            }
            await db.routines.put({ id: routineId, name, createdAt: routine?.createdAt ?? new Date() });
            await db.routineExercises.where('routineId').equals(routineId).delete();
            await db.routineExercises.bulkAdd(exerciseIds.map((exerciseId, position) => ({
                id: assignments.get(exerciseId) ?? crypto.randomUUID(), routineId, exerciseId, position,
            })));
            return routineId;
        });
    },

    async archiveRoutine(id) {
        await db.routines.update(id, { archivedAt: new Date() });
    },
};

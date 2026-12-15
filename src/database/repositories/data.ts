import type { DataRepository } from '../../domain/repositories';
import type { RepositoryData } from '../../domain/models';
import { db } from '../database';

export const dataRepository: DataRepository = {
    bodyWeights: () => db.bodyWeights.orderBy('measuredAt').reverse().toArray(),

    async addBodyWeight(record) {
        await db.bodyWeights.add(record);
    },

    async readAll() {
        return db.transaction('r', db.tables, async () => ({
            muscles: await db.muscles.toArray(),
            exercises: await db.exercises.toArray(),
            routines: await db.routines.toArray(),
            routineExercises: await db.routineExercises.toArray(),
            workouts: await db.workouts.toArray(),
            workoutExercises: await db.workoutExercises.toArray(),
            sets: await db.sets.toArray(),
            bodyWeights: await db.bodyWeights.toArray(),
        }));
    },

    async replaceAll(data: RepositoryData) {
        await db.transaction('rw', db.tables, async () => {
            for (const table of db.tables) await table.clear();
            await db.muscles.bulkAdd(data.muscles);
            await db.exercises.bulkAdd(data.exercises);
            await db.routines.bulkAdd(data.routines);
            await db.routineExercises.bulkAdd(data.routineExercises);
            await db.workouts.bulkAdd(data.workouts);
            await db.workoutExercises.bulkAdd(data.workoutExercises);
            await db.sets.bulkAdd(data.sets);
            await db.bodyWeights.bulkAdd(data.bodyWeights);
        });
    },
};

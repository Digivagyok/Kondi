import Dexie, { type EntityTable, type Transaction } from 'dexie';
import type {
    BodyWeightRecord, Exercise, Muscle, Routine, RoutineExercise,
    SetRecord, Workout, WorkoutExercise,
} from '../domain/models';
import { defaultMuscleRecords } from './defaultMuscles';

async function seedMuscles(transaction: Transaction) {
    const muscles = transaction.table<Muscle, string>('muscles');
    await muscles.bulkAdd(defaultMuscleRecords(await muscles.toArray()));
}

class KondiDatabase extends Dexie {
    declare muscles: EntityTable<Muscle, 'id'>;
    declare exercises: EntityTable<Exercise, 'id'>;
    declare routines: EntityTable<Routine, 'id'>;
    declare routineExercises: EntityTable<RoutineExercise, 'id'>;
    declare workouts: EntityTable<Workout, 'id'>;
    declare workoutExercises: EntityTable<WorkoutExercise, 'id'>;
    declare sets: EntityTable<SetRecord, 'id'>;
    declare bodyWeights: EntityTable<BodyWeightRecord, 'id'>;

    constructor() {
        super('kondi');
        this.version(1).stores({
            muscles: 'id, name, archivedAt',
            exercises: 'id, name, archivedAt',
            routines: 'id, name, archivedAt',
            routineExercises: 'id, routineId, exerciseId, position',
            workouts: 'id, routineId, startedAt, completedAt',
            workoutExercises: 'id, workoutId, exerciseId, position',
            sets: 'id, workoutExerciseId, completedAt',
            bodyWeights: 'id, measuredAt',
        });
        this.version(2).stores({}).upgrade(seedMuscles);
        this.on('populate', seedMuscles);
    }
}

export const db = new KondiDatabase();

export { liveQuery as observe } from 'dexie';

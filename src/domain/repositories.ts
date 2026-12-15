import type {
    BodyWeightRecord, Exercise, ID, Muscle, RepositoryData, RoutineDetail,
    SetRecord, Workout, WorkoutDetail,
} from './models';

export type ExerciseInput = Pick<Exercise, 'name' | 'primaryMuscleIds' | 'secondaryMuscleIds'>;
export type SetValues = Pick<SetRecord, 'weightKg' | 'reps'>;

export interface CatalogRepository {
    muscles(): Promise<Muscle[]>;
    saveMuscle(name: string, id?: ID): Promise<ID>;
    archiveMuscle(id: ID): Promise<void>;
    exercises(): Promise<Exercise[]>;
    saveExercise(input: ExerciseInput, id?: ID): Promise<ID>;
    archiveExercise(id: ID): Promise<void>;
    routines(): Promise<RoutineDetail[]>;
    saveRoutine(name: string, exerciseIds: ID[], id?: ID): Promise<ID>;
    archiveRoutine(id: ID): Promise<void>;
}

export interface WorkoutRepository {
    start(routineId?: ID): Promise<Workout>;
    active(): Promise<Workout | undefined>;
    get(id: ID): Promise<WorkoutDetail | undefined>;
    history(): Promise<Workout[]>;
    addExercise(workoutId: ID, exerciseId: ID): Promise<void>;
    discard(id: ID): Promise<void>;
    finish(id: ID): Promise<void>;
    previousSets(exerciseId: ID, workoutId: ID): Promise<SetRecord[]>;
    saveSet(id: ID, workoutExerciseId: ID, values: SetValues): Promise<void>;
    editSet(id: ID, workoutExerciseId: ID, values: Partial<SetValues>): Promise<void>;
    removeSet(id: ID, workoutExerciseId: ID): Promise<void>;
}

export interface DataRepository {
    bodyWeights(): Promise<BodyWeightRecord[]>;
    addBodyWeight(record: BodyWeightRecord): Promise<void>;
    readAll(): Promise<RepositoryData>;
    replaceAll(data: RepositoryData): Promise<void>;
}

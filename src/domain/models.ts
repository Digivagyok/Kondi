export type ID = string;

export interface Muscle {
    id: ID;
    name: string;
    createdAt: Date;
    archivedAt?: Date;
}

export interface Exercise {
    id: ID;
    name: string;
    primaryMuscleIds: ID[];
    secondaryMuscleIds: ID[];
    createdAt: Date;
    archivedAt?: Date;
}

export interface Routine {
    id: ID;
    name: string;
    createdAt: Date;
    archivedAt?: Date;
}

export interface RoutineExercise {
    id: ID;
    routineId: ID;
    exerciseId: ID;
    position: number;
}

export interface Workout {
    id: ID;
    routineId?: ID;
    routineNameSnapshot?: string;
    startedAt: Date;
    completedAt?: Date;
    comment?: string;
}

export interface WorkoutExercise {
    id: ID;
    workoutId: ID;
    exerciseId: ID;
    exerciseNameSnapshot: string;
    position: number;
}

export interface SetRecord {
    id: ID;
    workoutExerciseId: ID;
    setNumber: number;
    weightKg: number;
    reps: number;
    rir?: number;
    rpe?: number;
    comment?: string;
    completedAt: Date;
}

export interface BodyWeightRecord {
    id: ID;
    weightKg: number;
    measuredAt: Date;
    source: 'manual' | 'csv' | 'apple-health' | 'health-connect';
}

export interface WorkoutDetail {
    workout: Workout;
    exercises: { exercise: WorkoutExercise; sets: SetRecord[] }[];
}

export interface RoutineDetail {
    routine: Routine;
    exerciseIds: ID[];
}

export interface RepositoryData {
    muscles: Muscle[];
    exercises: Exercise[];
    routines: Routine[];
    routineExercises: RoutineExercise[];
    workouts: Workout[];
    workoutExercises: WorkoutExercise[];
    sets: SetRecord[];
    bodyWeights: BodyWeightRecord[];
}

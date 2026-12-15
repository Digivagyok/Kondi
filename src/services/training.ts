import { catalogRepository } from '../database/repositories/catalog';
import { dataRepository } from '../database/repositories/data';
import { workoutRepository } from '../database/repositories/workouts';
import type { ID } from '../domain/models';
import { checkSet } from '../domain/setValues';
import type { ExerciseInput, SetValues } from '../domain/repositories';

function nameOf(value: string) {
    const name = value.trim();
    if (!name) throw new Error('Enter a name.');
    return name;
}

export const catalog = {
    ...catalogRepository,
    saveMuscle: (value: string, id?: ID) => catalogRepository.saveMuscle(nameOf(value), id),
    saveExercise(input: ExerciseInput, id?: ID) {
        const primaryMuscleIds = [...new Set(input.primaryMuscleIds)];
        const secondaryMuscleIds = [...new Set(input.secondaryMuscleIds)];
        if (secondaryMuscleIds.some(muscle => primaryMuscleIds.includes(muscle))) {
            throw new Error('Assign each muscle as either primary or secondary.');
        }
        return catalogRepository.saveExercise({ name: nameOf(input.name), primaryMuscleIds, secondaryMuscleIds }, id);
    },
    saveRoutine: (value: string, exerciseIds: ID[], id?: ID) =>
        catalogRepository.saveRoutine(nameOf(value), [...new Set(exerciseIds)], id),
};

export const workouts = {
    ...workoutRepository,
    saveSet(id: ID, exerciseId: ID, values: SetValues) {
        checkSet(values);
        return workoutRepository.saveSet(id, exerciseId, values);
    },
    editSet(id: ID, exerciseId: ID, values: Partial<SetValues>) {
        checkSet(values);
        return workoutRepository.editSet(id, exerciseId, values);
    },
};

export const bodyWeight = {
    list: () => dataRepository.bodyWeights(),
    add(weightKg: number, measuredAt: Date) {
        if (!Number.isFinite(weightKg) || weightKg <= 0) throw new Error('Enter a bodyweight greater than zero.');
        if (!Number.isFinite(measuredAt.getTime())) throw new Error('Choose a valid measurement date.');
        return dataRepository.addBodyWeight({ id: crypto.randomUUID(), weightKg, measuredAt, source: 'manual' });
    },
};

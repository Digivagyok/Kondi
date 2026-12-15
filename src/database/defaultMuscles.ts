import type { Muscle } from '../domain/models';

const defaultMuscleNames = [
    'Abdominals',
    'Biceps',
    'Calves',
    'Chest',
    'Forearms',
    'Glutes',
    'Hamstrings',
    'Hip Abductors',
    'Hip Adductors',
    'Hip Flexors',
    'Lats',
    'Lower Back',
    'Obliques',
    'Quadriceps',
    'Shoulders',
    'Traps',
    'Triceps',
    'Upper Back',
];

export function defaultMuscleRecords(existing: Muscle[]): Muscle[] {
    const existingNames = new Set(existing.map(muscle => muscle.name.toLowerCase()));
    const createdAt = new Date();
    return defaultMuscleNames.filter(name => !existingNames.has(name.toLowerCase())).map(name => ({
        id: crypto.randomUUID(), name, createdAt,
    }));
}

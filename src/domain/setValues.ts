import type { SetValues } from './repositories';

export function parseWeight(value: string) {
    const normalized = value.trim().replace(',', '.');
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return undefined;
    const weightKg = Number(normalized);
    return Number.isFinite(weightKg) ? weightKg : undefined;
}

export function parseReps(value: string) {
    const reps = Number(value);
    return /^\d+$/.test(value.trim()) && Number.isSafeInteger(reps) && reps > 0 ? reps : undefined;
}

export function checkSet(values: Partial<SetValues>) {
    if (values.weightKg !== undefined && (!Number.isFinite(values.weightKg) || values.weightKg < 0)) {
        throw new Error('Enter a valid weight in kilograms.');
    }
    if (values.reps !== undefined && (!Number.isSafeInteger(values.reps) || values.reps < 1)) {
        throw new Error('Enter a whole number of reps greater than zero.');
    }
}

import type { Muscle } from '../../domain/models';

export function getMuscleChoices(muscles: Muscle[], assignments: Record<string, string>, search: string) {
    const query = search.trim().toLowerCase();
    const matches = new Set(muscles
        .filter(muscle => query && !muscle.archivedAt && muscle.name.toLowerCase().includes(query))
        .map(muscle => muscle.id));
    const visibleMuscles = muscles.filter(muscle =>
        matches.has(muscle.id) || (Object.hasOwn(assignments, muscle.id) && assignments[muscle.id]),
    );
    return { visibleMuscles, noMatches: query.length > 0 && matches.size === 0 };
}

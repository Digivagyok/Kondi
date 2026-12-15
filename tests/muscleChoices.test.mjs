import assert from 'node:assert/strict';
import test from 'node:test';
import { getMuscleChoices } from '../src/features/exercises/muscleChoices.ts';

const createdAt = new Date('2026-08-16T22:30:00Z');
const chest = { id: 'm1', name: 'Chest', createdAt };
const lowerBack = { id: 'm2', name: 'Lower Back', createdAt };
const upperBack = { id: 'm3', name: 'Upper Back', createdAt, archivedAt: createdAt };
const muscles = [chest, lowerBack, upperBack];

test('a blank muscle search shows only assigned muscles', () => {
    assert.deepEqual(getMuscleChoices(muscles, {}, ''), { visibleMuscles: [], noMatches: false });
    const assignments = { [chest.id]: 'primary', [lowerBack.id]: '', [upperBack.id]: 'secondary' };
    assert.deepEqual(getMuscleChoices(muscles, assignments, ' '), {
        visibleMuscles: [chest, upperBack], noMatches: false,
    });
});

test('search finds active partial matches and keeps assignments visible', () => {
    const assignments = { [chest.id]: 'primary' };
    assert.deepEqual(getMuscleChoices(muscles, assignments, ' BACK '), {
        visibleMuscles: [chest, lowerBack], noMatches: false,
    });
    assert.deepEqual(getMuscleChoices(muscles, assignments, 'upper'), {
        visibleMuscles: [chest], noMatches: true,
    });
    assert.deepEqual(getMuscleChoices(muscles, assignments, 'chest'), {
        visibleMuscles: [chest], noMatches: false,
    });
});

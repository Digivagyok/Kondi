import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultMuscleRecords } from '../src/database/defaultMuscles.ts';

test('a new catalog gets one record per default muscle group', () => {
    const muscles = defaultMuscleRecords([]);
    assert.deepEqual(muscles.map(muscle => muscle.name), [
        'Abdominals', 'Biceps', 'Calves', 'Chest', 'Forearms', 'Glutes', 'Hamstrings',
        'Hip Abductors', 'Hip Adductors', 'Hip Flexors', 'Lats', 'Lower Back', 'Obliques',
        'Quadriceps', 'Shoulders', 'Traps', 'Triceps', 'Upper Back',
    ]);
    assert.equal(new Set(muscles.map(muscle => muscle.id)).size, muscles.length);
});

test('defaults skip existing muscle names regardless of case or archive status', () => {
    const createdAt = new Date('2026-08-16T22:30:00Z');
    const existing = [
        { id: 'm1', name: 'chest', createdAt },
        { id: 'm2', name: 'HAMSTRINGS', createdAt, archivedAt: createdAt },
    ];
    const added = defaultMuscleRecords(existing);
    assert.equal(added.length, 16);
    assert.deepEqual(defaultMuscleRecords([...existing, ...added]), []);
});

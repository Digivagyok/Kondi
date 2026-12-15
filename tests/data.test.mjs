import assert from 'node:assert/strict';
import test from 'node:test';
import { parseReps, parseWeight } from '../src/domain/setValues.ts';
import { buildCsv, localDate, parseBackup } from '../src/services/dataFormats.ts';

const timestamp = '2026-08-16T22:30:00.000Z';

function backupFixture() {
    return {
        format: 'gym-tracker-backup',
        version: 1,
        exportedAt: timestamp,
        data: {
            muscles: [{ id: 'm1', name: 'Chest', createdAt: timestamp }],
            exercises: [{
                id: 'e1', name: 'Barbell Bench Press', createdAt: timestamp, archivedAt: timestamp,
                primaryMuscleIds: ['m1'], secondaryMuscleIds: [],
            }],
            routines: [{ id: 'r1', name: 'Upper', createdAt: timestamp }],
            routineExercises: [{ id: 'rx1', routineId: 'r1', exerciseId: 'e1', position: 0 }],
            workouts: [{
                id: 'w1', routineId: 'r1', routineNameSnapshot: 'Push',
                startedAt: timestamp, completedAt: timestamp,
            }, { id: 'w2', startedAt: timestamp }],
            workoutExercises: [{
                id: 'wx1', workoutId: 'w1', exerciseId: 'e1', exerciseNameSnapshot: 'Bench, "old"', position: 0,
            }],
            sets: [{
                id: 's1', workoutExerciseId: 'wx1', setNumber: 1, weightKg: 80, reps: 8,
                rpe: 9, rir: 1, comment: '=2+2', completedAt: timestamp,
            }],
            bodyWeights: [{ id: 'b1', weightKg: 72.5, measuredAt: timestamp, source: 'manual' }],
        },
    };
}

test('set inputs accept zero kilos and decimal separators, and require whole positive reps', () => {
    assert.equal(parseWeight('80,5'), 80.5);
    assert.equal(parseWeight('80.5'), 80.5);
    assert.equal(parseWeight('0'), 0);
    assert.equal(parseReps('12'), 12);
    for (const input of ['', '-1', 'Infinity', '1e100', '0xFF']) assert.equal(parseWeight(input), undefined);
    for (const input of ['', '0', '-1', '1.5', 'Infinity', '9007199254740992']) assert.equal(parseReps(input), undefined);
});

test('backup round-trip preserves dates, archived entities, and the unfinished workout', () => {
    const backup = backupFixture();
    const data = parseBackup(JSON.stringify(backup));
    assert.equal(data.workouts[0].startedAt.toISOString(), timestamp);
    assert.equal(data.workouts[1].completedAt, undefined);
    assert.equal(data.exercises[0].archivedAt.toISOString(), timestamp);
    assert.deepEqual(parseBackup(JSON.stringify({ ...backup, data })), data);
});

test('restore rejects an unsupported version, dangling relationships, and duplicate IDs', () => {
    const backup = backupFixture();
    assert.throws(() => parseBackup('{'), /valid JSON/);
    assert.throws(() => parseBackup(JSON.stringify({ ...backup, version: 99 })), /Unsupported/);
    backup.data.workoutExercises = [];
    assert.throws(() => parseBackup(JSON.stringify(backup)), /missing data/);
    backup.data.sets.push(backup.data.sets[0]);
    assert.throws(() => parseBackup(JSON.stringify(backup)), /duplicate record IDs/);
});

test('CSV uses workout snapshots and a stable exercise ID, with escaped spreadsheet text', () => {
    const data = parseBackup(JSON.stringify(backupFixture()));
    const date = localDate(new Date(timestamp));
    assert.equal(
        buildCsv(data),
        'workout_id,date,routine,exercise,exercise_id,set,weight_kg,reps,rpe,rir,comment\r\n'
        + `w1,${date},Push,"Bench, ""old""",e1,1,80,8,9,1,'=2+2\r\n`,
    );
});

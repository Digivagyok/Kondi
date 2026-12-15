I want to build an open-source, local-first gym progress tracking application. Use the following requirements and architectural decisions as the source of truth when designing or implementing the project.

## Product goal

The primary goal is to make recording gym performance extremely fast.

During training, the user should be able to record the weight and reps of a set in only a few seconds, then immediately continue training. The app should prioritize data collection and logging speed over analytics, visualizations, social features, or complex workout programming.

The collected data should later be easy to analyze externally, especially through CSV export.

The app is primarily for personal use, but it will be open source and should be reasonably easy for other people to self-host, modify, and adapt.

## Platform

Build the application as a mobile-first PWA.

Technology stack:

- React
- TypeScript
- Vite
- PWA
- IndexedDB
- Dexie.js as the IndexedDB wrapper
- Service Worker / `vite-plugin-pwa`
- No backend for v1
- No authentication
- No cloud database
- No synchronization between devices
- No user accounts

The app must work offline.

Each browser/device has its own completely independent local IndexedDB database.

The application itself should be deployable as static files.

Suitable hosting targets:

- GitHub Pages
- Cloudflare Pages
- nginx
- home server
- Dockerized static nginx deployment

Do not introduce a backend unless a future requirement genuinely needs one.

## Future native support

Do not use React Native for v1.

Apple HealthKit and Android Health Connect cannot be properly accessed directly from a normal PWA.

If native health integration becomes important later, the existing React application should preferably be wrapped using Capacitor.

Possible future architecture:

React PWA
→ Capacitor
→ iOS HealthKit
→ Android Health Connect

Health integration is not part of the initial MVP.

## Units

The application uses kilograms only.

Do not build lb/kg switching.

Use explicit names such as:

```ts
weightKg: number;
```

instead of ambiguous names like:

```ts
weight: number;
```

Users who want other units can modify or convert the data themselves.

## Core concepts

The user creates their own exercises.

The user creates workout routines/days such as:

- Push
- Pull
- Legs
- Upper
- whatever custom name they want

A routine contains exercises.

The user must NOT be forced to perform exercises in the configured routine order.

During an active workout, the user can:

- perform exercises in any order
- skip exercises
- add an exercise that was not originally part of the routine
- add multiple sets
- edit sets
- remove accidentally entered sets

Each set primarily contains:

- weight in kilograms
- reps

Optional/future fields should already be supported in the model:

- RPE
- RIR
- comment

RPE/RIR do not need to be prominent in the v1 UI.

## Critical domain-model rule

Routine templates and completed workout history must be separate concepts.

Changing a routine later must never modify historical workouts.

For example:

A Push routine may originally contain:

- Bench Press
- Incline DB Press
- Triceps Extension

Later the user may change it to:

- Bench Press
- Chest Press
- Triceps Extension

Previously completed workouts must remain unchanged.

Use snapshot fields where appropriate to preserve historical names.

## Suggested domain model

Use UUIDs generated with:

```ts
crypto.randomUUID()
```

Use a common ID type:

```ts
type ID = string;
```

### Muscle

```ts
interface Muscle {
    id: ID;
    name: string;
    createdAt: Date;
    archivedAt?: Date;
}
```

Muscles should be entities rather than arbitrary strings so that inconsistent names do not fragment future analytics.

### Exercise

```ts
interface Exercise {
    id: ID;
    name: string;

    primaryMuscleIds: ID[];
    secondaryMuscleIds: ID[];

    createdAt: Date;
    archivedAt?: Date;
}
```

Exercises are identified by ID, not name.

Renaming an exercise must not break historical progression tracking.

For example:

"Bench"

renamed to

"Barbell Bench Press"

must still be considered the same exercise.

Equipment and movement-pattern metadata are NOT required.

If the user wants to distinguish between movements, they can simply create another exercise.

### Routine

```ts
interface Routine {
    id: ID;
    name: string;

    createdAt: Date;
    archivedAt?: Date;
}
```

### RoutineExercise

```ts
interface RoutineExercise {
    id: ID;

    routineId: ID;
    exerciseId: ID;

    position: number;
}
```

`position` is only the default/display order.

It must not restrict workout execution order.

### Workout

```ts
interface Workout {
    id: ID;

    routineId?: ID;
    routineNameSnapshot?: string;

    startedAt: Date;
    completedAt?: Date;

    comment?: string;
}
```

`routineId` is optional so that an empty/ad-hoc workout can also be started.

An unfinished workout is represented by the absence of `completedAt`.

### WorkoutExercise

```ts
interface WorkoutExercise {
    id: ID;

    workoutId: ID;
    exerciseId: ID;

    exerciseNameSnapshot: string;

    position: number;
}
```

### SetRecord

```ts
interface SetRecord {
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
```

Do not create a persistent SetRecord until both required fields exist:

- weightKg
- reps

Once a set exists, edits should be persisted immediately.

### BodyWeightRecord

```ts
interface BodyWeightRecord {
    id: ID;

    weightKg: number;
    measuredAt: Date;

    source:
        | "manual"
        | "csv"
        | "apple-health"
        | "health-connect";
}
```

Bodyweight must be separate from workouts.

For v1, manual bodyweight entry is sufficient.

## Archive instead of destructive deletion

Exercises and routines that have already been used should normally be archived rather than permanently deleted.

Use:

```ts
archivedAt?: Date;
```

Historical relationships must remain valid.

Archived entities should disappear from normal creation/selection flows but remain available for historical data.

## IndexedDB / Dexie schema

A reasonable initial set of stores is:

```ts
db.version(1).stores({
    muscles: `
        id,
        name,
        archivedAt
    `,

    exercises: `
        id,
        name,
        archivedAt
    `,

    routines: `
        id,
        name,
        archivedAt
    `,

    routineExercises: `
        id,
        routineId,
        exerciseId,
        position
    `,

    workouts: `
        id,
        routineId,
        startedAt,
        completedAt
    `,

    workoutExercises: `
        id,
        workoutId,
        exerciseId,
        position
    `,

    sets: `
        id,
        workoutExerciseId,
        completedAt
    `,

    bodyWeights: `
        id,
        measuredAt
    `
});
```

Do not index every field unnecessarily.

Fields such as:

- weightKg
- reps
- comments

can live on stored objects without being IndexedDB indexes unless a concrete query requires indexing them.

## Application architecture

Avoid directly accessing Dexie from React components everywhere.

Use repository abstractions.

Conceptual architecture:

UI
→ application/services
→ repository interfaces
→ Dexie implementations
→ IndexedDB

Example:

```ts
interface WorkoutRepository {
    create(workout: Workout): Promise<void>;

    get(id: ID): Promise<Workout | undefined>;

    getActive(): Promise<Workout | undefined>;

    complete(id: ID): Promise<void>;

    getHistory(): Promise<Workout[]>;
}
```

Example:

```ts
interface SetRepository {
    create(set: SetRecord): Promise<void>;

    update(set: SetRecord): Promise<void>;

    delete(id: ID): Promise<void>;

    getForWorkoutExercise(
        workoutExerciseId: ID
    ): Promise<SetRecord[]>;
}
```

This abstraction is useful because the project is open source and could later support alternative persistence mechanisms without rewriting the UI.

Do not over-engineer this with unnecessary enterprise patterns.

Do not add Redux unless there is a real requirement for it.

## Suggested source layout

Use a structure similar to:

```text
src/
├── app/
│   ├── App.tsx
│   ├── router.tsx
│   └── providers/
│
├── domain/
│   ├── exercise.ts
│   ├── muscle.ts
│   ├── routine.ts
│   ├── workout.ts
│   └── bodyWeight.ts
│
├── database/
│   ├── database.ts
│   ├── schema.ts
│   │
│   └── repositories/
│       ├── exerciseRepository.ts
│       ├── routineRepository.ts
│       ├── workoutRepository.ts
│       └── bodyWeightRepository.ts
│
├── features/
│   ├── workout/
│   ├── routines/
│   ├── exercises/
│   ├── history/
│   ├── bodyweight/
│   ├── export/
│   └── settings/
│
├── components/
│
├── utils/
│
└── main.tsx
```

Feature-oriented organization is preferred for UI code while keeping domain and persistence layers separate.

## Core UX principle

The most important UX metric is:

"How many taps/keystrokes are required to record a set?"

Recording sets must require almost no ceremony.

The workout screen should look conceptually like:

```text
Bench Press

Previous:
80 × 8
80 × 8
77.5 × 9

SET       KG       REPS
1        [80]      [8]
2        [80]      [ ]
3        [  ]      [ ]

[ + Set ]
```

Important behavior:

- show previous performance directly above/currently around the exercise
- use mobile numeric keyboards
- large touch targets
- automatically move focus from weight to reps
- save immediately when both values exist
- no explicit Save button
- no confirmation dialog for normal set entry
- no unnecessary toast saying "Saved"
- prepare the next row immediately
- preferably prefill the next set's weight using the previous set's weight
- allow editing previous sets
- autosave every change
- closing the app must not lose completed sets

Typical interaction:

1. Tap KG
2. Enter 80
3. Focus automatically moves to REPS
4. Enter 8
5. Set is persisted immediately
6. Next row is ready

If the previous set was 80 kg, the next row may automatically start as:

```text
2    [80]    [ ]
```

so the user only needs to enter reps if the weight stays unchanged.

The application should never interrupt training with unnecessary UI.

## Main screens

### Home

Conceptually:

```text
Gym Tracker

ACTIVE WORKOUT
None

ROUTINES

Push
Pull
Legs

[ + New workout ]

-----------------

History
Bodyweight
Settings
```

If there is an unfinished workout, show it prominently.

### Workout

Core screen of the application.

Show:

- workout/routine name
- exercise cards/sections
- previous performance
- sets
- KG
- reps
- add set
- add exercise
- finish workout

The user may complete exercises in any order.

### Routine editor

Support:

- create routine
- rename routine
- archive routine
- add exercises
- remove exercises
- reorder default exercise order

### Exercise manager

Support:

- create custom exercise
- rename exercise
- assign primary muscles
- assign secondary muscles
- archive exercise

### History

Keep v1 simple.

Show completed workouts and recorded sets.

Do not prioritize charts yet.

### Bodyweight

Support:

- manual bodyweight entry
- basic history

### Data / Export

Support:

- CSV analytics export
- JSON full backup
- JSON restore/import

### Settings

Minimal for v1.

## Workout recovery

All workout data must persist immediately.

If the user closes the PWA during a workout and later opens it again, detect unfinished workouts where:

```ts
completedAt === undefined
```

and prominently offer:

```text
Unfinished workout

Push
Started yesterday at 18:32

[ Continue ] [ Discard ]
```

Continuing should restore the complete workout state.

Discarding should require appropriate confirmation because it deletes active-session data.

## CSV export

CSV is an analytics/interoperability format, NOT the primary database.

Export a denormalized table that is easy to process with:

- Python/pandas
- R
- Excel
- LibreOffice
- custom scripts

Example:

```csv
workout_id,date,routine,exercise,exercise_id,set,weight_kg,reps,rpe,rir,comment
abc,2026-08-16,Push,Bench Press,ex1,1,80,8,,,
abc,2026-08-16,Push,Bench Press,ex1,2,80,7,,,
abc,2026-08-16,Push,Triceps Pushdown,ex7,1,35,12,,,
```

Include both:

- human-readable exercise name
- stable exercise ID

This allows grouping historical data by ID even if an exercise gets renamed.

CSV export is a must-have feature.

## Full backup

CSV is not sufficient for full restoration of application state.

Provide a versioned JSON backup format.

Example:

```json
{
  "format": "gym-tracker-backup",
  "version": 1,
  "exportedAt": "2026-08-16T09:30:00.000Z",
  "data": {
    "muscles": [],
    "exercises": [],
    "routines": [],
    "routineExercises": [],
    "workouts": [],
    "workoutExercises": [],
    "sets": [],
    "bodyWeights": []
  }
}
```

The backup format must include an explicit version number so that future migrations can support old backups.

The app must support restoring such backups.

Because there are no accounts or remote synchronization, export and backup are first-class features.

## Offline behavior

Separate two concerns:

### Application shell

Cache via service worker:

- HTML
- CSS
- JavaScript
- icons
- required static assets

### User data

Store in IndexedDB:

- workouts
- sets
- routines
- exercises
- bodyweight
- settings

The application must remain usable when internet connectivity disappears during a workout.

## Bodyweight / Health future abstraction

Although HealthKit and Health Connect are not part of v1, avoid tightly coupling bodyweight data to one source.

A future abstraction may look like:

```ts
interface BodyWeightProvider {
    getMeasurements(
        from: Date,
        to: Date
    ): Promise<BodyWeightRecord[]>;
}
```

Possible implementations later:

- ManualBodyWeightProvider
- CsvBodyWeightProvider
- AppleHealthBodyWeightProvider
- HealthConnectBodyWeightProvider

Do not implement native providers in v1 unless specifically requested.

## Explicitly out of scope for v1

Do NOT add these unless specifically requested later:

- accounts
- authentication
- social features
- friends
- public profiles
- leaderboards
- cloud synchronization
- backend API
- PostgreSQL
- Firebase/Supabase
- exercise database/API
- predefined exercise catalog
- exercise demonstration media
- photos
- progress photos
- complex charts
- PR detection
- estimated 1RM
- advanced analytics
- workout recommendations
- AI features
- Apple Health integration
- Health Connect integration
- equipment metadata
- movement pattern metadata
- calories
- bar velocity
- tempo tracking
- rest timer
- warmup-set classification
- complex programming/planning system
- lb/kg switching

The application should remain focused.

## MVP implementation order

Build vertically rather than implementing every management screen before the core workflow.

First milestone:

1. Create an exercise
2. Start an empty workout
3. Add the exercise
4. Record `80 kg × 8`
5. Persist it to IndexedDB
6. Close the application
7. Reopen it
8. Continue the unfinished workout
9. Finish the workout
10. View the workout in history
11. Export the data to CSV

Only after this complete end-to-end workflow works well, add:

1. Routine creation
2. Routine exercise assignment
3. Routine exercise ordering
4. Start workout from routine
5. Exercise archive management
6. Bodyweight entry
7. JSON backup/restore
8. broader polish

Do not spend significant effort on visual analytics until real workout data has been collected and the logging workflow has been used in practice.

## Product definition

Use this sentence as the project's guiding principle:

"A local-first, offline-capable PWA for rapidly logging weight and repetitions during resistance training, with user-defined exercises and routines and portable structured data exports."

When making architectural or UX decisions, prioritize:

1. logging speed
2. reliability
3. offline operation
4. data ownership
5. simple self-hosting
6. clean structured exports
7. maintainable open-source architecture

Do not sacrifice these goals for unnecessary features or architectural complexity.

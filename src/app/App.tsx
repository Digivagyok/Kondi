import type { ReactNode } from 'react';
import { Empty, Icon, type IconName } from '../components/ui';
import { BodyWeightPage } from '../features/bodyweight/BodyWeightPage';
import { ExerciseEditor, ExercisesPage } from '../features/exercises/ExercisesPage';
import { HistoryDetail, HistoryPage } from '../features/history/HistoryPage';
import { RoutineEditor, RoutinesPage } from '../features/routines/RoutinesPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { WorkoutPage } from '../features/workout/WorkoutPage';
import { Home } from './Home';
import { useRoute } from './router';

const links: { path: string; label: string; icon: IconName }[] = [
    { path: '/', label: 'Home', icon: 'home' },
    { path: '/routines', label: 'Routines', icon: 'routines' },
    { path: '/exercises', label: 'Exercises', icon: 'mark' },
    { path: '/history', label: 'History', icon: 'history' },
    { path: '/bodyweight', label: 'Bodyweight', icon: 'scale' },
    { path: '/settings', label: 'Settings', icon: 'settings' },
];

export default function App() {
    const route = useRoute();
    const [path, query] = route.split('?');
    const [, section, id, extra] = path.split('/');
    const workoutId = new URLSearchParams(query).get('workout') ?? undefined;
    let page: ReactNode;

    if (!extra) {
        switch (section) {
            case '': page = <Home />; break;
            case 'workout': if (id) page = <WorkoutPage key={route} id={id} />; break;
            case 'routines': page = id ? <RoutineEditor key={route} id={id === 'new' ? undefined : id} /> : <RoutinesPage />; break;
            case 'exercises': page = id ? <ExerciseEditor key={route} id={id === 'new' ? undefined : id} workoutId={workoutId} /> : <ExercisesPage />; break;
            case 'history': page = id ? <HistoryDetail key={route} id={id} /> : <HistoryPage />; break;
            case 'bodyweight': page = <BodyWeightPage />; break;
            case 'settings': page = <SettingsPage />; break;
        }
    }

    return <div className="app-shell">
        <aside className="sidebar">
            <a className="brand" href="#/" aria-label="Kondi Home"><span className="brand-icon"><Icon name="mark" size={27} /></span>Kondi<span className="brand-period">.</span></a>
            <nav className="navigation" aria-label="Main navigation">
                {links.map(({ path, label, icon }) => {
                    const current = path === '/' ? path === route || section === 'workout' : path === `/${section}`;
                    return <a key={path} href={`#${path}`} aria-current={current ? 'page' : undefined}>
                        <Icon name={icon} /><span>{label}</span>
                    </a>;
                })}
            </nav>
            <div className="local-indicator"><Icon name="lock" size={16} /><span>Stored on this device</span></div>
        </aside>
        <main className={`content ${section === 'workout' || (section === 'history' && id) ? 'content-narrow' : ''}`}>
            {page ?? <Empty icon="home" title="Page unavailable"><a href="#/">Back to Home</a></Empty>}
        </main>
    </div>;
}

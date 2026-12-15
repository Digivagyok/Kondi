import { useEffect, useState } from 'react';

export function useRoute() {
    const readRoute = () => window.location.hash.slice(1) || '/';
    const [route, setRoute] = useState(readRoute);
    useEffect(() => {
        const update = () => {
            setRoute(readRoute());
            window.scrollTo(0, 0);
        };
        window.addEventListener('hashchange', update);
        return () => window.removeEventListener('hashchange', update);
    }, []);
    return route;
}

export function navigate(path: string) {
    window.location.hash = path;
}

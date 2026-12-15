import { useEffect, useState } from 'react';
import { observe } from '../database/database';

export function useQuery<T>(read: () => Promise<T>, key = '') {
    const [result, setResult] = useState<{ key: string; value?: T; error?: string }>();
    useEffect(() => {
        const subscription = observe(read).subscribe({
            next: value => setResult({ key, value }),
            error: error => setResult({ key, error: errorMessage(error) }),
        });
        return () => subscription.unsubscribe();
        // The key changes when the query inputs change.
        // Query factories created during render should not resubscribe on every data update.
    }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
    const current = result?.key === key ? result : undefined;
    return { value: current?.value, error: current?.error, loading: current === undefined };
}

export function errorMessage(error: unknown) {
    return error instanceof Error ? error.message : 'Something went wrong.';
}

export function useAction() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    async function run(action: () => Promise<void>) {
        setBusy(true);
        setError('');
        try {
            await action();
        } catch (issue) {
            setError(errorMessage(issue));
        } finally {
            setBusy(false);
        }
    }
    return { busy, error, run };
}

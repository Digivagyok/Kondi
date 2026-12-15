import { dataRepository } from '../database/repositories/data';
import type { RepositoryData } from '../domain/models';
import { buildCsv } from './dataFormats';

export { localDate, parseBackup } from './dataFormats';

export async function makeCsv() {
    return buildCsv(await dataRepository.readAll());
}

export async function makeBackup() {
    return JSON.stringify({
        format: 'gym-tracker-backup',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: await dataRepository.readAll(),
    }, null, 2);
}

export const restoreBackup = (data: RepositoryData) => dataRepository.replaceAll(data);

export function downloadFile(filename: string, content: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

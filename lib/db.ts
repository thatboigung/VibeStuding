import { get, set, del } from 'idb-keyval';
import { Document } from '../types';

const DOCUMENTS_KEY = 'study_documents_v2';

export const saveDocumentsToDB = async (documents: Document[]) => {
    try {
        await set(DOCUMENTS_KEY, documents);
    } catch (err) {
        console.error('[DB] Failed to save documents:', err);
    }
};

export const loadDocumentsFromDB = async (): Promise<Document[]> => {
    try {
        const docs = await get<Document[]>(DOCUMENTS_KEY);
        return docs || [];
    } catch (err) {
        console.error('[DB] Failed to load documents:', err);
        return [];
    }
};

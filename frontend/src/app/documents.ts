import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

// The two kinds of document the backend accepts (its DocumentKind enum).
export type DocumentType = 'INVOICE' | 'PURCHASE_ORDER';

// Matches the DocumentRecord entity in the NestJS backend.
export interface DocumentRecord {
  id: number;
  originalName: string;
  sizeBytes: number;
  documentType: DocumentType;
  uploadedAt: string;
}

// The page loads the list from here with httpResource, and uploads are posted here too.
export const DOCUMENTS_URL = 'http://localhost:3000/documents';

@Service()
export class Documents {
  // Ask Angular for its HTTP client so this service can call the API.
  private readonly http = inject(HttpClient);

  // POST /documents as a multipart form with two fields, `file` and `documentType`,
  // which are the names the backend expects. The backend replies with the saved record.
  uploadDocument(file: File, documentType: DocumentType) {
    const form = new FormData();
    form.append('file', file);
    form.append('documentType', documentType);
    // No Content-Type header: the browser sets it, including the multipart boundary.
    return this.http.post<DocumentRecord>(DOCUMENTS_URL, form);
  }
}

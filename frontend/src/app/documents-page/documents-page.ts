import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import type { HttpErrorResponse } from '@angular/common/http';
import { httpResource } from '@angular/common/http';
import type { DocumentRecord, DocumentType } from '../documents';
import { DOCUMENTS_URL, Documents } from '../documents';

@Component({
  selector: 'app-documents-page',
  imports: [DatePipe],
  templateUrl: './documents-page.html',
  styleUrl: './documents-page.css',
})
export class DocumentsPage {
  // The service that sends uploads to the NestJS API.
  private readonly documentsApi = inject(Documents);

  // Sends GET /documents (newest first) when the page is created, and keeps the
  // result, the loading state and any error together.
  protected readonly documents = httpResource<DocumentRecord[]>(() => DOCUMENTS_URL, {
    defaultValue: [],
  });

  // Upload state: whether an upload is in progress, and any error message.
  protected readonly uploading = signal(false);
  protected readonly uploadError = signal<string | null>(null);

  // The template passes in the file input and the type dropdown, so we can read them directly.
  protected upload(event: Event, fileInput: HTMLInputElement, typeSelect: HTMLSelectElement) {
    event.preventDefault(); // stop the browser's default form submit, which would reload the page

    const file = fileInput.files?.[0];
    // The input is `required`, so the browser normally stops this case first.
    if (!file) {
      return;
    }

    this.uploading.set(true);
    this.uploadError.set(null);

    // The dropdown's value is a plain string, so turn it into one of the two DocumentType values.
    const documentType: DocumentType =
      typeSelect.value === 'PURCHASE_ORDER' ? 'PURCHASE_ORDER' : 'INVOICE';

    this.documentsApi.uploadDocument(file, documentType).subscribe({
      next: (saved) => {
        // Add the saved record to the top of the table (the list is newest first),
        // instead of fetching the whole list again.
        this.documents.update((docs) => [saved, ...docs]);
        fileInput.value = '';
        this.uploading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.uploadError.set(uploadErrorMessage(err.status));
        this.uploading.set(false);
      },
    });
  }

  // Turn a byte count into something readable, e.g. 2048 -> "2.0 KB".
  protected formatSize(bytes: number) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
}

// Turn the backend's HTTP status code into a message the user can act on.
function uploadErrorMessage(status: number) {
  switch (status) {
    case 409:
      return 'This file has already been uploaded.';
    case 400:
      return 'Only PDF files up to 5 MB can be uploaded.';
    default:
      return 'Upload failed. Is the backend running?';
  }
}

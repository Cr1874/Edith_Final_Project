import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DOCUMENTS_URL, Documents } from './documents';

// TestBed is a small Angualr app that exists only for the duration of the test.
describe('Documents', () => {
  it('uploads the file and its type as a POST to /documents', () => {
    // Used a fake HTTP backend, so no real request leaves the test.
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const service = TestBed.inject(Documents);
    const httpMock = TestBed.inject(HttpTestingController);

    // Uploads a tiny fake PDF.
    const file = new File(['%PDF'], 'invoice.pdf');
    service.uploadDocument(file, 'INVOICE').subscribe();

    // Exactly one request went to /documents, as a POST with both form fields.
    const req = httpMock.expectOne(DOCUMENTS_URL);
    expect(req.request.method).toBe('POST');
    const form = req.request.body as FormData;
    expect(form.get('file')).toBe(file);
    expect(form.get('documentType')).toBe('INVOICE');
  });
});

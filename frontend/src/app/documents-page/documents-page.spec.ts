import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { DocumentRecord } from '../documents';
import { DOCUMENTS_URL as API } from '../documents';
import { DocumentsPage } from './documents-page';

const invoice: DocumentRecord = {
  id: 1,
  originalName: 'invoice.pdf',
  sizeBytes: 2048,
  documentType: 'INVOICE',
  uploadedAt: '2026-12-01T10:00:00.000Z',
};

describe('DocumentsPage', () => {
  let fixture: ComponentFixture<DocumentsPage>;
  let httpMock: HttpTestingController;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DocumentsPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(DocumentsPage);
    httpMock = TestBed.inject(HttpTestingController);
    page = fixture.nativeElement;
  });

  // Fail the test if a request was made that the test didn't expect.
  afterEach(() => {
    httpMock.verify();
  });

  // Let httpResource send its GET /documents, then answer it with `docs`.
  async function loadPage(docs: DocumentRecord[]) {
    // httpResource sends its request a moment after the page is created; tick() makes that happen now.
    TestBed.tick();
    httpMock.expectOne(API).flush(docs);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  // Pretend the user picked `file`, then submit the upload form.
  async function submitUpload(file: File) {
    const input = page.querySelector<HTMLInputElement>('input[type="file"]')!;
    // A test can't open the real file picker, so we set the input's files directly.
    Object.defineProperty(input, 'files', { value: [file] });
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  it('shows a row for each document returned by the API', async () => {
    await loadPage([invoice]);

    const rows = page.querySelectorAll('tbody tr');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('invoice.pdf');
    expect(rows[0].textContent).toContain('Invoice');
  });

  it('shows an error message when the API call fails', async () => {
    TestBed.tick();
    httpMock.expectOne(API).flush('boom', { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.textContent).toContain('Could not load documents');
  });

  it('uploads the chosen file and adds it to the top of the table', async () => {
    await loadPage([invoice]);

    const file = new File(['%PDF-1.4'], 'po.pdf', { type: 'application/pdf' });
    await submitUpload(file);

    const req = httpMock.expectOne(API);
    expect(req.request.method).toBe('POST');
    expect((req.request.body as FormData).get('file')).toBe(file);

    req.flush({ ...invoice, id: 2, originalName: 'po.pdf', documentType: 'PURCHASE_ORDER' });
    await fixture.whenStable();
    fixture.detectChanges();

    const rows = page.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('po.pdf');
  });

  it('shows a friendly message when the file was already uploaded', async () => {
    await loadPage([invoice]);

    await submitUpload(new File(['%PDF-1.4'], 'invoice.pdf', { type: 'application/pdf' }));
    httpMock.expectOne(API).flush('duplicate', { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.textContent).toContain('This file has already been uploaded.');
  });
});

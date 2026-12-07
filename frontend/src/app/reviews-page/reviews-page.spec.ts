import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { Review } from '../reviews';
import { ReviewsPage } from './reviews-page';

const API = 'http://localhost:3000/reviews';

describe('ReviewsPage', () => {
  let fixture: ComponentFixture<ReviewsPage>;
  let httpMock: HttpTestingController;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReviewsPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ReviewsPage);
    httpMock = TestBed.inject(HttpTestingController);
    page = fixture.nativeElement;
  });

  // Fail the test if a request was made that the test didn't expect.
  afterEach(() => {
    httpMock.verify();
  });

  // Let httpResource send its GET /reviews, answer it with `body`, then re-render.
  async function answerRequest(
    body: Review[] | string,
    options?: { status: number; statusText: string },
  ) {
    // httpResource sends its request a moment after the page is created; tick() makes that happen now.
    TestBed.tick();
    httpMock.expectOne(API).flush(body, options);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('shows a row for each review returned by the API', async () => {
    await answerRequest([
      { id: 1, poNumber: 'PO-1001', status: 'PENDING' },
      { id: 2, poNumber: 'PO-1002', status: 'IN_REVIEW' },
    ]);

    const rows = page.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('PO-1001');
    expect(rows[1].textContent).toContain('In review');
  });

  it('shows an error message when the API call fails', async () => {
    await answerRequest('boom', { status: 500, statusText: 'Server Error' });

    expect(page.textContent).toContain('Could not load reviews');
  });
});

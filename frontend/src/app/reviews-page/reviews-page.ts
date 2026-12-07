import { Component } from '@angular/core';
import { httpResource } from '@angular/common/http';
import type { Review } from '../reviews';

@Component({
  selector: 'app-reviews-page',
  imports: [],
  templateUrl: './reviews-page.html',
  styleUrl: './reviews-page.css',
})
export class ReviewsPage {
  // Sends GET /reviews when the page is created, and keeps the result,
  // the loading state and any error together.
  protected readonly reviews = httpResource<Review[]>(() => 'http://localhost:3000/reviews', {
    defaultValue: [],
  });
}

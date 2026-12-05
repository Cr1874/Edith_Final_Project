import type { Routes } from '@angular/router';
import { ReviewsPage } from './reviews-page/reviews-page';
import { DocumentsPage } from './documents-page/documents-page';

export const routes: Routes = [
    // The default route, which shows the reviews page.
    { path: '', component: ReviewsPage },
    // Lists uploaded invoices and purchase orders.
    { path: 'documents', component: DocumentsPage }
];

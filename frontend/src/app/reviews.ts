// Matches the Review entity in the NestJS backend.
export interface Review {
  id: number;
  poNumber: string;
  status: 'PENDING' | 'IN_REVIEW';
}

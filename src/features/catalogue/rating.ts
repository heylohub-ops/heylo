export const MIN_RATING_ORDERS = 5;

export function isNewCreator(talent: { reviewCount: number; ordersCompleted?: number }): boolean {
  const count = talent.ordersCompleted ?? talent.reviewCount;
  return count < MIN_RATING_ORDERS;
}

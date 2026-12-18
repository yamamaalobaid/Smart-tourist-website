const BOOKABLE_CATEGORIES = new Set([
  'hotel',
  'restaurant',
  'taxi',
  'tourist_transport',
  'luggage_delivery',
  'tour_guide',
  'car_rental',
  'spa',
  'activity',
  'experience',
]);

export const isBookableCategory = (category?: string) =>
  Boolean(category && BOOKABLE_CATEGORIES.has(category.toLowerCase()));

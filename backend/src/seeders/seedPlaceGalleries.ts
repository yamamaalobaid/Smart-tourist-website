import PlaceImage from '../models/PlaceImage.mongo';

const TRUSTED_IMAGE_HOSTS = [
  'upload.wikimedia.org',
  'commons.wikimedia.org',
  'thumb.wikimedia.org',
];

export const isTrustedPlaceImage = (imageUrl?: string) => {
  if (!imageUrl) return false;
  try {
    const url = new URL(imageUrl);
    return TRUSTED_IMAGE_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
};

export function sanitizePlaceImage<T extends Record<string, any>>(place: T): T {
  if (place.featuredImage && !isTrustedPlaceImage(place.featuredImage)) {
    const { featuredImage: _removed, ...withoutUnverifiedImage } = place;
    return withoutUnverifiedImage as T;
  }
  return place;
}

export async function seedPlaceGalleries(places: Array<any>, uploaderId: string, now: Date) {
  const placeIds = places.map((place) => place._id);
  const existing = await PlaceImage.find({ placeId: { $in: placeIds } }).lean();
  const existingByPlace = new Map<string, any[]>();

  existing.forEach((image) => {
    if (!isTrustedPlaceImage(image.imageUrl)) return;
    const key = image.placeId.toString();
    const list = existingByPlace.get(key) || [];
    list.push(image);
    existingByPlace.set(key, list);
  });

  const additions: Array<Record<string, unknown>> = [];
  places.forEach((place) => {
    const current = existingByPlace.get(place._id.toString()) || [];
    const knownUrls = new Set(current.map((image) => image.imageUrl));

    if (
      place.featuredImage
      && isTrustedPlaceImage(place.featuredImage)
      && !current.some((image) => image.isPrimary)
      && !knownUrls.has(place.featuredImage)
    ) {
      additions.push({
        placeId: place._id,
        imageUrl: place.featuredImage,
        captionAr: `${place.nameAr} - الصورة الرئيسية`,
        captionEn: `${place.nameEn} - Featured image`,
        isPrimary: true,
        displayOrder: 1,
        uploadedBy: uploaderId,
        createdAt: now,
        updatedAt: now,
      });
    }
  });

  if (additions.length) {
    await PlaceImage.insertMany(additions);
  }
  return additions.length;
}

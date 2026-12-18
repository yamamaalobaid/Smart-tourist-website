import { Place } from '../models';

const MAX_CONTEXT_PLACES = 8;
const MAX_QUERY_LENGTH = 400;

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getQueryTerms = (query: string): string[] =>
  query
    .slice(0, MAX_QUERY_LENGTH)
    .split(/[\s،,؟?!؛;.:/\\()[\]{}"'-]+/)
    .map((term) => term.trim())
    .filter((term) => term.length >= 2)
    .filter((term, index, terms) => terms.indexOf(term) === index)
    .slice(0, 12);

export interface RetrievedPlace {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  category: string;
  addressAr?: string;
  addressEn?: string;
  openingHours?: string;
  entryFee?: number;
  averageRating: number;
  totalReviews: number;
}

export const retrieveTourismContext = async (query: string): Promise<RetrievedPlace[]> => {
  const terms = getQueryTerms(query);
  const searchableFields = [
    'nameAr',
    'nameEn',
    'descriptionAr',
    'descriptionEn',
    'category',
    'addressAr',
    'addressEn',
  ];

  const filter: Record<string, unknown> = { isActive: { $ne: false } };

  if (terms.length > 0) {
    filter.$or = terms.flatMap((term) =>
      searchableFields.map((field) => ({
        [field]: { $regex: escapeRegex(term), $options: 'i' },
      }))
    );
  }

  const places = await Place.find(filter)
    .select(
      'nameAr nameEn descriptionAr descriptionEn category addressAr addressEn openingHours entryFee averageRating totalReviews'
    )
    .sort({ averageRating: -1, totalReviews: -1 })
    .limit(MAX_CONTEXT_PLACES)
    .lean();

  return places.map((place: any) => ({
    id: place._id.toString(),
    nameAr: place.nameAr,
    nameEn: place.nameEn,
    descriptionAr: place.descriptionAr,
    descriptionEn: place.descriptionEn,
    category: place.category,
    addressAr: place.addressAr,
    addressEn: place.addressEn,
    openingHours: place.openingHours,
    entryFee: place.entryFee,
    averageRating: place.averageRating,
    totalReviews: place.totalReviews,
  }));
};

export const formatTourismContext = (places: RetrievedPlace[]): string => {
  if (places.length === 0) {
    return 'لا توجد أماكن مطابقة في قاعدة بيانات المشروع لهذا السؤال.';
  }

  return places
    .map((place, index) => {
      const details = [
        `الاسم العربي: ${place.nameAr}`,
        `الاسم الإنكليزي: ${place.nameEn}`,
        `الفئة: ${place.category}`,
        place.descriptionAr ? `الوصف: ${place.descriptionAr}` : '',
        place.addressAr ? `العنوان: ${place.addressAr}` : '',
        place.openingHours ? `ساعات العمل: ${place.openingHours}` : '',
        place.entryFee !== undefined ? `رسم الدخول: ${place.entryFee}` : '',
        `التقييم: ${place.averageRating ?? 0}/5 (${place.totalReviews ?? 0} مراجعة)`,
      ].filter(Boolean);

      return `${index + 1}. ${details.join(' | ')}`;
    })
    .join('\n');
};

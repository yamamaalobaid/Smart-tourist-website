import apiClient, { API_BASE_URL } from './api';

export interface Place {
  id?: string;
  _id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  category: string;
  addressAr?: string;
  addressEn?: string;
  featuredImage?: string;
  averageRating: number;
  totalReviews: number;
  contactPhone?: string;
  contactEmail?: string;
  website?: string;
  entryFee?: number;
  openingHours?: string;
  createdAt?: string;
  updatedAt?: string;
  latitude?: number;
  longitude?: number;
  images?: Array<{
    id: number;
    imageUrl: string;
    isPrimary: boolean;
  }>;
  image?: {
    imageUrl?: string;
    isPrimary?: boolean;
  } | null;
  distanceKm?: number | null;
  serviceDetails?: Record<string, any>;
  isProviderBusiness?: boolean;
  contactVerified?: boolean;
  bookingEnabled?: boolean;
  paymentQrImage?: string;
  dataSource?: string;
  dataSourceUrl?: string;
  dataVerifiedAt?: string;
  dataVerificationStatus?: 'verified' | 'unverified';
  isAdminManaged?: boolean;
}

export const PLACE_CATEGORY_OPTIONS = [
  { value: '', label: 'الكل' },
  { value: 'historic', label: 'تاريخي' },
  { value: 'mosque,church', label: 'ديني' },
  { value: 'park,garden', label: 'طبيعي' },
  { value: 'museum,theater,market', label: 'تعليمي وثقافي' },
  { value: 'cafe,spa', label: 'خدمات سياحية' },
];

const normalizePlace = (place: any): Place => {
  const fallbackImage = place?.image?.imageUrl || place?.mainImage?.imageUrl;
  const normalizedImages = Array.isArray(place?.images)
    ? place.images
    : fallbackImage
      ? [{ id: 0, imageUrl: fallbackImage, isPrimary: true }]
      : [];

  return {
    ...place,
    id: place?.id || place?._id,
    _id: place?._id || place?.id,
    featuredImage: place?.featuredImage || fallbackImage,
    images: normalizedImages,
  } as Place;
};

export const placeService = {
  getPlaces: async (params?: any) => {
    const response = await apiClient.get<{ data: Place[] }>('/places', { params });
    const places = response.data.data || response.data || [];
    return Array.isArray(places) ? places.map(normalizePlace) : [];
  },

  getPlaceById: async (id: string) => {
    const response = await apiClient.get<{ data: Place }>(`/places/${id}`);
    return normalizePlace(response.data.data || response.data);
  },

  searchPlaces: async (params?: any) => {
    // params can include: search, category, minRating, priceRange, sortBy, limit, page, etc.
    const response = await apiClient.get<{ data: Place[] }>('/places', { params });
    const places = response.data.data || response.data || [];
    return Array.isArray(places) ? places.map(normalizePlace) : [];
  },

  getPlacesByCategory: async (category: string) => {
    const response = await apiClient.get<{ data: Place[] }>('/places', {
      params: { category }
    });
    const places = response.data.data || response.data || [];
    return Array.isArray(places) ? places.map(normalizePlace) : [];
  },
  // Favorites
  getFavorites: async () => {
    const token = localStorage.getItem('token');
    if (!token) return [];
    const response = await fetch(`${API_BASE_URL}/favorites`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return [];
    const body = await response.json().catch(() => ({}));
    return body.data || [];
  },

  addFavorite: async (placeId: string) => {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('يجب تسجيل الدخول أولاً');
    const response = await fetch(`${API_BASE_URL}/places/${placeId}/favorites`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body?.message || 'تعذر إضافة المكان للمفضلة');
    return body;
  },

  addImage: async (placeId: string, imageUrl: string) => {
    const response = await apiClient.post(`/places/${placeId}/images`, { imageUrl });
    return response.data;
  },

  removeFavorite: async (placeId: string) => {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('يجب تسجيل الدخول أولاً');
    const response = await fetch(`${API_BASE_URL}/places/${placeId}/favorites`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body?.message || 'تعذر إزالة المكان من المفضلة');
    return body;
  },
};

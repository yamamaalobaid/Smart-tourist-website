import apiClient from './api';

export interface Itinerary {
  id: string;
  userId: string;
  titleAr: string;
  titleEn?: string;
  descriptionAr?: string;
  descriptionEn?: string;
  startDate: string;
  endDate: string;
  isPublic: boolean;
  likesCount: number;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl?: string;
  };
  days?: ItineraryDay[];
}

export interface ItineraryDay {
  id: string;
  itineraryId: string;
  dayNumber: number;
  date: string;
  titleAr?: string;
  titleEn?: string;
  notes?: string;
  items?: ItineraryItem[];
}

export interface ItineraryItem {
  id: string;
  itineraryDayId: string;
  placeId: string;
  startTime?: string;
  endTime?: string;
  transportMode?: string;
  notes?: string;
  orderIndex: number;
  place?: {
    id: string;
    nameAr: string;
    nameEn: string;
    category: string;
    address?: string;
    latitude?: number;
    longitude?: number;
  };
}

export interface ShareResponse {
  shareUrl: string;
  shareToken: string;
  itinerary: Itinerary;
}

export interface ItineraryInput {
  titleAr: string;
  titleEn?: string;
  descriptionAr?: string;
  descriptionEn?: string;
  startDate: string;
  endDate: string;
  isPublic?: boolean;
  days?: Array<{
    dayNumber: number;
    date: string;
    items: Array<{
      placeId: string;
      startTime: string;
      endTime: string;
      transportMode?: string;
      notes?: string;
      orderIndex: number;
    }>;
  }>;
}

const normalizeItem = (item: any): ItineraryItem => {
  const placeValue = item?.place || item?.placeId;
  const populatedPlace = placeValue && typeof placeValue === 'object' ? placeValue : undefined;
  return {
    ...item,
    id: String(item?.id || item?._id || ''),
    itineraryDayId: String(item?.itineraryDayId?._id || item?.itineraryDayId || ''),
    placeId: String(populatedPlace?._id || item?.placeId || ''),
    place: populatedPlace
      ? {
          ...populatedPlace,
          id: String(populatedPlace.id || populatedPlace._id || ''),
        }
      : undefined,
  };
};

const normalizeDay = (day: any): ItineraryDay => ({
  ...day,
  id: String(day?.id || day?._id || ''),
  itineraryId: String(day?.itineraryId?._id || day?.itineraryId || ''),
  items: Array.isArray(day?.items) ? day.items.map(normalizeItem) : [],
});

const normalizeItinerary = (itinerary: any): Itinerary => {
  const userValue = itinerary?.user || itinerary?.userId;
  const populatedUser = userValue && typeof userValue === 'object' ? userValue : undefined;
  return {
    ...itinerary,
    id: String(itinerary?.id || itinerary?._id || ''),
    userId: String(populatedUser?._id || itinerary?.userId || ''),
    user: populatedUser
      ? { ...populatedUser, id: String(populatedUser.id || populatedUser._id || '') }
      : itinerary?.user,
    days: Array.isArray(itinerary?.days) ? itinerary.days.map(normalizeDay) : [],
  };
};

export const itinerariesService = {
  // Get user's itineraries
  getUserItineraries: async (params?: {
    page?: number;
    limit?: number;
    isPublic?: boolean;
  }): Promise<{ data: Itinerary[]; count: number; pagination: any }> => {
    const response = await apiClient.get('/itineraries/me', { params });
    return { ...response.data, data: (response.data.data || []).map(normalizeItinerary) };
  },

  // Get public itineraries
  getPublicItineraries: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<{ data: Itinerary[]; count: number; pagination: any }> => {
    const response = await apiClient.get('/itineraries/public', { params });
    return { ...response.data, data: (response.data.data || []).map(normalizeItinerary) };
  },

  // Get single itinerary
  getItinerary: async (id: string): Promise<Itinerary> => {
    const response = await apiClient.get(`/itineraries/${id}`);
    return normalizeItinerary(response.data.data);
  },

  // Create itinerary
  createItinerary: async (data: ItineraryInput): Promise<Itinerary> => {
    const response = await apiClient.post('/itineraries', data);
    return normalizeItinerary(response.data.data);
  },

  // Update itinerary
  updateItinerary: async (id: string, data: ItineraryInput): Promise<Itinerary> => {
    const response = await apiClient.put(`/itineraries/${id}`, data);
    return normalizeItinerary(response.data.data);
  },

  // Delete itinerary
  deleteItinerary: async (id: string): Promise<void> => {
    await apiClient.delete(`/itineraries/${id}`);
  },

  // Like itinerary
  likeItinerary: async (id: string): Promise<{ likesCount: number }> => {
    const response = await apiClient.post(`/itineraries/${id}/like`);
    return response.data.data;
  },

  // Share itinerary
  shareItinerary: async (id: string): Promise<ShareResponse> => {
    const response = await apiClient.get(`/itineraries/${id}/share`);
    const rawShareUrl = response.data.data.shareUrl || `/itineraries/shared/${id}`;
    return {
      ...response.data.data,
      shareUrl: /^https?:\/\//i.test(rawShareUrl)
        ? rawShareUrl
        : `${window.location.origin}${rawShareUrl.startsWith('/') ? rawShareUrl : `/${rawShareUrl}`}`,
      itinerary: normalizeItinerary(response.data.data.itinerary),
    };
  },

  // Copy itinerary
  copyItinerary: async (id: string): Promise<Itinerary> => {
    const response = await apiClient.post(`/itineraries/${id}/copy`);
    return normalizeItinerary(response.data.data);
  },

  // Add day to itinerary
  addDayToItinerary: async (id: string, data: {
    dayNumber: number;
    date?: string;
    titleAr?: string;
    titleEn?: string;
    notes?: string;
  }): Promise<ItineraryDay> => {
    const response = await apiClient.post(`/itineraries/${id}/days`, data);
    return normalizeDay(response.data.data);
  },

  // Add item to day
  addItemToDay: async (dayId: string, data: {
    placeId: string;
    startTime?: string;
    endTime?: string;
    transportMode?: string;
    notes?: string;
    orderIndex?: number;
  }): Promise<ItineraryItem> => {
    const response = await apiClient.post(`/itineraries/days/${dayId}/items`, data);
    return normalizeItem(response.data.data);
  },
};

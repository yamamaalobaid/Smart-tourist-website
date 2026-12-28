import apiClient from './api';
import { Place } from './places';

export interface GeneratedDay {
  dayNumber: number;
  places: Place[];
}

export const travelFeaturesService = {
  searchHotels: async (params?: { search?: string; minRating?: number; maxPrice?: number }) => {
    const response = await apiClient.get<{ data: Place[] }>('/utility/hotels', { params });
    return response.data.data || [];
  },
  convertCurrency: async (amount: number, from: string, to: string) => {
    const response = await apiClient.post('/utility/currency/convert', { amount, from, to });
    return response.data.data;
  },
  generateItinerary: async (days: number, interests: string[], budget?: number) => {
    const response = await apiClient.post<{ data: { days: GeneratedDay[]; objectiveScore: number } }>(
      '/utility/itinerary/generate',
      { days, interests, budget },
    );
    return response.data.data;
  },
  evaluateItinerary: async (days: GeneratedDay[], goals: { interests: string[]; budget?: number }) => {
    const response = await apiClient.post('/utility/itinerary/evaluate', { days, goals });
    return response.data.data;
  },
};

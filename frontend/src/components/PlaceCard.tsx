import { Link, useNavigate } from 'react-router-dom';
import { Place } from '../services/places';
import { placeService } from '../services/places';
import { useAuthStore } from '../store/authStore';
import { useEffect, useState } from 'react';
import { MapPin, Heart, ArrowLeft, Star, Sparkles, BadgeCheck } from 'lucide-react';
import { useI18n } from '../services/i18n';

interface PlaceCardProps {
  place: Place;
  onFavorite?: (placeId: string) => void;
  distanceKm?: number | null;
}

export default function PlaceCard({ place, onFavorite }: PlaceCardProps) {
  const { t, language } = useI18n();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteBusy, setFavoriteBusy] = useState(false);
  const [favoriteError, setFavoriteError] = useState('');

  useEffect(() => {
    let active = true;
    if (!user) {
      setIsFavorite(false);
      return () => { active = false; };
    }
    placeService.getFavorites()
      .then((favorites) => {
        if (!active) return;
        const found = favorites.some((favorite: any) =>
          String(favorite.placeId || favorite.place?._id || favorite.place?.id || '') === String(place._id),
        );
        setIsFavorite(found);
      })
      .catch(() => setIsFavorite(false));
    return () => { active = false; };
  }, [place._id, user]);

  const handleFavorite = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    if (favoriteBusy) return;
    setFavoriteBusy(true);
    setFavoriteError('');
    try {
      if (isFavorite) {
        await placeService.removeFavorite(place._id);
        setIsFavorite(false);
      } else {
        await placeService.addFavorite(place._id);
        setIsFavorite(true);
      }
      onFavorite?.(place._id);
    } catch (requestError: any) {
      setFavoriteError(requestError.response?.data?.message || t('favorite_update_error'));
    } finally {
      setFavoriteBusy(false);
    }
  };
  const categoryLabels: Record<string, string> = {
    historic: language === 'ar' ? 'تاريخي' : 'Historic',
    museum: language === 'ar' ? 'ثقافي' : 'Cultural',
    restaurant: language === 'ar' ? 'مطعم' : 'Restaurant',
    hotel: language === 'ar' ? 'فندق' : 'Hotel',
    park: language === 'ar' ? 'طبيعة' : 'Nature',
    market: language === 'ar' ? 'سوق' : 'Market',
    mosque: language === 'ar' ? 'مسجد' : 'Mosque',
    theater: language === 'ar' ? 'مسرح' : 'Theater',
    taxi: language === 'ar' ? 'تكسي ومواصلات' : 'Taxi & transport',
    luggage_delivery: language === 'ar' ? 'توصيل الأمتعة' : 'Luggage delivery',
    tourist_transport: language === 'ar' ? 'نقل سياحي' : 'Tourist transport',
    tour_guide: language === 'ar' ? 'مرشد سياحي' : 'Tour guide',
    car_rental: language === 'ar' ? 'تأجير سيارات' : 'Car rental',
  };

  return (
    <div className="glass-panel glass-panel-hover group flex h-full flex-col overflow-hidden font-outfit">
      {favoriteError && (
        <p role="alert" className="border-b border-red-500/20 bg-red-500/10 px-4 py-2 text-xs text-red-200">
          {favoriteError}
        </p>
      )}
      {/* Image */}
      <div className="relative h-56 overflow-hidden bg-surface">
        {place.featuredImage || (place.images && place.images.length > 0) ? (
          <img
            src={place.featuredImage || place.images?.[0]?.imageUrl}
            alt={language === 'ar' ? place.nameAr : place.nameEn}
            className="w-full h-full object-cover transform group-hover:scale-110 transition duration-700"
          />
        ) : (
          <div className="w-full h-full bg-gradient-damascus flex items-center justify-center">
            <MapPin className="w-12 h-12 text-gray-500 opacity-50" />
          </div>
        )}
        
        {/* Overlay Dark Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />

        {/* Favorite Button */}
        <button
          type="button"
          onClick={handleFavorite}
          disabled={favoriteBusy}
          aria-label={isFavorite ? t('home_remove_favorite') : t('add_favorite')}
          className="absolute right-4 top-4 z-10 rounded-xl border border-white/10 bg-black/35 p-2.5 text-white shadow-lg backdrop-blur-md transition hover:border-red-300/40 hover:bg-red-500/20"
        >
          <Heart className={`h-5 w-5 transition-transform group-hover:scale-110 ${isFavorite ? 'fill-red-400 text-red-400' : ''}`} />
        </button>

        {/* Category Badge */}
        <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-xs font-bold text-white shadow-lg backdrop-blur-md font-cairo">
          <Sparkles size={13} className="text-accent" />
          {categoryLabels[place.category] || place.category}
        </div>
      </div>

      {/* Content */}
      <div className="relative flex flex-1 flex-col p-6">
        <h3 className="mb-2 line-clamp-1 text-xl font-bold text-white transition-colors group-hover:text-accent font-cairo">{language === 'ar' ? place.nameAr : place.nameEn}</h3>
        <p className="text-sm text-gray-400 line-clamp-2 mb-4 leading-relaxed font-light">{language === 'ar' ? place.descriptionAr : place.descriptionEn}</p>

        {/* Rating */}
        <div className="flex items-center gap-2 mb-4">
          <div className="flex items-center gap-1 rounded-lg bg-accent/10 px-2 py-1">
            <Star className={`w-4 h-4 ${place.totalReviews ? 'fill-accent text-accent' : 'text-gray-500'}`} />
            {place.totalReviews ? (
              <span className="text-white font-medium ml-1">{Number(place.averageRating).toFixed(1)}</span>
            ) : null}
          </div>
          {place.totalReviews > 0 && <span className="text-sm text-gray-500 font-light">({place.totalReviews} {t('rating_reviews')})</span>}
        </div>

        {/* Location */}
        <div className="flex items-start gap-2 text-gray-400 text-sm mb-6 mt-auto font-light">
          <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
          <div className="flex flex-col">
            <p className="line-clamp-1">{language === 'ar' ? place.addressAr : place.addressEn}</p>
            {typeof (place as any).distanceKm === 'number' && (
              <p className="text-xs text-accent mt-1">{t('distance')}: {(place as any).distanceKm.toFixed(1)} {language === 'ar' ? 'كم' : 'km'}</p>
            )}
          </div>
        </div>

        {/* View Button */}
        <Link
          to={`/places/${place._id}`}
          className="group/btn flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-5 py-3 font-medium text-white transition-all hover:border-accent/30 hover:bg-gradient-gold hover:text-secondary font-cairo"
        >
          <span>{t('view_details')}</span>
          <ArrowLeft className="w-5 h-5 group-hover/btn:-translate-x-1 transition-transform" />
        </Link>
      </div>
    </div>
  );
}

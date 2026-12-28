import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuthStore } from '../store/authStore';
import { authService } from '../services/auth';
import { travelAssistantService, AnalyticsReport, Recommendation } from '../services/travelAssistant';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, Mail, Phone, Globe, Image as ImageIcon, Save, CheckCircle, 
  AlertCircle, LayoutDashboard, MapPin, Calendar, Star, Award, TrendingUp, BarChart3
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Profile() {
  const navigate = useNavigate();
  const { user, setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [analytics, setAnalytics] = useState<AnalyticsReport | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [analyticsError, setAnalyticsError] = useState('');
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'analytics'>('analytics');
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    language: 'ar',
    avatarUrl: '',
  });

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    setFormData({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      phone: user.phone || '',
      language: user.language || 'ar',
      avatarUrl: user.avatarUrl || '',
    });
  }, [user, navigate]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setAnalyticsLoading(true);
    setAnalyticsError('');
    Promise.all([
      travelAssistantService.getAnalyticsReport('yearly'),
      travelAssistantService.getPersonalRecommendations(),
    ]).then(([report, places]) => {
      if (!active) return;
      setAnalytics(report);
      setRecommendations(places);
    }).catch((err: any) => {
      if (active) setAnalyticsError(err.response?.data?.message || 'تعذر تحميل إحصاءات الحساب');
    }).finally(() => {
      if (active) setAnalyticsLoading(false);
    });
    return () => { active = false; };
  }, [user]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const result = await authService.updateProfile(formData);
      setAuth(localStorage.getItem('token')!, result.user);
      setSuccess('تم تحديث الملف الشخصي بنجاح!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'فشل في تحديث البيانات');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background font-cairo text-white overflow-x-hidden">
      <Navbar />

      {/* Hero Header */}
      <div className="relative pt-32 pb-20 overflow-hidden">
         <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-accent/5 blur-[120px] rounded-full pointer-events-none"></div>
         <div className="max-w-6xl mx-auto px-4 relative">
            <div className="flex flex-col md:flex-row items-center gap-8 mb-12">
               <motion.div 
                 initial={{ scale: 0.8, opacity: 0 }}
                 animate={{ scale: 1, opacity: 1 }}
                 className="relative group"
               >
                  <div className="w-40 h-40 rounded-3xl overflow-hidden border-4 border-glassBorder shadow-[0_0_30px_rgba(212,175,55,0.2)]">
                     {formData.avatarUrl ? (
                       <img src={formData.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                     ) : (
                       <div className="w-full h-full bg-surface/50 flex items-center justify-center text-accent">
                          <User size={64} />
                       </div>
                     )}
                  </div>
                  <div className="absolute -bottom-4 -right-4 bg-gradient-gold p-3 rounded-2xl text-secondary shadow-lg">
                     <Award size={24} />
                  </div>
               </motion.div>
               
               <div className="text-center md:text-right">
                  <motion.h1 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="text-5xl font-bold mb-3"
                  >
                    أهلاً بك، {formData.firstName}
                  </motion.h1>
                  <motion.p 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="text-gray-400 text-lg font-light tracking-wide"
                  >
                    إحصاءات الحجوزات والتقييمات المسجلة في حسابك
                  </motion.p>
               </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-4 border-b border-glassBorder mb-12">
               {[
                 { id: 'analytics', label: 'التقرير السنوي والتحليلات', icon: BarChart3 },
                 { id: 'profile', label: 'إعدادات الحساب', icon: User }
               ].map((tab) => (
                 <button
                   key={tab.id}
                   onClick={() => setActiveTab(tab.id as any)}
                   className={`flex items-center gap-2 px-6 py-4 text-sm font-bold transition-all relative ${activeTab === tab.id ? 'text-accent' : 'text-gray-500 hover:text-gray-300'}`}
                 >
                   <tab.icon size={18} />
                   {tab.label}
                   {activeTab === tab.id && (
                     <motion.div layoutId="tab-active" className="absolute bottom-0 left-0 w-full h-0.5 bg-accent shadow-[0_0_10px_#d4af37]" />
                   )}
                 </button>
               ))}
            </div>

            <AnimatePresence mode="wait">
               {activeTab === 'analytics' ? (
                 <motion.div 
                   key="analytics"
                   initial={{ opacity: 0, x: -20 }}
                   animate={{ opacity: 1, x: 0 }}
                   exit={{ opacity: 0, x: 20 }}
                   className="space-y-10"
                 >
                    {analyticsLoading ? (
                      <p className="py-12 text-center text-gray-400">جاري تحميل إحصاءات الحساب...</p>
                    ) : analyticsError ? (
                      <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-300">{analyticsError}</p>
                    ) : analytics ? (
                      <>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                          {[
                            { label: 'زيارات مكتملة', val: analytics.placesVisited, icon: MapPin, color: 'text-blue-400' },
                            { label: 'إجمالي الحجوزات', val: analytics.totalBookings, icon: Calendar, color: 'text-green-400' },
                            { label: 'تقييمات مكتوبة', val: analytics.reviewsWritten, icon: Star, color: 'text-yellow-400' },
                            { label: 'أنشطة مسجلة', val: analytics.events, icon: TrendingUp, color: 'text-accent' },
                          ].map((stat) => (
                            <div key={stat.label} className="glass-panel p-6 border-white/5">
                              <stat.icon className={`mb-4 ${stat.color}`} size={24} />
                              <div className="text-3xl font-bold mb-1 font-outfit">{stat.val}</div>
                              <div className="text-xs text-gray-500 font-bold uppercase tracking-widest">{stat.label}</div>
                            </div>
                          ))}
                        </div>
                        <div className="glass-panel p-8">
                          <h3 className="text-xl font-bold mb-6">اقتراحات أماكن للزيارة</h3>
                          {recommendations.length ? (
                            <div className="grid md:grid-cols-2 gap-4">
                              {recommendations.map((place) => (
                                <Link key={place.id} to={`/places/${place.id}`} className="rounded-xl border border-glassBorder bg-white/5 p-5 hover:border-accent/40">
                                  <span className="font-bold">{place.name}</span>
                                  <p className="mt-2 text-sm text-gray-400">{place.reason}</p>
                                </Link>
                              ))}
                            </div>
                          ) : (
                            <p className="text-gray-400">لا توجد اقتراحات متاحة حالياً.</p>
                          )}
                        </div>
                      </>
                    ) : null}
                 </motion.div>
               ) : (
                 <motion.div 
                   key="profile"
                   initial={{ opacity: 0, x: 20 }}
                   animate={{ opacity: 1, x: 0 }}
                   exit={{ opacity: 0, x: -20 }}
                   className="glass-panel p-8 md:p-12"
                 >
                    <form onSubmit={handleSubmit} className="space-y-8">
                       <div className="grid md:grid-cols-2 gap-8">
                          <div className="space-y-2">
                             <label className="text-xs uppercase tracking-widest text-gray-500 font-bold">الاسم الأول</label>
                             <div className="relative">
                                <User className="absolute left-4 top-4 text-gray-500" size={20} />
                                <input
                                  type="text"
                                  name="firstName"
                                  value={formData.firstName}
                                  onChange={handleChange}
                                  className="w-full pl-12 pr-4 py-4 bg-white/5 border border-glassBorder rounded-2xl focus:border-accent outline-none"
                                />
                             </div>
                          </div>
                          <div className="space-y-2">
                             <label className="text-xs uppercase tracking-widest text-gray-500 font-bold">الاسم الأخير</label>
                             <div className="relative">
                                <User className="absolute left-4 top-4 text-gray-500" size={20} />
                                <input
                                  type="text"
                                  name="lastName"
                                  value={formData.lastName}
                                  onChange={handleChange}
                                  className="w-full pl-12 pr-4 py-4 bg-white/5 border border-glassBorder rounded-2xl focus:border-accent outline-none"
                                />
                             </div>
                          </div>
                       </div>

                       <div className="grid md:grid-cols-2 gap-8">
                          <div className="space-y-2">
                             <label className="text-xs uppercase tracking-widest text-gray-500 font-bold">البريد الإلكتروني</label>
                             <div className="relative">
                                <Mail className="absolute left-4 top-4 text-gray-700" size={20} />
                                <input
                                  type="email"
                                  value={user.email}
                                  disabled
                                  className="w-full pl-12 pr-4 py-4 bg-black/40 border border-glassBorder rounded-2xl text-gray-600 font-outfit cursor-not-allowed"
                                />
                             </div>
                          </div>
                          <div className="space-y-2">
                             <label className="text-xs uppercase tracking-widest text-gray-500 font-bold">رقم الهاتف</label>
                             <div className="relative">
                                <Phone className="absolute left-4 top-4 text-gray-500" size={20} />
                                <input
                                  type="tel"
                                  name="phone"
                                  value={formData.phone}
                                  onChange={handleChange}
                                  className="w-full pl-12 pr-4 py-4 bg-white/5 border border-glassBorder rounded-2xl focus:border-accent outline-none"
                                />
                             </div>
                          </div>
                       </div>

                       <div className="grid md:grid-cols-2 gap-8">
                          <div className="space-y-2">
                             <label className="text-xs uppercase tracking-widest text-gray-500 font-bold">رابط الصورة الشخصية</label>
                             <div className="relative">
                                <ImageIcon className="absolute left-4 top-4 text-gray-500" size={20} />
                                <input
                                  type="url"
                                  name="avatarUrl"
                                  value={formData.avatarUrl}
                                  onChange={handleChange}
                                  className="w-full pl-12 pr-4 py-4 bg-white/5 border border-glassBorder rounded-2xl focus:border-accent outline-none"
                                />
                             </div>
                          </div>
                          <div className="space-y-2">
                             <label className="text-xs uppercase tracking-widest text-gray-500 font-bold">اللغة المفضلة</label>
                             <div className="relative">
                                <Globe className="absolute left-4 top-4 text-gray-500 z-10" size={20} />
                                <select
                                  name="language"
                                  value={formData.language}
                                  onChange={handleChange}
                                  className="w-full pl-12 pr-4 py-4 bg-white/5 border border-glassBorder rounded-2xl focus:border-accent outline-none appearance-none [&>option]:bg-surface"
                                >
                                  <option value="ar">العربية (Arabic)</option>
                                  <option value="en">English (الإنجليزية)</option>
                                </select>
                             </div>
                          </div>
                       </div>

                       {user.role === 'admin' && (
                         <div className="p-6 bg-accent/10 border border-accent/20 rounded-2xl flex items-center justify-between">
                            <div className="flex items-center gap-4">
                               <div className="p-4 bg-accent/20 rounded-xl">
                                  <LayoutDashboard className="text-accent" size={24} />
                               </div>
                               <div>
                                  <h4 className="text-lg font-bold">لوحة الإدارة</h4>
                                  <p className="text-xs text-gray-500">لديك صلاحيات كاملة لإدارة النظام</p>
                               </div>
                            </div>
                            <Link to="/admin" className="px-6 py-3 bg-accent text-secondary font-bold rounded-xl hover:shadow-lg transition-all">دخول اللوحة</Link>
                         </div>
                       )}

                       <div className="pt-8 border-t border-glassBorder flex flex-col md:flex-row gap-4 items-center">
                          <button
                            type="submit"
                            disabled={loading}
                            className="w-full md:w-auto px-12 py-5 bg-gradient-gold text-secondary font-bold rounded-2xl hover:shadow-[0_0_25px_rgba(212,175,55,0.4)] transition-all flex items-center justify-center gap-3"
                          >
                             {loading ? <div className="w-5 h-5 border-2 border-secondary border-t-transparent rounded-full animate-spin"></div> : <Save size={20} />}
                             <span>حفظ التغييرات</span>
                          </button>
                          
                          {success && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 text-green-400 text-sm font-bold">
                               <CheckCircle size={18} />
                               تم الحفظ بنجاح
                            </motion.div>
                          )}
                          {error && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 text-red-400 text-sm font-bold">
                               <AlertCircle size={18} />
                               {error}
                            </motion.div>
                          )}
                       </div>
                    </form>
                 </motion.div>
               )}
            </AnimatePresence>
         </div>
      </div>
    </div>
  );
}

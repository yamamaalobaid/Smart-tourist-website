import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, 
  MapPin, 
  Star, 
  Calendar, 
  Plus, 
  Trash2, 
  Edit, 
  CheckCircle, 
  XCircle,
  LayoutDashboard,
  Search,
  Filter
} from 'lucide-react';
import Navbar from '../components/Navbar';
import apiClient from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useNavigate, Link } from 'react-router-dom';

type Tab = 'users' | 'places' | 'reviews' | 'bookings' | 'businesses' | 'images' | 'analytics' | 'support';

export default function AdminDashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('users');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/');
      return;
    }
    fetchData();
  }, [activeTab, user, navigate]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      let endpoint = '';
      switch (activeTab) {
        case 'users': endpoint = '/admin/users'; break;
        case 'places': endpoint = '/admin/places'; break;
        case 'reviews': endpoint = '/admin/reviews'; break;
        case 'bookings': endpoint = '/admin/bookings'; break;
        case 'businesses': endpoint = '/admin/businesses'; break;
        case 'images': endpoint = '/admin/place-images'; break;
        case 'analytics': endpoint = '/analytics/summary'; break;
        case 'support': endpoint = '/chat/support'; break;
      }
      const response = await apiClient.get(endpoint);
      setData(activeTab === 'analytics' ? [response.data.data || {}] : (response.data.data || response.data));
    } catch (err: any) {
      setError('فشل في جلب البيانات من الخادم');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من الحذف؟')) return;
    try {
      let endpoint = '';
      switch (activeTab) {
        case 'users': endpoint = `/admin/users/${id}`; break;
        case 'places': endpoint = `/admin/places/${id}`; break;
        case 'reviews': endpoint = `/admin/reviews/${id}`; break;
      }
      await apiClient.delete(endpoint);
      setData(data.filter(item => item._id !== id && item.id !== id));
    } catch (err) {
      alert('فشل الحذف');
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      if (activeTab === 'bookings') {
        await apiClient.patch(`/admin/bookings/${id}/status`, { status: newStatus });
      } else if (activeTab === 'businesses') {
        const rejectionReason = newStatus === 'rejected' ? window.prompt('سبب الرفض (اختياري)') || '' : undefined;
        await apiClient.patch(`/admin/businesses/${id}/status`, { status: newStatus, rejectionReason });
      } else if (activeTab === 'users') {
        await apiClient.put(`/admin/users/${id}`, { isActive: newStatus === 'active' });
      }
      fetchData();
    } catch (err) {
      alert('فشل التحديث');
    }
  };

  const moderateImage = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await apiClient.patch(`/admin/place-images/${id}`, { status });
      setData((current) => current.filter((item) => (item._id || item.id) !== id));
    } catch (err) {
      alert('فشل تحديث حالة الصورة');
    }
  };

  const acceptSupportChat = async (id: string) => {
    try {
      await apiClient.put(`/chat/support/${id}/accept`);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'تعذر قبول المحادثة');
    }
  };

  const tabs = [
    { id: 'users', label: 'المستخدمين', icon: Users },
    { id: 'places', label: 'الأماكن', icon: MapPin },
    { id: 'reviews', label: 'التقييمات', icon: Star },
    { id: 'bookings', label: 'الحجوزات', icon: Calendar },
    { id: 'businesses', label: 'مزودو الخدمات', icon: CheckCircle },
    { id: 'images', label: 'صور الزوار', icon: MapPin },
    { id: 'analytics', label: 'التحليلات', icon: Filter },
    { id: 'support', label: 'الدعم', icon: Search },
  ];

  return (
    <div className="min-h-screen bg-background font-cairo text-white">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 pt-32 pb-20">
        <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-surface border border-glassBorder rounded-2xl shadow-premium">
              <LayoutDashboard size={32} className="text-accent" />
            </div>
            <div>
              <h1 className="text-4xl font-bold tracking-tight">لوحة الإدارة</h1>
              <p className="text-gray-400 mt-1 font-light">تحكم كامل في محتوى وتفاعل المنصة</p>
            </div>
          </div>

          <div className="flex bg-surface/50 backdrop-blur-md border border-glassBorder p-1.5 rounded-2xl">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as Tab)}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl transition-all duration-300 ${
                  activeTab === tab.id 
                  ? 'bg-gradient-gold text-secondary shadow-lg font-bold' 
                  : 'text-gray-400 hover:text-white'
                }`}
              >
                <tab.icon size={20} />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="glass-panel min-h-[600px] overflow-hidden">
          <div className="p-6 border-b border-glassBorder bg-white/5 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="relative w-full sm:w-96">
              <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder={`بحث في ${tabs.find(t => t.id === activeTab)?.label}...`}
                className="w-full bg-background/50 border border-glassBorder rounded-xl pr-12 pl-4 py-3 focus:outline-none focus:border-accent transition-all font-outfit"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {activeTab === 'places' && (
              <Link to="/admin/places/add" className="flex items-center gap-2 px-6 py-3 bg-accent text-secondary rounded-xl font-bold hover:scale-105 transition-transform">
                <Plus size={20} />
                إضافة مكان جديد
              </Link>
            )}
          </div>

          <div className="overflow-x-auto custom-scrollbar">
            <AnimatePresence mode="wait">
              <motion.table 
                key={activeTab}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="w-full text-right"
              >
                <thead className="bg-white/5 text-gray-400 text-sm border-b border-glassBorder">
                  <tr>
                    {activeTab === 'analytics' && (
                      <>
                        <th className="px-6 py-4 font-medium">الفترة</th>
                        <th className="px-6 py-4 font-medium">إجمالي الأحداث</th>
                        <th className="px-6 py-4 font-medium">المستخدمون المعروفون</th>
                        <th className="px-6 py-4 font-medium">أكثر الصفحات زيارة</th>
                        <th className="px-6 py-4 font-medium">الأحداث الأكثر تكرارًا</th>
                      </>
                    )}
                    {activeTab === 'users' && (
                      <>
                        <th className="px-6 py-4 font-medium">المستخدم</th>
                        <th className="px-6 py-4 font-medium">البريد الإلكتروني</th>
                        <th className="px-6 py-4 font-medium">الحالة</th>
                        <th className="px-6 py-4 font-medium">تاريخ الانضمام</th>
                        <th className="px-6 py-4 font-medium">الإجراءات</th>
                      </>
                    )}
                    {activeTab === 'places' && (
                      <>
                        <th className="px-6 py-4 font-medium">المكان</th>
                        <th className="px-6 py-4 font-medium">الفئة</th>
                        <th className="px-6 py-4 font-medium">التقييم</th>
                        <th className="px-6 py-4 font-medium">الحالة</th>
                        <th className="px-6 py-4 font-medium">الإجراءات</th>
                      </>
                    )}
                    {activeTab === 'reviews' && (
                      <>
                        <th className="px-6 py-4 font-medium">المستخدم</th>
                        <th className="px-6 py-4 font-medium">المكان</th>
                        <th className="px-6 py-4 font-medium">التقييم</th>
                        <th className="px-6 py-4 font-medium">التعليق</th>
                        <th className="px-6 py-4 font-medium">الإجراءات</th>
                      </>
                    )}
                    {activeTab === 'bookings' && (
                      <>
                        <th className="px-6 py-4 font-medium">المستخدم</th>
                        <th className="px-6 py-4 font-medium">الموقع</th>
                        <th className="px-6 py-4 font-medium">التاريخ</th>
                        <th className="px-6 py-4 font-medium">الحالة</th>
                        <th className="px-6 py-4 font-medium">الإجراءات</th>
                      </>
                    )}
                    {activeTab === 'businesses' && (
                      <>
                        <th className="px-6 py-4 font-medium">النشاط</th>
                        <th className="px-6 py-4 font-medium">المالك</th>
                        <th className="px-6 py-4 font-medium">الفئة</th>
                        <th className="px-6 py-4 font-medium">الحالة</th>
                        <th className="px-6 py-4 font-medium">الإجراء</th>
                      </>
                    )}
                    {activeTab === 'images' && (
                      <>
                        <th className="px-6 py-4 font-medium">الصورة</th>
                        <th className="px-6 py-4 font-medium">المكان</th>
                        <th className="px-6 py-4 font-medium">المستخدم</th>
                        <th className="px-6 py-4 font-medium">التاريخ</th>
                        <th className="px-6 py-4 font-medium">الإجراءات</th>
                      </>
                    )}
                    {activeTab === 'support' && (
                      <>
                        <th className="px-6 py-4 font-medium">المستخدم</th>
                        <th className="px-6 py-4 font-medium">موضوع الدعم</th>
                        <th className="px-6 py-4 font-medium">الحالة</th>
                        <th className="px-6 py-4 font-medium">آخر تحديث</th>
                        <th className="px-6 py-4 font-medium">الإجراءات</th>
                      </>
                    )}
                    {activeTab === 'analytics' && (
                      <>
                        <th className="px-6 py-4 font-medium">الفترة</th>
                        <th className="px-6 py-4 font-medium">إجمالي الأحداث</th>
                        <th className="px-6 py-4 font-medium">المستخدمون المعروفون</th>
                        <th className="px-6 py-4 font-medium">أكثر الصفحات زيارة</th>
                        <th className="px-6 py-4 font-medium">الأحداث الأكثر تكرارًا</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-glassBorder">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-20 text-center">
                        <div className="animate-spin w-8 h-8 border-2 border-accent border-t-transparent rounded-full mx-auto mb-4"></div>
                        جاري تحميل البيانات...
                      </td>
                    </tr>
                  ) : data.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-20 text-center text-gray-500">
                        لا توجد بيانات متاحة حالياً
                      </td>
                    </tr>
                  ) : (
                    data.filter(item => {
                      const searchStr = (item.nameAr || item.firstName || item.subject || item.comment || '').toLowerCase();
                      return searchStr.includes(searchTerm.toLowerCase());
                    }).map((item) => (
                      <tr key={item._id || item.id} className="hover:bg-white/5 transition-colors group">
                        {activeTab === 'users' && (
                          <>
                            <td className="px-6 py-4 font-bold">{item.firstName || 'بدون اسم'} {item.lastName || ''}</td>
                            <td className="px-6 py-4 text-gray-400 font-outfit">{item.email || 'بدون بريد'}</td>
                            <td className="px-6 py-4">
                              <span className={`px-3 py-1 rounded-full text-xs ${item.isVerified ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                                {item.isActive === false ? 'معطّل' : 'نشط'}
                              </span>
                              {!item.isVerified && <span className="mr-2 text-xs text-yellow-400">البريد غير موثق</span>}
                            </td>
                            <td className="px-6 py-4 text-gray-400 text-sm">
                              {item.createdAt ? new Date(item.createdAt).toLocaleDateString('ar-SY') : '---'}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                {(item._id || item.id) !== (user as any)?._id && (item._id || item.id) !== user.id && (
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateStatus(item._id || item.id, item.isActive === false ? 'active' : 'inactive')}
                                    className={`p-2 hover:bg-white/10 rounded-lg ${item.isActive === false ? 'text-green-400' : 'text-amber-400'}`}
                                    aria-label={item.isActive === false ? 'تفعيل الحساب' : 'تعطيل الحساب'}
                                    title={item.isActive === false ? 'تفعيل الحساب' : 'تعطيل الحساب'}
                                  >
                                    {item.isActive === false ? <CheckCircle size={16} /> : <XCircle size={16} />}
                                  </button>
                                )}
                                <Link to={`/admin/users/edit/${item._id || item.id}`} className="p-2 hover:bg-white/10 rounded-lg text-blue-400"><Edit size={16} /></Link>
                                <button onClick={() => handleDelete(item._id || item.id)} className="p-2 hover:bg-white/10 rounded-lg text-red-400"><Trash2 size={16} /></button>
                              </div>
                            </td>
                          </>
                        )}
                        {activeTab === 'places' && (
                          <>
                            <td className="px-6 py-4 font-bold">
                              <div className="flex items-center gap-3">
                                {item.featuredImage ? (
                                  <img src={item.featuredImage} alt="" className="w-10 h-10 rounded-lg object-cover" />
                                ) : (
                                  <div className="w-10 h-10 bg-surface rounded-lg flex items-center justify-center border border-glassBorder text-gray-500">
                                    <MapPin size={16} />
                                  </div>
                                )}
                                {item.nameAr || item.nameEn || 'مكان غير معروف'}
                              </div>
                            </td>
                            <td className="px-6 py-4 text-gray-400">{item.category || 'بدون فئة'}</td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-1 text-accent">
                                <Star size={14} fill="currentColor" />
                                {typeof item.averageRating === 'number' ? item.averageRating.toFixed(1) : '0.0'}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-3 py-1 rounded-full text-xs ${item.isActive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                {item.isActive ? 'نشط' : 'متوقف'}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex gap-2">
                                <Link to={`/admin/places/edit/${item._id}`} className="p-2 hover:bg-white/10 rounded-lg text-blue-400" aria-label="تعديل المكان"><Edit size={16} /></Link>
                                <button onClick={() => handleDelete(item._id)} className="p-2 hover:bg-white/10 rounded-lg text-red-400"><Trash2 size={16} /></button>
                              </div>
                            </td>
                          </>
                        )}
                        {activeTab === 'reviews' && (
                          <>
                            <td className="px-6 py-4 font-bold">{item.userId?.firstName || 'مستخدم'} {item.userId?.lastName || ''}</td>
                            <td className="px-6 py-4 text-gray-400">{item.placeId?.nameAr || 'مكان غير معروف'}</td>
                            <td className="px-6 py-4 text-accent">{item.rating || 0}/5</td>
                            <td className="px-6 py-4 text-sm max-w-xs truncate">{item.comment || 'بدون تعليق'}</td>
                            <td className="px-6 py-4">
                              <button onClick={() => handleDelete(item._id)} className="p-2 hover:bg-white/10 rounded-lg text-red-400"><Trash2 size={16} /></button>
                            </td>
                          </>
                        )}
                        {activeTab === 'bookings' && (
                          <>
                            <td className="px-6 py-4 font-bold">{item.userId?.firstName || 'مستخدم'} {item.userId?.lastName || ''}</td>
                            <td className="px-6 py-4 text-gray-400">{item.placeId?.nameAr || 'مكان غير معروف'}</td>
                            <td className="px-6 py-4 text-sm font-outfit">{item.date ? new Date(item.date).toLocaleDateString() : '---'}</td>
                            <td className="px-6 py-4">
                              <select 
                                value={item.status} 
                                onChange={(e) => handleUpdateStatus(item._id, e.target.value)}
                                className="bg-surface border border-glassBorder rounded-lg px-2 py-1 text-xs focus:outline-none"
                              >
                                <option value="pending">قيد الانتظار</option>
                                <option value="confirmed">مؤكد</option>
                                <option value="cancelled">ملغى</option>
                                <option value="completed">مكتمل</option>
                              </select>
                            </td>
                            <td className="px-6 py-4">
                               {item.status === 'pending' && (
                                 <div className="flex gap-2">
                                     <button onClick={() => handleUpdateStatus(item._id, 'confirmed')} className="text-green-500 hover:scale-110 transition-transform"><CheckCircle size={18} /></button>
                                     <button onClick={() => handleUpdateStatus(item._id, 'cancelled')} className="text-red-500 hover:scale-110 transition-transform"><XCircle size={18} /></button>
                                 </div>
                               )}
                            </td>
                          </>
                        )}
                        {activeTab === 'businesses' && (
                          <>
                            <td className="px-6 py-4 font-bold">{item.nameAr} / {item.nameEn}</td>
                            <td className="px-6 py-4">{item.ownerId?.firstName} {item.ownerId?.lastName}</td>
                            <td className="px-6 py-4 text-gray-400">{item.category}</td>
                            <td className="px-6 py-4 text-accent">{item.status}</td>
                            <td className="px-6 py-4">
                              <select value={item.status} onChange={(e) => handleUpdateStatus(item._id, e.target.value)} className="bg-surface border border-glassBorder rounded-lg px-2 py-1 text-xs">
                                <option value="pending">قيد المراجعة</option><option value="approved">مقبول</option><option value="rejected">مرفوض</option><option value="suspended">موقوف</option>
                              </select>
                            </td>
                          </>
                        )}
                        {activeTab === 'images' && (
                          <>
                            <td className="px-6 py-4">
                              <img src={item.imageUrl} alt="صورة مقترحة" className="h-20 w-20 rounded-xl object-cover border border-glassBorder" />
                            </td>
                            <td className="px-6 py-4 font-bold">{item.placeId?.nameAr || 'مكان غير معروف'}</td>
                            <td className="px-6 py-4 text-gray-400">
                              {item.uploadedBy?.firstName || 'مستخدم'} {item.uploadedBy?.lastName || ''}
                              <span className="block text-xs text-gray-500">{item.uploadedBy?.email || ''}</span>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-400">
                              {item.createdAt ? new Date(item.createdAt).toLocaleDateString('ar-SY') : '---'}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex gap-2">
                                <button onClick={() => moderateImage(item._id || item.id, 'approved')} className="rounded-lg p-2 text-green-400 hover:bg-green-500/10" aria-label="اعتماد الصورة"><CheckCircle size={18} /></button>
                                <button onClick={() => moderateImage(item._id || item.id, 'rejected')} className="rounded-lg p-2 text-red-400 hover:bg-red-500/10" aria-label="رفض الصورة"><XCircle size={18} /></button>
                              </div>
                            </td>
                          </>
                        )}
                        {activeTab === 'support' && (
                          <>
                            <td className="px-6 py-4 font-bold">
                              {item.user?.firstName || item.userId?.firstName || 'مستخدم'} {item.user?.lastName || item.userId?.lastName || ''}
                            </td>
                            <td className="px-6 py-4 text-gray-300">{item.subject || 'طلب دعم'}</td>
                            <td className="px-6 py-4">
                              <span className={`px-3 py-1 rounded-full text-xs ${item.agentId ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                                {item.agentId ? 'قيد المعالجة' : 'بانتظار مسؤول'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-400">
                              {item.updatedAt || item.lastMessageAt ? new Date(item.updatedAt || item.lastMessageAt).toLocaleString('ar-SY') : '---'}
                            </td>
                            <td className="px-6 py-4">
                              {!item.agentId && (
                                <button onClick={() => acceptSupportChat(item._id || item.id)} className="rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-xs font-bold text-accent hover:bg-accent hover:text-secondary">
                                  قبول المحادثة
                                </button>
                              )}
                            </td>
                          </>
                        )}
                        {activeTab === 'analytics' && (
                          <>
                            <td className="px-6 py-4 font-bold">{item.periodDays || 30} يومًا</td>
                            <td className="px-6 py-4 text-accent">{item.events || 0}</td>
                            <td className="px-6 py-4 text-green-300">{item.uniqueUsers || 0}</td>
                            <td className="px-6 py-4 text-sm">{(item.topPaths || []).slice(0, 3).map((path: any) => `${path._id} (${path.count})`).join('، ') || 'لا توجد بيانات'}</td>
                            <td className="px-6 py-4 text-sm">{(item.topEvents || []).slice(0, 3).map((event: any) => `${event._id} (${event.count})`).join('، ') || 'لا توجد بيانات'}</td>
                          </>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </motion.table>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}

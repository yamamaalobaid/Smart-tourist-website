import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, CalendarCheck, LogOut, Menu, Settings, Store, X } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../store/authStore';

const links = [
  { key: 'overview', label: 'نظرة عامة', icon: BarChart3 },
  { key: 'bookings', label: 'الحجوزات والطلبات', icon: CalendarCheck },
  { key: 'profile', label: 'ملف المشروع', icon: Store },
];

export default function ProviderShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const active = new URLSearchParams(location.search).get('tab') || 'overview';

  const signOut = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#071018] text-white font-cairo">
      <aside className={`fixed inset-y-0 right-0 z-50 w-72 border-l border-white/10 bg-[#0b1620] p-5 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="mb-10 flex items-center justify-between">
          <Link to="/provider" className="flex items-center gap-3 text-lg font-black">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-gold text-secondary"><Store size={22} /></span>
            <span>إدارة المشروع</span>
          </Link>
          <button className="lg:hidden" onClick={() => setOpen(false)}><X /></button>
        </div>
        <div className="mb-8 rounded-2xl border border-accent/20 bg-accent/5 p-4">
          <p className="text-xs text-gray-400">حساب مزود الخدمة</p>
          <p className="mt-1 truncate font-bold text-accent">{user?.firstName || 'صاحب المشروع'}</p>
        </div>
        <nav className="space-y-2">
          {links.map(({ key, label, icon: Icon }) => (
            <Link key={key} to={`/provider?tab=${key}`} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-4 py-3 transition ${active === key ? 'bg-accent text-secondary font-bold' : 'text-gray-300 hover:bg-white/10'}`}>
              <Icon size={18} /> {label}
            </Link>
          ))}
        </nav>
        <div className="absolute inset-x-5 bottom-5 space-y-2">
          <Link to="/provider?tab=profile" className="flex items-center gap-3 rounded-xl px-4 py-3 text-gray-400 hover:bg-white/10"><Settings size={18} /> الإعدادات</Link>
          <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-red-300 hover:bg-red-500/10"><LogOut size={18} /> تسجيل الخروج</button>
        </div>
      </aside>
      {open && <button aria-label="إغلاق القائمة" className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}
      <main className="lg:mr-72">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-white/10 bg-[#071018]/90 px-5 backdrop-blur-xl lg:px-10">
          <button className="rounded-xl border border-white/10 p-2 lg:hidden" onClick={() => setOpen(true)}><Menu /></button>
          <div className="mr-auto text-left lg:mr-0"><p className="text-xs text-gray-400">مساحة العمل</p><p className="font-bold">لوحة مزود الخدمة</p></div>
        </header>
        <div className="px-5 py-8 lg:px-10">{children}</div>
      </main>
    </div>
  );
}

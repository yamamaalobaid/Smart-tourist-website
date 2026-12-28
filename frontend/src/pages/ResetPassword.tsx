import { FormEvent, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { authService } from '../services/auth';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState(token ? '' : 'رابط إعادة التعيين غير مكتمل.');
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!token) {
      setError('رابط إعادة التعيين غير صالح.');
      return;
    }
    if (password.length < 6) {
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
      return;
    }
    if (password !== confirmation) {
      setError('تأكيد كلمة المرور غير مطابق.');
      return;
    }

    try {
      setLoading(true);
      const response = await authService.resetPassword(token, password);
      setMessage(response.message || 'تم تحديث كلمة المرور بنجاح.');
      window.setTimeout(() => navigate('/login'), 1500);
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || 'تعذر تحديث كلمة المرور.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 pb-16 pt-32 font-cairo text-white">
      <Navbar />
      <main className="mx-auto max-w-md rounded-3xl border border-white/10 bg-white/5 p-8">
        <h1 className="text-3xl font-black">تعيين كلمة مرور جديدة</h1>
        <p className="mt-3 text-sm text-gray-400">أدخل كلمة مرور جديدة لحماية حسابك.</p>
        <form onSubmit={submit} className="mt-8 space-y-4">
          <input
            required
            minLength={6}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="كلمة المرور الجديدة"
            className="w-full rounded-xl border border-white/10 bg-black/20 p-3"
          />
          <input
            required
            minLength={6}
            type="password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            placeholder="تأكيد كلمة المرور"
            className="w-full rounded-xl border border-white/10 bg-black/20 p-3"
          />
          <button disabled={loading || !token} className="w-full rounded-xl bg-gradient-gold py-3 font-bold text-secondary disabled:opacity-50">
            {loading ? 'جاري التحديث...' : 'حفظ كلمة المرور'}
          </button>
        </form>
        {message && <p className="mt-4 rounded-xl bg-green-500/10 p-3 text-sm text-green-300">{message}</p>}
        {error && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <Link to="/login" className="mt-6 block text-center text-sm text-accent">العودة لتسجيل الدخول</Link>
      </main>
    </div>
  );
}

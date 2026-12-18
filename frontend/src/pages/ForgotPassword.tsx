import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { authService } from '../services/auth';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const response = await authService.forgotPassword(email);
      setMessage(response.message || 'تم إرسال تعليمات استعادة كلمة المرور.');
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || 'تعذر إرسال طلب الاستعادة.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 pb-16 pt-32 font-cairo text-white">
      <Navbar />
      <main className="mx-auto max-w-md rounded-3xl border border-white/10 bg-white/5 p-8">
        <h1 className="text-3xl font-black">استعادة كلمة المرور</h1>
        <p className="mt-3 text-sm text-gray-400">أدخل بريدك المسجل وسنرسل لك تعليمات الاستعادة.</p>
        <form onSubmit={submit} className="mt-8 space-y-4">
          <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="email@example.com" className="w-full rounded-xl border border-white/10 bg-black/20 p-3" />
          <button disabled={loading} className="w-full rounded-xl bg-gradient-gold py-3 font-bold text-secondary disabled:opacity-50">{loading ? 'جاري الإرسال...' : 'إرسال التعليمات'}</button>
        </form>
        {message && <p className="mt-4 rounded-xl bg-green-500/10 p-3 text-sm text-green-300">{message}</p>}
        {error && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <Link to="/login" className="mt-6 block text-center text-sm text-accent">العودة لتسجيل الدخول</Link>
      </main>
    </div>
  );
}

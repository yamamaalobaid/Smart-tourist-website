import { useState } from 'react';
import Navbar from '../components/Navbar';
import { travelFeaturesService } from '../services/travelFeatures';

export default function CurrencyConverter() {
  const [amount, setAmount] = useState('1');
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('SYP');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const convert = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      setResult(await travelFeaturesService.convertCurrency(Number(amount), from, to));
    } catch (requestError: any) {
      setError(requestError.response?.data?.message || 'تعذر تحويل العملة.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 pb-20 pt-32 font-cairo text-white">
      <Navbar />
      <main className="mx-auto max-w-2xl">
        <div className="glass-panel rounded-3xl border border-white/10 p-8">
          <h1 className="text-3xl font-black">تحويل العملات</h1>
          <p className="mt-3 text-sm text-gray-400">تُحسب النتيجة من أسعار صرف مباشرة، وليست عرضاً تجارياً أو سعراً رسميًا للمعاملات البنكية.</p>
          <form onSubmit={convert} className="mt-8 space-y-5">
            <label className="block text-sm text-gray-300">
              المبلغ
              <input type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 p-4" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm text-gray-300">من
                <select value={from} onChange={(event) => setFrom(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#111c25] p-4">
                  {['USD', 'EUR', 'SYP', 'SAR', 'AED', 'TRY'].map((currency) => <option key={currency}>{currency}</option>)}
                </select>
              </label>
              <label className="block text-sm text-gray-300">إلى
                <select value={to} onChange={(event) => setTo(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#111c25] p-4">
                  {['USD', 'EUR', 'SYP', 'SAR', 'AED', 'TRY'].map((currency) => <option key={currency}>{currency}</option>)}
                </select>
              </label>
            </div>
            <button disabled={loading} className="w-full rounded-xl bg-gradient-gold py-4 font-black text-secondary disabled:opacity-50">
              {loading ? 'جاري التحويل...' : 'تحويل'}
            </button>
          </form>
          {error && <p role="alert" className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">{error}</p>}
          {result && (
            <div className="mt-6 rounded-2xl border border-accent/20 bg-accent/5 p-6">
              <p className="text-sm text-gray-400">النتيجة</p>
              <p className="mt-2 text-3xl font-black text-accent">{Number(result.result).toLocaleString('ar-SY')} {to}</p>
              <p className="mt-3 text-xs text-gray-500">المصدر: {result.source} — آخر تحديث: {result.updatedAt || 'غير متوفر'}</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

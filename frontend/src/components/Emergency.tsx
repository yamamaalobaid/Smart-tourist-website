import { motion } from 'framer-motion';
import { Activity, AlertCircle, LifeBuoy, Shield } from 'lucide-react';
import Navbar from './Navbar';

const emergencyContacts = [
  {
    id: 'police',
    label: 'الشرطة',
    number: '112',
    icon: Shield,
    cardClass: 'border-blue-500/20 hover:border-blue-500/50',
    iconClass: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
    actionClass: 'bg-blue-500/10 text-blue-300',
  },
  {
    id: 'ambulance',
    label: 'الإسعاف',
    number: '110',
    icon: Activity,
    cardClass: 'border-red-500/20 hover:border-red-500/50',
    iconClass: 'bg-red-500/10 border-red-500/20 text-red-400',
    actionClass: 'bg-red-500/10 text-red-300',
  },
  {
    id: 'fire',
    label: 'الإطفاء',
    number: '113',
    icon: LifeBuoy,
    cardClass: 'border-orange-500/20 hover:border-orange-500/50',
    iconClass: 'bg-orange-500/10 border-orange-500/20 text-orange-400',
    actionClass: 'bg-orange-500/10 text-orange-300',
  },
];

export default function Emergency() {
  return (
    <div className="min-h-screen bg-background font-cairo text-white">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 pb-20 pt-32">
        <motion.header
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 text-center"
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-4 py-2 text-red-400">
            <AlertCircle size={18} />
            <span className="text-sm font-bold">أرقام الطوارئ في دمشق</span>
          </div>
          <h1 className="mb-4 text-4xl font-bold md:text-5xl">اتصل مباشرة</h1>
          <p className="mx-auto max-w-xl text-gray-400">
            اختر الجهة المطلوبة لبدء الاتصال. لا يحتاج الاتصال إلى مشاركة موقعك.
          </p>
        </motion.header>

        <section aria-label="أرقام الطوارئ" className="grid gap-6 md:grid-cols-3">
          {emergencyContacts.map((contact, index) => (
            <motion.a
              key={contact.id}
              href={`tel:${contact.number}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.98 }}
              className={`glass-panel flex flex-col items-center gap-5 rounded-2xl border p-8 text-center transition-colors ${contact.cardClass}`}
              aria-label={`اتصل بـ${contact.label} على الرقم ${contact.number}`}
            >
              <span className={`rounded-2xl border p-5 ${contact.iconClass}`}>
                <contact.icon size={32} />
              </span>
              <span className="text-xl font-bold">{contact.label}</span>
              <span dir="ltr" className="font-outfit text-4xl font-bold text-white">
                {contact.number}
              </span>
              <span className={`rounded-full px-4 py-2 text-sm font-bold ${contact.actionClass}`}>
                اتصال مباشر
              </span>
            </motion.a>
          ))}
        </section>
      </main>
    </div>
  );
}

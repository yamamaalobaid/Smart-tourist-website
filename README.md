# دليل سياحي لدمشق

مشروع ويب متكامل لتقديم دليل عربي/إنجليزي للأماكن السياحية والخدمات في دمشق. يتضمن الواجهة الأمامية React ونظام خلفية Express وMongoDB، مع مسارات للمستخدمين وأصحاب الأعمال والإدارة.

## المميزات

- استكشاف الأماكن والمعالم والفنادق والمطاعم والمتاجر.
- بحث وتصفية وتفاصيل متعددة اللغات لكل مكان.
- خرائط تفاعلية عبر Leaflet، أو Google Maps عند توفر مفتاح API.
- تسجيل المستخدمين والمفضلة والحجوزات والمراجعات.
- خطط رحلات متعددة الأيام مع محطات وأوقات بداية ونهاية ووسيلة تنقل وملاحظات، قابلة للحفظ والتعديل والمشاركة.
- دردشة سياحية مدعومة بخدمات Gemini أو Hugging Face ونموذج استرجاع معلومات من MongoDB.
- الطوارئ والصحة والنقل والتسوق وتحويل العملات.
- لوحات الإدارة وأصحاب الأعمال والتحليلات والإشعارات.
- بيانات مرجعية للمواقع الأثرية والطوارئ والصحة مع روابط المصادر.

## التقنيات

### الواجهة الأمامية

- React 18 وTypeScript
- Vite
- React Router
- Axios
- Zustand
- Tailwind CSS
- Framer Motion وLucide Icons
- Leaflet أو Google Maps

### الخلفية

- Node.js وExpress
- MongoDB وMongoose
- JWT للمصادقة
- Stripe ومدفوعات وصفحة Webhook
- Nodemailer للبريد الإلكتروني
- Gemini أو Hugging Face للمساعد الذكي

## المتطلبات

- Node.js 20 أو أحدث
- npm
- MongoDB محلي أو MongoDB Atlas
- مفاتيح اختيارية: Gemini أو Hugging Face، Google Maps، Stripe، وSMTP

## التشغيل السريع

```powershell
# تثبيت اعتمادات الواجهة والخلفية
cd frontend
npm install
cd ..\backend
npm install
cd ..

# إعداد المتغيرات
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

افتح `backend/.env` وحدد على الأقل:

```env
MONGO_URI=mongodb://localhost:27017/damascus_tour_guide
JWT_SECRET=replace_with_a_strong_secret
```

شغّل MongoDB، ثم شغّل الخادمين في نافذتين منفصلتين:

```powershell
# نافذة الخلفية
cd backend
npm run dev
```

```powershell
# نافذة الواجهة
cd frontend
npm run dev
```

- الواجهة: `http://localhost:3000`
- API: `http://localhost:5000/api`
- فحص الخادم: `http://localhost:5000/health`

## متغيرات البيئة

### الخلفية

| المتغير | الوظيفة | إلزامي |
|---|---|---|
| `MONGO_URI` | اتصال MongoDB | نعم |
| `JWT_SECRET` | توقيع رموز المصادقة | نعم |
| `JWT_EXPIRE` | مدة صلاحية رمز JWT | افتراضي `7d` |
| `PORT` | منفذ خادم API | افتراضي `5000` |
| `NODE_ENV` | بيئة التشغيل | لا |
| `SEED_DATABASE` | تشغيل البذر في بيئة التطوير | لا |
| `CLIENT_URL` و`FRONTEND_URL` | عنوان الواجهة للروابط والبريد | نعم للإرسال والبريد |
| `GEMINI_API_KEY` | مزود المساعد الذكي الأساسي | لا |
| `GEMINI_MODEL` | اسم نموذج Gemini | لا |
| `HF_API_KEY` | مزود Hugging Face البديل | لا |
| `HF_MODEL` | اسم نموذج Hugging Face | لا |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | إعدادات البريد | لا |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | المدفوعات وWebhooks | لا |

لا تضع مفاتيح سرية داخل ملفات الواجهة أو مستودع Git.

### الواجهة

| المتغير | الوظيفة |
|---|---|
| `VITE_API_URL` | عنوان API الخلفي |
| `VITE_GOOGLE_MAPS_KEY` | تفعيل Google Maps بدل Leaflet |

## أوامر مفيدة

```powershell
# تشغيل الواجهة
cd frontend
npm run dev
npm run build
npm run preview

# تشغيل الخلفية
cd backend
npm run dev
npm start

# مزامنة بيانات الأماكن المرجعية
npm run sync-real-data

# مزامنة دليل المتاجر
npm run sync-shop-directory
```

توفر الخلفية بعض سكربتات البذر الإضافية لبيانات تجريبية ومزودي الخدمات. لا تشغل سكربتات بيانات تجريبية في بيئة الإنتاج إلا بعد مراجعتها وتفعيل المتغيرات الأمنية المتوفرة فيها.

## بنية المشروع

```text
damascus-tour-guide/
├── frontend/
│   ├── src/
│   │   ├── components/       # المكونات المشتركة والخرائط والوظائف
│   │   ├── pages/            # صفحات التطبيق والمسارات
│   │   ├── services/         # الاتصال بالـ API والترجمة والخدمات
│   │   └── store/            # حالة المصادقة وغيرها
│   └── public/images/        # صور ثابتة
└── backend/
    ├── src/
    │   ├── controllers/      # منطق واجهات API
    │   ├── routes/           # تعريف المسارات
    │   ├── models/           # نماذج MongoDB
    │   ├── services/         # البريد والمساعد الذكي
    │   ├── scripts/          # مزامنة البيانات والأدوات
    │   └── seeders/          # بيانات البذر
    └── .env.example
```

## مراجع البيانات

يخزن المشروع لكل معلومة قابلة للتحقق حقولاً تدل على المصدر وحالة التحقق وتاريخ التحقق.

- [ويكيبيديا](https://en.wikipedia.org/wiki/Damascus) و[ويكيميديا كومنز](https://commons.wikimedia.org/) للأسماء والمعالم والصور الأرشيفية.
- [ويكي بيانات](https://www.wikidata.org/) للتحقق من هويات الفنادق والمعالم وربط بيانات جغرافية.
- [Love Damascus](https://lovedamascus.com/) للمتاجر ودليل الحرف والمنتجات الدمشقية.
- [Syria Times - أرقام الهاتف](https://syriatimes.sy/telephone-numbers/) لأرقام الطوارئ المستخدمة في الدليل.
- مواقع المستشفيات والجامعات الرسمية المدرجة داخل سكربت المزامنة للحجز والمعلومات الصحية العامة.
- [CDC - السفر إلى سوريا](https://wwwnc.cdc.gov/travel/destinations/traveler/none/syria) لتوصيات التطعيم العامة؛ لا يغني عن استشارة الطبيب.
- [OpenStreetMap](https://www.openstreetmap.org/) وطبقات الخريطة المعروضة في واجهة Leaflet.
- [open.er-api.com](https://open.er-api.com/) لأسعار الصرف المباشرة للعملات المدعومة. يستخدم المشروع سعرًا مرجعيًا ثابتًا قدره 140 ليرة سورية للدولار الواحد، كما يظهر في محول العملات.

هذه المراجع دعامة للمعلومات العامة وليست ضماناً لحالة فتح مكان أو توفره أو سعره أو حالة خدماته في وقت الزيارة. يجب تأكيد المواعيد والأسعار والحجز والسفر والطوارئ مباشرة مع الجهات الرسمية أو المنشأة.

## الصفحات الأساسية

| المسار | الصفحة |
|---|---|
| `/` | الرئيسية |
| `/places` | جميع الأماكن |
| `/hotels` | الفنادق |
| `/restaurants` | المطاعم والمقاهي |
| `/services` | الخدمات والتجارة |
| `/explore` | الاستكشاف |
| `/itineraries` | إنشاء مسودة خطة وتعديل أيامها ومحطاتها وأوقاتها |
| `/itineraries/saved` | الخطط المحفوظة |
| `/itineraries/edit/:id` | تعديل خطة محفوظة |
| `/itineraries/shared/:id` | عرض خطة مشتركة |
| `/chat` | الدردشة والدعم |
| `/emergency` | الطوارئ |
| `/health` | الصحة والأدوية |
| `/currency` | تحويل العملات |
| `/shopping` | التسوق |
| `/time-mirror` | صور مقارنة عبر الزمن |
| `/admin` | لوحة الإدارة |
| `/provider` | لوحة صاحب العمل |

## السلامة وملاحظات النشر

- لا ترفع ملفات `.env` أو مفاتيح API إلى المستودع.
- استخدم HTTPS وشهادات TLS في الإنتاج.
- عيّن قيماً قوية لـ`JWT_SECRET`، Stripe، وكلمات مرور قواعد البيانات.
- راجع بيانات المزودين والحسابات التجريبية قبل تفعيلها.
- أرقام الطوارئ والمعلومات الصحية ليست بديلاً عن جهات الطوارئ الرسمية أو الاستشارة الطبية.

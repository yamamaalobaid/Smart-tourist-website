# Smart Tourist Website

## Damascus Tour Guide

[العربية](#العربية) | [English](#english)

---

## العربية

### نبذة عن المشروع

`Smart Tourist Website` تطبيق ويب سياحي لدمشق. يتكوّن من واجهة أمامية بـReact وTypeScript وخادم API بـExpress وTypeScript، ويستخدم MongoDB لتخزين البيانات.

### الميزات الموجودة

- استعراض الأماكن السياحية والفنادق والمطاعم، والبحث عن الأماكن وعرض تفاصيلها.
- إنشاء حساب وتسجيل الدخول وإدارة الملف الشخصي والمفضلة.
- إنشاء الحجوزات ومتابعتها وإلغاؤها. يمكن تفعيل الدفع عبر Stripe عند إعداد مفاتيحه.
- إنشاء برامج الرحلات وحفظها وتعديلها ومشاركة رابط لبرنامج محفوظ.
- صفحات للتسوق والصحة والطوارئ والخدمات، ولوحة خاصة بمزودي الخدمات.
- محادثة ومساعد سفر من الواجهة؛ تعتمد ميزات الذكاء الاصطناعي على إعداد مزود الخدمة ومفتاحه.
- تنبيهات داخل التطبيق، ومحول عملات، وعرض الوقت، وصفحات إدارية للأماكن والمستخدمين والتحليلات.
- واجهة تدعم العربية والإنجليزية.

> توفر بعض التكاملات، مثل الدفع والبريد الإلكتروني والذكاء الاصطناعي والخرائط، يعتمد على إعداد مفاتيحها وخدماتها. وجود الصفحة لا يعني أن خدمة خارجية مفعّلة تلقائياً.

### التقنيات

- **الواجهة:** React 18، TypeScript، Vite، Tailwind CSS، React Router، Axios، Zustand.
- **الخادم:** Node.js، Express 5، TypeScript، MongoDB، Mongoose.
- **تكاملات اختيارية:** Stripe، Nodemailer، خرائط Leaflet وGoogle Maps، ومزودو المساعد الذكي.

### بنية المشروع

```text
.
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── seeders/
│   │   └── services/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── store/
│   ├── .env.example
│   └── package.json
└── README.md
```

### المتطلبات

- Node.js 18 أو أحدث وnpm.
- MongoDB محلي أو عنوان اتصال بقاعدة MongoDB سحابية.

### الإعداد والتشغيل محلياً

1. نزّل الاعتماديات وأنشئ ملفات البيئة من القوالب:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
Copy-Item .\frontend\.env.example .\frontend\.env
cd .\backend
npm install
cd ..\frontend
npm install
```

2. عدّل `backend/.env`، خصوصاً `MONGO_URI` و`JWT_SECRET`. لا تضع مفاتيح سرية في ملفات الواجهة أو ترفع ملفات `.env` إلى GitHub.
3. اترك `VITE_API_URL` في `frontend/.env` مطابقاً لعنوان ومنفذ الخادم الخلفي. القالب يضبطه على `http://localhost:5000/api`.
4. شغّل MongoDB، ثم شغّل الخادم والواجهة في نافذتي طرفية منفصلتين:

```powershell
cd .\backend
npm run dev
```

```powershell
cd .\frontend
npm run dev
```

الواجهة: `http://localhost:3000`

الخادم: `http://localhost:5000`

فحص صحة الخادم: `http://localhost:5000/health`

### إعدادات وتكاملات اختيارية

- ملف `backend/.env.example` يضم إعدادات Stripe والبريد الإلكتروني ومزودي المساعد الذكي. أضف القيم التي تحتاجها فقط.
- مفتاح Google Maps في `frontend/.env` اختياري، ويجب ألا يوضع فيه أي مفتاح سري خاص بالخادم.
- يبدأ الخادم على المنفذ `5000` افتراضياً. عنوان API الاحتياطي في كود الواجهة هو `http://localhost:5001/api`؛ لذلك لا تحذف `VITE_API_URL` من ملف البيئة إلا إذا جعلت المنفذين متطابقين.
- يعمل إدخال البيانات التجريبية عند ضبط `SEED_DATABASE=true` في بيئة التطوير.

### المسارات الأساسية

**مسارات الواجهة:**

- عامة: `/`, `/places`, `/places/:id`, `/hotels`, `/restaurants`, `/explore`, `/login`, `/register`, `/forgot-password`, `/reset-password`.
- تتطلب تسجيل الدخول: `/favorites`, `/book/:placeId`, `/bookings`, `/itineraries`, `/itineraries/saved`, `/itineraries/edit/:id`, `/itineraries/shared/:id`, `/chat`, `/profile`, `/services`, `/shopping`, `/health`, `/emergency`, `/currency`, `/time-mirror`.
- خاصة بالأدوار: `/admin`, `/admin/places/add`, `/admin/places/edit/:id`, `/admin/users/edit/:id`, و`/analytics` للمسؤول؛ و`/provider` لمزود الخدمة.
- `/transport` و`/luggage` يحوّلان المستخدم إلى صفحة الخدمات مع الفئة المناسبة.

**بادئات API المسجلة في الخادم:**

`/api/auth`, `/api/places`, `/api/favorites`, `/api/bookings`, `/api/chat`, `/api/itineraries`, `/api/utility`, `/api/admin`, `/api/business`, `/api/analytics`, `/api/notifications`, `/api/payments`, `/health`.

### البناء والفحص

```powershell
cd .\frontend
npm run build
```

لفحص TypeScript في الخادم:

```powershell
cd .\backend
npx tsc -p tsconfig.json --noEmit
```

---

## English

### About

`Smart Tourist Website` is a tourism web application focused on Damascus. It consists of a React and TypeScript frontend and an Express and TypeScript API server, with MongoDB for data storage.

### Implemented features

- Browse tourist places, hotels, and restaurants; search for places and view their details.
- Register, sign in, manage a profile, and save favorite places.
- Create, view, and cancel bookings. Stripe payments can be enabled by configuring the required keys.
- Create, save, edit, and share itineraries.
- Shopping, health, emergency, and services pages, plus a dashboard for service providers.
- Chat and a travel-assistant interface. AI features depend on configuring a provider and its API key.
- In-app notifications, currency converter, time display, and admin pages for places, users, and analytics.
- Arabic and English interface support.

> External integrations such as payments, email, AI, and maps require their corresponding services and configuration. A page being present does not mean an external service is enabled by default.

### Technology

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Axios, Zustand.
- **Server:** Node.js, Express 5, TypeScript, MongoDB, Mongoose.
- **Optional integrations:** Stripe, Nodemailer, Leaflet and Google Maps, and AI assistant providers.

### Project structure

```text
.
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── seeders/
│   │   └── services/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── store/
│   ├── .env.example
│   └── package.json
└── README.md
```

### Requirements

- Node.js 18 or later and npm.
- A local MongoDB instance or a connection string for a hosted MongoDB database.

### Setup and local development

1. Install dependencies and create local environment files from the example templates:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
Copy-Item .\frontend\.env.example .\frontend\.env
cd .\backend
npm install
cd ..\frontend
npm install
```

2. Edit `backend/.env`, especially `MONGO_URI` and `JWT_SECRET`. Do not put secrets in frontend environment files or commit `.env` files to GitHub.
3. Keep `VITE_API_URL` in `frontend/.env` aligned with the backend URL and port. The template sets it to `http://localhost:5000/api`.
4. Start MongoDB, then run the server and frontend in separate terminals:

```powershell
cd .\backend
npm run dev
```

```powershell
cd .\frontend
npm run dev
```

Frontend: `http://localhost:3000`

Server: `http://localhost:5000`

Server health check: `http://localhost:5000/health`

### Optional configuration and integrations

- `backend/.env.example` contains settings for Stripe, email, and AI providers. Set only the values for integrations you intend to use.
- The Google Maps key in `frontend/.env` is optional. Never place backend-only secrets there.
- The server defaults to port `5000`. The frontend code's fallback API URL is `http://localhost:5001/api`; keep `VITE_API_URL` set in the environment file unless you align these ports.
- Demo data seeding runs in development when `SEED_DATABASE=true`.

### Main routes

**Frontend routes:**

- Public: `/`, `/places`, `/places/:id`, `/hotels`, `/restaurants`, `/explore`, `/login`, `/register`, `/forgot-password`, `/reset-password`.
- Require sign-in: `/favorites`, `/book/:placeId`, `/bookings`, `/itineraries`, `/itineraries/saved`, `/itineraries/edit/:id`, `/itineraries/shared/:id`, `/chat`, `/profile`, `/services`, `/shopping`, `/health`, `/emergency`, `/currency`, `/time-mirror`.
- Role-restricted: `/admin`, `/admin/places/add`, `/admin/places/edit/:id`, `/admin/users/edit/:id`, and `/analytics` for admins; `/provider` for service providers.
- `/transport` and `/luggage` redirect to the relevant category on the services page.

**API prefixes registered by the server:**

`/api/auth`, `/api/places`, `/api/favorites`, `/api/bookings`, `/api/chat`, `/api/itineraries`, `/api/utility`, `/api/admin`, `/api/business`, `/api/analytics`, `/api/notifications`, `/api/payments`, `/health`.

### Build and type-check

```powershell
cd .\frontend
npm run build
```

To type-check the server:

```powershell
cd .\backend
npx tsc -p tsconfig.json --noEmit
```

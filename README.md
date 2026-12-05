# DevStudy Workspace

مساحة عمل شخصية للمطورين والطلاب تجمع تنظيم المذاكرة، لوحة مشاريع Kanban، مكتبة الأكواد والملاحظات، ومؤقت التركيز (Pomodoro) في بيئة سريعة تعمل محلياً (`Local-First`) بالاعتماد على `localStorage`.

## الملفات
- `index.html` — صفحة الهبوط التعريفية والمعاينة التفاعلية.
- `styles.css` — التنسيقات العامة والمظهرين الداكن والفاتح (`RTL`).
- `script.js` — تفاعلات صفحة الهبوط.
- `app.html` — تطبيق مساحة العمل الكامل.
- `app.css` — تنسيقات واجهة التطبيق.
- `app.js` — منطق التطبيق والحفظ المحلي في `localStorage`.
- `privacy.html` — سياسة الخصوصية.
- `404.html` — صفحة الخطأ (تعمل تلقائياً على GitHub Pages).
- `favicon.svg` و`og-image.png` — أيقونة الموقع وصورة معاينة الرابط.
- `manifest.webmanifest` و`sw.js` و`icon-*.png` — تثبيت التطبيق (PWA) والعمل بدون إنترنت.
- `robots.txt` و`sitemap.xml` — لمحركات البحث.

## النشر على GitHub Pages
1. أنشئ مستودعاً جديداً على GitHub (مثلاً `devstudy-workspace`).
2. ارفع جميع ملفات المشروع إلى الفرع الرئيسي `main`.
3. من **Settings → Pages**:
   - اختر **Deploy from a branch**.
   - حدد الفرع `main` والمجلد `/ (root)` ثم اضغط **Save**.
4. بعد دقيقة سيصبح الموقع متاحاً على رابط `https://<username>.github.io/<repo-name>/`.

## الرفع من الطرفية (Terminal)
```bash
git init
git add .
git commit -m "Initial commit: DevStudy Workspace"
git branch -M main
git remote add origin https://github.com/<username>/<repo-name>.git
git push -u origin main
```

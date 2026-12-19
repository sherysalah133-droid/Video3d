"use strict";
/* ============ LANGUAGE (English / Arabic) ============
   The app is written in English. When Arabic is chosen, every text shown on the
   screen (and confirm/prompt dialogs) is translated here, and the layout flips to RTL. */
const LANG = (() => { try { return localStorage.getItem('TRU_LANG') === 'ar' ? 'ar' : 'en'; } catch (e) { return 'en'; } })();
const AR = LANG === 'ar';
function setLang(l) { try { localStorage.setItem('TRU_LANG', l); } catch (e) {} location.reload(); }
const langBtn = () => `<button class="btn sm ghost langBtn" onclick="setLang('${AR ? 'en' : 'ar'}')">${AR ? 'English' : 'عربي'}</button>`;

const AR_DICT = {
  // brand / headers
  'SALES TEAM PORTAL': 'بوابة فريق المبيعات', 'TRU FINANCE': 'TRU FINANCE', 'SALES': 'عمليات', 'OPERATIONS': 'المبيعات',
  'A centralized platform designed to support our sales team, organize daily operations, and keep sales activities and performance clear and connected.': 'منصة موحدة لدعم فريق المبيعات وتنظيم العمل اليومي، وتخلي نشاط المبيعات والأداء واضحين ومترابطين.',
  'DAILY SALES': 'المبيعات اليومية', 'PERFORMANCE': 'الأداء', 'LEAVES': 'الإجازات', 'REQUESTS': 'الطلبات', 'Sales Team Structure': 'هيكل فريق المبيعات',
  'Head of Sales': 'رئيس المبيعات', 'Sales Operations Manager': 'مدير عمليات المبيعات', 'Sales Support Manager': 'مدير دعم المبيعات', 'Sales Support': 'دعم المبيعات',
  'Senior': 'سينيور', 'Direct Sales Team': 'فريق البيع المباشر', 'Continue to Login →': 'متابعة لتسجيل الدخول ←',
  'Alex': 'الإسكندرية', 'Alexandria': 'الإسكندرية', 'Port Said': 'بورسعيد', 'Hurghada': 'الغردقة', 'City': 'المدينة', 'Working hours': 'مواعيد العمل', 'Address': 'العنوان', 'Location is blocked. On iPhone/iPad: Settings → Privacy & Security → Location Services → turn it ON, then open Chrome (or Safari Websites) → While Using the App. Then close this app and open it again.': 'الموقع مقفول. على الآيفون/الآيباد: الإعدادات ← الخصوصية والأمان ← خدمات الموقع ← شغّلها، وبعدين اختار Chrome (أو مواقع Safari) ← أثناء استخدام التطبيق. وبعدين اقفل التطبيق وافتحه تاني.',
  'Location is blocked. Allow location for this site in your browser settings (tap the lock icon next to the address), then reload.': 'الموقع مقفول. اسمح بالموقع للموقع ده من إعدادات المتصفح (اضغط على علامة القفل جنب العنوان)، وبعدين أعد التحميل.', 'Google Maps link or coordinates': 'رابط خرائط جوجل أو الإحداثيات', 'Paste a Google Maps link or 30.0733, 31.3459': 'الصق رابط خرائط جوجل أو 30.0733, 31.3459', '🗺️ Open in Google Maps': '🗺️ افتح في خرائط جوجل', 'Could not find coordinates in this link.': 'مش لاقي إحداثيات في الرابط ده.', 'Short links cannot be read. In Google Maps, long-press the place, then copy the numbers shown at the top and paste them here.': 'الروابط المختصرة مش بتتقري. في خرائط جوجل اضغط مطولاً على المكان وانسخ الأرقام اللي بتظهر فوق والصقها هنا.', 'e.g. Cairo': 'مثلاً: القاهرة', 'Tanta': 'طنطا', 'Cairo': 'القاهرة', 'Giza': 'الجيزة',
  'TRU Admin': 'TRU Admin', 'TRU Finance': 'TRU Finance', 'TRU Sales Managers': 'TRU Sales Managers', 'TRU Team Leaders': 'TRU Team Leaders',
  'SALES OPERATIONS': 'عمليات المبيعات', 'MANAGEMENT': 'الإدارة', 'HEAD OF SALES · SALES MANAGER': 'رئيس المبيعات · مدير المبيعات', 'TEAM LEADERS': 'قادة الفرق',
  'Monthly target': 'التارجت الشهري',
  'this month': 'هذا الشهر', 'total': 'الإجمالي', 'Day': 'اليوم',
  'Time off': 'الإجازات', 'Annual balance': 'الرصيد السنوي', 'Permissions this month': 'أذونات هذا الشهر', 'left this year': 'متبقي هذا العام', 'waiting for review': 'في انتظار المراجعة', 'requests': 'طلبات',
  'Welcome back': 'أهلاً بعودتك', 'or': 'أو', '← Back to welcome page': '→ الرجوع للصفحة الرئيسية', '© TRU Finance · Sales Operations': '© TRU Finance · عمليات المبيعات',
  'Employee Sales Portal': 'بوابة مبيعات الموظفين',
  // nav
  'Home': 'الرئيسية', 'Today': 'اليوم', 'Leaves': 'الإجازات', 'History': 'السجل', 'Profile': 'حسابي', 'Account': 'حسابي', 'Manager': 'الإدارة',
  'Approvals': 'الموافقات', 'Team': 'الفريق', 'Customers': 'العملاء', 'More': 'المزيد', 'Reports': 'التقارير', 'Locations': 'المواقع', 'Settings': 'الإعدادات',
  // auth
  'Company Email': 'البريد الإلكتروني للشركة', 'Company email': 'البريد الإلكتروني للشركة', 'Password': 'كلمة المرور', 'Enter your password': 'اكتب كلمة المرور',
  'Sign In': 'تسجيل الدخول', 'First time? Create an account': 'أول مرة؟ أنشئ حساب', 'Already have an account? Sign in': 'عندك حساب؟ سجّل الدخول',
  'Create Account': 'إنشاء حساب', 'Create account': 'إنشاء حساب', 'Full name': 'الاسم بالكامل', 'Mobile': 'الموبايل', 'Employee ID': 'الرقم الوظيفي',
  'Team / Area': 'الفريق / المنطقة', 'Password (8+ characters)': 'كلمة المرور (8 حروف أو أكثر)', 'Confirm password': 'تأكيد كلمة المرور',
  'I have an admin setup code': 'معايا كود إعداد المسؤول', 'Admin setup code': 'كود إعداد المسؤول', 'Only for the first admin': 'للمسؤول الأول فقط',
  'Your manager will approve it': 'مديرك هيوافق عليه', 'You signed out.': 'تم تسجيل الخروج.', 'Sign Out': 'تسجيل الخروج', 'Sign out': 'تسجيل الخروج',
  'Try again': 'حاول مرة أخرى', 'Loading…': 'جارٍ التحميل…', 'Please wait…': 'برجاء الانتظار…',
  // roles
  'Agent': 'مندوب', 'Agents': 'المندوبين', 'Team Leader': 'قائد فريق', 'Sales Manager': 'مدير مبيعات', 'Admin': 'مسؤول',
  'Sales Manager / Head of Sales': 'مدير مبيعات / رئيس المبيعات', 'Role': 'الوظيفة',
  // check-in
  'Check In': 'تسجيل الحضور', 'Check Out': 'تسجيل الانصراف', 'Check-in': 'الحضور', 'Check-out': 'الانصراف', 'Checked in': 'حاضر', 'Checked in at': 'سجّل حضور الساعة',
  'Checked in ✓': 'تم تسجيل الحضور ✓', 'Checked out ✓': 'تم تسجيل الانصراف ✓', 'Complete your check-in to start your day': 'سجّل حضورك عشان تبدأ يومك',
  'Sales type': 'نوع البيع', 'Booth': 'بوث', 'Merchant': 'تاجر', 'Direct Sales': 'بيع مباشر', 'Location': 'الموقع', 'Select location': 'اختر الموقع',
  'Select sales type first': 'اختر نوع البيع الأول', 'Shift': 'الوردية', 'Select shift': 'اختر الوردية', 'No locations for this type yet': 'لا توجد مواقع لهذا النوع بعد',
  'Morning': 'صباحي', 'Evening': 'مسائي', 'Night': 'ليلي', 'Afternoon': 'بعد الظهر',
  '📍 Finding your location…': '📍 جارٍ تحديد موقعك…', '📍 Location found': '📍 تم تحديد موقعك', '📍 Location problem': '📍 مشكلة في الموقع', '📍 Use my current location': '📍 استخدم موقعي الحالي',
  'Waiting for your location. Make sure GPS is on and location is allowed.': 'في انتظار موقعك. تأكد إن الـ GPS شغال والموقع مسموح.',
  'This browser does not support location.': 'المتصفح ده لا يدعم تحديد الموقع.',
  'Location permission is blocked. Allow location for this site in your browser settings, then reload.': 'إذن الموقع مقفول. اسمح بالموقع للموقع ده من إعدادات المتصفح وبعدين أعد التحميل.',
  'Could not get your location. Turn on GPS / Location and try again.': 'تعذّر تحديد موقعك. شغّل الـ GPS / الموقع وحاول مرة أخرى.',
  'Could not get your location.': 'تعذّر تحديد موقعك.', 'Make sure GPS is on.': 'تأكد إن الـ GPS شغال.', '🧪 Test account': '🧪 حساب تجريبي', 'Location check is off for this account.': 'التحقق من الموقع متوقف لهذا الحساب.',
  'Please select your sales type.': 'برجاء اختيار نوع البيع.', 'Please select your location.': 'برجاء اختيار الموقع.', 'Please select your shift.': 'برجاء اختيار الوردية.',
  'You must be at your location to check out.': 'لازم تكون في موقعك عشان تسجّل انصراف.',
  'Check out now? You cannot add customers after checking out.': 'تسجيل الانصراف الآن؟ مش هتقدر تضيف عملاء بعد الانصراف.',
  'End of shift': 'نهاية الوردية',
  // today
  'Hi,': 'أهلاً،', 'Welcome,': 'أهلاً بك،', 'Add customer': 'إضافة عميل', 'Customer name': 'اسم العميل', 'Customer name *': 'اسم العميل *', 'National ID': 'الرقم القومي',
  'Mobile number *': 'رقم الموبايل *', 'Status *': 'الحالة *', 'Refused': 'رفض العميل', 'Customer status': 'حالة العميل', 'Name, mobile, agent, status': 'الاسم، الموبايل، المندوب، الحالة',
  'Please enter the customer mobile number.': 'اكتب رقم موبايل العميل.', 'Please choose the customer status.': 'اختار حالة العميل.',
  'Notes (optional)': 'ملاحظات (اختياري)', 'Automatic backup to Google Drive': 'نسخة احتياطية تلقائية على Google Drive', 'Off. Set it up once and a full backup is saved in your Google Drive on the 1st of every month.': 'متوقفة. جهّزها مرة واحدة وهتتحفظ نسخة كاملة على Google Drive يوم 1 من كل شهر.', 'Set up automatic backup': 'تجهيز النسخة التلقائية', 'Set up again (new key)': 'تجهيز من جديد (مفتاح جديد)', 'Turn off': 'إيقاف', 'Automatic backup – 4 steps': 'النسخة التلقائية – 4 خطوات', 'Do this once, on a computer.': 'اعمل ده مرة واحدة من كمبيوتر.', 'Open script.google.com and sign in with the Google account that should keep the backups. Click “New project”.': 'افتح script.google.com وادخل بحساب Google اللي هيتحفظ عليه النسخ. اضغط “New project”.', 'Delete what is there, then paste the script below (press Copy).': 'امسح الموجود، والصق الكود اللي تحت (اضغط نسخ).', 'Click Save, choose “setup” in the list at the top, then click Run.': 'اضغط Save، واختار “setup” من القائمة فوق، وبعدين اضغط Run.', 'Click “Review permissions”, choose your account, then “Advanced” → “Go to project” → “Allow”.': 'اضغط “Review permissions”، اختار حسابك، وبعدين “Advanced” ← “Go to project” ← “Allow”.', 'Copy script': 'نسخ الكود', 'Done: the first backup is saved right away in the “TRU Backups” folder in Google Drive, then on the 1st of every month at 7 AM. The key is shown only now. Keep the script private.': 'تمام: أول نسخة هتتحفظ فورًا في فولدر “TRU Backups” على Google Drive، وبعدها يوم 1 من كل شهر الساعة 7 الصبح. المفتاح بيظهر دلوقتي بس. خلي الكود سري.', 'Turned off': 'تم الإيقاف', 'waiting for the first backup': 'في انتظار أول نسخة', 'Employees': 'الموظفين', 'Backup': 'نسخة احتياطية', 'Download all data to one Excel file': 'تنزيل كل البيانات في ملف Excel واحد', 'Download a full copy of all your data in one Excel file.': 'نزّل نسخة كاملة من كل بياناتك في ملف Excel واحد.', "What's inside": 'محتويات الملف', 'Everyone, roles, teams, targets, leave balances': 'كل الموظفين والأدوار والفرق والتارجت ورصيد الإجازات', 'Every check-in and check-out with location and lateness': 'كل تسجيلات الحضور والانصراف بالموقع والتأخير', 'Every customer with mobile, status and notes': 'كل العملاء بالموبايل والحالة والملاحظات', 'All leave and permission requests and decisions': 'كل طلبات الإجازات والأذونات والقرارات', 'Targets, shifts and rules': 'التارجت والشيفتات والقواعد', 'One sheet for each. Medical report photos stay safe in file storage and are not inside this file.': 'كل جزء في شيت لوحده. صور التقارير الطبية محفوظة في مساحة الملفات ومش داخل الملف ده.', 'Download backup (Excel)': 'تنزيل النسخة الاحتياطية (Excel)', 'Tip: download a backup once a month and keep it in Google Drive.': 'نصيحة: نزّل نسخة احتياطية مرة كل شهر واحفظها على Google Drive.', 'Preparing…': 'جاري التجهيز…', 'Building Excel file…': 'جاري إنشاء ملف Excel…', 'Backup downloaded ✓': 'تم تنزيل النسخة الاحتياطية ✓', 'Last backup on this device:': 'آخر نسخة احتياطية على الجهاز ده:', 'My team': 'فريقي', 'Overview': 'نظرة عامة', 'Team leaders': 'قادة الفرق', 'Team leader': 'قائد الفريق', 'My manager': 'المدير', 'Top 5 today': 'أفضل 5 النهارده', 'Top 5': 'أفضل 5', 'Top 5 daily': 'أفضل 5 يوميًا', 'Total': 'الإجمالي', 'No approved or rejected customers yet.': 'لا يوجد عملاء مقبولين أو مرفوضين بعد.', 'No approved or rejected customers in this period.': 'لا يوجد عملاء مقبولين أو مرفوضين في الفترة دي.', 'Ranked by approved. Same approved → higher total (approved + rejected) comes first.': 'الترتيب حسب المقبول. لو المقبول متساوي → الأعلى في الإجمالي (مقبول + مرفوض) الأول.', 'Today at a glance': 'ملخص النهارده', 'Day at a glance': 'ملخص اليوم', 'Team today': 'الفريق النهارده', 'arrived late': 'وصلوا متأخر', 'no check-in': 'بدون تسجيل حضور', 'approved leave': 'إجازة موافق عليها', 'Everyone': 'الكل', 'Attendance today': 'الحضور النهارده', 'Late today': 'المتأخرين النهارده', 'Shift starts': 'بداية الشيفت', 'Arrived at': 'وصل الساعة', 'Late by': 'متأخر', 'Hide customers': 'إخفاء العملاء', 'No customers.': 'لا يوجد عملاء.', 'Daily target reached ✓': 'وصل للتارجت اليومي ✓', 'No one checked in yet.': 'محدش حضر لسه.', 'Cancel request': 'إلغاء الطلب', 'Edit customer': 'تعديل العميل', 'Delete customer': 'حذف العميل', 'Delete this customer?': 'حذف العميل ده؟', 'Customer deleted': 'تم حذف العميل', 'Cancel this request?': 'إلغاء الطلب ده؟', 'Request cancelled': 'تم إلغاء الطلب', 'Edit request': 'تعديل الطلب', 'Save changes': 'حفظ التعديلات', 'Request updated ✓': 'تم تعديل الطلب ✓', 'Left early': 'خرج بدري', 'Who is at work': 'مين في الشغل', 'Who came to work': 'مين جه الشغل', 'Live': 'مباشر', 'At work now': 'في الشغل دلوقتي', 'Came to work': 'جم الشغل', 'Not in yet': 'لسه ما حضروش', 'Did not come': 'ما جاش', 'Search name, team or location': 'ابحث بالاسم أو الفريق أو الموقع', 'Everyone came ✓': 'الكل حضر ✓', 'No one late ✓': 'محدش متأخر ✓', 'No location': 'بدون موقع', 'No one.': 'لا أحد.', 'Days': 'الأيام', 'Check-ins': 'تسجيلات الحضور', 'Most late': 'الأكثر تأخيرًا', 'Name': 'الاسم', 'Search name or team': 'ابحث بالاسم أو الفريق', 'No check-ins in this period.': 'لا يوجد حضور في الفترة دي.', 'No one yet.': 'لا يوجد أحد بعد.', 'WHO IS AT WORK': 'مين في الشغل', 'Left': 'مشي', 'Attendance': 'الحضور', 'Customers this month': 'العملاء هذا الشهر', 'No city': 'بدون مدينة', 'Hidden': 'مخفي', 'No shifts yet': 'لا توجد شيفتات بعد', 'My team this month': 'فريقي هذا الشهر', 'Teams': 'الفرق', 'Customers, approved and target for each person': 'العملاء والمقبول والتارجت لكل شخص', 'Check-in and check-out for every day': 'الحضور والانصراف لكل يوم', 'Who came late and by how many minutes': 'مين اتأخر وبكام دقيقة', 'Every customer with their status': 'كل العملاء وحالتهم', 'Leave requests and decisions': 'طلبات الإجازة والقرارات', 'No data for this period.': 'لا توجد بيانات في الفترة دي.', 'Long list: download Excel for everything.': 'القائمة طويلة: نزّل Excel عشان تشوف كله.', 'Nothing waiting': 'مفيش حاجة في الانتظار', 'No results yet': 'لا توجد نتائج بعد', 'Best performers': 'الأفضل أداءً', 'Open agent page': 'فتح صفحة المندوب', 'Open team leader page': 'فتح صفحة قائد الفريق', 'Leader': 'القائد', 'Analysis': 'التحليل', 'Overall': 'الإجمالي', 'Areas': 'المناطق', 'Whole company': 'الشركة كلها', 'Overall performance': 'الأداء العام', 'Of target': 'من التارجت', 'Approval rate': 'نسبة القبول', 'approved ÷ (approved + rejected)': 'المقبول ÷ (المقبول + المرفوض)', 'Customer results': 'نتائج العملاء', 'No customers in this period.': 'لا يوجد عملاء في الفترة دي.', 'Customers per day': 'العملاء في اليوم', 'All customers': 'كل العملاء', 'Best area': 'أفضل منطقة', 'Best team': 'أفضل فريق', 'Best agent': 'أفضل مندوب', 'Work days': 'أيام العمل', 'Teams ranked by approved': 'الفرق مرتبة حسب المقبول', 'No teams yet.': 'لا توجد فرق بعد.', 'Every agent': 'كل المندوبين', 'Sort by:': 'ترتيب حسب:', 'Rate': 'النسبة', 'All areas': 'كل المناطق', 'Search name, team or team leader': 'ابحث بالاسم أو الفريق أو قائد الفريق', 'Overall, areas, team leaders and agents': 'الإجمالي والمناطق وقادة الفرق والمندوبين', 'new': 'جديد', 'Other': 'أخرى', 'latest 5000 · use Reports → Excel for all': 'آخر 5000 · للكل استخدم التقارير ← Excel', 'Test account (can check in from anywhere)': 'حساب تجربة (يقدر يسجل حضور من أي مكان)', 'Use the mall outline (agents must be inside the mall). Untick to use the distance above instead.': 'استخدام حدود المول (لازم المندوب يكون جوه المول). شيل العلامة عشان تستخدم المسافة اللي فوق بدلها.', 'Remove shift': 'حذف الشيفت', 'Changed email': 'تغيير البريد الإلكتروني', 'Changed test account': 'تغيير حساب التجربة', 'Removed mall outline': 'حذف حدود المول', 'This email already has an account.': 'البريد الإلكتروني ده عليه حساب بالفعل.', '📍 Approximate location – turn on Precise': '📍 الموقع تقريبي – شغّل الموقع الدقيق', 'Your phone is sharing only an approximate location, so check-in will not work. Tap the lock icon next to the address → Permissions → Location → turn on “Use precise location”, then reload. On iPhone: Settings → Privacy & Security → Location Services → your browser → turn on Precise Location.': 'الموبايل بيبعت موقع تقريبي بس، فمش هتقدر تسجل حضور. اضغط على علامة القفل جنب العنوان ← الأذونات ← الموقع ← شغّل “استخدام الموقع الدقيق” (Use precise location)، وبعدين اعمل تحديث للصفحة. على الآيفون: الإعدادات ← الخصوصية والأمان ← خدمات الموقع ← المتصفح ← شغّل الموقع الدقيق (Precise Location).', 'Your phone is sharing an approximate location. Turn on Precise location for this site, then try again.': 'الموبايل بيبعت موقع تقريبي. شغّل الموقع الدقيق (Precise) للموقع ده وحاول تاني.', 'Make sure GPS is on. If your phone asks, choose “Precise”, then “Allow while visiting the site”.': 'اتأكد إن الـ GPS شغال. لو الموبايل سألك، اختار “Precise” (الموقع الدقيق)، وبعدين “Allow while visiting the site” (السماح أثناء زيارة الموقع).', 'Already done by someone else ✓': 'اتعملت بالفعل من حد تاني ✓', 'Approved account': 'وافق على حساب', 'Rejected account': 'رفض حساب', 'Rejected device': 'رفض جهاز', 'Reopen requests': 'طلبات فتح اليوم', 'today': 'النهارده', 'New accounts, new devices, and agents asking to work again after check-out': 'حسابات جديدة، أجهزة جديدة، ومندوبين عايزين يشتغلوا تاني بعد الانصراف', 'Email': 'البريد الإلكتروني', 'Please enter a valid email address.': 'اكتب بريد إلكتروني صحيح.', 'Check out now? After checking out you cannot add customers or sign in to work again today without approval.': 'تسجل انصراف دلوقتي؟ بعد الانصراف مش هتقدر تضيف عملاء أو تسجل تاني النهارده غير بموافقة.', 'Reopen today for this agent? They can add customers and check out again.': 'تفتح اليوم للمندوب ده؟ هيقدر يضيف عملاء ويسجل انصراف تاني.', 'Day closed': 'اليوم مقفول', 'Ask to reopen my day': 'اطلب فتح يومي تاني', 'Late / left early': 'متأخر / خرج بدري', 'Asking to reopen their day': 'طلبات فتح اليوم', 'Reopen': 'افتح', 'Refuse': 'رفض', 'Reopen day': 'افتح اليوم', 'Day reopened ✓': 'تم فتح اليوم ✓', 'Reopened day': 'فتح يوم', 'Refused to reopen day': 'رفض فتح يوم', 'Left early (min)': 'خروج بدري (دقيقة)', 'Left early days': 'أيام خروج بدري', 'Left early minutes': 'دقائق الخروج البدري',  'Reports & data': 'التقارير والبيانات', 'Company setup': 'إعدادات الشركة', 'Agents app': 'تطبيق المندوبين', 'Open TRU Finance (agents)': 'فتح TRU Finance (المندوبين)', 'Performance, top 5, attendance, customers, leaves': 'الأداء، أفضل 5، الحضور، العملاء، الإجازات', 'Download everything to one Excel file': 'نزّل كل البيانات في ملف Excel واحد', 'Who changed what, and when': 'مين غيّر إيه وإمتى', 'Targets, shifts, late rule, permissions': 'التارجت، الشيفتات، قاعدة التأخير، الأذونات', 'Language, password, sign out': 'اللغة، كلمة المرور، تسجيل الخروج', 'Last 200 changes made by managers and the admin': 'آخر 200 تعديل من المديرين والأدمن', 'People': 'الأشخاص', 'Search name or action': 'ابحث بالاسم أو الإجراء', 'Changed team leader': 'تغيير قائد الفريق', 'All locations': 'كل المواقع', 'With mall outline': 'بحدود المول', 'Search name, city or address': 'ابحث بالاسم أو المدينة أو العنوان', 'Targets': 'التارجت', 'Check-in & lateness': 'الحضور والتأخير', 'Sign-in': 'تسجيل الدخول', 'Starts at': 'يبدأ الساعة', 'Settings saved ✓': 'تم حفظ الإعدادات ✓', 'Rejected · Refused': 'مرفوض · مرفوض نهائيًا', 'Filter this list': 'فلترة القائمة', 'Name, mobile, agent': 'الاسم أو الموبايل أو المندوب', 'New accounts': 'حسابات جديدة', 'New devices': 'أجهزة جديدة', 'Passwords': 'كلمات المرور', 'waiting': 'في الانتظار', 'Password changes': 'تغيير كلمة المرور', 'Leave requests': 'طلبات الإجازة', 'Decided in the last 30 days': 'تم البت فيها آخر 30 يوم',  'All': 'الكل', 'added today': 'اتضافوا النهارده', 'Active people': 'الموظفين النشطين', 'Search name, email or team': 'ابحث بالاسم أو الإيميل أو الفريق',  'Change team leader': 'تغيير قائد الفريق', 'No team leader yet': 'لا يوجد قائد فريق بعد', 'Choose a team leader.': 'اختار قائد الفريق.', 'Already under this team leader.': 'المندوب بالفعل مع قائد الفريق ده.', 'Choose…': 'اختار…', 'Search agent or team leader name': 'ابحث باسم المندوب أو قائد الفريق', 'No one found.': 'لا يوجد نتائج.', 'of target': 'من التارجت', 'My numbers this month': 'أرقامي هذا الشهر', 'Team numbers this month': 'أرقام الفريق هذا الشهر', 'His team this month': 'فريقه هذا الشهر', 'No team leader': 'بدون قائد فريق', 'No team': 'بدون فريق', 'No agents in this team.': 'لا يوجد مندوبين في هذا الفريق.', 'No agents in your team yet.': 'لا يوجد مندوبين في فريقك بعد.', 'Leader:': 'القائد:', 'Performance': 'الأداء', 'Yesterday': 'أمس', 'Last 7 days': 'آخر 7 أيام', 'Last month': 'الشهر الماضي', 'Choose dates': 'اختار التواريخ',
  'Search in this report': 'ابحث في التقرير', '⬇ Download Excel': '⬇ تحميل Excel', 'Download Excel': 'تحميل Excel', 'Late (min)': 'التأخير (دقيقة)', 'Rejected / Refused': 'مرفوض / رفض العميل', 'Achieved %': 'نسبة التحقيق %',
  'Review note': 'ملاحظة المراجعة', 'Shift start': 'بداية الوردية', 'When': 'الموعد', 'Hours': 'الساعات', 'Days': 'الأيام', 'Balance after approval': 'الرصيد بعد الموافقة', 'Time': 'الوقت',
  'Target': 'التارجت', 'Achieved': 'المحقق', '✓ Approve': '✓ موافقة', '✕ Reject': '✕ رفض', '📄 View medical report': '📄 عرض التقرير الطبي', 'Nothing waiting. 🎉': 'لا يوجد شيء في الانتظار. 🎉', 'Customers today': 'عملاء اليوم', 'Daily target': 'التارجت اليومي', 'Day report': 'تقرير اليوم', 'Working now': 'شغال الآن', 'No check-out': 'بدون انصراف', 'Not checked in': 'لم يسجل حضور', 'Hours worked': 'ساعات العمل',
  'Customers this day': 'عملاء اليوم', 'Approved this day': 'الموافق عليه اليوم', 'No customers this day.': 'لا يوجد عملاء في هذا اليوم.', 'Checked out': 'سجل انصراف', 'Check in': 'الحضور', 'Check out': 'الانصراف', 'My report': 'تقريري', 'Download Excel (CSV)': 'تحميل Excel (CSV)', 'Monthly target · achieved (approved)': 'التارجت الشهري · المحقق (الموافق عليه)', 'Customers this month': 'عملاء هذا الشهر',
  'Target · achieved': 'التارجت · المحقق', 'Monthly target (approvals)': 'التارجت الشهري (موافقات)', 'Default monthly target per agent (approved customers)': 'التارجت الشهري الافتراضي لكل مندوب (عملاء موافق عليهم)',
  'Target cannot be negative.': 'التارجت لا يمكن أن يكون بالسالب.', 'target': 'التارجت', 'achieved': 'المحقق', 'achieved pct': 'نسبة التحقيق %', 'My shift': 'ورديتي', 'No decisions yet.': 'لا توجد قرارات بعد.', 'To change your password, ask the admin.': 'لتغيير كلمة المرور، اطلب من الأدمن.', 'Send this to the agent. Only you can change their password (Team → Edit).': 'ابعت ده للمندوب. أنتِ بس اللي تقدري تغيّري كلمة المرور (الفريق ← تعديل).',
  'Your new password works only after the admin approves it.': 'كلمة المرور الجديدة تشتغل بعد موافقة الأدمن فقط.', 'Send to admin for approval': 'إرسال للأدمن للموافقة',
  'Request sent to admin. Keep using your current password until it is approved.': 'تم إرسال الطلب للأدمن. استخدم كلمة المرور الحالية لحد ما يوافق.',
  'Waiting for admin approval.': 'في انتظار موافقة الأدمن.', 'Your old password still works.': 'كلمة المرور القديمة لسه شغالة.',
  'This request was already handled.': 'الطلب ده اتراجع قبل كده.', 'New accounts, new devices, password changes and leave requests': 'حسابات جديدة، أجهزة جديدة، تغيير كلمات مرور وطلبات إجازة',
  'Send this to the agent. If they change it from Profile, you approve it in Approvals.': 'ابعت ده للمندوب. لو غيّرها من حسابه، توافقي عليها من الموافقات.', 'Refusal reason *': 'سبب الرفض *', 'Please write why the customer refused in Notes.': 'اكتب سبب رفض العميل في الملاحظات.',
  'Product': 'المنتج', 'Amount': 'المبلغ', 'Amount (EGP)': 'المبلغ (جنيه)', 'Notes': 'ملاحظات', 'Optional': 'اختياري', 'Save Customer': 'حفظ العميل',
  'Customer saved ✓': 'تم حفظ العميل ✓', "Today's customers": 'عملاء اليوم', 'No customers yet today.': 'لا يوجد عملاء اليوم بعد.', 'This month': 'هذا الشهر',
  'Customer': 'العميل', 'Max': 'الحد',
  // leaves
  'New request': 'طلب جديد', 'Type': 'النوع', 'Annual': 'سنوية', 'Casual': 'طارئة', 'Emergency': 'طارئة', 'Sick': 'مرضية', 'Permission': 'إذن',
  'Annual leave': 'إجازة سنوية', 'Casual leave': 'إجازة طارئة', 'Emergency leave': 'إجازة طارئة', 'Sick leave': 'إجازة مرضية', 'Permission (hours)': 'إذن (ساعات)',
  'From': 'من', 'To': 'إلى', 'From time': 'من الساعة', 'To time': 'إلى الساعة', 'Reason': 'السبب', 'Medical report': 'التقرير الطبي',
  'Medical report (photo or PDF) *': 'التقرير الطبي (صورة أو PDF) *', 'Submit Request': 'إرسال الطلب', 'Request sent ✓': 'تم إرسال الطلب ✓',
  'My requests': 'طلباتي', 'No requests yet.': 'لا توجد طلبات بعد.', 'No requests.': 'لا توجد طلبات.', 'Annual leave left': 'رصيد الإجازات السنوية',
  'Annual balance:': 'الرصيد السنوي:', 'Leaves & Permissions': 'الإجازات والأذونات', 'Leaves & permissions': 'الإجازات والأذونات',
  'Could not read the file.': 'تعذّرت قراءة الملف.', 'Could not read the photo.': 'تعذّرت قراءة الصورة.', 'The file is too large (max 3 MB).': 'الملف كبير جداً (الحد الأقصى 3 ميجا).',
  'pending': 'قيد المراجعة', 'approved': 'مقبول', 'rejected': 'مرفوض', 'Pending': 'قيد المراجعة', 'Approved': 'مقبول', 'Rejected': 'مرفوض',
  'Active': 'نشط', 'Disabled': 'موقوف', 'Blocked': 'محظور', 'Hidden': 'مخفي',
  // history
  'My attendance': 'حضوري', 'No attendance this month.': 'لا يوجد حضور هذا الشهر.', 'Date': 'التاريخ', 'In': 'حضور', 'Out': 'انصراف', 'Late': 'متأخر',
  'On time': 'في الميعاد', 'Not in': 'لم يحضر', 'On leave': 'في إجازة', 'Days worked': 'أيام العمل', 'Late days': 'أيام التأخير', 'Late minutes': 'دقائق التأخير',
  'Days worked · late': 'أيام العمل · التأخير', 'Applications': 'الطلبات', 'No customers this month.': 'لا يوجد عملاء هذا الشهر.',
  // profile
  'Mobile number': 'رقم الموبايل', 'This device': 'هذا الجهاز', 'Change password': 'تغيير كلمة المرور', 'Current password': 'كلمة المرور الحالية',
  'New password': 'كلمة المرور الجديدة', 'Update Password': 'تحديث كلمة المرور', 'Password updated.': 'تم تحديث كلمة المرور.', 'Language': 'اللغة',
  'Password must be at least 8 characters.': 'كلمة المرور لازم تكون 8 حروف على الأقل.', 'Passwords do not match.': 'كلمتا المرور غير متطابقتين.',
  'Please enter your email and password.': 'برجاء كتابة البريد الإلكتروني وكلمة المرور.', 'Unknown device': 'جهاز غير معروف', 'Device': 'جهاز', 'Browser': 'متصفح',
  // manager / admin
  'Team today': 'الفريق اليوم', 'Search name or team': 'ابحث بالاسم أو الفريق', 'No active agents yet.': 'لا يوجد مندوبين نشطين بعد.', 'Status': 'الحالة',
  'Leave approvals': 'موافقات الإجازات', 'Annual, sick (medical) and permission requests from your team': 'طلبات الإجازات السنوية والمرضية والأذونات من فريقك',
  'New accounts, new devices and leave requests': 'حسابات جديدة وأجهزة جديدة وطلبات إجازات', 'Approve': 'موافقة', 'Reject': 'رفض', 'Nothing waiting.': 'لا يوجد شيء في الانتظار.',
  'View medical report': 'عرض التقرير الطبي', 'Reason for rejecting (optional):': 'سبب الرفض (اختياري):', 'Approved ✓': 'تمت الموافقة ✓',
  'Open': 'فتح', 'Edit': 'تعديل', 'Save': 'حفظ', 'Cancel': 'إلغاء', 'Close': 'إغلاق', 'Delete': 'حذف', 'Remove': 'إزالة', 'Block': 'حظر', 'Change': 'تغيير', 'Done': 'تم',
  'Done ✓': 'تم ✓', 'Saved ✓': 'تم الحفظ ✓', 'Deleted': 'تم الحذف', 'Added': 'تمت الإضافة', 'Copy': 'نسخ', 'Copied ✓': 'تم النسخ ✓', 'Show': 'عرض', 'Download': 'تحميل',
  'Search': 'بحث', 'Use': 'استخدم', 'Name': 'الاسم', 'Report': 'التقرير', 'Note to agent': 'ملاحظة للمندوب', '← Back': '→ رجوع', '← Back to team': '→ رجوع للفريق',
  '+ Add agent': '+ إضافة موظف', 'Add agent': 'إضافة موظف', '+ Add day': '+ إضافة يوم', '+ Add location': '+ إضافة موقع', '+ Add shift': '+ إضافة وردية',
  'Edit profile': 'تعديل البيانات', 'Annual leave balance (days)': 'رصيد الإجازات السنوية (أيام)', 'Set new password (optional)': 'كلمة مرور جديدة (اختياري)',
  'Leave empty to keep': 'اتركها فاضية للإبقاء عليها', 'Remove all approved devices (agent must get new approval)': 'إزالة كل الأجهزة المعتمدة (المندوب يحتاج موافقة جديدة)',
  'Delete account': 'حذف الحساب', 'Account deleted': 'تم حذف الحساب', 'Account created ✓': 'تم إنشاء الحساب ✓', 'Temporary password (8+)': 'كلمة مرور مؤقتة (8+)',
  'The account is active right away. Their first phone still needs your approval.': 'الحساب يعمل فوراً. أول موبايل له ما زال يحتاج موافقتك.',
  'Send this to the agent. They can change the password from Profile.': 'ابعت ده للموظف. يقدر يغيّر كلمة المرور من صفحة حسابي.', 'Select the text and copy it': 'حدد النص وانسخه',
  'Attendance': 'الحضور', 'Devices': 'الأجهزة', 'Approved device': 'جهاز معتمد', 'No devices yet.': 'لا توجد أجهزة بعد.', 'Phones': 'الموبايلات',
  'Remove this device? The agent will need approval again to use it.': 'إزالة هذا الجهاز؟ المندوب هيحتاج موافقة تاني لاستخدامه.',
  'Fix attendance': 'تعديل الحضور', 'Add attendance day': 'إضافة يوم حضور', 'Empty = calculate from check-in time': 'فاضي = يُحسب من وقت الحضور',
  'Delete this day': 'حذف هذا اليوم', 'Delete this attendance day? Customers stay saved.': 'حذف يوم الحضور ده؟ العملاء هيفضلوا محفوظين.',
  'Edit customer': 'تعديل العميل', 'Delete customer': 'حذف العميل', 'Delete this customer?': 'حذف هذا العميل؟', 'Delete request': 'حذف الطلب', 'Delete this request?': 'حذف هذا الطلب؟',
  'Annual leave balance is adjusted automatically.': 'رصيد الإجازات السنوية يتعدّل تلقائياً.', 'No customers found.': 'لا يوجد عملاء.',
  'Search, fix or delete any customer record': 'ابحث أو عدّل أو احذف أي عميل', 'Name, mobile, ID, agent, product': 'الاسم، الموبايل، الرقم القومي، المندوب، المنتج',
  'Activity log': 'سجل التغييرات', 'Who changed what': 'مين غيّر إيه', 'Last 200 changes made by managers': 'آخر 200 تغيير من المديرين', 'No changes yet.': 'لا توجد تغييرات بعد.',
  'Added account': 'أضاف حساب', 'Deleted account': 'حذف حساب', 'Blocked device': 'حظر جهاز', 'Removed device': 'أزال جهاز', 'Added attendance': 'أضاف حضور',
  'Fixed attendance': 'عدّل حضور', 'Deleted attendance': 'حذف حضور', 'Edited customer': 'عدّل عميل', 'Deleted customer': 'حذف عميل', 'Approved leave': 'وافق على إجازة',
  'Rejected leave': 'رفض إجازة', 'Reset leave to pending': 'أعاد الإجازة للمراجعة', 'Deleted leave': 'حذف إجازة', 'Deleted location': 'حذف موقع',
  'Apps': 'التطبيقات', 'Agents use the TRU Finance app:': 'المندوبين يستخدمون تطبيق TRU Finance:', 'Malls, booths and branches with GPS': 'المولات والبوثات والفروع بالـ GPS',
  'Targets, shifts, late rule, permission limits': 'الأهداف والورديات وقاعدة التأخير وحدود الأذونات', 'Performance, attendance, customers, leaves · download for Excel': 'الأداء والحضور والعملاء والإجازات · تحميل لإكسل',
  'View or download as Excel (CSV)': 'عرض أو تحميل كملف إكسل (CSV)', 'Performance by agent': 'الأداء لكل مندوب', 'Late arrivals': 'التأخيرات', 'Customers / sales': 'العملاء / المبيعات',
  'Download CSV': 'تحميل CSV', 'No data for these dates.': 'لا توجد بيانات لهذه التواريخ.', 'Showing first 500 rows. Download CSV for all.': 'عرض أول 500 صف. حمّل CSV للكل.',
  'New location': 'موقع جديد', 'Edit location': 'تعديل الموقع', 'Latitude': 'خط العرض', 'Longitude': 'خط الطول', 'Allowed distance (meters)': 'المسافة المسموحة (متر)',
  'Show to agents': 'إظهار للمندوبين', 'No GPS check (any place)': 'بدون فحص GPS (أي مكان)', 'Delete location': 'حذف الموقع',
  'No locations yet. Add the malls, branches and booths where agents check in.': 'لا توجد مواقع بعد. أضف المولات والفروع والبوثات اللي المندوبين بيسجلوا حضور فيها.',
  'Tip: in Google Maps, long-press the place and copy the numbers. Leave both empty for no GPS check.': 'نصيحة: في خرائط جوجل اضغط مطولاً على المكان وانسخ الأرقام. اتركهم فاضيين لإلغاء فحص الـ GPS.',
  'Delete this location? Past attendance keeps its name. To just hide it from agents, untick "Show to agents".': 'حذف هذا الموقع؟ الحضور السابق هيحتفظ باسمه. لإخفائه فقط عن المندوبين، شيل علامة "إظهار للمندوبين".',
  'Rules for the whole company': 'قواعد الشركة كلها', 'Daily customer target per agent': 'التارجت اليومي للعملاء لكل مندوب', 'Monthly customer target per agent': 'التارجت الشهري للعملاء لكل مندوب',
  'Late after (minutes past shift start)': 'يُحسب تأخير بعد (دقائق من بداية الوردية)', 'Reject GPS weaker than (meters)': 'رفض الـ GPS الأضعف من (متر)',
  'Permissions allowed per month': 'عدد الأذونات المسموحة في الشهر', 'Max hours per permission': 'أقصى ساعات للإذن', 'Annual leave days for new agents': 'أيام الإجازة السنوية للمندوبين الجدد',
  'Stay signed in (days)': 'البقاء مسجلاً (أيام)', 'Extra meters allowed at the mall edge (GPS error)': 'أمتار إضافية مسموحة عند حدود المول (خطأ الـ GPS)', 'Shifts': 'الورديات', 'Save Settings': 'حفظ الإعدادات', 'Settings saved.': 'تم حفظ الإعدادات.',
  'Add at least one shift.': 'أضف وردية واحدة على الأقل.', 'Please fill all numbers.': 'برجاء ملء كل الأرقام.', 'e.g. City Stars Mall': 'مثلاً: سيتي ستارز مول', 'e.g. Cairo, Giza, Alex': 'مثلاً: القاهرة، الجيزة، إسكندرية',
  'Leave bal.': 'رصيد الإجازة', 'Area you are working in today': 'المنطقة اللي شغال فيها النهارده', 'e.g. Nasr City': 'مثلاً: مدينة نصر',
  'Please enter the area you are working in today.': 'اكتب المنطقة اللي شغال فيها النهارده.', 'My account': 'حسابي', 'Change password, sign out': 'تغيير كلمة المرور، تسجيل الخروج', 'open it': 'افتحه',
  'Agents must be at their location to check out': 'المندوبين لازم يكونوا في موقعهم لتسجيل الانصراف', 'Medical report': 'التقرير الطبي',
  // report column headers
  'date': 'التاريخ', 'agent': 'المندوب', 'team': 'الفريق', 'shift': 'الوردية', 'shift start': 'بداية الوردية', 'check in': 'الحضور', 'check out': 'الانصراف',
  'late minutes': 'دقائق التأخير', 'late days': 'أيام التأخير', 'days worked': 'أيام العمل', 'applications': 'الطلبات', 'location': 'الموقع', 'sales type': 'نوع البيع',
  'type': 'النوع', 'from': 'من', 'to': 'إلى', 'days': 'الأيام', 'status': 'الحالة', 'reason': 'السبب', 'customer': 'العميل', 'phone': 'الموبايل', 'amount': 'المبلغ',
  'product': 'المنتج', 'national id': 'الرقم القومي', 'notes': 'ملاحظات', 'from time': 'من الساعة', 'to time': 'إلى الساعة', 'reviewed by': 'راجعها', 'note': 'ملاحظة',
  'rejected refused': 'مرفوض / رفض العميل', 'refused': 'رفض العميل',
  'customers': 'العملاء', 'time': 'الوقت', 'leave type': 'نوع الإجازة', 'start date': 'من تاريخ', 'end date': 'إلى تاريخ',
  // errors
  'No internet connection. Please try again.': 'لا يوجد اتصال بالإنترنت. حاول مرة أخرى.', 'Too many uploads today. Please try again tomorrow.': 'رفعت ملفات كتير النهارده. حاول بكره.', 'The upload failed. Please try again.': 'فشل رفع الملف. حاول مرة أخرى.', 'Could not open the file.': 'تعذر فتح الملف.', 'The medical report upload failed. Please attach it again.': 'فشل رفع التقرير الطبي. ارفعه مرة أخرى.', 'The file is too large (max 5 MB).': 'الملف كبير جدًا (الحد الأقصى 5 ميجا).', 'Please attach a photo or a PDF.': 'من فضلك ارفع صورة أو ملف PDF.', 'No medical report on this request.': 'لا يوجد تقرير طبي في هذا الطلب.', 'Something went wrong. Please try again.': 'حدث خطأ. حاول مرة أخرى.',
  'Account not found.': 'الحساب غير موجود.', 'Admin setup code is not valid.': 'كود إعداد المسؤول غير صحيح.', 'Check in first, then add customers.': 'سجّل حضورك الأول وبعدين أضف العملاء.',
  'Check-out must be after check-in.': 'الانصراف لازم يكون بعد الحضور.', 'Choose a valid shift.': 'اختر وردية صحيحة.', 'Current password is incorrect.': 'كلمة المرور الحالية غير صحيحة.',
  'Customer not found.': 'العميل غير موجود.', 'Device not found.': 'الجهاز غير موجود.', 'Device not recognised. Please reload the page.': 'الجهاز غير معروف. أعد تحميل الصفحة.',
  'Email or password is incorrect.': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.', 'End date must be on or after the start date.': 'تاريخ النهاية لازم يكون في أو بعد تاريخ البداية.',
  'Enter both latitude and longitude, or neither.': 'اكتب خط العرض وخط الطول معاً، أو اتركهم فاضيين.', 'Enter the check-in time.': 'اكتب وقت الحضور.',
  'Enter the customer name.': 'اكتب اسم العميل.', 'National ID must be 14 digits.': 'الرقم القومي لازم يكون 14 رقم.', 'New password must be at least 8 characters.': 'كلمة المرور الجديدة لازم تكون 8 حروف على الأقل.',
  'Only admins can change role, team or leave balance.': 'المسؤول فقط يقدر يغيّر الوظيفة أو الفريق أو رصيد الإجازات.', 'Only admins can change roles.': 'المسؤول فقط يقدر يغيّر الوظائف.',
  'Only admins can change settings.': 'المسؤول فقط يقدر يغيّر الإعدادات.', 'Only admins can do this.': 'المسؤول فقط يقدر يعمل ده.', 'Only admins can edit locations.': 'المسؤول فقط يقدر يعدّل المواقع.',
  'Only managers can do this.': 'المديرين فقط يقدروا يعملوا ده.', 'Phone number looks wrong.': 'رقم الموبايل غير صحيح.', 'Please attach the medical report.': 'برجاء إرفاق التقرير الطبي.',
  'Please choose a valid time range.': 'اختر وقت صحيح.', 'Please choose the date.': 'اختر التاريخ.', 'Please choose the request type.': 'اختر نوع الطلب.',
  'Please choose up to 3 months at a time.': 'اختر 3 شهور كحد أقصى في المرة.', 'Please enter the customer name.': 'اكتب اسم العميل.', 'Please enter the full name.': 'اكتب الاسم بالكامل.',
  'Please enter the location name.': 'اكتب اسم الموقع.', 'Please enter your full name.': 'اكتب اسمك بالكامل.', 'Record not found.': 'السجل غير موجود.', 'Request not found.': 'الطلب غير موجود.',
  'Please sign in again.': 'برجاء تسجيل الدخول مرة أخرى.', 'This device is no longer approved.': 'هذا الجهاز لم يعد معتمداً.', 'Your account is not active.': 'حسابك غير نشط.',
  'The file is too large (max about 3 MB).': 'الملف كبير جداً (الحد الأقصى حوالي 3 ميجا).', 'This agent already has attendance on that day. Edit it instead.': 'المندوب ده عنده حضور في اليوم ده بالفعل. عدّله بدلاً من ذلك.',
  'This agent is not in your team.': 'المندوب ده مش في فريقك.', 'This person is not in your team.': 'الشخص ده مش في فريقك.',
  'This device was rejected. Use your approved device or contact your manager.': 'تم رفض هذا الجهاز. استخدم جهازك المعتمد أو تواصل مع مديرك.',
  'This email already has an account.': 'هذا البريد له حساب بالفعل.', 'This email already has an account. Please sign in.': 'هذا البريد له حساب بالفعل. سجّل الدخول.',
  'This is a new device. Your manager must approve it, then sign in again.': 'هذا جهاز جديد. لازم مديرك يوافق عليه، وبعدين سجّل الدخول تاني.',
  'This request was already reviewed.': 'تمت مراجعة هذا الطلب بالفعل.', 'Unknown action.': 'إجراء غير معروف.', 'Unknown report.': 'تقرير غير معروف.', 'Unknown status.': 'حالة غير معروفة.',
  'You already added a customer with this phone today.': 'أضفت عميل بنفس الموبايل النهارده بالفعل.', 'You already checked out today.': 'سجّلت انصراف النهارده بالفعل.',
  'You already have a leave request on these dates.': 'عندك طلب إجازة في التواريخ دي بالفعل.', 'You cannot delete your own account.': 'لا يمكنك حذف حسابك.',
  'You cannot disable your own account.': 'لا يمكنك إيقاف حسابك.', 'You have not checked in today.': 'لم تسجّل حضور النهارده.',
  'Your account is disabled. Contact your manager.': 'حسابك موقوف. تواصل مع مديرك.', 'Your account is waiting for manager approval.': 'حسابك في انتظار موافقة المدير.',
  'Your live location is required to check out.': 'موقعك الحالي مطلوب لتسجيل الانصراف.', 'Your live location is required. Turn on GPS and allow location access.': 'موقعك الحالي مطلوب. شغّل الـ GPS واسمح بالوصول للموقع.'
};
// Patterns for texts that mix words and numbers/names.
const AR_PATTERNS = [
  [/^Late on (.+)$/, 'المتأخرين يوم $1'], [/^Checked out (\d\d?:\d\d.*?)( · left (\d+) min early)?$/, (m, t, x, n) => 'خرج الساعة ' + t + (n ? ' · مشي بدري ' + n + ' دقيقة' : '')],
  [/^arrived late · tap for details$/, 'اتأخروا · دوس للتفاصيل'], [/^(\d+) min$/, '$1 دقيقة'],
  [/^Show (\d+) customers$/, 'اعرض الـ $1 عملاء'],
  [/^(\d+) left to the daily target$/, 'فاضل $1 على التارجت اليومي'], [/^Shift ends (\d\d:\d\d)$/, 'الشيفت بيخلص $1'], [/^Left at (\d\d?:\d\d.*)$/, 'مشي الساعة $1'],
  [/^(\d+) approved$/, '$1 مقبول'], [/^(\d+) pending$/, '$1 قيد المراجعة'], [/^(\d+) rejected$/, '$1 مرفوض'], [/^(\d+) refused$/, '$1 رفض العميل'],
  [/^(\d+) customers · (\d+) approved · daily target (\d+) each · (\d+) of (\d+) reached it$/, '$1 عميل · $2 مقبول · التارجت اليومي $3 لكل واحد · $4 من $5 وصلوا له'],
  [/^(added today|added) · tap for details$/, m => (m.startsWith('added today') ? 'اتضافوا النهارده' : 'اتضافوا') + ' · دوس للتفاصيل'],
  [/^Updated (\d\d?:\d\d) · refreshes every minute$/, 'آخر تحديث $1 · بيتحدث كل دقيقة'], [/^(\d+) min in total$/, 'إجمالي $1 دقيقة'], [/^(\d+) already left$/, '$1 مشيوا'],
  [/^(\d+) (?:people|person) · longest (\d+) min$/, '$1 شخص · أطول تأخير $2 دقيقة'], [/^(\d+) here now · (\d+) came · (\d+) late$/, '$1 موجود دلوقتي · $2 حضر · $3 متأخر'],
  [/^(\d+) came · (\d+) late$/, '$1 حضر · $2 متأخر'], [/^(\d+) came ·$/, '$1 حضر ·'], [/^(\d+) came · (\d+) late · (\d+) left early$/, '$1 حضر · $2 متأخر · $3 خرج بدري'],
  [/^· (\d+) left early$/, '· $1 خرج بدري'], [/^(\d+) late \((\d+) min\)$/, '$1 تأخير ($2 دقيقة)'], [/^(\d+) days? · 0 late$/, '$1 يوم · 0 تأخير'], [/^(\d+) days? · 0 late · (\d+) left early$/, '$1 يوم · 0 تأخير · $2 خرج بدري'],
  [/^(\d+) did not come at all$/, '$1 ما جوش خالص'], [/^(\d+) late$/, '$1 متأخر'],
  [/^(\d+) locations? · (\d+) with GPS$/, '$1 موقع · $2 بـ GPS'], [/^(\d+) locations? · (\d+) with GPS ·$/, '$1 موقع · $2 بـ GPS ·'], [/^(\d+) without GPS$/, '$1 بدون GPS'],
  [/^(\d+) a day · (\d+) a month$/, '$1 في اليوم · $2 في الشهر'], [/^Late after (\d+) min · GPS (\d+) m$/, 'تأخير بعد $1 دقيقة · GPS $2 م'],
  [/^(\d+) days a year · (\d+) permissions a month$/, '$1 يوم في السنة · $2 إذن في الشهر'], [/^Stay signed in (\d+) days$/, 'يفضل مسجل دخول $1 يوم'],
  [/^(\d+) teams? · best$/, '$1 فريق · الأفضل'], [/^(\d+) days? ·$/, '$1 يوم ·'],
  [/^(\d+)% of target · (\d+) approved · (\d+) agents?$/, '$1% من التارجت · $2 مقبول · $3 مندوب'],
  [/^(\d+) (days?|times?|people|person|teams?|rows?|customers?|requests?)(?: · (.+))?$/, (m, n, w, r) => n + ' ' + ({ day: 'يوم', days: 'يوم', time: 'مرة', times: 'مرة', people: 'شخص', person: 'شخص', team: 'فريق', teams: 'فريق', row: 'صف', rows: 'صف', customer: 'عميل', customers: 'عميل', request: 'طلب', requests: 'طلب' })[w] + (r ? ' · ' + r.replace(/Late \(min\)/g, 'تأخير (دقيقة)').replace(/Left early \(min\)/g, 'خروج بدري (دقيقة)').replace(/Customers/g, 'العملاء').replace(/Approved/g, 'مقبول').replace(/Late days/g, 'أيام التأخير').replace(/Days worked/g, 'أيام العمل').replace(/Target/g, 'التارجت') : '')],
  [/^(\d+) in · (\d+) late · (\d+) not in · (\d+) on leave$/, '$1 حاضر · $2 متأخر · $3 لم يحضر · $4 في إجازة'],
  [/^(\d+) waiting$/, '$1 في الانتظار'], [/^· (\d+) approved$/, '· $1 مقبول'], [/^· (\d+) agents?$/, '· $1 مندوب'],
  [/^No team leader · (\d+) agents?$/, 'بدون قائد فريق · $1 مندوب'],
  [/^(\d+) approved · (\d+)% rate · (\d+) customers$/, '$1 مقبول · نسبة $2% · $3 عميل'],
  [/^(\d+) approved · (\d+)% rate · Team$/, '$1 مقبول · نسبة $2% · فريق'],
  [/^(\d+) approved · (\d+)% rate$/, '$1 مقبول · نسبة $2%'],
  [/^(\d+) approved · (\d+)% rate · (.+)$/, '$1 مقبول · نسبة $2% · $3'],
  [/^(\d+) approved · (\d+) rejected · (\d+) pending · (\d+) refused$/, '$1 مقبول · $2 مرفوض · $3 قيد المراجعة · $4 مرفوض نهائيًا'],
  [/^about (\d+) a day$/, 'حوالي $1 في اليوم'],
  [/^(.+) · compared with (.+)$/, '$1 · مقارنة بـ $2'],
  [/^(\d+) \/ (\d+) people worked$/, '$1 / $2 اشتغلوا'], [/^(\d+) late days$/, '$1 يوم تأخير'],
  [/^(\d+) approved$/, '$1 مقبول'], [/^target (\d+) for this period$/, 'التارجت $1 للفترة دي'],
  [/^of (\d+) work days$/, 'من $1 يوم عمل'], [/^(\d+) locations · (\d+) people worked$/, '$1 موقع · $2 اشتغلوا'],
  [/^vs previous period:/, 'مقارنة بالفترة اللي قبلها:'],
  [/^(.+) · (\d+) customers · (\d+) approved$/, '$1 · $2 عميل · $3 مقبول'],
  [/^Your phone is sharing an approximate location \(±(\d+) m\)\. Turn on Precise location for this site, then try again\.$/, 'الموبايل بيبعت موقع تقريبي (±$1 م). شغّل الموقع الدقيق (Precise) للموقع ده وحاول تاني.'],
  [/^Waiting for you: (\d+) accounts · (\d+) devices · (\d+) reopen requests → Review$/, 'في انتظارك: $1 حساب · $2 جهاز · $3 طلب فتح يوم ← مراجعة'],
  [/^Checked out (\d\d?:\d\d)$/, 'انصراف $1'],
  [/^Your shift ends at (.+)\. Checking out now is (\d+) min early and will be recorded as leaving early \(counts as late\)\.\n\nAfter checking out you cannot sign in to work again today without approval\. Check out anyway\?$/, 'شيفتك بينتهي الساعة $1. لو سجلت انصراف دلوقتي هيبقى بدري $2 دقيقة وهيتسجل خروج بدري (بيتحسب تأخير).\n\nبعد الانصراف مش هتقدر تسجل تاني النهارده غير بموافقة. تسجل انصراف برضه؟'],
  [/^Left early (\d+) min$/, 'خرج بدري $1 دقيقة'], [/^Left early (\d+)m$/, 'خرج بدري $1د'], [/^Early (\d+)m$/, 'بدري $1د'],
  [/^Checked out · left early (\d+) min$/, 'تم الانصراف · خروج بدري $1 دقيقة'],
  [/^Request sent at (.+) · waiting for approval$/, 'تم إرسال الطلب الساعة $1 · في انتظار الموافقة'],
  [/^Your shift ends at (.+) \(9 hours\)\. You must be at your location to check out\.$/, 'شيفتك بينتهي الساعة $1 (9 ساعات). لازم تكون في موقعك عشان تسجل انصراف.'],
  [/^You checked out at (.+?)\.(?: That was (\d+) min before the end of your shift, so it is recorded as leaving early\.)? To work again today, your team leader or manager must reopen your day\.$/, (m, t, n) => `سجلت انصراف الساعة ${t}.${n ? ` ده كان قبل نهاية شيفتك بـ ${n} دقيقة، فاتسجل خروج بدري.` : ''} عشان تشتغل تاني النهارده لازم قائد الفريق أو المدير يفتح يومك.`],
  [/^Show all (\d+)$/, 'عرض الكل ($1)'], [/^(\d+)% of customers$/, '$1% من العملاء'], [/^(\d+) on leave$/, '$1 في إجازة'], [/^(\d+) late$/, '$1 متأخر'],
  [/^(\d+) not in yet$/, '$1 لسه ما حضروش'], [/^of (\d+)$/, 'من $1'], [/^(\d+) people$/, '$1 موظف'], [/^(\d+) approved$/, '$1 مقبول'],
  [/^Now under (.+) ✓$/, 'بقى مع $1 ✓'],
  [/^(\d+) left$/, 'متبقي $1'],
  [/^(\d+) on time$/, '$1 في الميعاد'], [/^(\d+) customers$/, '$1 عميل'],
  [/^(\d+) left to reach your target$/, 'متبقي $1 للوصول للتارجت'],
  [/^Sign in to continue to (.+)$/, 'سجّل الدخول للمتابعة إلى $1'],
  [/^Team (.+) today$/, 'فريق $1 اليوم'], [/^Leave requests \((\d+)\)$/, 'طلبات الإجازات ($1)'], [/^New accounts \((\d+)\)$/, 'حسابات جديدة ($1)'],
  [/^New devices \((\d+)\)$/, 'أجهزة جديدة ($1)'], [/^Password changes \((\d+)\)$/, 'تغيير كلمات المرور ($1)'], [/^(\d+)% achieved · (\d+) left$/, '$1% محقق · متبقي $2'], [/^(\d+)% achieved$/, '$1% محقق'], [/^(\d+) approved$/, '$1 موافق عليه'], [/^Default (\d+)$/, 'الافتراضي $1'], [/^(\d+) pending · (\d+) rejected · (\d+) refused$/, '$1 قيد المراجعة · $2 مرفوض · $3 رفض العميل'], [/^(\d+) late minutes$/, '$1 دقيقة تأخير'], [/^(\d+)h (\d+)m$/, '$1س $2د'], [/^Customers \((\d+)\)$/, 'العملاء ($1)'], [/^Late (\d+) min$/, 'متأخر $1 د'], [/^Total (\d+)$/, 'الإجمالي $1'], [/^Customers on (.+)$/, 'العملاء يوم $1'], [/^Customers this month \(to (.+)\)$/, 'عملاء الشهر (حتى $1)'], [/^No data for (.+)\.$/, 'لا توجد بيانات لـ $1.'], [/^(.+) · (\d+) rows$/, '$1 · $2 صف'], [/^Agents \((\d+)\)$/, 'المندوبين ($1)'], [/^Teams \((\d+)\)$/, 'الفرق ($1)'], [/^· (\d+) agents?$/, '· $1 مندوب'], [/^(\d+) agents?$/, '$1 مندوب'], [/^You \+ (\d+) agents?$/, 'انت + $1 مندوب'], [/^(\d+) days? · (\d+) late$/, '$1 يوم · $2 تأخير'], [/^Customers · (.+)$/, 'العملاء · $1'], [/^Downloading month (\d+) of (\d+)…$/, 'جاري تنزيل شهر $1 من $2…'], [/^Done ✓ (\d+) employees · (\d+) attendance days · (\d+) customers · (\d+) leaves$/, 'تم ✓ $1 موظف · $2 يوم حضور · $3 عميل · $4 إجازة'], [/^On · set up (.+?) · last backup (.+)$/, 'شغالة · من $1 · آخر نسخة $2'], [/^On · set up (.+?) · waiting for the first backup$/, 'شغالة · من $1 · في انتظار أول نسخة'], [/^Decided in the last 30 days \((\d+)\)$/, 'تم البت فيها آخر 30 يوم ($1)'], [/^by (.+?) · (.+)$/, (m, n, r) => `بواسطة ${n} · ${r}`], [/^Today's customers \((\d+)\)$/, 'عملاء اليوم ($1)'], [/^Locations \((\d+)\)$/, 'المواقع ($1)'], [/^Team \((\d+)\)$/, 'الفريق ($1)'],
  [/^(\d+) agents not checked in\.$/, '$1 مندوب لم يسجلوا حضور.'], [/^(\d+) rows$/, '$1 صف'], [/^Late (\d+) ?(m|min)$/, 'متأخر $1 د'], [/^(\d+)m$/, '$1 د'],
  [/^Use (.+)$/, 'استخدم $1'], [/^Open (TRU.*)$/, 'افتح $1'],
  [/^Your account \((.+)\) uses the (.+) app\.$/, (m, r, a) => `حسابك (${tr(r)}) يستخدم تطبيق ${a}.`],
  [/^A permission can be at most (.+) hours\.$/, 'الإذن بحد أقصى $1 ساعات.'], [/^GPS signal is weak \(±(.+) m\)\. Move to an open area and try again\.$/, 'إشارة الـ GPS ضعيفة (±$1 م). انتقل لمكان مفتوح وحاول مرة أخرى.'],
  [/^Please use your @(.+) company email\.$/, 'استخدم بريد الشركة @$1.'], [/^Use an @(.+) company email\.$/, 'استخدم بريد الشركة @$1.'],
  [/^This location is not for (.+) sales\.$/, (m, t) => `هذا الموقع ليس لبيع ${tr(t)}.`], [/^You already used (\d+) permissions this month\.$/, 'استخدمت $1 أذونات هذا الشهر بالفعل.'],
  [/^You are (\d+) m outside (.+)\. You must be inside the mall to check in\.$/, 'أنت خارج $2 بمسافة $1 م. لازم تكون جوه المول عشان تسجّل حضور.'], [/^You are (\d+) m outside (.+)\. Check out from inside the mall\.$/, 'أنت خارج $2 بمسافة $1 م. سجّل الانصراف من جوه المول.'],
  [/^You are (\d+) m away from (.+)\. Check out from your location\.$/, 'أنت على بعد $1 م من $2. سجّل الانصراف من موقعك.'],
  [/^You are (\d+) m away from (.+)\. You must be within (\d+) m to check in\.$/, 'أنت على بعد $1 م من $2. لازم تكون في حدود $3 م لتسجيل الحضور.'],
  [/^You only have (\d+) annual leave days left\.$/, 'رصيدك $1 أيام إجازة سنوية فقط.']
];
// Phrases replaced inside longer mixed texts (longest first).
const AR_PHRASES = [
  ['⏳ Waiting for you:', '⏳ في انتظارك:'], ['leave requests → Review', 'طلبات إجازة ← مراجعة'], ['accounts ·', 'حسابات ·'], ['devices ·', 'أجهزة ·'], ['passwords ·', 'كلمات مرور ·'], ['Password change sent', 'تم إرسال طلب تغيير كلمة المرور'], ['Your password change from', 'طلب تغيير كلمة المرور بتاريخ'], ['was approved.', 'اتوافق عليه.'], ['was rejected.', 'اترفض.'],
  ['agents not checked in.', 'مندوب لم يسجلوا حضور.'], ['approved device(s)', 'جهاز معتمد'], ['already has', 'لديه بالفعل'], ['Leave balance', 'رصيد الإجازة'],
  ['Permissions this month:', 'أذونات هذا الشهر:'], ['Annual balance:', 'الرصيد السنوي:'], ['Checked in at', 'سجّل حضور الساعة'], ['Accuracy', 'الدقة'],
  ['Hi,', 'أهلاً،'], ['Welcome,', 'أهلاً بك،'], ['no mobile', 'بدون موبايل'], ['Team', 'فريق'], ['per month', 'في الشهر'], ['hours', 'ساعات'], ['days', 'أيام'],
  ['day', 'يوم'], ['min', 'د'], ['customers', 'عملاء'], ['medical report', 'تقرير طبي'], ['request', 'طلب'], ['late', 'تأخير'], ['now', 'الآن'],
  ['No GPS check (any place)', 'بدون فحص GPS (أي مكان)'], ['Location set:', 'تم تحديد الموقع:'], ['✓ Inside', '✓ داخل'], ['m outside', 'م خارج'], ['Mall outline ✓ (must be inside)', 'حدود المول ✓ (لازم يكون جوه)'], ['Max', 'الحد'], ['Weekends', 'الويك إند'], ['Daily', 'يومياً'], ['midnight', 'منتصف الليل'], ['AM', 'ص'], ['PM', 'م'], ['balance', 'الرصيد'], ['total', 'الإجمالي'], ['EGP', 'جنيه'], ['Added', 'أُضيف'], ['Device', 'جهاز'], ['Morning', 'صباحي'], ['Evening', 'مسائي'], ['Night', 'ليلي'], ['Annual', 'سنوية'], ['Casual', 'عارضة'], ['Sick', 'مرضية'], ['Permission', 'إذن'], 
  ['Agent', 'مندوب'], ['Team Leader', 'قائد فريق'], ['Sales Manager', 'مدير مبيعات'], ['Admin', 'مسؤول'], ['Active', 'نشط'], ['Disabled', 'موقوف'],
  ['In', 'حضور'], ['Out', 'انصراف'], ['ID', 'الرقم'], ['left early', 'خرج بدري'], ['asked', 'طلب الساعة']
].sort((a, b) => b[0].length - a[0].length).map(([e, a]) => [new RegExp('(^|[^A-Za-z])' + e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z])', 'g'), a]);

function tr(text) {
  if (!AR || text == null) return text;
  const s = String(text), t = s.trim(); if (!t || !/[A-Za-z]/.test(t)) return s;
  const pre = s.slice(0, s.indexOf(t)), post = s.slice(s.indexOf(t) + t.length);
  const key = t.replace(/^SESSION_EXPIRED:\s*/, '');
  if (AR_DICT[key] != null) return pre + AR_DICT[key] + post;
  for (const [re, rep] of AR_PATTERNS) if (re.test(key)) return pre + key.replace(re, rep) + post;
  let out = key.replace(/(^|· )(Booth|Merchant|Direct Sales)(?= ·|$)/g, (m, p, w) => p + ({ Booth: 'بوث', Merchant: 'تاجر', 'Direct Sales': 'بيع مباشر' })[w]);
  for (const [re, a] of AR_PHRASES) out = out.replace(re, (m, p) => p + a);
  return pre + out + post;
}
if (AR) {
  document.documentElement.lang = 'ar'; document.documentElement.dir = 'rtl';
  const done = new WeakMap();
  const fixText = n => { if (done.get(n) === n.nodeValue) return; const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; done.set(n, n.nodeValue); };
  const fixEl = el => { if (el.placeholder && /[A-Za-z]/.test(el.placeholder)) el.placeholder = tr(el.placeholder); if (el.title && /[A-Za-z]/.test(el.title)) el.title = tr(el.title); };
  const walk = root => {
    if (root.nodeType === 3) return fixText(root);
    if (root.nodeType !== 1 || root.closest('input,textarea,[data-notr]')) return;
    fixEl(root); root.querySelectorAll('[placeholder],[title]').forEach(fixEl);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement && n.parentElement.closest('script,style,textarea,[data-notr]') ? 2 : 1 });
    let n; while ((n = w.nextNode())) fixText(n);
  };
  new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') fixText(m.target); else m.addedNodes.forEach(walk); }))
    .observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  document.addEventListener('DOMContentLoaded', () => walk(document.body));
  const oc = window.confirm.bind(window), op = window.prompt.bind(window), oa = window.alert.bind(window);
  window.confirm = m => oc(tr(m)); window.prompt = (m, d) => op(tr(m), d); window.alert = m => oa(tr(m));
}

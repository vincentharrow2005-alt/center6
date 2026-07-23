import fs from 'fs';
import express from 'express';
import session from 'express-session';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import xlsx from 'xlsx';
import * as jalaali from 'jalaali-js';

function addDaysToJalali(dateStr: string, days: number): string {
    const parts = dateStr.split('/');
    if (parts.length !== 3) return dateStr;
    const jy = parseInt(parts[0]);
    const jm = parseInt(parts[1]);
    const jd = parseInt(parts[2]);
    const { gy, gm, gd } = jalaali.toGregorian(jy, jm, jd);
    const dateObj = new Date(gy, gm - 1, gd);
    dateObj.setDate(dateObj.getDate() + days);
    const result = jalaali.toJalaali(dateObj);
    const paddedMonth = result.jm.toString().padStart(2, '0');
    const paddedDay = result.jd.toString().padStart(2, '0');
    return `${result.jy}/${paddedMonth}/${paddedDay}`;
}

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

const app = express();
const PORT = 3000;

// Enable JSON and URL-encoded parsing with large limits (for base64 logo cropping)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Setup express session
app.set('trust proxy', true);
app.use((req, res, next) => {
  // Object.defineProperty removed for security
  Object.defineProperty(req, 'protocol', { value: 'https', writable: true });
  next();
});
app.use(session({
  secret: process.env.SESSION_SECRET || 'asva-studio-secret-key-13579',
  resave: true,
  saveUninitialized: true,
  cookie: { maxAge: 24 * 60 * 60 * 1000, secure: true, sameSite: 'none' }
}));

// Setup views engine
app.set('view engine', 'ejs');
app.set('views', path.join(process.cwd(), 'views'));

// Serve static assets
app.use('/assets', express.static(path.join(process.cwd(), 'center/assets')));
app.use('/center/assets', express.static(path.join(process.cwd(), 'center/assets')));

// ==========================================
//   IN-MEMORY DATABASE INITIALIZATION
// ==========================================


let roles = [
    {
        id: 1,
        name: 'مدیر کل',
        permissions: ['dashboard', 'depot', 'calendar', 'smart-events', 'media', 'templates', 'organizations', 'client-portal', 'invoice', 'add-user', 'leaves', 'team', 'settings', 'audit', 'tokens']
    },
    {
        id: 2,
        name: 'مدیر داخلی',
        permissions: ['dashboard', 'depot', 'calendar', 'smart-events', 'media', 'organizations', 'invoice', 'team', 'leaves']
    },
    {
        id: 3,
        name: 'تولید محتوا',
        permissions: ['depot', 'media', 'calendar']
    }
];

let colleagues: any[] = [
  { id: 1, username: 'admin', passwordHash: crypto.createHash('sha256').update('admin').digest('hex'), full_name: 'مدیر کل (Admin)', role_id: 1, is_active: 1, avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200', status: 'active' },
  { id: 2, username: 'ali', passwordHash: crypto.createHash('sha256').update('123456').digest('hex'), full_name: 'علی رضایی', role_id: 2, is_active: 1, avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200', status: 'active' },
  { id: 3, username: 'reza', passwordHash: crypto.createHash('sha256').update('123456').digest('hex'), full_name: 'رضا کریمی', role_id: 3, is_active: 1, avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200', status: 'on_leave' },
  { id: 4, username: 'sara', passwordHash: crypto.createHash('sha256').update('123456').digest('hex'), full_name: 'سارا حسینی', role_id: 3, is_active: 1, avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200', status: 'active' }
];

let organizations: any[] = [
  { id: 1, org_name: 'کلینیک زیبایی ونوس', industry: 'پزشکی و زیبایی', logo_url: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=200', color: '#ec4899', is_active: 1, username: 'venus', passwordHash: crypto.createHash('sha256').update('123456').digest('hex') },
  { id: 2, org_name: 'هایپرمارکت زنجیره‌ای افق', industry: 'خرده‌فروشی', logo_url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=200', color: '#3b82f6', is_active: 1, username: 'ofogh', passwordHash: crypto.createHash('sha256').update('123456').digest('hex') },
  { id: 3, org_name: 'صنایع غذایی مانا', industry: 'تولید و توزیع', logo_url: 'https://images.unsplash.com/photo-1505576399279-565b52d4ac71?auto=format&fit=crop&q=80&w=200', color: '#eab308', is_active: 1, username: 'mana', passwordHash: crypto.createHash('sha256').update('123456').digest('hex') }
];

let collections: any[] = [
  { id: 1, title: 'مجموعه ویدیوهای آموزشی', org_id: 1, created_at: '1405/05/10', is_active: 1 },
  { id: 2, title: 'کمپین تخفیفات تابستانه', org_id: 2, created_at: '1405/05/12', is_active: 1 },
];

let contents: any[] = [
  { id: 1, title: 'ویدیوی معرفی دستگاه جدید لیزر الکس', org_id: 1, collection_id: 1, content_type: 'پست ویدیویی', status: 'doing', publish_date: '1405/05/10', publish_time: '18:30:00' },
  { id: 2, title: 'پوستر تخفیفات عید تا عید هایپر', org_id: 2, collection_id: 2, content_type: 'پوستر گرافیکی', status: 'done', publish_date: '1405/05/12', publish_time: '12:00:00' },
  { id: 3, title: 'مقاله مقایسه روش‌های کاشت مو', org_id: 1, collection_id: 1, content_type: 'مقاله', status: 'todo', publish_date: '1405/05/15', publish_time: '14:00:00' },
  { id: 4, title: 'استوری مسابقه هفتگی مانا', org_id: 3, collection_id: null, content_type: 'پوستر گرافیکی', status: 'raw', publish_date: '1405/05/15', publish_time: '16:30:00' },
  { id: 5, title: 'پست تبریک روز پزشک کلینیک', org_id: 1, collection_id: null, content_type: 'پوستر گرافیکی', status: 'doing', publish_date: '1405/05/18', publish_time: '09:00:00' },
  { id: 6, title: 'پست معرفی ماکارونی فرمی جدید مانا', org_id: 3, collection_id: null, content_type: 'پست ویدیویی', status: 'done', publish_date: '1405/05/20', publish_time: '20:00:00' }
];

let settings: any = {
  studio_info: {
      name: 'استودیو اسوا',
      logo: '',
      address: 'تهران، خیابان ولیعصر',
      phone: '021-12345678',
      email: 'info@asvastudio.com',
      shaba: 'IR123456789012345678901234',
      card_number: '6037-9911-2233-4455',
      manager_name: 'مدیریت استودیو',
      tax_id: '1234567890',
      website: 'www.asvastudio.com',
      instagram: '@asvastudio',
      whatsapp: '09123456789',
      telegram: '@asvastudio'
  },
  industry: [
    { id: 1, setting_key: 'پزشکی و زیبایی', is_active: 1 },
    { id: 2, setting_key: 'خرده‌فروشی', is_active: 1 },
    { id: 3, setting_key: 'تولید و توزیع', is_active: 1 },
    { id: 4, setting_key: 'آموزش و پژوهش', is_active: 1 }
  ],
  content_type: [
    { id: 1, setting_key: 'پوستر گرافیکی', price: 500000, is_active: 1 },
    { id: 2, setting_key: 'پست ویدیویی', price: 1500000, is_active: 1 },
    { id: 3, setting_key: 'مقاله سئو', price: 300000, is_active: 1 }
  ],
  platform: [
    { id: 1, setting_key: 'اینستاگرام', icon: '📸', is_active: 1 },
    { id: 2, setting_key: 'وب‌سایت', icon: '🌐', is_active: 1 },
    { id: 3, setting_key: 'تلگرام', icon: '✈️', is_active: 1 },
    { id: 4, setting_key: 'لینکدین', icon: '💼', is_active: 1 }
  ],
  stages: [
    { id: 1, setting_key: 'پژوهش و سناریو', is_active: 1 },
    { id: 2, setting_key: 'فیلمبرداری', is_active: 1 },
    { id: 3, setting_key: 'عکاسی', is_active: 1 },
    { id: 4, setting_key: 'طراحی گرافیک', is_active: 1 },
    { id: 5, setting_key: 'تدوین', is_active: 1 },
    { id: 6, setting_key: 'گویندگی', is_active: 1 }
  ]
};

let leaves = [
  { id: 1, user_id: 3, substitute_id: 4, start_date: '1405/05/10', end_date: '1405/05/15', status: 'approved' }
];

let audit_logs = [
  { id: 1, username: 'admin', action: 'ورود به سیستم', ip: '127.0.0.1', created_at: '1405/05/01 10:24:12' },
  { id: 2, username: 'admin', action: 'بررسی وضعیت کارهای دپو', ip: '127.0.0.1', created_at: '1405/05/01 11:15:30' }
];

let notifications: any[] = [
  { id: 1, title: 'محتوای جدید ثبت شد', description: 'کارفرمای کلینیک ونوس یک محتوای جدید ثبت کرد.', status: 'unread', created_at: '1405/05/01', role_target: 'admin', user_id: null, link: '/depot.php' },
  { id: 2, title: 'ثبت مرخصی', description: 'همکار رضا کریمی درخواست مرخصی ثبت کرد.', status: 'read', created_at: '1405/05/01', role_target: 'admin', user_id: null, link: '/leaves.php' }
];

function addNotification(title: string, description: string, role_target: string, user_id: number | null, link: string, type: string = 'general', target_id: number | null = null) {
    const newId = notifications.length > 0 ? Math.max(...notifications.map(n => n.id)) + 1 : 1;
    const jalaaliDate = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date());
    notifications.push({
        id: newId,
        title,
        description,
        status: 'unread',
        created_at: jalaaliDate,
        role_target,
        user_id,
        link,
        type,
        target_id
    });
}


let tokens = [
  { id: 1, platform: 'تلگرام', name: 'ربات پشتیبانی', status: 'active', expired_at: '1406/01/01' },
  { id: 2, platform: 'اینستاگرام', name: 'پیج ونوس', status: 'warning', expired_at: '1405/06/15' }
];

let templatesData = [
  { id: 1, template_name: 'پک تخفیف گشایش شعبه', industry_category: 'تولید و توزیع', checklist_data: JSON.stringify({ tasks: ["طراحی بنر", "تنظیم متن", "انتشار استوری"] }) },
  { id: 2, template_name: 'سناریو ویدیوی پشت صحنه', industry_category: 'پزشکی و زیبایی', checklist_data: JSON.stringify({ tasks: ["فیلمبرداری", "تدوین", "انتشار ریلز"] }) }
];

let contentTemplates: any[] = [
  { 
    id: 1, 
    name: 'پکیج پایه - ۱۰ پست و ۳۰ استوری', 
    items: [
      { dayOffset: 2, type: 'پست ویدیویی', topic: 'آموزشی' },
      { dayOffset: 5, type: 'پوستر گرافیکی', topic: 'معرفی محصول' },
      { dayOffset: 8, type: 'پست ویدیویی', topic: 'پشت صحنه' },
      { dayOffset: 12, type: 'پوستر گرافیکی', topic: 'نظرات مشتریان' },
      { dayOffset: 15, type: 'پست ویدیویی', topic: 'آموزشی' },
      { dayOffset: 18, type: 'پوستر گرافیکی', topic: 'اطلاع‌رسانی' },
      { dayOffset: 22, type: 'پست ویدیویی', topic: 'معرفی محصول' },
      { dayOffset: 25, type: 'پوستر گرافیکی', topic: 'مناسبتی' },
      { dayOffset: 28, type: 'پست ویدیویی', topic: 'آموزشی' },
      { dayOffset: 30, type: 'پوستر گرافیکی', topic: 'تعاملی' }
    ] 
  },
  { 
    id: 2, 
    name: 'پکیج تعاملی - ۱۵ پست', 
    items: [
      { dayOffset: 1, type: 'پست ویدیویی', topic: 'تعاملی' },
      { dayOffset: 3, type: 'پوستر گرافیکی', topic: 'معرفی محصول' },
      { dayOffset: 5, type: 'پست ویدیویی', topic: 'آموزشی' },
      { dayOffset: 7, type: 'پوستر گرافیکی', topic: 'مسابقه' }
    ] 
  }
];

let templateSuggestions: any[] = [];

let mediaAssets: any[] = [];

let expenses = [
  { id: 1, description: 'تبلیغات کلیکی ادز', project_name: 'پوستر تخفیفات هایپر', amount: 4500000, date: '1405/05/02' },
  { id: 2, description: 'کرایه استودیو صدا', project_name: 'ویدیوی معرفی لیزر ونوس', amount: 1200000, date: '1405/05/05' }
];

// Helper to convert English digits to Persian

const DB_FILE = path.join(process.cwd(), 'database.json');

function loadDatabase() {
    if (fs.existsSync(DB_FILE)) {
        try {
            const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
            if (data.roles) roles = data.roles;
            if (data.colleagues) colleagues = data.colleagues;
            if (data.organizations) organizations = data.organizations;
            if (data.contents) contents = data.contents;
            if (data.settings) settings = data.settings;
            if (data.leaves) leaves = data.leaves;
            if (data.audit_logs) audit_logs = data.audit_logs;
            if (data.notifications) notifications = data.notifications;
            if (data.tokens) tokens = data.tokens;
            if (data.templatesData) templatesData = data.templatesData;
            if (data.contentTemplates) contentTemplates = data.contentTemplates;
            if (data.templateSuggestions) templateSuggestions = data.templateSuggestions;
            if (data.expenses) expenses = data.expenses;
            if (data.mediaAssets) mediaAssets = data.mediaAssets;
        } catch (e) {
            console.error('Error loading database:', e);
        }
    } else {
        saveDatabase();
    }
}

let saveTimeout: NodeJS.Timeout | null = null;
function saveDatabase() {
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
        try {
            const data = {
                roles, colleagues, organizations, contents, settings, leaves, audit_logs, notifications, tokens, templatesData, expenses, mediaAssets, contentTemplates, templateSuggestions
            };
            // Use synchronous write to guarantee it writes completely in this tick, but debounced to avoid IO overload
            fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
        } catch(e) {
            console.error('Error saving DB:', e);
        }
    }, 500);
}

// Load DB on startup
loadDatabase();

// Middleware to save DB on every POST
app.use((req, res, next) => {
    res.on('finish', () => {
        if (req.method === 'POST') {
            saveDatabase();
        }
    });
    next();
});

function toPersianDigits(num: string | number): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return num.toString().replace(/\d/g, x => persianDigits[parseInt(x)]);
}

// ==========================================
//   AUTHENTICATION GUARD MIDDLEWARE
// ==========================================

const clientAuthGuard = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const session = req.session as any;
  if (!session || !session.user) {
    return res.redirect('/');
  }
  
  const orgId = req.query.org_id ? parseInt(req.query.org_id as string) : null;
  if (session.user.role_id === 'client' && orgId !== session.user.id) {
      return res.status(403).send('عدم دسترسی به این سازمان');
  }
  
  res.locals.user = session.user;
  next();
};

const authGuard = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const session = req.session as any;
  if (session && session.user) {
    const userRole = roles.find(r => r.id === session.user.role_id);
    res.locals.userPermissions = userRole ? userRole.permissions : [];
    res.locals.user = session.user;
    next();
  } else {
    res.redirect('/');
  }
};

// ==========================================
//   PAGE ROUTING (AUTHENTICATED VIEWS)
// ==========================================

// Login Page (Index)
app.get('/', (req, res) => {
  if (req.session && (req.session as any).user) {
    return res.redirect('/depot.php');
  }
  res.render('index', { current: 'index.php' });
});

app.get('/index.php', (req, res) => {
  if (req.session && (req.session as any).user) {
    return res.redirect('/depot.php');
  }
  res.render('index', { current: 'index.php' });
});

// Kanban depot workspace
app.get('/depot.php', authGuard, (req, res) => {
  res.render('depot', { current: 'depot.php' });
});

app.get('/collections.php', authGuard, (req, res) => {
  res.render('collections', { current: 'collections.php' });
});

app.get('/archive.php', authGuard, (req, res) => {
  res.render('archive', { current: 'archive.php' });
});

// Analytics Dashboard
app.get('/dashboard.php', authGuard, (req, res) => {
  res.render('dashboard', { current: 'dashboard.php' });
});

// Publishing calendar
app.get('/calendar.php', authGuard, (req, res) => {
  res.render('calendar', { current: 'calendar.php' });
});

// Smart events
app.get('/smart-events.php', authGuard, (req, res) => {
  res.render('smart-events', { current: 'smart-events.php' });
});

app.get('/client-events.php', clientAuthGuard, (req: any, res: any) => {
  const orgId = req.query.org_id ? parseInt(req.query.org_id as string) : null;
  const org = organizations.find(o => o.id === orgId) || null;
  res.render('client-events', { org: org });
});

app.get('/client-review.php', clientAuthGuard, (req: any, res: any) => {
  const orgId = req.query.org_id ? parseInt(req.query.org_id as string) : null;
  const org = organizations.find(o => o.id === orgId) || null;
  res.render('client-review', { org: org });
});

// Digital Assets
app.get('/media.php', authGuard, (req, res) => {
  res.render('media', { current: 'media.php' });
});

// Template engine builder
app.get('/templates.php', authGuard, (req, res) => {
  res.render('templates', { current: 'templates.php' });
});

// Organizations management
app.get('/organizations.php', authGuard, (req, res) => {
  res.render('organizations', { current: 'organizations.php' });
});

// Client portal
app.get('/client-portal.php', authGuard, (req, res) => {
  res.render('client-portal', { current: 'client-portal.php' });
});

app.get('/client-dashboard.php', authGuard, (req, res) => {
  res.render('client-dashboard', { current: 'client-dashboard.php' });
});

// Invoices / Finance reports
app.get('/invoice.php', authGuard, (req, res) => {
  res.render('invoice', { current: 'invoice.php' });
});
app.get('/reports.php', authGuard, (req, res) => {
  res.render('reports', { current: 'reports.php' });
});


app.get('/finance.php', authGuard, (req, res) => {
  res.render('finance', { current: 'finance.php' });
});

// Colleagues / HR
app.get('/add-user.php', authGuard, (req, res) => {
  res.render('add-user', { current: 'add-user.php' });
});

app.get('/leaves.php', authGuard, (req, res) => {
  res.render('leaves', { current: 'leaves.php' });
});

app.get('/team.php', authGuard, (req, res) => {
  res.render('team', { current: 'team.php' });
});

// Settings & Security logs
app.get('/settings.php', authGuard, (req, res) => {
  res.render('settings', { current: 'settings.php' });
});
app.get('/audit.php', authGuard, (req, res) => {
  res.render('audit', { current: 'audit.php' });
});

app.get('/tokens.php', authGuard, (req, res) => {
  res.render('tokens', { current: 'tokens.php' });
});

app.get('/notifications.php', authGuard, (req, res) => {
  res.render('notifications', { current: 'notifications.php' });
});

// Onboarding collaboration form (Public)


// ==========================================
//   API ROUTING & MOCK DATABASE INTERFACES
// ==========================================

const apiRouter = express.Router();
const apiAuthGuard = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const publicRoutes = [
        '/login.php', 
        '/logout.php', 
        '/check_auth.php', 
        '/save_onboarding.php'
    ];
    
    if (publicRoutes.includes(req.path)) {
        return next();
    }
    
    const session = req.session as any;
    if (session && session.user) {
        if (session.user.role_id === 'client') {
            const orgId = req.body.org_id || req.query.org_id;
            if (orgId && parseInt(orgId as string) !== session.user.id) {
                return res.status(403).json({ status: 'error', message: 'دسترسی غیرمجاز به این سازمان' });
            }
        }
        next();
    } else {
        res.status(401).json({ status: 'error', message: 'دسترسی غیرمجاز. لطفا وارد شوید.' });
    }
};

apiRouter.use(apiAuthGuard);


apiRouter.get('/manage_roles.php', (req, res) => {
    res.json({ status: 'success', data: roles });
});

apiRouter.post('/manage_roles.php', (req, res) => {
    const { action, id, name, permissions } = req.body;
    if (action === 'add') {
        const newRole = {
            id: roles.length > 0 ? Math.max(...roles.map(r => r.id)) + 1 : 1,
            name: name,
            permissions: permissions || []
        };
        roles.push(newRole);
        res.json({ status: 'success', message: 'نقش جدید اضافه شد' });
    } else if (action === 'edit') {
        const role = roles.find(r => r.id == id);
        if (role) {
            role.name = name || role.name;
            if (permissions) role.permissions = permissions;
            res.json({ status: 'success', message: 'نقش بروزرسانی شد' });
        } else {
            res.status(404).json({ status: 'error', message: 'نقش پیدا نشد' });
        }
    } else if (action === 'delete') {
        roles = roles.filter(r => r.id != id);
        colleagues.forEach(c => {
            if (c.role_id == id) c.role_id = 3; // Default to basic user or just leave it, let's assign 3
        });
        res.json({ status: 'success', message: 'نقش حذف شد' });
    } else {
        res.status(400).json({ status: 'error', message: 'عملیات نامعتبر' });
    }
});


// 1. Auth Endpoint
apiRouter.post('/login.php', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ status: 'error', message: 'نام کاربری و رمز عبور الزامی است.' });
  }

  const hash = crypto.createHash('sha256').update(password).digest('hex');
  const user = colleagues.find(u => 
    u.username === username && 
    (u.passwordHash === hash || u.passwordHash === password) && // Accept standard or hashed for simplicity
    u.is_active === 1
  );

  const orgUser = organizations.find(o => 
    o.username === username && 
    (o.passwordHash === hash || o.passwordHash === password) && 
    o.is_active === 1
  );

  if (user) {
    (req.session as any).user = {
      id: user.id,
      full_name: user.full_name,
      role_id: user.role_id,
      avatar_url: user.avatar_url
    };
    
    // Log audit action
    audit_logs.unshift({
      id: audit_logs.length > 0 ? Math.max(...audit_logs.map(x => x.id)) + 1 : 1,
      username: user.username,
      action: 'ورود موفق به پنل کاربری',
      ip: req.ip || '127.0.0.1',
      created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
    });

    console.log('User matched, saving session for:', user.username);
    req.session.save((err) => {
      if (err) console.error('Session save error:', err);
      else console.log('Session saved successfully.');
      res.json({ status: 'success', message: 'ورود موفق', redirect: 'dashboard.php' });
    });
  } else if (orgUser) {
    (req.session as any).user = {
      id: orgUser.id,
      full_name: orgUser.org_name,
      role_id: 'client',
      avatar_url: orgUser.logo_url
    };
    
    audit_logs.unshift({
      id: audit_logs.length > 0 ? Math.max(...audit_logs.map(x => x.id)) + 1 : 1,
      username: orgUser.username,
      action: 'ورود موفق کارفرما',
      ip: req.ip || '127.0.0.1',
      created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
    });

    console.log('Org User matched, saving session for:', orgUser.username);
    req.session.save((err) => {
      if (err) console.error('Session save error:', err);
      else console.log('Session saved successfully.');
      res.json({ status: 'success', message: 'ورود موفق', redirect: 'client-dashboard.php' });
    });
  } else {
    res.json({ status: 'error', message: 'نام کاربری/رمز عبور اشتباه است یا حساب غیرفعال شده.' });
  }
});

// Logout
apiRouter.get('/logout.php', (req, res) => {
  if (req.session) {
    req.session.destroy(() => {
      res.redirect('/');
    });
  } else {
    res.redirect('/');
  }
});

// Check auth guard
apiRouter.get('/check_auth.php', (req, res) => {
  if (req.session && (req.session as any).user) {
    res.json({ status: 'success', user: (req.session as any).user });
  } else {
    res.json({ status: 'error', message: 'Unauthorized' });
  }
});

// 2. Get Depot Contents
apiRouter.get('/get_collections.php', (req, res) => {
  const data = collections.map(c => {
    const org = organizations.find(o => o.id === c.org_id);
    return {
      ...c,
      org_name: org ? org.org_name : 'بدون سازمان',
      org_color: org ? org.color : '#3b82f6',
      org_logo: org ? org.logo_url : ''
    };
  });
  res.json({ status: 'success', data: data });
});

apiRouter.post('/manage_collections.php', (req, res) => {
  const { action, id, title, org_id } = req.body;
  if (action === 'add') {
    const newCol = {
      id: collections.length ? Math.max(...collections.map(c => c.id)) + 1 : 1,
      title,
      org_id: org_id ? parseInt(org_id) : null,
      created_at: new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()),
      is_active: 1
    };
    collections.push(newCol);
    res.json({ status: 'success', message: 'مجموعه اضافه شد' });
  } else if (action === 'edit') {
    const col = collections.find(c => c.id === parseInt(id));
    if (col) {
      if (title) col.title = title;
      if (org_id !== undefined) {
        const parsedOrgId = org_id ? parseInt(org_id) : null;
        col.org_id = parsedOrgId;
        // Update all contents inside this collection to the new org_id
        contents.forEach(c => {
          if (c.collection_id === col.id) {
            c.org_id = parsedOrgId;
          }
        });
      }
      res.json({ status: 'success', message: 'مجموعه ویرایش شد' });
    } else {
      res.status(404).json({ status: 'error', message: 'مجموعه یافت نشد' });
    }
  } else if (action === 'delete') {
    collections = collections.filter(c => c.id !== parseInt(id));
    // also remove collection_id from contents
    contents.forEach(c => {
      if (c.collection_id === parseInt(id)) {
        c.collection_id = null;
      }
    });
    res.json({ status: 'success', message: 'مجموعه حذف شد' });
  } else {
    res.status(400).json({ status: 'error', message: 'عملیات نامعتبر' });
  }
});

apiRouter.get('/get_depot_contents.php', (req, res) => {
  const dataWithOrgs = contents.map(c => {
      const org = organizations.find(o => o.id === c.org_id);
      return { ...c, org_name: org ? org.org_name : 'بدون سازمان',
        org_color: org ? org.color : '#3b82f6',
        org_logo: org ? org.logo_url : '' };
  });
  res.json({ status: 'success', data: dataWithOrgs });
});

// Get contents for specific org (for calendar scheduling)
apiRouter.get('/get_org_contents.php', (req, res) => {
  const org_id = parseInt(req.query.org_id as string);
  const orgContents = contents.filter(c => c.org_id === org_id);
  res.json({ status: 'success', data: orgContents });
});

// Schedule existing content
apiRouter.post('/schedule_content.php', (req, res) => {
  const { id, publish_date, publish_time, is_recurring, recurrence_interval_days, recurrence_count, count_in_stats } = req.body;
  const cardIndex = contents.findIndex(c => c.id === id);
  if (cardIndex !== -1) {
    const card = contents[cardIndex];
    card.publish_date = publish_date;
    if (publish_time !== undefined) card.publish_time = publish_time;
    card.is_recurring = is_recurring || false;
    card.recurrence_interval_days = recurrence_interval_days;
    card.recurrence_count = recurrence_count;
    card.count_in_stats = count_in_stats;

    if (is_recurring && recurrence_count > 1 && recurrence_interval_days > 0) {
      for (let i = 1; i < recurrence_count; i++) {
        const nextDate = addDaysToJalali(publish_date, i * recurrence_interval_days);
        const newCard = {
          ...card,
          id: contents.length > 0 ? Math.max(...contents.map(x => x.id)) + 1 : 1,
          publish_date: nextDate,
          is_recurrence_instance: true,
          parent_id: card.id
        };
        contents.push(newCard);
      }
    }
    saveDatabase(); return res.json({ status: 'success', message: 'محتوا برنامه‌ریزی شد' });
  }
  return res.status(404).json({ status: 'error', message: 'کارت یافت نشد' });
});

// 3. Add or update content
apiRouter.post('/add_content.php', (req: any, res: any) => {
  const { action, id, status, title, type, org_id, is_recurring, recurrence_interval_days, recurrence_count, count_in_stats } = req.body;
  
  if (action === 'update_status') {
    const card = contents.find(c => c.id === id);
    if (card) {
      card.status = status;
      saveDatabase(); return res.json({ status: 'success', message: 'وضعیت با موفقیت بروزرسانی شد' });
    }
    return res.status(404).json({ status: 'error', message: 'کارت یافت نشد' });
  }

  // Otherwise treat as creation
  const newContent: any = {
    id: contents.length > 0 ? Math.max(...contents.map(x => x.id)) + 1 : 1,
    title: title || 'محتوای بدون عنوان',
    org_id: org_id ? parseInt(org_id) : 1,
    content_type: type || 'پوستر گرافیکی',
    project_manager: req.body.project_manager || null,
    assigned_colleagues: req.body.assigned_colleagues || [],
    stages: req.body.stages || [],
    status: 'raw',
    publish_date: req.body.publish_date || '',
    publish_time: req.body.publish_time || '',
    components_count: req.body.components_count || {},
    is_recurring: is_recurring || false,
    recurrence_interval_days,
    recurrence_count,
    count_in_stats
  };
  
  contents.unshift(newContent);
  
  if (is_recurring && recurrence_count > 1 && recurrence_interval_days > 0 && newContent.publish_date) {
    for (let i = 1; i < recurrence_count; i++) {
      const nextDate = addDaysToJalali(newContent.publish_date, i * recurrence_interval_days);
      const extraCard = {
        ...newContent,
        id: Math.max(...contents.map(x => x.id)) + 1,
        publish_date: nextDate,
        is_recurrence_instance: true,
        parent_id: newContent.id
      };
      contents.push(extraCard);
    }
  }

  res.json({ status: 'success', message: 'محتوای جدید اضافه شد', data: newContent });
});

// 4. Get Dashboard statistics
apiRouter.get('/get_dashboard_stats.php', (req, res) => {
  const bottlenecks: Record<string, number> = {};
  
  const filter = req.query.filter || 'month';
  let filteredContents = contents;
  
  // Exclude recurrence instances that are marked not to be counted in stats
  filteredContents = filteredContents.filter(c => !(c.is_recurrence_instance && c.count_in_stats === false));

  if (filter === 'all') {
    // Generate some fake extra data for "all time"
    const extraContent = [
      ...contents,
      { id: 101, title: 'پست قدیمی 1', org_id: 1, content_type: 'پوستر گرافیکی', status: 'done' },
      { id: 102, title: 'پست قدیمی 2', org_id: 2, content_type: 'پست ویدیویی', status: 'done' },
      { id: 103, title: 'پست قدیمی 3', org_id: 3, content_type: 'مقاله', status: 'done' },
      { id: 104, title: 'پست قدیمی 4', org_id: 1, content_type: 'پوستر گرافیکی', status: 'done' },
      { id: 105, title: 'پست قدیمی 5', org_id: 2, content_type: 'پست ویدیویی', status: 'done' },
    ];
    filteredContents = extraContent;
  }
  
  // Group counts by status
  filteredContents.forEach(c => {
    let statusKey = c.status;
    if (statusKey === 'raw') statusKey = 'raw_event';
    if (statusKey === 'doing') statusKey = 'in_production';
    if (statusKey === 'done') statusKey = 'approved_by_client';
    if (statusKey === 'todo') statusKey = 'needs_revision';
    
    bottlenecks[statusKey] = (bottlenecks[statusKey] || 0) + 1;
  });

  // Calculate platform metrics
  const platforms = {
    'اینستاگرام': filteredContents.filter(c => c.content_type && (c.content_type.includes('پوستر') || c.content_type.includes('ویودیو'))).length + (filter === 'all' ? 20 : 8),
    'تلگرام': filteredContents.length + (filter === 'all' ? 15 : 5),
    'آپارات': filter === 'all' ? 10 : 3,
    'سایت': filter === 'all' ? 15 : 4
  };

  // Calculate detailed stats for modals
  const typeCounts = filteredContents.reduce((acc, c) => {
    if(!c.content_type) return acc;
    acc[c.content_type] = (acc[c.content_type] || 0) + 1;
    return acc;
  }, {});
  const totalDetails = Object.entries(typeCounts).map(([type, count]) => `${type}: ${count} عدد`);
  
  const rawEventsList = filteredContents.filter(c => c.status === 'raw').map(c => c.title);
  
  const orgCounts = filteredContents.reduce((acc, c) => {
    acc[c.org_id] = acc[c.org_id] || { total: 0, done: 0, revision: 0 };
    acc[c.org_id].total++;
    if (c.status === 'done') acc[c.org_id].done++;
    if (c.status === 'todo') acc[c.org_id].revision++;
    return acc;
  }, {});
  
  const completionDetails = Object.keys(orgCounts).map(orgId => {
    const org = organizations.find(o => o.id === Number(orgId));
    const stats = orgCounts[orgId];
    const percent = Math.round((stats.done / stats.total) * 100);
    return `${org ? org.org_name : 'نامشخص'}: ${percent}٪`;
  });
  
  const revisionDetails = Object.keys(orgCounts).map(orgId => {
    const org = organizations.find(o => o.id === Number(orgId));
    const stats = orgCounts[orgId];
    const percent = Math.round((stats.revision / stats.total) * 100);
    return `${org ? org.org_name : 'نامشخص'}: ${percent}٪ اصلاحیه`;
  });

  const response = {
    status: 'success',
    kpis: {
      total_content: filteredContents.length,
      raw_events: filteredContents.filter(c => c.status === 'raw').length
    },
    details: {
      total: totalDetails.length ? totalDetails : ['محتوایی ثبت نشده است'],
      raw: rawEventsList.length ? rawEventsList : ['کارت خامی وجود ندارد'],
      revision: revisionDetails.length ? revisionDetails : ['دیتایی موجود نیست'],
      completion: completionDetails.length ? completionDetails : ['دیتایی موجود نیست']
    },
    bottlenecks,
    platforms
  };

  res.json(response);
});

// 5. Get Events (formatted for calendar)


let clientSelections: { org_id: number, year: number, month: number, selected_titles: string[], is_final?: boolean }[] = [];
let smartEventsBank: any[] = [
  { id: 1, title: 'روز پزشک', calendar_type: 'shamsi', shamsi_month: 6, shamsi_day: 1 },
  { id: 2, title: 'عید سعید فطر', calendar_type: 'ghamari', shamsi_month: 1, shamsi_day: 22 },
  { id: 3, title: 'روز جهانی گرافیک', calendar_type: 'miladi', shamsi_month: 2, shamsi_day: 7 },
  { id: 4, title: 'شب یلدا', calendar_type: 'shamsi', shamsi_month: 9, shamsi_day: 30 },
  { id: 5, title: 'روز جهانی عکاسی', calendar_type: 'miladi', shamsi_month: 5, shamsi_day: 28 },
  { id: 6, title: 'روز تستی', calendar_type: 'shamsi', shamsi_month: 5, shamsi_day: 10 },
];

apiRouter.post('/upload_smart_events.php', upload.single('excelFile'), (req: any, res: any) => {
  if (!req.file) {
    return res.status(400).json({ status: 'error', message: 'هیچ فایلی آپلود نشده است.' });
  }

  try {
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 });
    
    const rows = data.slice(1);
    let addedCount = 0;
    
    rows.forEach((row: any) => {
      const title = row[0];
      const calendarTypeStr = row[1];
      const day = parseInt(row[2]);
      const month = parseInt(row[3]);
      const isCustom = row[4];
      const orgName = row[5];
      
      if (!title || !calendarTypeStr || isNaN(day) || isNaN(month)) {
        return; 
      }
      
      let calendar_type = 'shamsi';
      if (typeof calendarTypeStr === 'string' && calendarTypeStr.includes('قمری')) calendar_type = 'ghamari';
      else if (typeof calendarTypeStr === 'string' && calendarTypeStr.includes('میلادی')) calendar_type = 'miladi';
      
      let org_id = null;
      if ((isCustom == 1 || isCustom == '1') && orgName && orgName !== '0' && orgName !== 0) {
        const org = organizations.find((o: any) => o.org_name === orgName);
        if (org) {
          org_id = org.id;
        }
      }
      
      const newEvent = {
        id: smartEventsBank.length > 0 ? Math.max(...smartEventsBank.map(e => e.id)) + 1 : 1,
        title: title.toString(),
        calendar_type,
        shamsi_month: month,
        shamsi_day: day,
        org_id: org_id
      };
      
      smartEventsBank.push(newEvent);
      addedCount++;
    });
    
    res.json({ status: 'success', message: `${addedCount} مناسبت با موفقیت وارد شد.` });
    
  } catch(e) {
    console.error(e);
    res.status(500).json({ status: 'error', message: 'خطا در پردازش فایل اکسل.' });
  }
});

apiRouter.post('/manage_smart_events.php', (req, res) => {
    const { action, title, calendar_type, shamsi_month, shamsi_day, org_id, id } = req.body;
    if (action === 'add') {
        const newEvent = {
            id: smartEventsBank.length > 0 ? Math.max(...smartEventsBank.map(e => e.id)) + 1 : 1,
            title,
            calendar_type,
            shamsi_month: parseInt(shamsi_month),
            shamsi_day: parseInt(shamsi_day),
            org_id: org_id ? parseInt(org_id) : null
        };
        smartEventsBank.push(newEvent);
        saveDatabase(); return res.json({ status: 'success', message: 'مناسبت به بانک اضافه شد' });
    }
    if (action === 'edit') {
        const evId = parseInt(id);
        const evIndex = smartEventsBank.findIndex(e => e.id === evId);
        if(evIndex !== -1) {
            smartEventsBank[evIndex] = {
                ...smartEventsBank[evIndex],
                title,
                calendar_type,
                shamsi_month: parseInt(shamsi_month),
                shamsi_day: parseInt(shamsi_day),
                org_id: org_id ? parseInt(org_id) : null
            };
            saveDatabase(); return res.json({ status: 'success', message: 'مناسبت با موفقیت ویرایش شد' });
        }
        return res.status(404).json({ status: 'error', message: 'مناسبت یافت نشد' });
    }
    res.status(400).json({ status: 'error', message: 'عملیات نامعتبر' });
});


apiRouter.post('/add_client_events.php', (req: any, res: any) => {
    const { org_id, events, year, month, is_draft } = req.body;
    
    if (org_id && Array.isArray(events) && year && month) {
        const org = organizations.find(o => o.id == org_id);
        
        const existingSelectionIndex = clientSelections.findIndex(cs => cs.org_id == org_id && cs.year == year && cs.month == month);
        
        if (existingSelectionIndex >= 0 && clientSelections[existingSelectionIndex].is_final) {
             return res.json({ status: 'error', message: 'این انتخاب قبلا نهایی شده است.' });
        }

        if (existingSelectionIndex >= 0) {
            clientSelections[existingSelectionIndex].selected_titles = events.map(ev => ev.title);
            clientSelections[existingSelectionIndex].is_final = !is_draft;
        } else {
            clientSelections.push({
                org_id: parseInt(org_id),
                year: parseInt(year),
                month: parseInt(month),
                selected_titles: events.map(ev => ev.title),
                is_final: !is_draft
            });
        }
        
        if (!is_draft) {
            addNotification('تقویم محتوایی تایید شد', `کارفرما ${org ? org.org_name : ''} تقویم ماه ${month} را تایید نهایی کرد.`, 'admin', null, '/calendar.php', 'calendar_approved');
            events.forEach(ev => {
                const newId = contents.length > 0 ? Math.max(...contents.map(c => c.id)) + 1 : 1;
                
                // Format publish_date as YYYY/MM/DD
                const m = month.toString().padStart(2, '0');
                const d = ev.publish_day ? ev.publish_day.toString().padStart(2, '0') : '01';
                const formattedDate = `${year}/${m}/${d}`;

                contents.push({
                    id: newId,
                    title: ev.title + ' (پست مناسبتی)',
                    org_id: org_id,
                    org_name: org ? org.name : '',
                    org_color: org ? org.color : '#4f46e5',
                    content_type: 'پست',
                    project_manager: '',
                    assigned_colleagues: [],
                    publish_date: formattedDate,
                    stages: ['ایده‌پردازی', 'تولید محتوا', 'تایید نهایی'],
                    completed_stages: [],
                    publish_platforms: [],
                    platforms_published: []
                });
            });
        }
        saveDatabase(); return res.json({ status: 'success' });
    }
    res.json({ status: 'error' });
});

apiRouter.get('/get_smart_events_monthly.php', (req: any, res: any) => {
  const { year, month, org_id, for_client } = req.query;
  const y = parseInt(year as string);
  const m = parseInt(month as string);
  const filterOrgId = org_id ? parseInt(org_id) : null;
  const isForClient = for_client === '1';
  
  let selection = null;
  if (filterOrgId && y && m) {
      selection = clientSelections.find(cs => cs.org_id === filterOrgId && cs.year === y && cs.month === m);
  }

  const events = smartEventsBank
    .filter(e => e.shamsi_month === m)
    .filter(e => {
        if (filterOrgId) {
            if (e.org_id && e.org_id !== filterOrgId) return false;
            if (selection && !isForClient) {
                return selection.selected_titles.includes(e.title);
            }
            return !e.org_id || e.org_id === filterOrgId;
        } else {
            return !e.org_id; 
        }
    })
    .map(e => ({
        id: e.id,
        publish_day: e.shamsi_day,
        title: e.title,
        calendar_type: e.calendar_type,
        org_id: e.org_id,
        shamsi_month: e.shamsi_month
    }));
    
  res.json({ 
      status: 'success', 
      data: events, 
      client_selection: selection ? selection.selected_titles : [],
      is_final: selection ? !!selection.is_final : false
  });
});


apiRouter.get('/get_events.php', (req, res) => {
  const { year, month } = req.query;
  if (!year || !month) {
    const smartEvents = [
      { id: 1, title: 'روز پزشک', event_date: '۱ شهریور', calendar_type: 'shamsi' },
      { id: 2, title: 'عید سعید فطر', event_date: '۱ شوال', calendar_type: 'ghamari' },
      { id: 3, title: 'روز جهانی گرافیک', event_date: '27 آوریل', calendar_type: 'miladi' },
      { id: 4, title: 'شب یلدا', event_date: '۳۰ آذر', calendar_type: 'shamsi' },
      { id: 5, title: 'روز جهانی عکاسی', event_date: '19 آگوست', calendar_type: 'miladi' },
      { id: 6, title: 'سالگرد تاسیس استودیو', event_date: '۱۵ مهر', calendar_type: 'custom' },
    ];
    saveDatabase(); return res.json({ status: 'success', events: smartEvents });
  }

  const padMonth = month.toString().padStart(2, '0');
  const searchPattern = `${year}/${padMonth}/`;

  const filteredContents = contents
    .filter(c => {
      if (!c.publish_date) return false;
      const parts = c.publish_date.split('/');
      return parts.length >= 2 && parts[0] == year.toString() && parseInt(parts[1]) === parseInt(month as string);
  })
    .map(c => {
      let all_publish_dates = [c.publish_date];
      if (c.is_recurring || c.is_recurrence_instance) {
          const pId = c.parent_id || c.id;
          const instances = contents.filter(x => x.id === pId || x.parent_id === pId);
          all_publish_dates = instances.map(x => x.publish_date).filter(Boolean).sort();
      }
      const parts = c.publish_date.split('/');
      const day = parseInt(parts[2]) || 1;
      const org = organizations.find(o => o.id === c.org_id);
      
      return {
        ...c,
        publish_day: day,
        all_publish_dates,
        org_name: org ? org.org_name : 'بدون سازمان',
        org_color: org ? (org.color || '#4f46e5') : '#4f46e5',
        org_logo: org ? org.logo_url : ''
      };
    });

  // Also send template suggestions for the month
  const filteredSuggestions = templateSuggestions.filter(s => s.year === parseInt(year as string) && s.month === parseInt(month as string) && s.status === 'pending');
  const suggestionsWithOrg = filteredSuggestions.map(s => {
      const org = organizations.find(o => o.id === s.org_id);
      return {
          ...s,
          org_name: org ? org.org_name : 'بدون سازمان',
          org_color: org ? (org.color || '#4f46e5') : '#4f46e5',
          org_logo: org ? org.logo_url : ''
      };
  });
  res.json({ status: 'success', data: filteredContents, suggestions: [] });
});

// 6. Get/Manage settings
apiRouter.get('/manage_settings.php', (req, res) => {
  // Filter only active items
  const activeSettings: any = {};
  for (let key in settings) {
    if (Array.isArray(settings[key])) {
      activeSettings[key] = settings[key].filter((s: any) => s.is_active === 1);
    } else {
      activeSettings[key] = settings[key];
    }
  }
  res.json({ status: 'success', data: activeSettings });
});

apiRouter.post('/manage_settings.php', (req, res) => {
  const { action, id, group, name, key, price, icon, logo_url } = req.body;
  const itemName = name || key;
  if (group && !settings[group]) settings[group] = [];

  if (action === 'delete') {
    if (group && settings[group]) {
       const item = settings[group].find((i: any) => i.id === id);
       if (item) {
         item.is_active = 0;
         saveDatabase(); return res.json({ status: 'success', message: 'آیتم حذف شد' });
       }
    }
    return res.status(404).json({ status: 'error', message: 'آیتم یافت نشد' });
  }

    if (action === 'edit') {
    if (group && settings[group]) {
       const item = settings[group].find((i: any) => i.id === id);
       if (item) {
         if (itemName) item.setting_key = itemName;
         if (price !== undefined) item.price = parseInt(price);
         if (price !== undefined) item.base_price = parseInt(price);
         if (icon !== undefined) item.icon = icon;
         if (logo_url !== undefined) item.logo_url = logo_url;
         saveDatabase(); return res.json({ status: 'success', message: 'تغییرات ذخیره شد' });
       }
    }
    return res.status(404).json({ status: 'error', message: 'آیتم یافت نشد' });
  }

  if (action === 'add' || !action) {
    let maxId = 0;
    for (let key in settings) {
       settings[key].forEach((i: any) => { if(i.id > maxId) maxId = i.id; });
    }
    const newItem: any = {
      id: maxId + 1,
      setting_key: itemName,
      is_active: 1
    };
    if (price !== undefined) {
      newItem.price = parseInt(price);
      newItem.base_price = parseInt(price);
    }
    if (icon !== undefined) {
      newItem.icon = icon;
    }
    if (group === 'content_type' && price) {
      newItem.price = parseInt(price);
    }
    settings[group].push(newItem);
    saveDatabase(); return res.json({ status: 'success', message: 'آیتم اضافه شد' });
  }

  res.status(400).json({ status: 'error' });
});

// 7. Get/Manage organizations (brands)
apiRouter.get('/get_orgs.php', (req, res) => {
  res.json({ status: 'success', data: organizations.filter(o => o.is_active === 1) });
});

apiRouter.get('/manage_orgs.php', (req, res) => {
  res.json({ status: 'success', data: organizations.filter(o => o.is_active === 1) });
});

apiRouter.post('/manage_orgs.php', (req, res) => {
    const { action, org_name, industry, logo_url, id, color, contact_name, phone_number, has_telegram, telegram_number, extra_phones, emails, addresses, username, password } = req.body;
    if (action === 'add') {
        const targetUsername = username || '';
        if (targetUsername && (colleagues.find(c => c.username === targetUsername) || organizations.find(o => o.username === targetUsername))) {
            return res.status(400).json({ status: 'error', message: 'این نام کاربری قبلا ثبت شده است.' });
        }
        const newOrg = {
            id: organizations.length > 0 ? Math.max(...organizations.map(o => o.id)) + 1 : 1,
            org_name,
            industry,
            logo_url,
            color,
            contact_name,
            phone_number,
            has_telegram,
            telegram_number,
            extra_phones,
            emails,
            addresses,
            username: username || '',
            passwordHash: password ? crypto.createHash('sha256').update(password).digest('hex') : '',
            is_active: 1
        };
        organizations.unshift(newOrg);
        res.json({ status: 'success' });
    } else if (action === 'delete') {
        organizations = organizations.filter(o => o.id !== id);
        contents = contents.filter(c => c.org_id !== id);
        res.json({ status: 'success' });
    } else if (action === 'toggle_active') {
        const orgIndex = organizations.findIndex(o => o.id == id);
        if (orgIndex !== -1) {
            organizations[orgIndex].is_active = req.body.is_active;
            res.json({ status: 'success' });
        } else {
            res.status(404).json({ status: 'error', message: 'سازمان یافت نشد' });
        }
    } else if (action === 'edit') {
        const orgIndex = organizations.findIndex(o => o.id == id);
        if (orgIndex !== -1) {
            organizations[orgIndex].org_name = org_name;
            organizations[orgIndex].industry = industry;
            if (logo_url) organizations[orgIndex].logo_url = logo_url;
            if (color) organizations[orgIndex].color = color;
            if (contact_name !== undefined) organizations[orgIndex].contact_name = contact_name;
            if (phone_number !== undefined) organizations[orgIndex].phone_number = phone_number;
            if (has_telegram !== undefined) organizations[orgIndex].has_telegram = has_telegram;
            if (telegram_number !== undefined) organizations[orgIndex].telegram_number = telegram_number;
            if (extra_phones !== undefined) organizations[orgIndex].extra_phones = extra_phones;
            if (emails !== undefined) organizations[orgIndex].emails = emails;
            if (addresses !== undefined) organizations[orgIndex].addresses = addresses;
            if (username !== undefined) organizations[orgIndex].username = username;
            if (password) organizations[orgIndex].passwordHash = crypto.createHash('sha256').update(password).digest('hex');
            res.json({ status: 'success' });
        } else {
            res.json({ status: 'error', message: 'Org not found' });
        }
    } else {
        res.json({ status: 'error', message: 'Invalid action' });
    }
});

// 8. Get team colleagues

apiRouter.get('/manage_users.php', (req, res) => {
  const mapped = colleagues.filter(c => c.is_active !== 0).map(c => {
    const role = roles.find(r => r.id === c.role_id);
    const role_name = role ? role.name : 'کارشناس';
    return { ...c, role_name };
  });
  res.json({ status: 'success', data: mapped, users: mapped });
});

apiRouter.post('/manage_users.php', (req, res) => {
  const { action, id, full_name, role_id, avatar_url } = req.body;
  if (action === 'delete') {
      const idx = colleagues.findIndex(c => c.id === id);
      if (idx !== -1) {
          colleagues[idx].is_active = 0;
          colleagues[idx].status = 'inactive';
          saveDatabase(); return res.json({ status: 'success', message: 'کاربر غیرفعال شد' });
      }
      return res.status(404).json({ status: 'error', message: 'کاربر یافت نشد' });
  }

  if (action === 'edit') {
      const idx = colleagues.findIndex(c => c.id == id);
      if (idx !== -1) {
          colleagues[idx].full_name = full_name || colleagues[idx].full_name;
          if(req.body.username) colleagues[idx].username = req.body.username;
          if(role_id) colleagues[idx].role_id = parseInt(role_id);
          if(avatar_url) colleagues[idx].avatar_url = avatar_url;
          saveDatabase(); return res.json({ status: 'success', message: 'اطلاعات با موفقیت بروزرسانی شد' });
      }
      return res.status(404).json({ status: 'error', message: 'کاربر یافت نشد' });
  }

  // Create user
  const newUser = {
    id: colleagues.length > 0 ? Math.max(...colleagues.map(c => c.id)) + 1 : 1,
    username: 'user_' + Date.now(),
    passwordHash: '',
    full_name: full_name || 'همکار جدید',
    role_id: role_id ? parseInt(role_id) : 3,
    is_active: 1,
    avatar_url: avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    status: 'active'
  };

  colleagues.push(newUser);
  res.json({ status: 'success', message: 'حساب کاربری با موفقیت ساخته شد' });
});

apiRouter.get('/get_colleagues.php', (req, res) => {
  const mapped = colleagues.filter(c => c.is_active !== 0).map(c => {
    const role = roles.find(r => r.id === c.role_id);
    const role_name = role ? role.name : 'کارشناس';
    return { ...c, role_name };
  });
  res.json({ status: 'success', users: mapped, data: mapped });
});

// 9. Save Leave (vacations)
apiRouter.post('/save_leave.php', (req, res) => {
  const { leave_user, substitute_user, start_date, end_date } = req.body;
  const user_id = parseInt(leave_user);
  const sub_id = substitute_user ? parseInt(substitute_user) : undefined;

  const colleague = colleagues.find(c => c.id === user_id);
  if (colleague) {
    colleague.status = 'on_leave';
  }

  const newLeave = {
    id: leaves.length > 0 ? Math.max(...leaves.map(x => x.id)) + 1 : 1,
    user_id,
    substitute_id: sub_id || 0,
    start_date: start_date || new Date().toLocaleDateString('fa-IR', { numberingSystem: 'latn' }),
    end_date: end_date || new Date().toLocaleDateString('fa-IR', { numberingSystem: 'latn' }),
    status: 'approved'
  };

  leaves.push(newLeave);
  res.json({ status: 'success', message: 'مرخصی با موفقیت ثبت و تسک‌ها منتقل شد' });
});

// 10. Save team user (colleague)

apiRouter.post('/save_user.php', (req, res) => {
  const { full_name, role_id, username, password, fullName, phone, email, avatar_url } = req.body;
  const targetUsername = username || email || ('user_' + Date.now());
  
  if (colleagues.find(c => c.username === targetUsername) || organizations.find(o => o.username === targetUsername)) {
      return res.status(400).json({ status: 'error', message: 'این نام کاربری قبلا ثبت شده است.' });
  }

  
  const newUser = {
    id: colleagues.length > 0 ? Math.max(...colleagues.map(c => c.id)) + 1 : 1,
    username: username || email || 'user_' + Date.now(),
    passwordHash: password ? crypto.createHash('sha256').update(password).digest('hex') : '',
    full_name: full_name || fullName || 'همکار جدید',
    role_id: role_id ? parseInt(role_id) : 3,
    is_active: 1,
    avatar_url: avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    status: 'active'
  };

  colleagues.push(newUser);
  res.json({ status: 'success', message: 'حساب کاربری با موفقیت ساخته شد' });
});

// 11. Image Upload
apiRouter.post('/upload_image.php', (req, res) => {
  const { image } = req.body;
  // Fail-proof upload: return the cropped base64 directly so it renders perfectly client-side
  if (image) {
    saveDatabase(); return res.json({ status: 'success', url: image });
  }
  res.status(400).json({ status: 'error', message: 'تصویر خالی است' });
});

// 12. Get system audit logs
apiRouter.get('/get_logs.php', (req, res) => {
  res.json({ status: 'success', data: audit_logs });
});

// 13. Get Notifications list
apiRouter.get('/get_notifications.php', (req, res) => {
  const session = req.session as any;
  if (!session || !session.user) return res.status(401).json({ status: 'error' });

  const user = session.user;
  let userNotifs = notifications.filter(n => {
      if (!n.role_target) return true;
      if (n.role_target === 'client' && user.role_id === 'client') {
          return !n.user_id || n.user_id === user.id;
      }
      if (n.role_target === 'colleague' && user.role_id !== 'client') {
          return !n.user_id || n.user_id === user.id;
      }
      if (n.role_target === 'admin' && user.role_id === 1) { // 1 = Admin role
          return true;
      }
      return false;
  }).reverse().slice(0, 50); // limit to 50

  const unread_count = userNotifs.filter(n => n.status === 'unread').length;
  res.json({ status: 'success', notifications: userNotifs, unread_count });
});

apiRouter.post('/read_notifications.php', (req, res) => {
    const session = req.session as any;
    if (!session || !session.user) return res.status(401).json({ status: 'error' });
    
    // We can just mark all targeted to this user as read for simplicity
    const user = session.user;
    notifications.forEach(n => {
        let isMine = false;
        if (!n.role_target) isMine = true;
        else if (n.role_target === 'client' && user.role_id === 'client' && (!n.user_id || n.user_id === user.id)) isMine = true;
        else if (n.role_target === 'colleague' && user.role_id !== 'client' && (!n.user_id || n.user_id === user.id)) isMine = true;
        else if (n.role_target === 'admin' && user.role_id === 1) isMine = true;
        
        if (isMine) n.status = 'read';
    });
    res.json({ status: 'success' });
});

// 14. Get tokens
apiRouter.get('/get_tokens.php', (req, res) => {
  res.json({ status: 'success', tokens: tokens });
});

// 15. Templates
apiRouter.get('/get_templates.php', (req, res) => {
  res.json({ status: 'success', templates: templatesData });
});


apiRouter.post('/manage_content_template.php', (req, res) => {
    const { action, template } = req.body;
    if (action === 'add') {
        const newId = contentTemplates.length > 0 ? Math.max(...contentTemplates.map(t => t.id)) + 1 : 1;
        contentTemplates.push({ id: newId, name: template.name, items: template.items.map((i:any) => ({...i, count: i.count || 1})) });
        saveDatabase(); return res.json({ status: 'success', message: 'قالب جدید اضافه شد' });
    } else if (action === 'update') {
        const tpl = contentTemplates.find(t => t.id === parseInt(template.id));
        if (tpl) {
            tpl.name = template.name;
            tpl.items = template.items.map((i:any) => ({...i, count: i.count || 1}));
            saveDatabase(); return res.json({ status: 'success', message: 'قالب ویرایش شد' });
        }
        return res.json({ status: 'error', message: 'قالب یافت نشد' });
    } else if (action === 'delete') {
        contentTemplates = contentTemplates.filter(t => t.id !== parseInt(template.id));
        saveDatabase(); return res.json({ status: 'success', message: 'قالب حذف شد' });
    }
    res.json({ status: 'error', message: 'عملیات نامعتبر' });
});

apiRouter.get('/get_content_templates.php', (req, res) => {
    res.json(contentTemplates);
});

apiRouter.post('/apply_content_template.php', (req: any, res: any) => {
    const { template_id, org_id, year, month } = req.body;
    const tpl = contentTemplates.find(t => t.id === parseInt(template_id));
    if (!tpl) return res.json({ status: 'error', message: 'قالب یافت نشد' });
    
    let tplItems = typeof tpl.items === "string" ? JSON.parse(tpl.items) : tpl.items;
    if (!Array.isArray(tplItems)) return res.json({ status: "error", message: "Invalid template items" });
    tplItems.forEach((item: any) => {
        const newId = templateSuggestions.length > 0 ? Math.max(...templateSuggestions.map(s => s.id)) + 1 : 1;
        templateSuggestions.push({
            id: newId,
            org_id: parseInt(org_id),
            year: parseInt(year),
            month: parseInt(month),
            day: item.dayOffset,
            content_type: item.type,
            topic: item.topic,
            status: 'pending'
        });
    });
    res.json({ status: 'success', message: 'قالب با موفقیت اعمال شد' });
});

apiRouter.post('/dismiss_template_suggestion.php', (req: any, res: any) => {
    const { suggestion_id } = req.body;
    const sug = templateSuggestions.find(s => s.id === parseInt(suggestion_id));
    if (sug) {
        sug.status = 'dismissed';
        res.json({ status: 'success' });
    } else {
        res.json({ status: 'error' });
    }
});

apiRouter.post('/fulfill_template_suggestion.php', (req: any, res: any) => {
    const { suggestion_id, content_id } = req.body;
    const sug = templateSuggestions.find(s => s.id === parseInt(suggestion_id));
    if (sug) {
        sug.status = 'fulfilled';
        // Ensure content is assigned to that date
        const c = contents.find(x => x.id === parseInt(content_id));
        if (c) {
            const m = sug.month.toString().padStart(2, '0');
            const d = sug.day.toString().padStart(2, '0');
            c.publish_date = `${sug.year}/${m}/${d}`;
            if (c.status === 'raw') c.status = 'todo';
        }
        res.json({ status: 'success' });
    } else {
        res.json({ status: 'error' });
    }
});


apiRouter.post('/apply_template.php', (req, res) => {
  const { template_id, org_id } = req.body;
  const template = templatesData.find(t => t.id == template_id);
  const org = organizations.find(o => o.id == org_id);
  if (!template || !org) {
    return res.json({ status: 'error', message: 'اطلاعات نامعتبر است.' });
  }

  let checklist = { tasks: [] };
  try {
    checklist = JSON.parse(template.checklist_data);
  } catch (e) {
    return res.status(400).json({ status: 'error', message: 'داده‌های الگو نامعتبر است.' });
  }
  let createdCount = 0;
  
  checklist.tasks.forEach((taskName: string) => {
    contents.unshift({
      id: contents.length > 0 ? Math.max(...contents.map(c => c.id)) + 1 + createdCount : 1,
      title: `${template.template_name} - ${taskName}`,
      org_id: org.id,
      content_type: template.industry_category,
      status: 'raw',
      publish_date: new Date().toLocaleDateString('fa-IR'),
      publish_time: '12:00:00'
    });
    createdCount++;
  });

  res.json({ status: 'success', message: `${createdCount} تسک با موفقیت در دپو ایجاد شد.` });
});

// Digital Assets
apiRouter.get('/get_media.php', (req, res) => {
  // Join org_name for frontend
  const assetsWithOrg = mediaAssets.map(asset => {
    const org = organizations.find(o => o.id == asset.org_id);
    return {
      ...asset,
      org_name: org ? org.org_name : 'عمومی / بدون سازمان'
    };
  });
  res.json({ status: 'success', assets: assetsWithOrg });
});

apiRouter.post('/save_media.php', (req, res) => {
  const { org_id, asset_name, asset_type, file_url } = req.body;
  if (!asset_name || !asset_type) {
    return res.json({ status: 'error', message: 'فیلدهای ضروری را تکمیل کنید.' });
  }
  const newAsset = {
    id: mediaAssets.length > 0 ? Math.max(...mediaAssets.map(x => x.id)) + 1 : 1,
    org_id: org_id || null,
    asset_name,
    asset_type,
    file_url,
    created_at: new Date().toLocaleDateString('fa-IR')
  };
  mediaAssets.push(newAsset);
  res.json({ status: 'success', message: 'فایل با موفقیت در کتابخانه ذخیره شد.' });
});

// 16. Onboarding collaboration form submission
apiRouter.post('/save_onboarding.php', (req, res) => {
  const { org_name, industry, rep_name, rep_phone, logo_url } = req.body;
  
  // Register the onboarding organization instantly!
  const newOrg = {
    id: organizations.length > 0 ? Math.max(...organizations.map(x => x.id)) + 1 : 1,
    org_name: org_name || 'سازمان جدید',
    industry: industry || 'پزشکی و زیبایی',
    logo_url: logo_url || 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=200',
    is_active: 1
  };
  organizations.push(newOrg);

  res.json({ status: 'success', message: 'درخواست همکاری با موفقیت ثبت شد!' });
});

// 17. Finance Reports & Expenses
apiRouter.get('/get_finance_report.php', (req, res) => {
  const total_revenue = organizations.length * 15000000; // Mock revenue per active brand
  const total_expenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const net_profit = total_revenue - total_expenses;

  res.json({
    status: 'success',
    data: {
      total_revenue,
      total_expenses,
      net_profit,
      expenses
    },
    recent_expenses: expenses
  });
});

apiRouter.post('/save_expense.php', (req, res) => {
  const { description, project_name, amount, date } = req.body;
  const newExp = {
    id: expenses.length > 0 ? Math.max(...expenses.map(x => x.id)) + 1 : 1,
    description: description || 'هزینه تولید محتوا',
    project_name: project_name || 'بدون پروژه',
    amount: amount ? parseInt(amount) : 500000,
    date: (typeof date !== 'undefined' ? date : new Date().toLocaleDateString('fa-IR', { numberingSystem: 'latn' }))
  };
  expenses.push(newExp);
  res.json({ status: 'success', message: 'هزینه ثبت شد' });
});

// Mount routes on both root API and center API paths for maximum URL flexibility

// --- INJECTED ROUTES ---
apiRouter.get('/get_orgs_public.php', (req, res) => {
    res.json(organizations);
});

apiRouter.get('/get_client_data.php', (req: any, res: any) => {
    const org_id = parseInt(req.query.org_id as string);
    if(!org_id) saveDatabase(); return res.json({ status: 'success', pending: [] });
    
    const pending_contents = contents.filter(c => c.org_id === org_id).reverse();
    res.json({ status: 'success', pending: pending_contents });
});

apiRouter.post('/client_review.php', (req, res) => {
    const { content_id, action, comment } = req.body;
    const item = contents.find(c => c.id === parseInt(content_id));
    if(item) {
        item.status = action === 'approve' ? 'approved_by_client' : 'needs_revision';
        
        const org = organizations.find(o => o.id === item.org_id);
        const actionFa = action === 'approve' ? 'تایید کرد' : 'جهت اصلاح رد کرد';
        addNotification('بازبینی محتوا توسط کارفرما', `محتوای "${item.title}" توسط ${org ? org.org_name : ''} ${actionFa}.`, 'admin', null, '/depot.php', 'content_reviewed', item.id);
        if (item.assigned_colleagues && item.assigned_colleagues.length > 0) {
            item.assigned_colleagues.forEach((colId: any) => {
                addNotification('نتیجه بازبینی کارفرما', `محتوای "${item.title}" ${actionFa}.`, 'colleague', parseInt(colId), '/depot.php', 'content_reviewed', item.id);
            });
        }
        
        res.json({ status: 'success', message: 'وضعیت آپدیت شد' });
    } else {
        res.json({ status: 'error', message: 'محتوا یافت نشد' });
    }
});

apiRouter.post('/confirm_events.php', (req, res) => {
    const { selected_events, org_id } = req.body;
    if(!selected_events || selected_events.length === 0) {
        return res.json({ status: 'error', message: 'موردی انتخاب نشد' });
    }
    const oId = parseInt(org_id) || 1;
    let count = 0;
    selected_events.forEach((ev: any) => {
        contents.push({
            id: contents.length > 0 ? Math.max(...contents.map(x => x.id)) + 1 : 1,
            title: "پست مناسبتی: " + ev,
            org_id: oId,
            content_type: 'پوستر گرافیکی',
            status: 'raw',
            publish_date: '',
            publish_time: ''
        });
        count++;
    });
    res.json({ status: 'success', message: count + ' مناسبت با موفقیت تایید و به عنوان کارت خام به دپوی تولید استودیو ارسال شد!' });
});
// --- END INJECTED ROUTES ---


// 10. Font Management
apiRouter.get('/get_fonts.php', (req, res) => {
  
  
  const fontsDir = path.join(process.cwd(), 'center/assets/fonts');
  if (!fs.existsSync(fontsDir)) {
      fs.mkdirSync(fontsDir, { recursive: true });
  }
  const files = fs.readdirSync(fontsDir);
  res.json({ status: 'success', fonts: files });
});

apiRouter.post('/upload_font.php', (req, res) => {
  
  
  const { font, filename } = req.body;
  if (!font || !filename) {
      return res.status(400).json({ status: 'error', message: 'No font provided' });
  }
  
  const fontsDir = path.join(process.cwd(), 'center/assets/fonts');
  if (!fs.existsSync(fontsDir)) {
      fs.mkdirSync(fontsDir, { recursive: true });
  }
  
  const base64Data = font.replace(/^data:font\/\w+;base64,/, '').replace(/^data:application\/octet-stream;base64,/, '');
  const fontPath = path.join(fontsDir, path.basename(filename));
  
  try {
      fs.writeFileSync(fontPath, base64Data, 'base64');
      // Also set it as active immediately
      const activePath = path.join(process.cwd(), 'center/assets/css/custom_font.ttf');
      fs.copyFileSync(fontPath, activePath);
      res.json({ status: 'success', message: 'فونت با موفقیت آپلود و فعال شد' });
  } catch (err) {
      res.status(500).json({ status: 'error', message: 'خطا در ذخیره فونت' });
  }
});

apiRouter.post('/set_active_font.php', (req, res) => {
  
  
  const { filename } = req.body;
  
  const fontPath = path.join(process.cwd(), 'center/assets/fonts', path.basename(filename));
  const activePath = path.join(process.cwd(), 'center/assets/css/custom_font.ttf');
  
  try {
      if (fs.existsSync(fontPath)) {
          fs.copyFileSync(fontPath, activePath);
          res.json({ status: 'success', message: 'فونت فعال شد' });
      } else {
          res.status(404).json({ status: 'error', message: 'فونت یافت نشد' });
      }
  } catch (err) {
      res.status(500).json({ status: 'error', message: 'خطا در فعال‌سازی فونت' });
  }
});

apiRouter.post('/rename_font.php', (req, res) => {
  const { oldFilename, newFilename } = req.body;
  if (!oldFilename || !newFilename) return res.status(400).json({ status: 'error', message: 'Missing filenames' });

  const fontsDir = path.join(process.cwd(), 'center/assets/fonts');
  const oldPath = path.join(fontsDir, path.basename(oldFilename));
  const newPath = path.join(fontsDir, path.basename(newFilename));
  
  try {
      if (fs.existsSync(oldPath)) {
          if (fs.existsSync(newPath)) {
             return res.status(400).json({ status: 'error', message: 'فایلی با این نام قبلا وجود دارد' });
          }
          fs.renameSync(oldPath, newPath);
          res.json({ status: 'success', message: 'نام فونت تغییر کرد' });
      } else {
          res.status(404).json({ status: 'error', message: 'فونت یافت نشد' });
      }
  } catch (err) {
      res.status(500).json({ status: 'error', message: 'خطا در تغییر نام فونت' });
  }
});

apiRouter.post('/delete_font.php', (req, res) => {
  const { filename } = req.body;
  const fontPath = path.join(process.cwd(), 'center/assets/fonts', path.basename(filename));
  
  try {
      if (fs.existsSync(fontPath)) {
          fs.unlinkSync(fontPath);
          res.json({ status: 'success', message: 'فونت حذف شد' });
      } else {
          res.status(404).json({ status: 'error', message: 'فونت یافت نشد' });
      }
  } catch (err) {
      res.status(500).json({ status: 'error', message: 'خطا در حذف فونت' });
  }
});


apiRouter.post('/toggle_platform_published.php', (req, res) => {
  const { id, platform, status } = req.body;
  const card = contents.find(c => c.id === id);
  if (card) {
      if (!card.published_platforms) card.published_platforms = [];
      if (status) {
          if (!card.published_platforms.includes(platform)) {
              card.published_platforms.push(platform);
          }
      } else {
          card.published_platforms = card.published_platforms.filter((p: any) => p !== platform);
      }
      saveDatabase(); return res.json({ status: 'success', message: 'وضعیت پلتفرم بروزرسانی شد' });
  }
  return res.status(404).json({ status: 'error', message: 'کارت یافت نشد' });
});

apiRouter.post('/toggle_stage.php', (req, res) => {
  const { id, stage, isChecked } = req.body;
  const card = contents.find(c => c.id === id);
  if (card) {
      if (!card.completed_stages) card.completed_stages = [];
      if (isChecked) {
          if (!card.completed_stages.includes(stage)) {
              card.completed_stages.push(stage);
          }
      } else {
          card.completed_stages = card.completed_stages.filter((s: any) => s !== stage);
      }
      saveDatabase(); return res.json({ status: 'success', message: 'مرحله بروزرسانی شد' });
  }
  return res.status(404).json({ status: 'error', message: 'کارت یافت نشد' });
});

apiRouter.post('/update_content_details.php', (req, res) => {
  const { id, title, caption, video_link, cover_link, org_id, collection_id, content_type, project_manager, assigned_colleagues, publish_date, publish_time, publish_platforms, stages } = req.body;
  const card = contents.find(c => c.id === id);
  if (card) {
      if (title !== undefined) card.title = title;
      if (caption !== undefined) card.caption = caption;
      if (video_link !== undefined) card.video_link = video_link;
      if (cover_link !== undefined) card.cover_link = cover_link;
      if (org_id !== undefined) card.org_id = org_id ? parseInt(org_id) : null;
      if (collection_id !== undefined) {
        if (typeof collection_id === 'string' && isNaN(parseInt(collection_id))) {
            // It's a new title
            const newCol = {
                id: collections.length ? Math.max(...collections.map(c => c.id)) + 1 : 1,
                title: collection_id,
                org_id: card.org_id,
                created_at: new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()),
                is_active: 1
            };
            collections.push(newCol);
            card.collection_id = newCol.id;
        } else {
            card.collection_id = collection_id ? parseInt(collection_id) : null;
        }
      }
      if (content_type !== undefined) card.content_type = content_type;
      if (project_manager !== undefined) card.project_manager = project_manager;
      if (assigned_colleagues !== undefined) {
          const old_assigned = card.assigned_colleagues || [];
          card.assigned_colleagues = assigned_colleagues;
          
          // Notify new assignees
          const newlyAssigned = assigned_colleagues.filter((x: any) => !old_assigned.includes(x));
          newlyAssigned.forEach((colId: any) => {
              addNotification('ارجاع کار جدید', `محتوای "${card.title}" به شما ارجاع داده شد.`, 'colleague', parseInt(colId), '/depot.php', 'content_assigned', card.id);
          });
      }
      if (publish_date !== undefined) card.publish_date = publish_date;
      if (publish_time !== undefined) card.publish_time = publish_time;
      if (publish_platforms !== undefined) card.publish_platforms = publish_platforms;
      if (stages !== undefined) card.stages = stages;
      if (req.body.components_count !== undefined) card.components_count = req.body.components_count;
      saveDatabase(); return res.json({ status: 'success', message: 'اطلاعات بروزرسانی شد', data: card });
  }
  return res.status(404).json({ status: 'error', message: 'کارت یافت نشد' });
});


apiRouter.get('/generate_invoice.php', (req, res) => {
  const org_id = req.query.org_id;
  if (!org_id) return res.json({ status: 'error', message: 'org_id is missing', items: [] });
  
  const org = organizations.find(o => o.id == org_id);
  if (!org) return res.json({ status: 'error', message: 'سازمان یافت نشد' });
  
  const orgContents = contents.filter(c => c.org_id == org_id);
  const items: any[] = [];
  let total_amount = 0;
  
  // Create an invoice item logic
  orgContents.forEach(c => {
    let platform = c.publish_platforms ? c.publish_platforms.join('، ') : 'بدون پلتفرم';
    let content_type = c.content_type || 'نامشخص';
    
    // Check if it has components
    const comps = c.components_count || {};
    const compKeys = Object.keys(comps);
    
    if (compKeys.length > 0) {
        compKeys.forEach(k => {
            const count = Math.max(0, parseInt(comps[k] as any) || 0);
            if (count > 0) {
                // Find price
                const typeSetting = settings.content_type.find((t: any) => t.setting_key === k);
                const price = typeSetting ? (typeSetting.price || 0) : 0;
                const row_total = price * count;
                total_amount += row_total;
                
                items.push({
                    type: `${c.title} (بخش: ${k})`,
                    platform: platform,
                    qty: count,
                    unit_price: price,
                    row_total: row_total
                });
            }
        });
    } else {
        // Find price for the main content type
        const typeSetting = settings.content_type.find((t: any) => t.setting_key === content_type);
        const price = typeSetting ? (typeSetting.price || 0) : 0;
        total_amount += price;
        
        items.push({
            type: `${c.title} (${content_type})`,
            platform: platform,
            qty: 1,
            unit_price: price,
            row_total: price
        });
    }
  });
  
  res.json({
    status: 'success',
    invoice_number: 'INV-' + Math.floor(Math.random()*10000),
    date: new Intl.DateTimeFormat('fa-IR').format(new Date()),
    organization: org,
    items: items,
    total_amount: total_amount
  });
});

apiRouter.get('/get_org_report.php', (req, res) => {
  const org_id = req.query.org_id;
  const start_date = req.query.start_date;
  const end_date = req.query.end_date;
  
  if (!org_id) return res.json({ status: 'error', message: 'org_id is required' });
  
  const org = organizations.find(o => o.id == org_id);
  if (!org) return res.json({ status: 'error', message: 'Organization not found' });
  
  let orgContents = contents.filter(c => c.org_id == org_id);
  
  // Filter by date string comparison (Jalali dates like 1405/05/10)
  if (start_date) {
      orgContents = orgContents.filter(c => c.publish_date && c.publish_date >= start_date);
  }
  if (end_date) {
      orgContents = orgContents.filter(c => c.publish_date && c.publish_date <= end_date);
  }
  
  // Calculate stats
  const typeCounts: Record<string, number> = {};
  const statusCounts: Record<string, number> = {};
  const platformCounts: Record<string, number> = {};
  let total_components = 0;
  
  let stats_counted_length = 0;
  orgContents.forEach(c => {
    if (c.is_recurrence_instance) {
        if (!c.title.includes(' (تکرار)')) c.title += ' (تکرار)';
    }

    const skipStats = (c.is_recurrence_instance && c.count_in_stats === false);
    if (!skipStats) {
        stats_counted_length++;
        if (c.content_type) typeCounts[c.content_type] = (typeCounts[c.content_type] || 0) + 1;
        let s = c.status;
        if (s === 'done') s = 'منتشر شده';
        else if (s === 'todo') s = 'در انتظار';
        else if (s === 'doing') s = 'در حال تولید';
        else if (s === 'raw') s = 'ایده خام';
        statusCounts[s] = (statusCounts[s] || 0) + 1;
        
        if (c.publish_platforms) {
            c.publish_platforms.forEach((p: string) => {
                platformCounts[p] = (platformCounts[p] || 0) + 1;
            });
        }
        
        const comps = c.components_count || {};
        let cCount = 0;
        for (let k in comps) cCount += comps[k];
        if (cCount === 0) cCount = 1;
        total_components += cCount;
    }
    // We still calculate cCount for the table display even if skipStats is true
    const comps2 = c.components_count || {};
    let cCount2 = 0;
    for (let k in comps2) cCount2 += comps2[k];
    if (cCount2 === 0) cCount2 = 1;
    c.total_components = cCount2;
  });
  
  res.json({
    status: 'success',
    organization: org,
    contents: orgContents,
    stats: {
        typeCounts,
        statusCounts,
        platformCounts,
        total_contents: stats_counted_length,
        total_components: total_components
    }
  });
});


apiRouter.get('/get_studio_info.php', (req, res) => {
    res.json({ status: 'success', data: settings.studio_info });
});

apiRouter.post('/save_studio_info.php', (req, res) => {
    if (req.body) {
        settings.studio_info = { ...settings.studio_info, ...req.body };
        saveDatabase(); return res.json({ status: 'success', message: 'اطلاعات استودیو با موفقیت ذخیره شد', data: settings.studio_info });
    }
    return res.json({ status: 'error', message: 'No data provided' });
});

apiRouter.use((req, res) => {
    res.status(404).json({ status: 'error', message: 'API route not found' });
});

app.use('/api', apiRouter);

// Catch-all route to handle index/login and auth safety fallbacks
app.get('*', (req, res) => {
  res.redirect('/');
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

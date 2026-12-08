const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const ROOT_DIR = __dirname;

const CONFIG_PATH = path.join(ROOT_DIR, 'admin-config.json');
const USERS_PATH = path.join(ROOT_DIR, 'users.json');
const TASKS_PATH = path.join(ROOT_DIR, 'tasks.json');
const TX_PATH = path.join(ROOT_DIR, 'transactions.json');
const SERVICES_PATH = path.join(ROOT_DIR, 'services.json');
const COUPONS_PATH = path.join(ROOT_DIR, 'coupons.json');
const NOTIFS_PATH = path.join(ROOT_DIR, 'notifications.json');
const TICKETS_PATH = path.join(ROOT_DIR, 'tickets.json');
const AUDIT_PATH = path.join(ROOT_DIR, 'audit-logs.json');

// Secrets & API Keys kept strictly on the backend
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '9259198984:AAHBeQucqkB0HhANpAI1UYdqNcHtqfqqi84';
const TELEGRAM_CHAT_IDS = (process.env.TELEGRAM_CHAT_IDS || '8723095427,7967930193')
    .split(',').map(id => id.trim()).filter(Boolean);

const EXAM_API_KEY = process.env.EXAM_API_KEY || 'dl_653c3bf9e5dfb109c8bb19a8e83941de86ecac284930b09d';
const EXAM_API_BASE = 'https://api.kabirservices.ink/exam-bot-api';
const DEFAULT_NUMBER_INFO_API = 'https://api.darknetwork.site/index.php?api=LEAK_osint&key=key_edfc7046f0cd96114c051249cfdb22a0&search={search}';
const DEFAULT_VEHICLE_INFO_API = 'https://api.darknetwork.site/index.php?api=vehicle_info&key=key_vehicle_info16c7b78143472fe0f444c4c00201dbad&q={q}';

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
    if (!stored || !stored.includes(':')) return false;
    const [salt, key] = stored.split(':');
    const keyBuf = Buffer.from(key, 'hex');
    const derived = crypto.scryptSync(password, salt, 64);
    return crypto.timingSafeEqual(keyBuf, derived);
}

function readJsonFile(filePath, fallback) {
    if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2));
        return fallback;
    }
    try {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch {
        return fallback;
    }
}

function writeJsonFile(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function loadConfig() {
    const cfg = readJsonFile(CONFIG_PATH, {
        username: 'RATHORE',
        passwordHash: hashPassword('Okrathor45@'),
        prices: { resend: 1, examWithoutPhoto: 30, examWithPhoto: 30, numberInfo: 0, vehicleInfo: 3 },
        numberInfoApiUrl: DEFAULT_NUMBER_INFO_API,
        vehicleInfoApiUrl: DEFAULT_VEHICLE_INFO_API,
        settings: {
            siteName: 'RATHORE HUB',
            tagline: 'Advanced CSC Hub',
            ownerWhatsapp: '+91 75648 02573',
            announcement: 'हमने सभी Service को अपडेट किया है — RATHORE HUB',
            maintenanceMode: false,
            developerName: 'ANIKET SAROJ',
            developerUrl: 'https://t.me/cyberrax'
        }
    });
    if (!cfg.prices) cfg.prices = { resend: 1, examWithoutPhoto: 30, examWithPhoto: 30, numberInfo: 0, vehicleInfo: 3 };
    if (cfg.prices.numberInfo === undefined) cfg.prices.numberInfo = 0;
    if (cfg.prices.vehicleInfo === undefined) cfg.prices.vehicleInfo = 3;
    if (!cfg.numberInfoApiUrl) cfg.numberInfoApiUrl = DEFAULT_NUMBER_INFO_API;
    if (!cfg.vehicleInfoApiUrl) cfg.vehicleInfoApiUrl = DEFAULT_VEHICLE_INFO_API;
    if (!cfg.settings) {
        cfg.settings = {
            siteName: 'RATHORE HUB',
            tagline: 'Advanced CSC Hub',
            ownerWhatsapp: '+91 75648 02573',
            announcement: 'हमने सभी Service को अपडेट किया है — RATHORE HUB',
            maintenanceMode: false,
            developerName: 'ANIKET SAROJ',
            developerUrl: 'https://t.me/cyberrax'
        };
    }
    return cfg;
}

function saveConfig(cfg) { writeJsonFile(CONFIG_PATH, cfg); }
function loadUsers() { return readJsonFile(USERS_PATH, []); }
function saveUsers(users) { writeJsonFile(USERS_PATH, users); }
function loadTasks() { return readJsonFile(TASKS_PATH, []); }
function saveTasks(tasks) { writeJsonFile(TASKS_PATH, tasks); }
function loadTransactions() { return readJsonFile(TX_PATH, []); }
function saveTransactions(txs) { writeJsonFile(TX_PATH, txs); }
function loadCoupons() { return readJsonFile(COUPONS_PATH, []); }
function saveCoupons(c) { writeJsonFile(COUPONS_PATH, c); }
function loadNotifications() { return readJsonFile(NOTIFS_PATH, []); }
function saveNotifications(n) { writeJsonFile(NOTIFS_PATH, n); }
function loadTickets() { return readJsonFile(TICKETS_PATH, []); }
function saveTickets(t) { writeJsonFile(TICKETS_PATH, t); }

function loadServices() {
    const cfg = loadConfig();
    return readJsonFile(SERVICES_PATH, [
        { id: 'exam-bot2', name: 'WITHOUT PHOTO LL EXAM PASS IN 3 MINUT', category: 'LL Exam', price: cfg.prices.examWithoutPhoto, route: '/exam-bot2', icon: 'fa-id-card', status: 'active', tier: 'standard', description: 'Auto-fetch photo from Sarathi & pass LL exam in 3 minutes.' },
        { id: 'exam-bot', name: 'LL EXAM PASS IN 3 MINUT', category: 'LL Exam', price: cfg.prices.examWithPhoto, route: '/exam-bot', icon: 'fa-file-alt', status: 'active', tier: 'standard', description: 'Pass LL exam with custom cropped photo upload.' },
        { id: 'number-info', name: 'NUMBER INFO', category: 'OSINT', price: cfg.prices.numberInfo, route: '/number-info', icon: 'fa-search', status: 'active', tier: 'vip', description: 'Instant mobile number intelligence & region lookup.' },
        { id: 'vehicle-info', name: 'VEHICLE INFO + OWNER NUMBER', category: 'Vehicle', price: cfg.prices.vehicleInfo, route: '/vehicle-info', icon: 'fa-car', status: 'active', tier: 'premium', description: 'RC details, owner name, and linked contact lookup.' }
    ]);
}
function saveServices(s) { writeJsonFile(SERVICES_PATH, s); }

function addAuditLog(actor, action, details, ip = '') {
    const logs = readJsonFile(AUDIT_PATH, []);
    logs.unshift({
        id: 'LOG-' + Date.now(),
        actor,
        action,
        details,
        ip,
        timestamp: new Date().toISOString()
    });
    writeJsonFile(AUDIT_PATH, logs.slice(0, 500));
}

const pendingOtps = new Map();
const sessions = new Map();

function parseCookies(req) {
    const raw = req.headers.cookie || '';
    const out = {};
    raw.split(';').forEach(part => {
        const idx = part.indexOf('=');
        if (idx > 0) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    });
    return out;
}

function getSession(req) {
    const token = parseCookies(req).rh_admin_session;
    if (!token) return null;
    const sess = sessions.get(token);
    if (!sess || Date.now() > sess.expiresAt) {
        sessions.delete(token);
        return null;
    }
    return { token, ...sess };
}

function readJsonBody(req) {
    return new Promise((resolve, reject) => {
        let data = '';
        req.on('data', chunk => {
            data += chunk;
            if (data.length > 2e6) req.destroy();
        });
        req.on('end', () => {
            try { resolve(data ? JSON.parse(data) : {}); }
            catch { reject(new Error('Invalid JSON')); }
        });
    });
}

function sendJson(res, status, payload, extraHeaders = {}) {
    res.writeHead(status, { 'Content-Type': 'application/json', ...extraHeaders });
    res.end(JSON.stringify(payload));
}

function getClientIp(req) {
    const fwd = req.headers['x-forwarded-for'];
    if (fwd) return fwd.split(',')[0].trim();
    return req.socket.remoteAddress || 'Unknown';
}

async function getIpLocation(ip) {
    const cleanIp = ip.replace(/^::ffff:/, '');
    if (cleanIp === '127.0.0.1' || cleanIp === '::1' || cleanIp === 'Unknown') return 'Localhost / Private Network';
    try {
        const resp = await fetch(`http://ip-api.com/json/${encodeURIComponent(cleanIp)}?fields=status,country,regionName,city,isp`);
        const info = await resp.json();
        if (info.status === 'success') return `${info.city || ''}, ${info.regionName || ''}, ${info.country || ''} (${info.isp || ''})`.replace(/^,\s*/, '');
    } catch {}
    return 'Location unavailable';
}

async function sendTelegramOtp({ username, otp, ip, location }) {
    const text = [
        '🔐 *RATHORE HUB — Admin Login OTP*',
        `👤 *Username:* \`${username}\``,
        `🔢 *OTP:* \`${otp}\``,
        `🌐 *IP:* \`${ip}\``,
        `📍 *Location:* ${location}`,
        `🕒 *Time:* ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`
    ].join('\n');

    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    await Promise.all(TELEGRAM_CHAT_IDS.map(async chatId => {
        const resp = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' })
        });
        if (!resp.ok) {
            const errText = await resp.text();
            throw new Error(`Telegram API error (${chatId}): ${errText}`);
        }
    }));
}

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.css': 'text/css',
    '.js': 'application/javascript'
};

const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url, 'http://localhost');
    const urlPath = urlObj.pathname;
    const ip = getClientIp(req);

    // ─── ADMIN AUTH ───
    if (req.method === 'POST' && urlPath === '/api/admin/login') {
        try {
            const { username, password } = await readJsonBody(req);
            const cfg = loadConfig();
            if (username !== cfg.username || !verifyPassword(password || '', cfg.passwordHash)) {
                addAuditLog(username || 'unknown', 'ADMIN_LOGIN_FAILED', 'Invalid credentials', ip);
                return sendJson(res, 401, { ok: false, message: 'Invalid Admin ID or Password' });
            }
            const otp = String(crypto.randomInt(100000, 999999));
            pendingOtps.set(cfg.username, { otp, expiresAt: Date.now() + 5 * 60 * 1000 });
            const location = await getIpLocation(ip);
            await sendTelegramOtp({ username: cfg.username, otp, ip, location });
            addAuditLog(cfg.username, 'ADMIN_OTP_SENT', `Location: ${location}`, ip);
            return sendJson(res, 200, { ok: true, requiresOtp: true, message: 'OTP sent to Telegram' });
        } catch (err) {
            return sendJson(res, 500, { ok: false, message: 'Login error: ' + err.message });
        }
    }

    if (req.method === 'POST' && urlPath === '/api/admin/verify-otp') {
        try {
            const { username, otp } = await readJsonBody(req);
            const record = pendingOtps.get(username);
            if (!record || Date.now() > record.expiresAt || record.otp !== String(otp || '').trim()) {
                addAuditLog(username || 'unknown', 'ADMIN_OTP_FAILED', 'Invalid or expired OTP', ip);
                return sendJson(res, 401, { ok: false, message: 'Invalid or expired OTP' });
            }
            pendingOtps.delete(username);
            const token = crypto.randomBytes(32).toString('hex');
            sessions.set(token, { username, expiresAt: Date.now() + 12 * 60 * 60 * 1000 });
            addAuditLog(username, 'ADMIN_LOGIN_SUCCESS', 'Authenticated via Telegram OTP', ip);
            return sendJson(res, 200, { ok: true, username }, { 'Set-Cookie': `rh_admin_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200` });
        } catch {
            return sendJson(res, 400, { ok: false, message: 'Bad request' });
        }
    }

    if (req.method === 'GET' && urlPath === '/api/admin/me') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { authenticated: false });
        return sendJson(res, 200, { authenticated: true, username: sess.username });
    }

    if (req.method === 'POST' && urlPath === '/api/admin/change-password') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        try {
            const { currentPassword, newPassword } = await readJsonBody(req);
            if (!newPassword || newPassword.length < 6) return sendJson(res, 400, { ok: false, message: 'New password must be at least 6 characters' });
            const cfg = loadConfig();
            if (!verifyPassword(currentPassword || '', cfg.passwordHash)) return sendJson(res, 400, { ok: false, message: 'Current password is incorrect' });
            cfg.passwordHash = hashPassword(newPassword);
            saveConfig(cfg);
            addAuditLog(sess.username, 'ADMIN_PASSWORD_CHANGED', 'Admin password updated', ip);
            return sendJson(res, 200, { ok: true, message: 'Password updated successfully' });
        } catch {
            return sendJson(res, 400, { ok: false, message: 'Bad request' });
        }
    }

    if (req.method === 'POST' && urlPath === '/api/admin/logout') {
        const sess = getSession(req);
        if (sess) {
            sessions.delete(sess.token);
            addAuditLog(sess.username, 'ADMIN_LOGOUT', 'Session ended', ip);
        }
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': 'rh_admin_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' });
    }

    // ─── PUBLIC CONFIG & SERVICES ───
    if (req.method === 'GET' && urlPath === '/api/prices') {
        const cfg = loadConfig();
        return sendJson(res, 200, { ok: true, prices: cfg.prices, settings: cfg.settings });
    }

    if (req.method === 'GET' && urlPath === '/api/services') {
        const services = loadServices().filter(s => s.status !== 'archived');
        return sendJson(res, 200, { ok: true, services });
    }

    // ─── ADMIN ANALYTICS & STATS (REAL DATA ONLY) ───
    if (req.method === 'GET' && urlPath === '/api/admin/stats') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        const users = loadUsers();
        const tasks = loadTasks();
        const txs = loadTransactions();
        const services = loadServices();
        const tickets = loadTickets();
        const cfg = loadConfig();

        const todayStr = new Date().toISOString().slice(0, 10);
        const totalEarnings = tasks.reduce((sum, t) => sum + (Number(t.amount_deducted) || 0), 0);
        const totalWalletBalance = users.reduce((sum, u) => sum + (Number(u.walletBalance) || 0), 0);
        const newUsersToday = users.filter(u => (u.createdAt || '').startsWith(todayStr)).length;
        const activeUsers = users.filter(u => (u.status || 'active') === 'active').length;
        const pendingPayments = txs.filter(t => t.status === 'pending').length;
        const pendingTickets = tickets.filter(t => t.status !== 'resolved').length;

        return sendJson(res, 200, {
            ok: true,
            totalUsers: users.length,
            activeUsers,
            newUsersToday,
            totalTasks: tasks.length,
            totalEarnings,
            totalWalletBalance,
            totalTransactions: txs.length,
            pendingPayments,
            totalServices: services.filter(s => s.status === 'active').length,
            pendingTickets,
            prices: cfg.prices,
            numberInfoApiUrl: cfg.numberInfoApiUrl,
            vehicleInfoApiUrl: cfg.vehicleInfoApiUrl,
            settings: cfg.settings
        });
    }

    if (req.method === 'POST' && urlPath === '/api/admin/prices') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        try {
            const { resend, examWithoutPhoto, examWithPhoto, numberInfo, vehicleInfo, numberInfoApiUrl, vehicleInfoApiUrl } = await readJsonBody(req);
            const cfg = loadConfig();
            cfg.prices = {
                resend: Math.max(0, Number(resend) || 0),
                examWithoutPhoto: Math.max(0, Number(examWithoutPhoto) || 0),
                examWithPhoto: Math.max(0, Number(examWithPhoto) || 0),
                numberInfo: Math.max(0, Number(numberInfo) || 0),
                vehicleInfo: Math.max(0, Number(vehicleInfo) || 0)
            };
            if (numberInfoApiUrl && String(numberInfoApiUrl).trim()) cfg.numberInfoApiUrl = String(numberInfoApiUrl).trim();
            if (vehicleInfoApiUrl && String(vehicleInfoApiUrl).trim()) cfg.vehicleInfoApiUrl = String(vehicleInfoApiUrl).trim();
            saveConfig(cfg);
            addAuditLog(sess.username, 'PRICES_UPDATED', 'Updated service prices & APIs', ip);
            return sendJson(res, 200, { ok: true, prices: cfg.prices, message: 'Prices & APIs updated!' });
        } catch {
            return sendJson(res, 400, { ok: false, message: 'Bad request' });
        }
    }

    // ─── ADMIN SETTINGS ───
    if (req.method === 'POST' && urlPath === '/api/admin/settings') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        try {
            const body = await readJsonBody(req);
            const cfg = loadConfig();
            cfg.settings = { ...cfg.settings, ...body };
            saveConfig(cfg);
            addAuditLog(sess.username, 'SETTINGS_UPDATED', 'Website settings updated', ip);
            return sendJson(res, 200, { ok: true, settings: cfg.settings, message: 'Settings saved!' });
        } catch {
            return sendJson(res, 400, { ok: false, message: 'Bad request' });
        }
    }

    // ─── ADMIN USER MANAGEMENT (NEVER EXPOSE PASSWORDS) ───
    if (req.method === 'GET' && urlPath === '/api/admin/users') {
        if (!getSession(req)) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        const users = loadUsers().map(u => ({
            name: u.name,
            mobile: u.mobile,
            status: u.status || 'active',
            tier: u.tier || 'standard',
            walletBalance: Number(u.walletBalance) || 0,
            createdAt: u.createdAt
        }));
        return sendJson(res, 200, { ok: true, users });
    }

    if (req.method === 'POST' && urlPath === '/api/admin/users') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        try {
            const { name, mobile, password, tier } = await readJsonBody(req);
            if (!name || !/^\d{10}$/.test(String(mobile || '')) || !password || password.length < 4) {
                return sendJson(res, 400, { ok: false, message: 'Valid name, 10-digit mobile, and password (min 4 chars) required' });
            }
            const users = loadUsers();
            if (users.some(u => u.mobile === mobile)) return sendJson(res, 400, { ok: false, message: 'Mobile number already exists' });
            users.push({
                name: String(name).trim(),
                mobile: String(mobile),
                passwordHash: hashPassword(password),
                status: 'active',
                tier: tier || 'standard',
                walletBalance: 0,
                createdAt: new Date().toISOString()
            });
            saveUsers(users);
            addAuditLog(sess.username, 'USER_CREATED', `Created user ${mobile}`, ip);
            return sendJson(res, 200, { ok: true, message: 'User created successfully!' });
        } catch {
            return sendJson(res, 400, { ok: false, message: 'Bad request' });
        }
    }

    if (req.method === 'POST' && urlPath === '/api/admin/users/update') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        try {
            const { mobile, status, tier, newPassword } = await readJsonBody(req);
            const users = loadUsers();
            const user = users.find(u => u.mobile === mobile);
            if (!user) return sendJson(res, 404, { ok: false, message: 'User not found' });
            if (status) user.status = status;
            if (tier) user.tier = tier;
            if (newPassword && newPassword.length >= 4) user.passwordHash = hashPassword(newPassword);
            saveUsers(users);
            addAuditLog(sess.username, 'USER_UPDATED', `Updated user ${mobile}`, ip);
            return sendJson(res, 200, { ok: true, message: 'User updated!' });
        } catch {
            return sendJson(res, 400, { ok: false, message: 'Bad request' });
        }
    }

    if (req.method === 'DELETE' && urlPath === '/api/admin/users') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        try {
            const { mobile } = await readJsonBody(req);
            saveUsers(loadUsers().filter(u => u.mobile !== mobile));
            addAuditLog(sess.username, 'USER_DELETED', `Deleted user ${mobile}`, ip);
            return sendJson(res, 200, { ok: true });
        } catch {
            return sendJson(res, 400, { ok: false, message: 'Bad request' });
        }
    }

    // ─── WALLET & TRANSACTIONS ───
    if (req.method === 'POST' && urlPath === '/api/admin/wallet/adjust') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        try {
            const { mobile, amount, type, note } = await readJsonBody(req);
            const amt = Number(amount);
            if (!mobile || !amt || amt <= 0) return sendJson(res, 400, { ok: false, message: 'Valid mobile and positive amount required' });
            const users = loadUsers();
            const user = users.find(u => u.mobile === mobile);
            if (!user) return sendJson(res, 404, { ok: false, message: 'User not found' });

            const currentBal = Number(user.walletBalance) || 0;
            if (type === 'debit' && currentBal < amt) return sendJson(res, 400, { ok: false, message: 'Insufficient user balance' });
            user.walletBalance = type === 'debit' ? currentBal - amt : currentBal + amt;
            saveUsers(users);

            const txs = loadTransactions();
            txs.unshift({
                id: 'TX-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
                mobile,
                amount: amt,
                type: type === 'debit' ? 'debit' : 'credit',
                method: 'Admin Adjustment',
                status: 'success',
                note: note || `Adjusted by ${sess.username}`,
                admin: sess.username,
                createdAt: new Date().toISOString()
            });
            saveTransactions(txs);
            addAuditLog(sess.username, 'WALLET_ADJUSTED', `${type} ₹${amt} for ${mobile}`, ip);
            return sendJson(res, 200, { ok: true, balance: user.walletBalance, message: 'Wallet updated!' });
        } catch {
            return sendJson(res, 400, { ok: false, message: 'Bad request' });
        }
    }

    if (req.method === 'GET' && urlPath === '/api/admin/transactions') {
        if (!getSession(req)) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        return sendJson(res, 200, { ok: true, transactions: loadTransactions() });
    }

    if (req.method === 'POST' && urlPath === '/api/admin/transactions/verify') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        try {
            const { txId, action } = await readJsonBody(req);
            const txs = loadTransactions();
            const tx = txs.find(t => t.id === txId);
            if (!tx) return sendJson(res, 404, { ok: false, message: 'Transaction not found' });
            if (tx.status !== 'pending') return sendJson(res, 400, { ok: false, message: 'Transaction already processed (duplicate credit prevented)' });

            if (action === 'approve') {
                const users = loadUsers();
                const user = users.find(u => u.mobile === tx.mobile);
                if (!user) return sendJson(res, 404, { ok: false, message: 'User not found' });
                user.walletBalance = (Number(user.walletBalance) || 0) + Number(tx.amount);
                saveUsers(users);
                tx.status = 'success';
                tx.verifiedBy = sess.username;
            } else {
                tx.status = 'failed';
                tx.verifiedBy = sess.username;
            }
            saveTransactions(txs);
            addAuditLog(sess.username, 'PAYMENT_VERIFIED', `${action} ${txId} (₹${tx.amount})`, ip);
            return sendJson(res, 200, { ok: true, message: `Transaction ${tx.status}` });
        } catch {
            return sendJson(res, 400, { ok: false, message: 'Bad request' });
        }
    }

    if (req.method === 'POST' && urlPath === '/api/wallet/request') {
        try {
            const { mobile, amount, method, referenceId } = await readJsonBody(req);
            const amt = Number(amount);
            if (!mobile || !amt || amt < 1) return sendJson(res, 400, { ok: false, message: 'Valid mobile and amount required' });
            const txs = loadTransactions();
            const tx = {
                id: 'TX-' + crypto.randomBytes(4).toString('hex').toUpperCase(),
                mobile,
                amount: amt,
                type: 'credit',
                method: method || 'UPI',
                referenceId: referenceId || '',
                status: 'pending',
                createdAt: new Date().toISOString()
            };
            txs.unshift(tx);
            saveTransactions(txs);
            return sendJson(res, 200, { ok: true, transaction: tx, message: 'Payment request submitted for verification' });
        } catch {
            return sendJson(res, 400, { ok: false, message: 'Bad request' });
        }
    }

    // ─── COUPONS, NOTIFICATIONS, TICKETS, AUDIT, BACKUP ───
    if (urlPath === '/api/admin/coupons') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        if (req.method === 'GET') return sendJson(res, 200, { ok: true, coupons: loadCoupons() });
        if (req.method === 'POST') {
            const body = await readJsonBody(req);
            const coupons = loadCoupons();
            coupons.unshift({ id: 'CPN-' + Date.now(), ...body, active: true, used: 0, createdAt: new Date().toISOString() });
            saveCoupons(coupons);
            return sendJson(res, 200, { ok: true, message: 'Coupon created' });
        }
    }

    if (urlPath === '/api/notifications') {
        return sendJson(res, 200, { ok: true, notifications: loadNotifications().slice(0, 20) });
    }
    if (req.method === 'POST' && urlPath === '/api/admin/notifications') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        const { title, message, target } = await readJsonBody(req);
        const notifs = loadNotifications();
        notifs.unshift({ id: 'NTF-' + Date.now(), title, message, target: target || 'all', createdAt: new Date().toISOString() });
        saveNotifications(notifs);
        addAuditLog(sess.username, 'NOTIFICATION_SENT', title, ip);
        return sendJson(res, 200, { ok: true, message: 'Notification sent!' });
    }

    if (urlPath === '/api/tickets') {
        if (req.method === 'GET') {
            const mobile = urlObj.searchParams.get('mobile');
            const tickets = loadTickets();
            return sendJson(res, 200, { ok: true, tickets: mobile ? tickets.filter(t => t.mobile === mobile) : tickets });
        }
        if (req.method === 'POST') {
            const { mobile, category, subject, message } = await readJsonBody(req);
            const tickets = loadTickets();
            const ticket = { id: 'TKT-' + crypto.randomInt(1000, 9999), mobile, category, subject, message, status: 'open', reply: '', createdAt: new Date().toISOString() };
            tickets.unshift(ticket);
            saveTickets(tickets);
            return sendJson(res, 200, { ok: true, ticket, message: 'Ticket created!' });
        }
    }
    if (req.method === 'POST' && urlPath === '/api/admin/tickets/reply') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        const { id, reply, status } = await readJsonBody(req);
        const tickets = loadTickets();
        const t = tickets.find(x => x.id === id);
        if (!t) return sendJson(res, 404, { ok: false, message: 'Ticket not found' });
        if (reply !== undefined) t.reply = reply;
        if (status) t.status = status;
        saveTickets(tickets);
        return sendJson(res, 200, { ok: true, message: 'Ticket updated!' });
    }

    if (req.method === 'GET' && urlPath === '/api/admin/audit-logs') {
        if (!getSession(req)) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        return sendJson(res, 200, { ok: true, logs: readJsonFile(AUDIT_PATH, []).slice(0, 100) });
    }

    if (req.method === 'GET' && urlPath === '/api/admin/backup') {
        const sess = getSession(req);
        if (!sess) return sendJson(res, 401, { ok: false, message: 'Unauthorized' });
        const backup = {
            exportedAt: new Date().toISOString(),
            users: loadUsers(),
            tasks: loadTasks(),
            transactions: loadTransactions(),
            services: loadServices(),
            coupons: loadCoupons(),
            notifications: loadNotifications(),
            tickets: loadTickets()
        };
        addAuditLog(sess.username, 'BACKUP_DOWNLOADED', 'Full JSON backup exported', ip);
        res.writeHead(200, {
            'Content-Type': 'application/json',
            'Content-Disposition': `attachment; filename="rathore-hub-backup-${Date.now()}.json"`
        });
        return res.end(JSON.stringify(backup, null, 2));
    }

    // ─── USER AUTH & PROFILE ───
    if (req.method === 'POST' && urlPath === '/api/user/login') {
        try {
            const { mobile, password } = await readJsonBody(req);
            const users = loadUsers();
            const user = users.find(u => u.mobile === String(mobile || '').trim());
            if (!user || !verifyPassword(password || '', user.passwordHash)) {
                addAuditLog(mobile || 'unknown', 'USER_LOGIN_FAILED', 'Invalid credentials', ip);
                return sendJson(res, 401, { success: false, message: 'Invalid mobile or password' });
            }
            if ((user.status || 'active') !== 'active') {
                return sendJson(res, 403, { success: false, message: 'Account is suspended. Contact Owner.' });
            }
            addAuditLog(user.mobile, 'USER_LOGIN_SUCCESS', 'User logged in', ip);
            return sendJson(res, 200, {
                success: true,
                user: { name: user.name, mobile: user.mobile, tier: user.tier || 'standard', walletBalance: Number(user.walletBalance) || 0 }
            });
        } catch {
            return sendJson(res, 400, { success: false, message: 'Bad request' });
        }
    }

    if (req.method === 'GET' && urlPath === '/api/user/profile') {
        const mobile = urlObj.searchParams.get('mobile') || '';
        const users = loadUsers();
        const user = users.find(u => u.mobile === mobile);
        if (!user) return sendJson(res, 404, { ok: false, message: 'User not found' });
        const txs = loadTransactions().filter(t => t.mobile === mobile);
        const tasks = loadTasks();
        return sendJson(res, 200, {
            ok: true,
            user: { name: user.name, mobile: user.mobile, tier: user.tier || 'standard', walletBalance: Number(user.walletBalance) || 0, createdAt: user.createdAt },
            transactions: txs.slice(0, 30),
            recentTasks: tasks.slice(0, 10)
        });
    }

    if (req.method === 'POST' && urlPath === '/api/user/change-password') {
        try {
            const { mobile, currentPassword, newPassword } = await readJsonBody(req);
            if (!newPassword || newPassword.length < 4) return sendJson(res, 400, { ok: false, message: 'New password must be at least 4 characters' });
            const users = loadUsers();
            const user = users.find(u => u.mobile === String(mobile || '').trim());
            if (!user || !verifyPassword(currentPassword || '', user.passwordHash)) return sendJson(res, 401, { ok: false, message: 'Current password is incorrect' });
            user.passwordHash = hashPassword(newPassword);
            saveUsers(users);
            addAuditLog(user.mobile, 'USER_PASSWORD_CHANGED', 'User updated password', ip);
            return sendJson(res, 200, { ok: true, message: 'Password updated successfully!' });
        } catch {
            return sendJson(res, 400, { ok: false, message: 'Bad request' });
        }
    }

    // ─── EXAM BOT & EXAM BOT 2 API PROXY ───
    const botMatch = urlPath.match(/^\/(exam-bot2?)\/(submit|list|balance|refresh\/([^/]+)|screenshot\/([^/]+))$/);
    if (botMatch) {
        const botPrefix = botMatch[1];
        const subAction = botMatch[2];

        if (req.method === 'POST' && subAction === 'submit') {
            try {
                const body = await readJsonBody(req);
                const { applicationNumber, type, dob, password, pin, customPhoto } = body;
                if (!applicationNumber || !type) return sendJson(res, 400, { success: false, error: 'Application Number aur Type zaroori hain' });
                const payload = { applicationNumber, type };
                if (type === 'exam') {
                    payload.dob = dob;
                    payload.password = password;
                    if (pin) payload.pin = pin;
                    if (customPhoto) payload.customPhoto = customPhoto;
                }
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), 180000);
                const apiRes = await fetch(`${EXAM_API_BASE}/submit`, {
                    method: 'POST',
                    headers: { 'x-api-key': EXAM_API_KEY, 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                    signal: controller.signal
                });
                clearTimeout(timer);
                const data = await apiRes.json().catch(() => ({}));
                if (apiRes.ok && data.success) {
                    const cfg = loadConfig();
                    const price = type === 'resend'
                        ? cfg.prices.resend
                        : (botPrefix === 'exam-bot2' ? cfg.prices.examWithoutPhoto : cfg.prices.examWithPhoto);
                    const tasks = loadTasks();
                    tasks.unshift({
                        id: data.dbId || Date.now(),
                        bot: botPrefix,
                        application_number: applicationNumber,
                        type,
                        status: data.status || 'pending',
                        amount_deducted: price,
                        photo_source: data.photo_source || null,
                        result_message: '',
                        created_at: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
                    });
                    saveTasks(tasks.slice(0, 100));
                }
                return sendJson(res, apiRes.status, data);
            } catch (err) {
                return sendJson(res, 500, { success: false, error: 'Network error: ' + err.message });
            }
        }

        if (req.method === 'GET' && subAction === 'list') {
            return sendJson(res, 200, { success: true, tasks: loadTasks().filter(t => t.bot === botPrefix), page: 1, totalPages: 1, balance: 0 });
        }

        if (req.method === 'GET' && subAction === 'balance') {
            return sendJson(res, 200, { success: true, balance: 0 });
        }

        if (req.method === 'POST' && subAction.startsWith('refresh/')) {
            const dbId = botMatch[3];
            try {
                const apiRes = await fetch(`${EXAM_API_BASE}/status/${encodeURIComponent(dbId)}`, { headers: { 'x-api-key': EXAM_API_KEY } });
                const data = await apiRes.json().catch(() => ({}));
                if (apiRes.ok && data.success) {
                    const tasks = loadTasks();
                    const idx = tasks.findIndex(t => String(t.id) === String(dbId));
                    if (idx !== -1) {
                        tasks[idx].status = data.status || tasks[idx].status;
                        tasks[idx].result_message = data.message || tasks[idx].result_message;
                        tasks[idx].showDownload = !!data.has_screenshot;
                        tasks[idx].canRefresh = data.can_refresh !== false;
                        saveTasks(tasks);
                    }
                }
                return sendJson(res, apiRes.status, data);
            } catch (err) {
                return sendJson(res, 500, { success: false, error: err.message });
            }
        }

        if (req.method === 'GET' && subAction.startsWith('screenshot/')) {
            const dbId = botMatch[4];
            try {
                const apiRes = await fetch(`${EXAM_API_BASE}/screenshot/${encodeURIComponent(dbId)}`, { headers: { 'x-api-key': EXAM_API_KEY } });
                if (!apiRes.ok) { res.writeHead(404); return res.end('Screenshot available nahi'); }
                const buf = Buffer.from(await apiRes.arrayBuffer());
                res.writeHead(200, {
                    'Content-Type': apiRes.headers.get('content-type') || 'image/png',
                    'Content-Disposition': `attachment; filename="screenshot_${dbId}.png"`
                });
                return res.end(buf);
            } catch {
                res.writeHead(500);
                return res.end('Error fetching screenshot');
            }
        }
    }

    // ─── NUMBER INFO & VEHICLE INFO PROXIES ───
    if (req.method === 'GET' && urlPath === '/api/number-info') {
        const clean = (urlObj.searchParams.get('search') || '').replace(/\D/g, '');
        if (!clean) return sendJson(res, 400, { Status: 'error', message: 'Valid number required' });
        try {
            const cfg = loadConfig();
            const targetUrl = cfg.numberInfoApiUrl.includes('{search}')
                ? cfg.numberInfoApiUrl.replace('{search}', encodeURIComponent(clean))
                : cfg.numberInfoApiUrl + encodeURIComponent(clean);
            const apiRes = await fetch(targetUrl);
            const data = await apiRes.json();
            return sendJson(res, apiRes.status, data);
        } catch (err) {
            return sendJson(res, 500, { Status: 'error', message: err.message });
        }
    }

    if (req.method === 'GET' && urlPath === '/api/vehicle-info') {
        const q = (urlObj.searchParams.get('q') || '').trim().toUpperCase();
        if (!q) return sendJson(res, 400, { status: 'error', message: 'Vehicle number required' });
        try {
            const cfg = loadConfig();
            const targetUrl = cfg.vehicleInfoApiUrl.includes('{q}')
                ? cfg.vehicleInfoApiUrl.replace('{q}', encodeURIComponent(q))
                : cfg.vehicleInfoApiUrl + encodeURIComponent(q);
            const apiRes = await fetch(targetUrl);
            const data = await apiRes.json();
            return sendJson(res, apiRes.status, data);
        } catch (err) {
            return sendJson(res, 500, { status: 'error', message: err.message });
        }
    }

    // ─── STATIC FILE SERVING (BLOCK .json & server.js) ───
    const routeMap = {
        '/': 'login.html',
        '/admin': 'admin.html',
        '/dashboard': 'dashboard.html',
        '/wallet': 'wallet.html',
        '/exam-bot': 'exam-bot.html',
        '/exam-bot2': 'exam-bot2.html',
        '/number-info': 'number-info.html',
        '/vehicle-info': 'vehicle-info.html'
    };
    const safeRel = routeMap[urlPath] || urlPath.replace(/^\/+/, '');
    if (safeRel.endsWith('.json') || safeRel === 'server.js') {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        return res.end('Forbidden');
    }
    const filePath = path.join(ROOT_DIR, safeRel);
    if (!filePath.startsWith(ROOT_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        return res.end('Not Found');
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
    console.log(`RATHORE HUB server running at http://localhost:${PORT}`);
});

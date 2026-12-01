import { createHmac, randomBytes } from 'node:crypto';
import { getConnectionString, getDatabase } from '@netlify/database';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const API_PATHS = ['/users/*', '/donors/*', '/menus/*', '/requests/*'];

export const config = { path: API_PATHS };

const ok = (value) => new Response(JSON.stringify(value), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
});

const message = (code, text) => ok(`${code}::${text}`);
const isBlank = (value) => typeof value !== 'string' || !value.trim();
const validRecord = (record) => record &&
    ['name', 'organisation', 'location', 'bloodgroup', 'rhfactor', 'medicalhistory'].every((key) => !isBlank(record[key]));
const bloodKey = (record) => `${String(record.bloodgroup).trim().toUpperCase()}${String(record.rhfactor).trim()}`;

function getJwtSecret() {
    const configuredSecret = process.env.JWT_SECRET;
    if (configuredSecret && Buffer.byteLength(configuredSecret, 'utf8') >= 32) return configuredSecret;

    const databaseConnection = getConnectionString();
    if (!databaseConnection) throw new Error('Configure JWT_SECRET or Netlify Database for authentication.');
    return createHmac('sha256', databaseConnection).update('BloodBridge JWT signing key v1').digest();
}

function verifySession(token) {
    try {
        const payload = jwt.verify(token || '', getJwtSecret());
        return typeof payload === 'object' && typeof payload.email === 'string' ? payload.email : null;
    } catch {
        return null;
    }
}

async function bodyJson(request) {
    try {
        return await request.json();
    } catch {
        return null;
    }
}

function parseDonor(row) {
    return { ...row, id: Number(row.id) };
}

function remainingInventory(donors, requests) {
    const stock = Object.fromEntries(BLOOD_GROUPS.map((group) => [group, 0]));
    for (const donor of donors) {
        const key = bloodKey(donor);
        if (key in stock) stock[key] += 1;
    }
    for (const request of requests) {
        if (request.status !== 'accepted') continue;
        const key = bloodKey(request);
        if (key in stock) stock[key] = Math.max(0, stock[key] - 1);
    }
    return stock;
}

async function withInventoryLock(db, work) {
    const client = await db.pool.connect();
    try {
        await client.query('BEGIN');
        await client.query('LOCK TABLE donors, requests IN SHARE ROW EXCLUSIVE MODE');
        const result = await work(client);
        await client.query('COMMIT');
        return result;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

async function handleUsers(request, path, db) {
    if (request.method === 'POST' && path === '/signup') {
        const user = await bodyJson(request);
        if (!user || isBlank(user.fullname) || isBlank(user.email) || isBlank(user.password) || !Number.isInteger(Number(user.role)) || Number(user.role) < 1) {
            return message('401', 'Please provide all required account details');
        }

        const email = user.email.trim().toLowerCase();
        const existing = await db.sql`SELECT email FROM users WHERE email = ${email}`;
        if (existing.length) return message('401', 'Email is already registered');

        const password = await bcrypt.hash(user.password, 12);
        await db.sql`INSERT INTO users (email, fullname, role, password) VALUES (${email}, ${user.fullname.trim()}, ${Number(user.role)}, ${password})`;
        return message('200', 'User registered successfully');
    }

    if (request.method === 'POST' && path === '/signin') {
        const credentials = await bodyJson(request);
        if (!credentials || isBlank(credentials.email) || isBlank(credentials.password)) return message('401', 'Enter your email and password');
        const email = credentials.email.trim().toLowerCase();
        const [user] = await db.sql`SELECT email, password FROM users WHERE email = ${email}`;
        if (!user || !(await bcrypt.compare(credentials.password, user.password))) return message('401', 'Invalid credentials');
        const token = jwt.sign({ email }, getJwtSecret(), { expiresIn: '1d' });
        return message('200', token);
    }

    if (request.method === 'POST' && path === '/getfullname') {
        const { csrid } = (await bodyJson(request)) || {};
        const email = verifySession(csrid);
        if (!email) return message('401', 'Session expired');
        const [user] = await db.sql`SELECT fullname FROM users WHERE email = ${email}`;
        return user ? ok(user.fullname) : message('401', 'User not found');
    }

    const recoveryMatch = path.match(/^\/forgetpassword\/(.+)$/);
    if (request.method === 'GET' && recoveryMatch) {
        const email = decodeURIComponent(recoveryMatch[1]).trim().toLowerCase();
        if (!email) return message('401', 'Enter your registered email');
        const [user] = await db.sql`SELECT email, fullname FROM users WHERE email = ${email}`;
        if (!user) return message('401', 'No account was found for that email');
        const { MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD } = process.env;
        if (!MAIL_HOST || !MAIL_USERNAME || !MAIL_PASSWORD) return message('401', 'Password recovery email is not configured');

        const temporaryPassword = randomBytes(9).toString('base64url');
        const transporter = nodemailer.createTransport({
            host: MAIL_HOST,
            port: Number(MAIL_PORT || 587),
            secure: Number(MAIL_PORT || 587) === 465,
            auth: { user: MAIL_USERNAME, pass: MAIL_PASSWORD }
        });
        await transporter.sendMail({
            from: MAIL_USERNAME,
            to: user.email,
            subject: 'BloodBridge temporary password',
            text: `Hello ${user.fullname},\n\nYour temporary BloodBridge password is: ${temporaryPassword}\nPlease sign in and change it after logging in.`
        });
        const password = await bcrypt.hash(temporaryPassword, 12);
        await db.sql`UPDATE users SET password = ${password} WHERE email = ${user.email}`;
        return message('200', 'A temporary password was sent to the registered email');
    }

    return message('401', 'User endpoint not found');
}

async function handleDonors(request, path, db) {
    if (request.method === 'POST' && path === '/insert') {
        const donor = await bodyJson(request);
        if (!validRecord(donor)) return message('401', 'Please complete all donor details');
        await db.sql`INSERT INTO donors (name, organisation, location, bloodgroup, rhfactor, medicalhistory) VALUES (${donor.name.trim()}, ${donor.organisation.trim()}, ${donor.location.trim()}, ${donor.bloodgroup.trim()}, ${donor.rhfactor.trim()}, ${donor.medicalhistory.trim()})`;
        return message('200', 'New donor added successfully');
    }

    if (request.method === 'GET' && path === '/readdonor') {
        const donors = await db.sql`SELECT id, name, organisation, location, bloodgroup, rhfactor, medicalhistory FROM donors ORDER BY id`;
        return ok(donors.map(parseDonor));
    }

    if (request.method === 'GET' && path === '/inventory') {
        const donors = await db.sql`SELECT bloodgroup, rhfactor FROM donors`;
        const inventory = Object.fromEntries(BLOOD_GROUPS.map((group) => [group, 0]));
        for (const donor of donors) {
            const key = bloodKey(donor);
            if (key in inventory) inventory[key] += 1;
        }
        return ok(inventory);
    }

    const donorMatch = path.match(/^\/getdonor\/(\d+)$/);
    if (request.method === 'GET' && donorMatch) {
        const [donor] = await db.sql`SELECT id, name, organisation, location, bloodgroup, rhfactor, medicalhistory FROM donors WHERE id = ${Number(donorMatch[1])}`;
        return donor ? ok(parseDonor(donor)) : message('401', 'Donor not found');
    }

    if (request.method === 'PUT' && path === '/update') {
        const donor = await bodyJson(request);
        if (!donor || !donor.id || !validRecord(donor)) return message('401', 'Please complete all donor details');
        const updated = await db.sql`UPDATE donors SET name = ${donor.name.trim()}, organisation = ${donor.organisation.trim()}, location = ${donor.location.trim()}, bloodgroup = ${donor.bloodgroup.trim()}, rhfactor = ${donor.rhfactor.trim()}, medicalhistory = ${donor.medicalhistory.trim()} WHERE id = ${Number(donor.id)} RETURNING id`;
        return updated.length ? message('200', 'Donor details updated') : message('401', 'Donor not found');
    }

    const deleteMatch = path.match(/^\/delete\/(\d+)$/);
    if (request.method === 'DELETE' && deleteMatch) {
        const deleted = await db.sql`DELETE FROM donors WHERE id = ${Number(deleteMatch[1])} RETURNING id`;
        return deleted.length ? message('200', 'Donor details deleted successfully') : message('401', 'Donor not found');
    }

    return message('401', 'Donor endpoint not found');
}

async function handleMenus(request, path, db) {
    if (request.method !== 'POST') return message('401', 'Menu endpoint not found');
    const menuItems = [
        { mid: 1, menu: 'Donors', icon: '◉' },
        { mid: 2, menu: 'Inventory', icon: '▦' },
        { mid: 3, menu: 'Requests', icon: '↗' }
    ];
    if (path === '/getmenus') return ok(menuItems);
    if (path === '/getmenusbyrole') {
        const { csrid } = (await bodyJson(request)) || {};
        const email = verifySession(csrid);
        if (!email) return message('401', 'Invalid session');
        const [user] = await db.sql`SELECT role FROM users WHERE email = ${email}`;
        if (!user) return message('401', 'User not found');
        const roleMenu = { 1: [1], 2: [2], 3: [3] };
        return ok(menuItems.filter((item) => (roleMenu[user.role] || menuItems.map(({ mid }) => mid)).includes(item.mid)));
    }
    return message('401', 'Menu endpoint not found');
}

async function handleRequests(request, path, db) {
    if (request.method === 'POST' && path === '/insert') {
        const record = await bodyJson(request);
        if (!validRecord(record)) return message('401', 'Please complete all request details');
        const status = await withInventoryLock(db, async (client) => {
            const donors = (await client.query('SELECT bloodgroup, rhfactor FROM donors')).rows;
            const accepted = (await client.query("SELECT bloodgroup, rhfactor, status FROM requests WHERE status = 'accepted'")).rows;
            const available = remainingInventory(donors, accepted)[bloodKey(record)] > 0;
            const result = await client.query(
                'INSERT INTO requests (name, organisation, location, bloodgroup, rhfactor, medicalhistory, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING status',
                [record.name.trim(), record.organisation.trim(), record.location.trim(), record.bloodgroup.trim(), record.rhfactor.trim(), record.medicalhistory.trim(), available ? 'accepted' : 'pending']
            );
            return result.rows[0].status;
        });
        return message('200', `New request added successfully (${status})`);
    }

    if (request.method === 'GET' && path === '/readrequest') {
        const requests = await db.sql`SELECT id, name, organisation, location, bloodgroup, rhfactor, medicalhistory, status FROM requests ORDER BY id`;
        return ok(requests.map((row) => ({ ...row, id: Number(row.id) })));
    }

    if (request.method === 'GET' && path === '/inventory') {
        const donors = await db.sql`SELECT bloodgroup, rhfactor FROM donors`;
        const accepted = await db.sql`SELECT bloodgroup, rhfactor, status FROM requests WHERE status = 'accepted'`;
        return ok(remainingInventory(donors, accepted));
    }

    const getMatch = path.match(/^\/getrequest\/(\d+)$/);
    if (request.method === 'GET' && getMatch) {
        const [record] = await db.sql`SELECT id, name, organisation, location, bloodgroup, rhfactor, medicalhistory, status FROM requests WHERE id = ${Number(getMatch[1])}`;
        return record ? ok({ ...record, id: Number(record.id) }) : message('401', 'Request not found');
    }

    if (request.method === 'PUT' && path === '/update') {
        const record = await bodyJson(request);
        if (!record || !record.id || !validRecord(record)) return message('401', 'Please complete all request details');
        const status = await withInventoryLock(db, async (client) => {
            const { rows } = await client.query('SELECT * FROM requests WHERE id = $1 FOR UPDATE', [Number(record.id)]);
            if (!rows.length) return null;
            const existing = rows[0];
            const donors = (await client.query('SELECT bloodgroup, rhfactor FROM donors')).rows;
            const accepted = (await client.query("SELECT bloodgroup, rhfactor, status FROM requests WHERE status = 'accepted' AND id <> $1", [Number(record.id)])).rows;
            const available = remainingInventory(donors, accepted)[bloodKey(record)] > 0;
            const nextStatus = existing.status === 'accepted' || available ? 'accepted' : 'pending';
            await client.query(
                'UPDATE requests SET name = $1, organisation = $2, location = $3, bloodgroup = $4, rhfactor = $5, medicalhistory = $6, status = $7 WHERE id = $8',
                [record.name.trim(), record.organisation.trim(), record.location.trim(), record.bloodgroup.trim(), record.rhfactor.trim(), record.medicalhistory.trim(), nextStatus, Number(record.id)]
            );
            return nextStatus;
        });
        return status ? message('200', `Request details updated (${status})`) : message('401', 'Request not found');
    }

    const deleteMatch = path.match(/^\/delete\/(\d+)$/);
    if (request.method === 'DELETE' && deleteMatch) {
        const deleted = await db.sql`DELETE FROM requests WHERE id = ${Number(deleteMatch[1])} RETURNING id`;
        return deleted.length ? message('200', 'Request deleted successfully') : message('401', 'Request not found');
    }

    const acceptMatch = path.match(/^\/accept\/(\d+)$/);
    if (request.method === 'PUT' && acceptMatch) {
        const outcome = await withInventoryLock(db, async (client) => {
            const { rows } = await client.query('SELECT * FROM requests WHERE id = $1 FOR UPDATE', [Number(acceptMatch[1])]);
            if (!rows.length) return 'missing';
            const record = rows[0];
            if (record.status === 'accepted') return 'already';
            const donors = (await client.query('SELECT bloodgroup, rhfactor FROM donors')).rows;
            const accepted = (await client.query("SELECT bloodgroup, rhfactor, status FROM requests WHERE status = 'accepted'")).rows;
            if (remainingInventory(donors, accepted)[bloodKey(record)] <= 0) return 'unavailable';
            await client.query("UPDATE requests SET status = 'accepted' WHERE id = $1", [Number(acceptMatch[1])]);
            return 'accepted';
        });
        if (outcome === 'missing') return message('401', 'Request not found');
        if (outcome === 'unavailable') return message('401', 'Insufficient inventory');
        return message('200', outcome === 'already' ? 'Request is already accepted' : 'Request accepted');
    }

    return message('401', 'Request endpoint not found');
}

export default async function handler(request) {
    const { pathname } = new URL(request.url);
    const [resource, ...segments] = pathname.split('/').filter(Boolean);
    const path = `/${segments.join('/')}`;

    try {
        const db = getDatabase();
        if (resource === 'users') return await handleUsers(request, path, db);
        if (resource === 'donors') return await handleDonors(request, path, db);
        if (resource === 'menus') return await handleMenus(request, path, db);
        if (resource === 'requests') return await handleRequests(request, path, db);
        return message('404', 'Not found');
    } catch (error) {
        console.error('BloodBridge API error:', error);
        return ok({ code: '500', message: 'The service is temporarily unavailable.' });
    }
}

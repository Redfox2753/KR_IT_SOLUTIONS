import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {
    getFirestore,
    collection,
    doc,
    addDoc,
    getDoc,
    getDocs,
    query,
    where,
    orderBy,
    serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';

export const firebaseConfig = {
    apiKey: 'AIzaSyBElskcErKDVIK_AayT_9nHnF-4IDQdOOk',
    appId: '1:293050339452:web:2586f6a71f97cb640fb9f9',
    authDomain: 'cellular-temple-h4flp.firebaseapp.com',
    messagingSenderId: '293050339452',
    projectId: 'cellular-temple-h4flp',
    projectNumber: '293050339452',
    storageBucket: 'cellular-temple-h4flp.firebasestorage.app',
    version: '2',
    firestoreDatabaseId: 'kr-it-solutions-db'
};

export const ADMIN_EMAIL = 'kiranpatange692@gmail.com';

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export const OperationType = Object.freeze({
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    LIST: 'list',
    GET: 'get',
    WRITE: 'write'
});

export function isAuthorizedAdmin(user) {
    if (!user || user.email !== ADMIN_EMAIL || user.emailVerified !== true) {
        return false;
    }
    return Array.isArray(user.providerData)
        && user.providerData.some((p) => p && p.providerId === 'google.com');
}

export function handleFirestoreError(error, operationType, path) {
    const u = auth.currentUser;
    const errInfo = {
        error: error instanceof Error ? error.message : String(error),
        operationType,
        path,
        authInfo: {
            userId: u ? u.uid : null,
            email: u ? u.email : null,
            emailVerified: u ? u.emailVerified : null,
            isAnonymous: u ? u.isAnonymous : null,
            tenantId: u ? u.tenantId : null,
            providerInfo: u && Array.isArray(u.providerData)
                ? u.providerData.map((p) => ({
                    providerId: p.providerId,
                    email: p.email
                }))
                : []
        }
    };
    console.error('Firestore Error:', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
}

export function isSafeImageUrl(url) {
    if (typeof url !== 'string' || !url.trim()) return false;
    const s = url.trim();
    return /^https:\/\/[^\s/]+\S*$/.test(s)
        || /^images\/[a-zA-Z0-9._ %()-]+$/.test(s)
        || /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(s);
}

export async function fetchLiveProducts() {
    try {
        const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        const items = [];
        snap.forEach((docSnap) => {
            const d = docSnap.data();
            if (!d || typeof d.name !== 'string' || !isSafeImageUrl(d.imageUrl)) return;
            items.push({
                id: docSnap.id,
                name: d.name,
                category: d.category || 'outdoor',
                tag: d.tag || 'New',
                img: d.imageUrl,
                bannerUrl: isSafeImageUrl(d.bannerUrl) ? d.bannerUrl : '',
                alt: d.name,
                url: `product.html?id=${encodeURIComponent(docSnap.id)}`,
                highlight: d.highlight || '',
                specs: Array.isArray(d.specs) ? d.specs.filter((s) => typeof s === 'string' && s.trim()) : [],
                inStock: typeof d.inStock === 'boolean' ? d.inStock : true,
                priceLabel: typeof d.priceLabel === 'string' ? d.priceLabel.trim() : '',
                hidden: d.hidden === true,
                createdAt: d.createdAt || null,
                updatedAt: d.updatedAt || null,
                isLive: true
            });
        });
        return items;
    } catch (err) {
        console.warn('Could not load live products:', err && err.message ? err.message : err);
        return [];
    }
}

export async function fetchLiveProductById(productId) {
    if (typeof productId !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(productId)) {
        return null;
    }
    const path = `products/${productId}`;
    try {
        const snap = await getDoc(doc(db, 'products', productId));
        if (!snap.exists()) return null;
        const d = snap.data();
        if (!d || typeof d.name !== 'string' || !isSafeImageUrl(d.imageUrl)) return null;
        return {
            id: snap.id,
            name: d.name,
            category: d.category || 'outdoor',
            tag: d.tag || 'New',
            img: d.imageUrl,
            bannerUrl: isSafeImageUrl(d.bannerUrl) ? d.bannerUrl : '',
            highlight: d.highlight || '',
            specs: Array.isArray(d.specs) ? d.specs.filter((s) => typeof s === 'string' && s.trim()) : [],
            inStock: typeof d.inStock === 'boolean' ? d.inStock : true,
            priceLabel: typeof d.priceLabel === 'string' ? d.priceLabel.trim() : '',
            hidden: d.hidden === true
        };
    } catch (err) {
        handleFirestoreError(err, OperationType.GET, path);
    }
}

export async function submitInquiry({ source, name, phone, email = '', subject = '', message }) {
    const cleanSource = source === 'cart' ? 'cart' : 'contact';
    const cleanName = String(name || '').trim().slice(0, 100);
    const cleanPhone = String(phone || '').trim().slice(0, 24);
    const cleanEmail = String(email || '').trim().slice(0, 120);
    const cleanSubject = String(subject || '').trim().slice(0, 120);
    const cleanMessage = String(message || '').trim().slice(0, 2000);

    if (!cleanName || cleanPhone.length < 6 || !cleanMessage) {
        return false;
    }

    try {
        await addDoc(collection(db, 'inquiries'), {
            source: cleanSource,
            name: cleanName,
            phone: cleanPhone,
            email: cleanEmail,
            subject: cleanSubject,
            message: cleanMessage,
            status: 'new',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });
        return true;
    } catch (err) {
        console.warn('Could not save inquiry to inbox:', err && err.message ? err.message : err);
        return false;
    }
}

export async function fetchFeaturedIds() {
    try {
        const snap = await getDoc(doc(db, 'settings', 'home'));
        if (!snap.exists()) return [];
        const d = snap.data();
        if (!d || !Array.isArray(d.featuredIds)) return [];
        return d.featuredIds
            .filter((id) => typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(id))
            .slice(0, 4);
    } catch (err) {
        console.warn('Could not load featured home settings:', err && err.message ? err.message : err);
        return [];
    }
}

export async function fetchMyInvoices(email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) return [];
    const path = 'customerInvoices';
    try {
        const q = query(
            collection(db, 'customerInvoices'),
            where('customerEmail', '==', cleanEmail)
        );
        const snap = await getDocs(q);
        const rows = [];
        snap.forEach((docSnap) => {
            rows.push({ id: docSnap.id, ...docSnap.data() });
        });
        rows.sort((a, b) => String(b.installDate || '').localeCompare(String(a.installDate || '')));
        return rows;
    } catch (err) {
        handleFirestoreError(err, OperationType.LIST, path);
    }
}

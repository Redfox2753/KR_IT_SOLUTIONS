import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {
    getFirestore,
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    orderBy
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
    return Boolean(
        user
        && user.email === ADMIN_EMAIL
        && user.emailVerified === true
    );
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
    return /^https:\/\/[^\s/]+/.test(s)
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
            specs: Array.isArray(d.specs) ? d.specs.filter((s) => typeof s === 'string' && s.trim()) : []
        };
    } catch (err) {
        handleFirestoreError(err, OperationType.GET, path);
    }
}

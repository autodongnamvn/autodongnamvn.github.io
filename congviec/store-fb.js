// Lớp dữ liệu chạy trên Firebase (Auth Google + Firestore)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, signOut } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, getDoc, onSnapshot, query, where, addDoc, setDoc, updateDoc, deleteDoc,
  writeBatch, increment, runTransaction, orderBy, arrayUnion,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

export function createStore(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  auth.languageCode = 'vi';
  let db;
  try {
    db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch (e) {
    db = initializeFirestore(app, {});
  }
  const ref = path => doc(db, ...path.split('/'));
  const col = name => collection(db, ...name.split('/'));
  const snapDocs = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  getRedirectResult(auth).catch(() => {});

  return {
    mode: 'firebase',
    onAuth(cb) {
      return onAuthStateChanged(auth, u => cb(u ? { email: (u.email || '').toLowerCase(), name: u.displayName || '', photo: u.photoURL || '' } : null));
    },
    async signIn() {
      const p = new GoogleAuthProvider();
      p.setCustomParameters({ prompt: 'select_account' });
      // Dùng cửa sổ popup cả trên app cài ở iPhone: kiểu chuyển trang bị Safari chặn lưu phiên
      try { await signInWithPopup(auth, p); }
      catch (e) {
        const c = (e && e.code) || '';
        if (/popup-blocked|operation-not-supported/.test(c)) return signInWithRedirect(auth, p);
        if (/closed-by-user|cancelled-popup/.test(c)) return;
        throw e;
      }
    },
    signOut: () => signOut(auth),
    idToken: () => auth.currentUser ? auth.currentUser.getIdToken() : Promise.resolve(''),
    async get(path) { const s = await getDoc(ref(path)); return s.exists() ? { id: s.id, ...s.data() } : null; },
    // spec: {doc:'a/b'} hoặc {col:'tasks', where:[[f,op,v]...], order:[f,dir]}
    watch(spec, cb, onErr) {
      if (spec.doc) return onSnapshot(ref(spec.doc), s => cb(s.exists() ? { id: s.id, ...s.data() } : null), onErr);
      const parts = (spec.where || []).map(w => where(...w));
      if (spec.order) parts.push(orderBy(...spec.order));
      return onSnapshot(query(col(spec.col), ...parts), s => cb(snapDocs(s)), onErr);
    },
    newId: c => doc(col(c)).id,
    add: async (c, data) => (await addDoc(col(c), data)).id,
    set: (path, data, merge = true) => setDoc(ref(path), data, { merge }),
    update: (path, patch) => updateDoc(ref(path), patch),
    remove: path => deleteDoc(ref(path)),
    inc: n => increment(n),
    union: (...v) => arrayUnion(...v),
    // ops: [{op:'set'|'update'|'delete', path, data}]
    async batch(ops) {
      const b = writeBatch(db);
      for (const o of ops) {
        if (o.op === 'set') b.set(ref(o.path), o.data, { merge: o.merge !== false });
        else if (o.op === 'update') b.update(ref(o.path), o.data);
        else if (o.op === 'delete') b.delete(ref(o.path));
      }
      await b.commit();
    },
    // Tạo các doc nếu doc đầu tiên chưa có (chống tạo trùng việc định kỳ)
    async createIfMissing(ops) {
      return runTransaction(db, async tx => {
        const s = await tx.get(ref(ops[0].path));
        if (s.exists()) return false;
        for (const o of ops) tx.set(ref(o.path), o.data);
        return true;
      });
    },
  };
}

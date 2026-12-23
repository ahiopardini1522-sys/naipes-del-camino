// Conexión de las salas con Firebase (Firestore + acceso anónimo).
(() => {
  const V = '10.12.2', url = m => `https://www.gstatic.com/firebasejs/${V}/firebase-${m}.js`;
  window.baseFirebase = async () => {
    if (!window.FIREBASE_CONFIG) return null;
    const [A, U, F] = await Promise.all([import(url('app')), import(url('auth')), import(url('firestore'))]);
    const app = A.getApps().length ? A.getApp() : A.initializeApp(window.FIREBASE_CONFIG);
    const auth = U.getAuth(app);
    await auth.authStateReady();
    if (!auth.currentUser) await U.signInAnonymously(auth);
    const fs = F.getFirestore(app);
    const foto = s => ({ id: s.id, exists: s.exists(), data: () => s.data() });
    const lista = q => ({ docs: q.docs.map(foto) });
    const doc = p => {
      const d = F.doc(fs, p);
      return { id: d.id, get: async () => foto(await F.getDoc(d)), set: x => F.setDoc(d, x), delete: () => F.deleteDoc(d),
        onSnapshot: (f, e) => F.onSnapshot(d, s => f(foto(s)), e) };
    };
    const collection = p => {
      const c = F.collection(fs, p);
      return { doc: id => doc(p + '/' + id), get: async () => lista(await F.getDocs(c)), onSnapshot: (f, e) => F.onSnapshot(c, q => f(lista(q)), e) };
    };
    // Guarda la jugada solo si nadie guardó antes esa misma versión de la mesa.
    const escribirSala = (p, x) => F.runTransaction(fs, async tr => {
      const d = F.doc(fs, p), s = await tr.get(d);
      if (s.exists() && s.data().v >= x.v) return false;
      tr.set(d, x);
      return true;
    });
    return { doc, collection, escribirSala };
  };
})();

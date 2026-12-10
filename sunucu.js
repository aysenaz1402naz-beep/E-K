// =====================================================================
// EŞİK — SUNUCU BAĞLANTISI
// Uygulamanın geri kalanı Firebase'i doğrudan tanımaz; yalnızca buradaki
// "esikSunucu" nesnesini kullanır. Böylece sunucu değişse bile uygulama
// değişmez, testlerde de gerçek sunucu yerine sahtesi kullanılabilir.
//
// Veriler (Cloud Firestore):
//   kullanicilar/{uid}        → ad, şehir, profil fotoğrafı, favoriler, gezilen
//                                yerler, gitmek istenenler, rotalar, oyunlar
//   yorumlar/{yer}_{uid}      → bir kişinin bir yer için tek yorumu (puan + metin)
//   bildirimler/{otomatik}    → "Bildir" ile gönderilen uygunsuz yorum bildirimleri
// E-posta adresi yalnızca Firebase Authentication'da durur; ayrıca saklanmaz.
// =====================================================================

(function () {
  const SURUM = "13.2.0";
  const KOK = "https://www.gstatic.com/firebasejs/" + SURUM + "/";
  const ayar = window.ESIK_FIREBASE_AYARLARI;

  let hazirlik = null;
  let A = null; // firebase-auth modülü
  let F = null; // firebase-firestore modülü
  let auth = null;
  let db = null;

  function baslat() {
    if (!hazirlik) {
      hazirlik = Promise.all([
        import(KOK + "firebase-app.js"),
        import(KOK + "firebase-auth.js"),
        import(KOK + "firebase-firestore.js")
      ]).then(function ([app, authModulu, fsModulu]) {
        A = authModulu;
        F = fsModulu;
        const uygulama = app.initializeApp(ayar);
        auth = A.getAuth(uygulama);
        auth.languageCode = "tr";
        db = F.getFirestore(uygulama);
      }).catch(function (hata) {
        hazirlik = null;
        throw hata;
      });
    }
    return hazirlik;
  }

  function kullaniciBilgisi(k) {
    if (!k) return null;
    const saglayicilar = k.providerData.map((p) => p.providerId);
    return {
      uid: k.uid,
      eposta: k.email || "",
      dogrulandi: Boolean(k.emailVerified),
      google: saglayicilar.includes("google.com"),
      sifreli: saglayicilar.includes("password"),
      gorunenAd: k.displayName || ""
    };
  }

  const zaman = (z) => (z && typeof z.toMillis === "function" ? z.toMillis() : Number(z) || 0);

  const gercek = {
    kurulu: Boolean(ayar && ayar.apiKey && ayar.projectId),

    oturumuDinle(geriCagir) {
      if (!this.kurulu) { geriCagir(null); return; }
      baslat().then(() => A.onAuthStateChanged(auth, (k) => geriCagir(kullaniciBilgisi(k))))
        .catch(() => geriCagir(null));
    },

    async kayitOl({ ad, eposta, sifre }) {
      await baslat();
      const sonuc = await A.createUserWithEmailAndPassword(auth, eposta, sifre);
      await A.updateProfile(sonuc.user, { displayName: ad });
      try { await A.sendEmailVerification(sonuc.user); } catch (e) { /* sonra yeniden gönderilebilir */ }
      return kullaniciBilgisi(sonuc.user);
    },

    async girisYap(eposta, sifre) {
      await baslat();
      return kullaniciBilgisi((await A.signInWithEmailAndPassword(auth, eposta, sifre)).user);
    },

    async googleIleGiris() {
      await baslat();
      const saglayici = new A.GoogleAuthProvider();
      saglayici.setCustomParameters({ prompt: "select_account" });
      return kullaniciBilgisi((await A.signInWithPopup(auth, saglayici)).user);
    },

    async cikisYap() { await baslat(); await A.signOut(auth); },

    async sifreSifirla(eposta) { await baslat(); await A.sendPasswordResetEmail(auth, eposta); },

    async dogrulamaGonder() { await baslat(); await A.sendEmailVerification(auth.currentUser); },

    async dogrulamayiYenile() {
      await baslat();
      await auth.currentUser.reload();
      return kullaniciBilgisi(auth.currentUser);
    },

    async epostaDegistir(yeniEposta, sifre) {
      await baslat();
      const k = auth.currentUser;
      await A.reauthenticateWithCredential(k, A.EmailAuthProvider.credential(k.email, sifre));
      await A.verifyBeforeUpdateEmail(k, yeniEposta);
    },

    async adGuncelle(ad) {
      await baslat();
      await A.updateProfile(auth.currentUser, { displayName: ad });
    },

    async profilOku(uid) {
      await baslat();
      const belge = await F.getDoc(F.doc(db, "kullanicilar", uid));
      return belge.exists() ? belge.data() : null;
    },

    async profilYaz(uid, veri) {
      await baslat();
      await F.setDoc(F.doc(db, "kullanicilar", uid), { ...veri, guncelleme: F.serverTimestamp() }, { merge: true });
    },

    async yorumlariOku(yer) {
      await baslat();
      const sorgu = F.query(F.collection(db, "yorumlar"), F.where("yer", "==", yer), F.limit(200));
      const sonuc = await F.getDocs(sorgu);
      return sonuc.docs.map((d) => {
        const v = d.data();
        return { id: d.id, yer: v.yer, uid: v.uid, ad: v.ad, puan: v.puan, metin: v.metin, tarih: zaman(v.tarih), duzenleme: zaman(v.duzenleme) };
      });
    },

    async yorumYaz(yer, { ad, puan, metin }, ilkTarih) {
      await baslat();
      const uid = auth.currentUser.uid;
      const veri = { yer, uid, ad, puan, metin, tarih: ilkTarih ? F.Timestamp.fromMillis(ilkTarih) : F.serverTimestamp() };
      if (ilkTarih) veri.duzenleme = F.serverTimestamp();
      await F.setDoc(F.doc(db, "yorumlar", yer + "_" + uid), veri);
    },

    async yorumSil(yer) {
      await baslat();
      await F.deleteDoc(F.doc(db, "yorumlar", yer + "_" + auth.currentUser.uid));
    },

    async yorumBildir(yorumId, neden) {
      await baslat();
      await F.addDoc(F.collection(db, "bildirimler"), { yorum: yorumId, uid: auth.currentUser.uid, neden, tarih: F.serverTimestamp() });
    },

    async benimYorumlarim() {
      await baslat();
      const sonuc = await F.getDocs(F.query(F.collection(db, "yorumlar"), F.where("uid", "==", auth.currentUser.uid)));
      return sonuc.docs.map((d) => ({ id: d.id, ...d.data(), tarih: zaman(d.data().tarih) }));
    },

    // Silmeden önce kimlik yeniden doğrulanır (Firebase'in güvenlik kuralı)
    async hesabiSil(sifre) {
      await baslat();
      const k = auth.currentUser;
      const saglayicilar = k.providerData.map((p) => p.providerId);
      if (saglayicilar.includes("password")) {
        await A.reauthenticateWithCredential(k, A.EmailAuthProvider.credential(k.email, sifre));
      } else {
        await A.reauthenticateWithPopup(k, new A.GoogleAuthProvider());
      }
      const yorumlar = await F.getDocs(F.query(F.collection(db, "yorumlar"), F.where("uid", "==", k.uid)));
      await Promise.all(yorumlar.docs.map((d) => F.deleteDoc(d.ref)));
      await F.deleteDoc(F.doc(db, "kullanicilar", k.uid));
      await A.deleteUser(k);
    }
  };

  // Testler kendi sahte sunucusunu buraya koyabilir
  window.esikSunucu = window.ESIK_SAHTE_SUNUCU || gercek;
})();

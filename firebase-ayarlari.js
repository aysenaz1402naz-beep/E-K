// =====================================================================
// EŞİK — SUNUCU AYARLARI (Firebase)
//
// Hesaplar ve yorumlar Google'ın ücretsiz Firebase hizmetinde tutulur.
// Firebase projesi kurulunca, Firebase konsolundaki "SDK setup and
// configuration" kutusunda görünen bilgiler aşağıya yapıştırılır.
// Bu bilgiler gizli değildir (her Firebase web uygulamasında görünür);
// verileri koruyan şey firestore.rules dosyasındaki güvenlik kurallarıdır.
//
// Ayarlar boş (null) olduğu sürece uygulama çalışır ama üye olma,
// giriş ve yorum yazma kapalıdır.
// =====================================================================

window.ESIK_FIREBASE_AYARLARI = null;
/* Örnek biçim (kurulumda değiştirilecek):
window.ESIK_FIREBASE_AYARLARI = {
  apiKey: "...",
  authDomain: "....firebaseapp.com",
  projectId: "...",
  appId: "..."
};
*/

// Aydınlatma metninde gösterilecek iletişim adresi (veri sorumlusuna ulaşmak için).
window.ESIK_ILETISIM_EPOSTA = "";

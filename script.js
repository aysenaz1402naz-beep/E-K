// =====================================================================
// EŞİK — UYGULAMA KODU
// Veriler (kategoriler, yerler) veri.js dosyasındadır.
//
// Bölümler:
//   1. Yardımcılar
//   2. Yer kartları ve kart fotoğraf galerisi
//   3. Kategori menüsü
//   4. Arama ve filtreleme
//   5. Tüm Yerler ekranı
//   6. Zamanıma Göre Rota
//   7. Yer ayrıntı penceresi
//   8. Geçmişe Açılan Pencere (zaman çizgisi, güven işaretleri, kaynaklar)
//   9. Mini Oyunlar (seçim ekranı, yapboz, eşleştirme)
// =====================================================================


// ---------------------------------------------------------------------
// 1. YARDIMCILAR
// ---------------------------------------------------------------------

const $ = (secici, kok = document) => kok.querySelector(secici);
const $$ = (secici, kok = document) => [...kok.querySelectorAll(secici)];

// Türkçe harfleri aramaya uygun hâle getirir: "İSTANBUL" → "istanbul"
function metniHazirla(metin) {
  return metin
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .trim();
}

function kapakFotografi(yer) {
  return (yer.fotograflar || [])[0] || "";
}

// --- Fotoğraf künyesi ----------------------------------------------------
// Açık lisanslı fotoğraflarda fotoğrafçının adı, lisans ve kaynak bağlantısı
// fotoğrafın hemen altında gösterilir (CC lisanslarının şartı). Bilgiler
// veri.js'teki SITE_KAYNAKLARI "Fotoğraflar" listesinden okunur.
function commonsDosyaAdi(adres) {
  const s = String(adres || "");
  const m = s.match(/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/([^/]+)\//) ||
    s.match(/Special:FilePath\/([^?]+)/) || s.match(/wiki\/File:([^?#]+)/);
  if (!m) return null;
  try { return decodeURIComponent(m[1]).replace(/ /g, "_"); } catch (e) { return m[1]; }
}

let FOTO_KUNYELERI = null;
function fotoKunyesi(adres) {
  if (!FOTO_KUNYELERI) {
    FOTO_KUNYELERI = {};
    const bolum = (typeof SITE_KAYNAKLARI !== "undefined" ? SITE_KAYNAKLARI : []).find((b) => b.tur === "gorsel");
    (bolum ? bolum.kaynaklar : []).forEach(function (k) {
      const ad = commonsDosyaAdi(k.adres);
      const m = k.kunye.match(/^(.+?): .*?Fotoğraf: (.+?)\. Wikimedia Commons, (.+?)\.?$/);
      if (ad && m) FOTO_KUNYELERI[ad] = { konu: m[1], yazar: m[2], lisans: m[3], adres: k.adres };
    });
  }
  return FOTO_KUNYELERI[commonsDosyaAdi(adres)] || null;
}

function fotoKunyeYaz(satir, kunye) {
  if (!satir) return;
  satir.replaceChildren();
  satir.hidden = !kunye;
  if (!kunye) return;
  const baglanti = document.createElement("a");
  baglanti.href = kunye.adres;
  baglanti.target = "_blank";
  baglanti.rel = "noopener noreferrer";
  baglanti.textContent = "Fotoğraf: " + kunye.yazar + " · " + kunye.lisans + " · Wikimedia Commons ↗";
  satir.append(kunye.konu + " — ", baglanti);
}

// --- Fotoğraf hızı -----------------------------------------------------
// Doğrudan Commons adresi açılmazsa (ör. fotoğraf o genişlikten küçükse)
// bir kez eski yoldan (Special:FilePath) dene. Sayfadaki bütün <img>'ler için geçerli.
document.addEventListener("error", function (olay) {
  const resim = olay.target;
  if (!(resim instanceof HTMLImageElement) || resim.dataset.yedekDenendi) return;
  const yedek = yedekFoto(resim.currentSrc || resim.src);
  if (!yedek) return;
  resim.dataset.yedekDenendi = "1";
  resim.removeAttribute("srcset");
  resim.src = yedek;
  olay.stopImmediatePropagation(); // "Fotoğraf yüklenemedi" yazısı erken çıkmasın
}, true);

// Bir fotoğrafı önceden yükler; açılan adresle (gerekirse yedekle) devam eder.
// Arka plan olarak kullanılan fotoğraflarda (manşet, yapboz, giriş) kullanılır.
const yuklenenFotolar = new Map();
function fotoYukle(adres) {
  if (!adres) return Promise.reject(new Error("adres yok"));
  if (yuklenenFotolar.has(adres)) return yuklenenFotolar.get(adres);
  const soz = new Promise(function (coz, reddet) {
    const dene = function (url, yedekVar) {
      const resim = new Image();
      resim.decoding = "async";
      resim.onload = () => coz({ adres: url, genislik: resim.naturalWidth, yukseklik: resim.naturalHeight });
      resim.onerror = function () {
        const yedek = yedekVar && yedekFoto(url);
        if (yedek) dene(yedek, false);
        else reddet(new Error("yüklenemedi"));
      };
      resim.src = url;
    };
    dene(adres, true);
  });
  soz.catch(() => yuklenenFotolar.delete(adres));
  yuklenenFotolar.set(adres, soz);
  return soz;
}

// Kart fotoğrafları: telefona ve bilgisayara uygun boy (500 ya da 960 piksel)
function kartFotografiAyarla(resim, adres, boyutlar) {
  const kucuk = fotoBoyu(adres, 500);
  const buyuk = fotoBoyu(adres, 960);
  resim.removeAttribute("data-yedek-denendi");
  if (kucuk !== buyuk) {
    resim.srcset = kucuk + " 500w, " + buyuk + " 960w";
    resim.sizes = boyutlar || "(max-width: 760px) 75vw, 400px";
  }
  resim.src = kucuk;
}

const telefondaMi = () => window.matchMedia("(max-width: 760px)").matches;

function fotografliYerler() {
  return yerler.filter((yer) => Boolean(kapakFotografi(yer)));
}

function yerBul(ad) {
  return yerler.find((yer) => yer.ad === ad);
}

function karistir(liste) {
  for (let i = liste.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
  return liste;
}

// İnce çizgili simge: svg("<path …/>")
function svg(icerik) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true">' + icerik + "</svg>";
}

const SIMGELER = {
  mimar: '<path d="m5 21 7-18 7 18M8 13h8M10 8h4"/><circle cx="12" cy="4" r="1"/>',
  takvim: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 11h18M7 15h2M13 15h2"/>',
  katman: '<path d="m12 3 10 5-10 5L2 8l10-5Zm-9 10 9 5 9-5M3 18l9 5 9-5"/>',
  konum: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  kurum: '<path d="m2 8 10-5 10 5H2ZM3 21h18M5 10v8M10 10v8M15 10v8M20 10v8"/>',
  kitap: '<path d="M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-6-2-10 1Zm0 0v16"/>',
  belge: '<path d="M5 2h9l5 5v15H5V2Zm9 0v6h5M8 12h8M8 16h8M8 19h6"/>',
  kup: '<path d="m12 2 10 5v11l-10 5-10-5V7l10-5Zm0 10 10-5M12 12 2 7m10 5v11"/>',
  saat: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  oynat: '<path d="m8 4 12 8-12 8V4Z"/>',
  tik: '<path d="M20 6 9 17l-5-5"/>',
  kilit: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  kalp: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  paylas: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>',
  geri: '<path d="M19 12H5m6-6-6 6 6 6"/>',
  solOk: '<path d="m15 18-6-6 6-6"/>',
  sagOk: '<path d="m9 18 6-6-6-6"/>',
  cift: '<path d="m9 17-5-5 5-5M15 7l5 5-5 5"/>',
  ara: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'
};

// Metindeki [1], [2] gibi kaynak numaralarını tıklanabilir düğmeye çevirir.
// Numaraya basınca o kaynağın adını gösteren küçük bir balon açılır.
//   yer: kaynakları hangi yerin listesinden alınacak
function kaynakliMetin(metin, yer) {
  const parca = document.createDocumentFragment();
  let son = 0;
  String(metin).replace(/\s?\[(\d+)\]/g, function (eslesme, numara, konum) {
    parca.append(metin.slice(son, konum));
    const dugme = document.createElement("button");
    dugme.type = "button";
    dugme.className = "kaynak-ref";
    dugme.textContent = numara;
    dugme.setAttribute("aria-label", numara + " numaralı kaynağı göster");
    dugme.title = "Kaynak " + numara;
    dugme.addEventListener("click", (olay) => {
      olay.stopPropagation();
      kaynakBalonu(dugme, yer, Number(numara));
    });
    parca.append(dugme);
    son = konum + eslesme.length;
  });
  parca.append(metin.slice(son));
  return parca;
}

// Ekranın altında birkaç saniye görünen kısa bildirim.
// Açık bir pencere (dialog) varsa onun içine konur, yoksa pencerenin arkasında kalırdı.
function kisaBildirim(metin) {
  document.querySelectorAll(".kisa-bildirim").forEach((b) => b.remove());
  const bildirim = document.createElement("p");
  bildirim.className = "kisa-bildirim";
  bildirim.setAttribute("role", "status");
  bildirim.textContent = metin;
  const acikPencere = [...document.querySelectorAll("dialog[open]")].pop();
  (acikPencere || document.body).append(bildirim);
  setTimeout(() => bildirim.remove(), 3500);
}

// Bir yerin kaynakça sayfasındaki adresi (yeni sekmede açılır)
function kaynakcaAdresi(yer, numara) {
  return "kaynakca.html#" + yerKimligi(yer.ad) + (numara ? "-" + numara : "");
}

// Kaynak balonu: numaranın hemen altında kaynağın künyesini gösterir
const balon = document.createElement("div");
balon.className = "kaynak-balonu";
balon.setAttribute("role", "dialog");
balon.hidden = true;

function kaynakBalonu(dugme, yer, numara) {
  const kaynak = yerKaynaklari(yer)[numara - 1];
  if (!kaynak) return;

  balon.replaceChildren();
  const baslik = document.createElement("strong");
  baslik.textContent = "Kaynak " + numara;
  const kunye = document.createElement("p");
  kunye.textContent = kaynak.kunye;
  const baglanti = document.createElement("a");
  baglanti.href = kaynakcaAdresi(yer, numara);
  baglanti.target = "_blank";
  baglanti.rel = "noopener";
  baglanti.textContent = "Kaynakçada aç ↗";
  balon.append(baslik, kunye, baglanti);

  // Balon, numaranın bulunduğu pencerenin içine konur (pencerelerin üstünde görünsün diye)
  const kap = dugme.closest("dialog") || document.body;
  kap.append(balon);
  balon.hidden = false;

  const d = dugme.getBoundingClientRect();
  const k = kap === document.body ? { top: -window.scrollY, left: -window.scrollX } : kap.getBoundingClientRect();
  const genislik = Math.min(320, window.innerWidth - 24);
  balon.style.width = genislik + "px";
  let sol = d.left - k.left + (kap.scrollLeft || 0) - 20;
  sol = Math.max(8, Math.min(sol, kap.clientWidth - genislik - 8));
  balon.style.left = sol + "px";
  balon.style.top = d.bottom - k.top + (kap === document.body ? 0 : kap.scrollTop) + 8 + "px";
  baglanti.focus({ preventScroll: true });
}

function balonuKapat() {
  balon.hidden = true;
}

document.addEventListener("click", function (olay) {
  if (!balon.hidden && !balon.contains(olay.target)) balonuKapat();
});

// Escape önce balonu kapatsın, pencereyi değil
document.addEventListener("keydown", function (olay) {
  if (olay.key === "Escape" && !balon.hidden) {
    olay.preventDefault();
    olay.stopPropagation();
    balonuKapat();
  }
}, true);
document.addEventListener("cancel", function (olay) {
  if (!balon.hidden) {
    olay.preventDefault();
    balonuKapat();
  }
}, true);

// Sayfa yenilenince (Ctrl+R / F5) kaldığı yerde değil en üstte açılsın
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.addEventListener("load", () => window.scrollTo(0, 0));


// ---------------------------------------------------------------------
// HESAP, FAVORİLER VE PROFİL
// Favoriler, gezilen ve gitmek istenen yerler, kayıtlı rotalar ve oyun
// ilerlemesi kullanıcının hesabında (sunucuda) saklanır. Hesabı olmayan
// kişi bütün içeriği okuyabilir, oyun oynayabilir; ama kaydetmek için
// üye olması gerekir. Sunucuyla konuşma işi sunucu.js'tedir.
// ---------------------------------------------------------------------

const sunucu = window.esikSunucu;

const profil = (function () {
  const bos = () => ({ ad: "", sehir: "", foto: "", favoriler: [], gezilen: [], istenen: [], rotalar: [], oyunlar: { yapboz: 0, eslestirme: 0, bilgi: 0 }, bilgiEnIyi: 0, yapbozYerleri: [], pencere: false });
  let veri = bos();
  let kullanici = null;   // { uid, eposta, dogrulandi, google, sifreli, gorunenAd }
  let yukleniyor = false;
  let hazir = false;      // oturum durumu ilk kez öğrenildi mi
  const dinleyiciler = [];
  let sonTur = null;      // aynı oyun turu iki kez sayılmasın
  let yazmaZamanlayici = null;

  function temizle(v) {
    const t = Object.assign(bos(), v || {});
    t.oyunlar = Object.assign(bos().oyunlar, (v && v.oyunlar) || {});
    ["favoriler", "gezilen", "istenen", "yapbozYerleri"].forEach((k) => { t[k] = (Array.isArray(t[k]) ? t[k] : []).filter((ad) => yerBul(ad)); });
    t.rotalar = Array.isArray(t.rotalar) ? t.rotalar.slice(0, 20) : [];
    return t;
  }

  function haberVer() { dinleyiciler.forEach((f) => f()); }

  function sunucuyaYaz() {
    if (!kullanici) return;
    clearTimeout(yazmaZamanlayici);
    const uid = kullanici.uid;
    yazmaZamanlayici = setTimeout(function () {
      yazmaZamanlayici = null;
      sunucu.profilYaz(uid, veri).catch(() => kisaBildirim("Değişiklik kaydedilemedi. İnternet bağlantını kontrol et."));
    }, 400);
  }

  // Hesap sistemi (Firebase) henüz kurulmadıysa bilgiler bu cihazda saklanır.
  // Hesap sistemi açıldığında ilk girişte hesaba aktarılır (eskiCihazVerisi).
  const cihazModu = !sunucu.kurulu;
  function cihazaYaz() {
    if (!cihazModu) return;
    try {
      localStorage.setItem("esik-profil", JSON.stringify(veri));
      localStorage.setItem("esik-favoriler", JSON.stringify(veri.favoriler));
    } catch (e) { /* depolama kapalıysa yok say */ }
  }
  function kaydet() { cihazaYaz(); sunucuyaYaz(); haberVer(); }

  // Sayfa kapanırken bekleyen kayıt hemen gönderilsin
  function hemenYaz() {
    if (!yazmaZamanlayici || !kullanici) return;
    clearTimeout(yazmaZamanlayici);
    yazmaZamanlayici = null;
    sunucu.profilYaz(kullanici.uid, veri).catch(() => {});
  }
  window.addEventListener("pagehide", hemenYaz);
  document.addEventListener("visibilitychange", () => { if (document.hidden) hemenYaz(); });

  // Bu cihazda eski sürümden kalan (hesapsız) bilgiler ilk girişte hesaba aktarılır
  function eskiCihazVerisi() {
    try {
      const eski = JSON.parse(localStorage.getItem("esik-profil") || "null");
      const eskiFavori = JSON.parse(localStorage.getItem("esik-favoriler") || "null");
      if (!eski && !eskiFavori) return null;
      return temizle(Object.assign({}, eski || {}, { favoriler: eskiFavori || [] }));
    } catch (e) { return null; }
  }
  function eskiCihazVerisiniSil() {
    try { localStorage.removeItem("esik-profil"); localStorage.removeItem("esik-favoriler"); } catch (e) { /* yok say */ }
  }
  const birlesik = (a, b) => [...new Set([...(a || []), ...(b || [])])];

  async function oturumAcildi(k) {
    kullanici = k;
    yukleniyor = true;
    haberVer();
    try {
      let kayit = await sunucu.profilOku(k.uid);
      const eski = eskiCihazVerisi();
      if (!kayit) {
        kayit = Object.assign(bos(), eski || {}, { ad: k.gorunenAd || (eski && eski.ad) || "" });
        kayit.olusturma = new Date().toISOString();
        await sunucu.profilYaz(k.uid, temizle(kayit));
        if (eski) { eskiCihazVerisiniSil(); kisaBildirim("Bu cihazdaki favorilerin ve ilerlemen hesabına aktarıldı."); }
      } else if (eski) {
        ["favoriler", "gezilen", "istenen", "yapbozYerleri"].forEach((alan) => { kayit[alan] = birlesik(kayit[alan], eski[alan]); });
        eskiCihazVerisiniSil();
        await sunucu.profilYaz(k.uid, temizle(kayit));
      }
      if (kullanici !== k) return; // bu arada çıkış yapıldıysa
      veri = temizle(kayit);
      if (!veri.ad && k.gorunenAd) veri.ad = k.gorunenAd;
    } catch (hata) {
      kisaBildirim("Hesap bilgilerin yüklenemedi. İnternet bağlantını kontrol et.");
    }
    yukleniyor = false;
    haberVer();
  }

  if (cihazModu) veri = eskiCihazVerisi() || bos();

  sunucu.oturumuDinle(function (k) {
    hazir = true;
    if (cihazModu) { haberVer(); return; }
    if (k && kullanici && k.uid === kullanici.uid) { kullanici = k; haberVer(); return; }
    if (k) { oturumAcildi(k); return; }
    kullanici = null;
    veri = bos();
    sonTur = null;
    haberVer();
  });

  return {
    get veri() { return veri; },
    get kullanici() { return kullanici; },
    get yukleniyor() { return yukleniyor; },
    get hazir() { return hazir; },
    get girisli() { return Boolean(kullanici); },
    get cihazModu() { return cihazModu; },
    kullaniciGuncelle(k) { if (k && kullanici && k.uid === kullanici.uid) { kullanici = k; haberVer(); } },
    // Hesap gereken bir işlemden önce çağrılır: giriş yoksa giriş penceresini açar
    gerekli(neden) {
      if (kullanici || cihazModu) return true;
      window.girisPenceresi && window.girisPenceresi.ac(neden);
      return false;
    },
    bilgileriGuncelle({ ad, sehir }) {
      if (ad !== undefined) veri.ad = String(ad).trim().slice(0, 30);
      if (sehir !== undefined) veri.sehir = String(sehir).trim().slice(0, 30);
      kaydet();
    },
    fotoDegistir(adres) { veri.foto = adres || ""; kaydet(); },
    favoriMi(yer) { return veri.favoriler.includes(yer.ad); },
    favoriDegistir(yer) {
      if (!this.gerekli("Favorilerini kaydetmek için giriş yap ya da üye ol.")) return false;
      veri.favoriler = this.favoriMi(yer) ? veri.favoriler.filter((ad) => ad !== yer.ad) : [...veri.favoriler, yer.ad];
      kaydet();
      return true;
    },
    gezdiMi(yer) { return veri.gezilen.includes(yer.ad); },
    gezildiDegistir(yer) {
      if (!this.gerekli("Gezdiğin yerleri işaretlemek için giriş yap ya da üye ol.")) return false;
      veri.gezilen = this.gezdiMi(yer) ? veri.gezilen.filter((ad) => ad !== yer.ad) : [...veri.gezilen, yer.ad];
      kaydet();
      return true;
    },
    istiyorMu(yer) { return veri.istenen.includes(yer.ad); },
    istenenDegistir(yer) {
      if (!this.gerekli("Gitmek istediğin yerleri kaydetmek için giriş yap ya da üye ol.")) return false;
      veri.istenen = this.istiyorMu(yer) ? veri.istenen.filter((ad) => ad !== yer.ad) : [...veri.istenen, yer.ad];
      kaydet();
      return true;
    },
    rotaKaydet(rota) {
      if (!this.gerekli("Rotanı kaydetmek için giriş yap ya da üye ol.")) return false;
      veri.rotalar = [rota, ...veri.rotalar].slice(0, 20);
      kaydet();
      return true;
    },
    rotaSil(sira) { veri.rotalar = veri.rotalar.filter((_, i) => i !== sira); kaydet(); },
    // Oyunlar hesapsız da oynanır; ilerleme yalnızca hesap varsa kaydedilir
    oyunBitti(oyun, yerAdi, tur) {
      const anahtar = oyun + ":" + tur;
      if (anahtar === sonTur) return;
      sonTur = anahtar;
      if (!kullanici) { kisaBildirim("Tebrikler! Üye olursan oyun ilerlemen ve rozetlerin kaydedilir."); return; }
      veri.oyunlar[oyun] = (veri.oyunlar[oyun] || 0) + 1;
      if (yerAdi && !veri.yapbozYerleri.includes(yerAdi)) veri.yapbozYerleri.push(yerAdi);
      kaydet();
    },
    bilgiTestiBitti(dogru, toplam, tur) {
      const anahtar = "bilgi:" + tur;
      if (anahtar === sonTur) return;
      sonTur = anahtar;
      if (!kullanici) { kisaBildirim("Üye olursan test sonuçların ve rozetlerin kaydedilir."); return; }
      veri.oyunlar.bilgi = (veri.oyunlar.bilgi || 0) + 1;
      veri.bilgiEnIyi = Math.max(veri.bilgiEnIyi || 0, Math.round((dogru / toplam) * 100));
      kaydet();
    },
    pencereAcildi() { if (kullanici && !veri.pencere) { veri.pencere = true; kaydet(); } },
    dinle(f) { dinleyiciler.push(f); }
  };
})();

// Eski adlarla çalışan yardımcılar (kartlar ve listeler bunları kullanır)
const favoriler = { get size() { return profil.veri.favoriler.length; }, has: (ad) => profil.veri.favoriler.includes(ad), [Symbol.iterator]: () => profil.veri.favoriler[Symbol.iterator]() };
const favoriDinleyicileri = []; // favoriler değişince ekranı güncelleyen işlevler
function favoriMi(yer) { return profil.favoriMi(yer); }
function favoriDegistir(yer) { if (profil.favoriDegistir(yer)) favoriDinleyicileri.forEach((f) => f(yer)); }
profil.dinle(() => favoriDinleyicileri.forEach((f) => f(null)));

// Bir kalp düğmesini yerin favori durumuna göre ayarlar
function kalbiGuncelle(dugme, yer) {
  const favori = favoriMi(yer);
  dugme.setAttribute("aria-pressed", String(favori));
  dugme.setAttribute("aria-label", yer.ad + (favori ? " favorilerinde, çıkarmak için bas" : " — favorilere ekle"));
  dugme.title = favori ? "Favorilerden çıkar" : "Favorilere ekle";
}


// ---------------------------------------------------------------------
// 2. YER KARTLARI VE KART FOTOĞRAF GALERİSİ
// ---------------------------------------------------------------------

const kartAlani = $(".yer-kartlari");
const kartinYeri = new WeakMap(); // kart öğesi → yer kaydı
let gorunenKartlar = [];          // ekrandaki kartlar: { kart, yer }

// Fotoğrafın altındaki noktalar: birden çok fotoğraf varsa aralarında geçiş
function kartGalerisiEkle(alan, resim, yer) {
  const adresler = [...new Set(yer.fotograflar)];
  if (adresler.length < 2) return;

  const kontroller = document.createElement("div");
  kontroller.className = "fotograf-kontrolleri";
  kontroller.setAttribute("role", "group");
  kontroller.setAttribute("aria-label", yer.ad + " fotoğraf seçimi");

  const noktalar = adresler.map(function (adres, sira) {
    const nokta = document.createElement("button");
    nokta.type = "button";
    nokta.className = "fotograf-noktasi";
    nokta.setAttribute("aria-label", (sira + 1) + ". fotoğrafı göster");
    nokta.addEventListener("click", () => goster(sira));
    kontroller.append(nokta);
    return nokta;
  });

  function goster(sira) {
    kartFotografiAyarla(resim, adresler[sira]);
    noktalar.forEach(function (nokta, numara) {
      nokta.setAttribute("aria-pressed", String(numara === sira));
    });
  }

  alan.after(kontroller);
  goster(0);
}

// Tek bir yer kartı oluşturur
function kartOlustur(yer, secenekler = {}) {
  const kart = document.createElement("article");
  kart.className = "yer-karti";
  kartinYeri.set(kart, yer);

  const gorsel = document.createElement("div");
  gorsel.className = "kart-gorseli";

  const bilgi = document.createElement("div");
  bilgi.className = "kart-bilgisi";

  const baslik = document.createElement("h3");
  const detayDugmesi = document.createElement("button");
  detayDugmesi.type = "button";
  detayDugmesi.className = "yer-detay-ac";
  detayDugmesi.textContent = yer.ad;
  baslik.append(detayDugmesi);

  const konum = document.createElement("p");
  konum.className = "konum-satiri";
  konum.innerHTML = svg(SIMGELER.konum) + "<span></span>";
  $("span", konum).textContent = yer.konum;
  bilgi.append(baslik, konum);

  if (secenekler.kategoriGoster) {
    const kategori = document.createElement("p");
    kategori.className = "kart-kategorisi";
    kategori.textContent = yer.kategori;
    bilgi.append(kategori);
  }

  kart.append(gorsel, bilgi);

  const kalp = document.createElement("button");
  kalp.type = "button";
  kalp.className = "kart-favori";
  kalp.innerHTML = svg(SIMGELER.kalp);
  kalbiGuncelle(kalp, yer);
  kalp.addEventListener("click", () => favoriDegistir(yer));
  kart.append(kalp);

  if (kapakFotografi(yer)) {
    const resim = document.createElement("img");
    resim.alt = yer.ad;
    resim.loading = "lazy";
    resim.decoding = "async";
    resim.addEventListener("error", function () {
      gorsel.textContent = "Fotoğraf yüklenemedi";
    });
    kartFotografiAyarla(resim, kapakFotografi(yer));
    gorsel.append(resim);
    kartGalerisiEkle(gorsel, resim, yer);
  } else {
    gorsel.textContent = "Fotoğraf eklenecek";
  }

  return kart;
}

function kartlariGoster(liste, secenekler) {
  gorunenKartlar = liste.map((yer) => ({ yer, kart: kartOlustur(yer, secenekler) }));
  kartAlani.replaceChildren(...gorunenKartlar.map((k) => k.kart));
}

// Ana sayfa: öne çıkan yerler
kartlariGoster(yerler.filter((yer) => yer.oneCikan));


// ---------------------------------------------------------------------
// 3. KATEGORİ MENÜSÜ
// ---------------------------------------------------------------------

const menuDugmesi = $("#menu-dugmesi");
const menuKatmani = $("#menu-katmani");
const menu = $("#kategori-menusu");
const kapatDugmesi = $("#menu-kapat");
const kategoriListesi = $("#kategori-listesi");

let seciliKategori = "";

kategoriler.forEach(function (kategori) {
  const grup = document.createElement("details");
  grup.className = "kategori-grubu";

  const baslik = document.createElement("summary");

  const simge = document.createElement("span");
  simge.className = "kategori-simgesi";
  simge.setAttribute("aria-hidden", "true");
  simge.textContent = kategori.simge;

  const yazi = document.createElement("span");
  yazi.textContent = kategori.ad;

  baslik.append(simge, yazi);

  const altListe = document.createElement("div");
  altListe.className = "alt-kategoriler";

  kategori.alt.forEach(function (altKategori) {
    const dugme = document.createElement("button");
    dugme.type = "button";
    dugme.className = "alt-kategori";
    dugme.textContent = altKategori;
    dugme.setAttribute("aria-pressed", "false");

    dugme.addEventListener("click", function () {
      seciliKategori = altKategori;
      kartlariFiltrele();
      secimleriGuncelle();
      menuyuKapat();
      $("#one-cikanlar").scrollIntoView();
    });

    altListe.append(dugme);
  });

  grup.append(baslik, altListe);
  kategoriListesi.append(grup);
});

// Menü açıkken arka sayfa klavyeyle kullanılmasın
const arkaAlanlar = [$(".ust-menu"), $("main"), $("footer")].filter(Boolean);

function menuyuAc() {
  menuKatmani.hidden = false;
  document.body.classList.add("menu-acik");
  menuDugmesi.setAttribute("aria-expanded", "true");
  arkaAlanlar.forEach((alan) => (alan.inert = true));
  kapatDugmesi.focus();
}

function menuyuKapat() {
  menuKatmani.hidden = true;
  document.body.classList.remove("menu-acik");
  menuDugmesi.setAttribute("aria-expanded", "false");
  arkaAlanlar.forEach((alan) => (alan.inert = false));
  menuDugmesi.focus();
}

menuDugmesi.addEventListener("click", menuyuAc);
kapatDugmesi.addEventListener("click", menuyuKapat);

// Panelin dışındaki karanlık alana basınca kapat
menuKatmani.addEventListener("click", function (olay) {
  if (olay.target === menuKatmani) menuyuKapat();
});

// Escape ile kapat; Tab ile odağı panelin içinde tut
document.addEventListener("keydown", function (olay) {
  if (menuKatmani.hidden) return;

  if (olay.key === "Escape") {
    menuyuKapat();
    return;
  }

  if (olay.key === "Tab") {
    const odaklanabilirler = $$("button, summary", menu)
      .filter((alan) => alan.getClientRects().length > 0);
    const ilk = odaklanabilirler[0];
    const son = odaklanabilirler[odaklanabilirler.length - 1];

    if (olay.shiftKey && document.activeElement === ilk) {
      olay.preventDefault();
      son.focus();
    } else if (!olay.shiftKey && document.activeElement === son) {
      olay.preventDefault();
      ilk.focus();
    }
  }
});


// ---------------------------------------------------------------------
// 4. ARAMA VE FİLTRELEME
// ---------------------------------------------------------------------

const aramaFormu = $(".arama");
const aramaKutusu = $("#arama-kutusu");
const sonucBasligi = $("#yerler-baslik");

const sonucMesaji = document.createElement("p");
sonucMesaji.className = "ikincil-yazi";
sonucMesaji.setAttribute("role", "status");
kartAlani.after(sonucMesaji);

const temizleDugmesi = document.createElement("button");
temizleDugmesi.type = "button";
temizleDugmesi.className = "hesap-dugmesi";
temizleDugmesi.textContent = "Tüm yerleri göster";
temizleDugmesi.hidden = true;
$(".bolum-basligi").append(temizleDugmesi);

// Tüm Yerler ekranındaki süzgeç ve sıralama bu üç kancayı doldurur (bölüm 5b)
let suzgecUygun = () => true;
let suzgecAktif = () => false;
let kartSiralayici = null;

function kartlariFiltrele() {
  const aranan = metniHazirla(aramaKutusu.value);
  let bulunan = 0;

  gorunenKartlar.forEach(function ({ kart, yer }) {
    const metin = metniHazirla($(".kart-bilgisi", kart).textContent);
    const gorunsun =
      metin.includes(aranan) &&
      (!seciliKategori || yer.altKategori === seciliKategori) &&
      suzgecUygun(yer);

    kart.hidden = !gorunsun;
    if (gorunsun) bulunan++;
  });

  if (kartSiralayici) {
    [...gorunenKartlar].sort((a, b) => kartSiralayici(a.yer, b.yer)).forEach((k) => kartAlani.append(k.kart));
  }

  if (seciliKategori) {
    sonucBasligi.textContent = seciliKategori;
  } else if (aranan) {
    sonucBasligi.textContent = "Arama sonuçları";
  } else {
    const ekran = document.body.dataset.ekran;
    sonucBasligi.textContent =
      ekran === "tum-yerler" ? "Tüm Yerler" : ekran === "favoriler" ? "Favorilerim" : "Öne çıkan yerler";
  }

  if (gorunenKartlar.length === 0 && document.body.dataset.ekran === "favoriler") {
    sonucMesaji.textContent = "Henüz favori eklemedin. Beğendiğin bir yerin kalbine (♡) bas, burada görünsün.";
  } else if (bulunan === 0) {
    sonucMesaji.textContent = "Bu seçime uygun bir yer bulunamadı.";
  } else if (aranan || seciliKategori || suzgecAktif()) {
    sonucMesaji.textContent = bulunan + " yer bulundu.";
  } else {
    sonucMesaji.textContent = "";
  }
}

function secimleriGuncelle() {
  $$(".alt-kategori").forEach(function (dugme) {
    dugme.setAttribute("aria-pressed", String(dugme.textContent === seciliKategori));
  });
  temizleDugmesi.hidden = !seciliKategori && !aramaKutusu.value.trim();
}

function filtreleriTemizle() {
  seciliKategori = "";
  aramaKutusu.value = "";
  kartlariFiltrele();
  secimleriGuncelle();
}

aramaKutusu.addEventListener("input", function () {
  kartlariFiltrele();
  secimleriGuncelle();
});

aramaFormu.addEventListener("submit", function (olay) {
  olay.preventDefault();
  kartlariFiltrele();
  $("#one-cikanlar").scrollIntoView();
});

temizleDugmesi.addEventListener("click", filtreleriTemizle);

// Ana sayfadaki kısa kategori düğmeleri
$$(".kategoriler button").forEach(function (dugme) {
  dugme.addEventListener("click", function () {
    seciliKategori = kisaYollar[dugme.textContent.trim()] || "";
    kartlariFiltrele();
    secimleriGuncelle();
    $("#one-cikanlar").scrollIntoView();
  });
});

kartlariFiltrele();
secimleriGuncelle();


// ---------------------------------------------------------------------
// 5. TÜM YERLER EKRANI
// ---------------------------------------------------------------------

const anaSayfaDugmesi = document.createElement("button");
anaSayfaDugmesi.type = "button";
anaSayfaDugmesi.className = "hesap-dugmesi ana-sayfa-donus";
anaSayfaDugmesi.textContent = "← Ana sayfaya dön";
anaSayfaDugmesi.hidden = true;
$(".bolum-basligi").before(anaSayfaDugmesi);

function anaSayfayaDon() {
  delete document.body.dataset.ekran;
  suzgecGizle();
  $$(".manset, .manset-kontrolleri, .rota-serit, .kategoriler, .rota-alani, #one-cikanlar, .ozellikler")
    .forEach((bolum) => (bolum.hidden = false));
  anaSayfaDugmesi.hidden = true;

  seciliKategori = "";
  aramaKutusu.value = "";
  kartlariGoster(yerler.filter((yer) => yer.oneCikan));
  kartlariFiltrele();
  secimleriGuncelle();
  window.scrollTo({ top: 0, behavior: "auto" });
}

anaSayfaDugmesi.addEventListener("click", anaSayfayaDon);

// Liste ekranı: "tum-yerler" (bütün yerler) ya da "favoriler"
function listeEkraniniAc(ekran) {
  anaSayfaDugmesi.hidden = false;
  document.body.dataset.ekran = ekran;

  // Ana sayfaya ait bölümleri gizle (üst menü kalır)
  $$(".manset, .manset-kontrolleri, .rota-serit, .kategoriler, .rota-alani, .ozellikler")
    .forEach((bolum) => (bolum.hidden = true));
  $("#one-cikanlar").hidden = false; // rota ekranından gelindiyse

  seciliKategori = "";
  aramaKutusu.value = "";

  const liste = ekran === "favoriler" ? yerler.filter(favoriMi) : yerler;
  kartlariGoster(liste, { kategoriGoster: true });
  suzgecGoster();
  kartlariFiltrele();
  secimleriGuncelle();
  if (!menuKatmani.hidden) menuyuKapat();

  window.scrollTo({ top: 0, behavior: "auto" });
}

$("#tum-yerler").addEventListener("click", () => listeEkraniniAc("tum-yerler"));


// ---------------------------------------------------------------------
// 5b. TÜM YERLER: SÜZME VE SIRALAMA
// İl, ilçe, tür, gezi süresi ve özelliklere göre süzer; ada, gezi süresine
// ya da kullanıcının konumuna göre sıralar. Yeni il/ilçe/tür eklendikçe
// seçenekler veri.js'ten kendiliğinden oluşur.
// ---------------------------------------------------------------------

const suzgecKutusu = $(".suzgec");
const suzgecAcDugmesi = $(".suzgec-ac");
const suzgecPaneli = $("#suzgec-paneli");
const suzgecSayisi = $(".suzgec-sayi");
const suzgecNotu = $(".suzgec-not");
const secIl = $("#suzgec-il"), secIlce = $("#suzgec-ilce"), secTur = $("#suzgec-tur");
const secSure = $("#suzgec-sure"), secSirala = $("#suzgec-sirala");
const ozellikDugmeleri = $$(".suzgec-ozellikler button");

function yerIli(yer) { const p = String(yer.konum || "").split(","); return (p[p.length - 1] || "").trim(); }
function yerIlcesi(yer) { const p = String(yer.konum || "").split(","); return p.length > 1 ? p[0].trim() : ""; }
const yerOzellikleri = {
  model: (yer) => Boolean(yer.modeller && yer.modeller.length),
  pencere: (yer) => Boolean(yer.gecmis),
  efsane: (yer) => Boolean(yer.efsaneler && (yer.efsaneler.metin || yer.efsaneler.length)),
  saat: (yer) => Boolean(yer.ziyaret && yer.ziyaret.saat)
};
const turkce = (a, b) => a.localeCompare(b, "tr");

function secenekleriDoldur(sec, degerler, hepsi) {
  const onceki = sec.value;
  sec.replaceChildren(new Option(hepsi, ""));
  degerler.forEach((d) => sec.append(new Option(d, d)));
  sec.value = degerler.includes(onceki) ? onceki : "";
}

function ilceleriDoldur() {
  const il = secIl.value;
  const ilceler = [...new Set(yerler.filter((y) => !il || yerIli(y) === il).map(yerIlcesi).filter(Boolean))].sort(turkce);
  secenekleriDoldur(secIlce, ilceler, "Hepsi");
}

secenekleriDoldur(secIl, [...new Set(yerler.map(yerIli).filter(Boolean))].sort(turkce), "Hepsi");
secenekleriDoldur(secTur, [...new Set(yerler.map((y) => y.kategori).filter(Boolean))].sort(turkce), "Hepsi");
ilceleriDoldur();

let konumum = null;

function mesafeKm(a, b) {
  const R = 6371, rad = (x) => x * Math.PI / 180;
  const dE = rad(b.enlem - a.enlem), dB = rad(b.boylam - a.boylam);
  const h = Math.sin(dE / 2) ** 2 + Math.cos(rad(a.enlem)) * Math.cos(rad(b.enlem)) * Math.sin(dB / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function seciliOzellikler() {
  return ozellikDugmeleri.filter((d) => d.getAttribute("aria-pressed") === "true").map((d) => d.dataset.ozellik);
}

function suzgecSayaci() {
  return [secIl.value, secIlce.value, secTur.value, secSure.value].filter(Boolean).length + seciliOzellikler().length;
}

suzgecUygun = function (yer) {
  if (suzgecKutusu.hidden) return true;
  if (secIl.value && yerIli(yer) !== secIl.value) return false;
  if (secIlce.value && yerIlcesi(yer) !== secIlce.value) return false;
  if (secTur.value && yer.kategori !== secTur.value) return false;
  if (secSure.value) {
    const [en, son] = secSure.value.split("-").map(Number);
    const sure = Number(yer.geziSuresi) || 0;
    if (sure < en || sure > son) return false;
  }
  return seciliOzellikler().every((o) => yerOzellikleri[o](yer));
};
suzgecAktif = () => !suzgecKutusu.hidden && suzgecSayaci() > 0;

function siralayiciKur() {
  const sira = secSirala.value;
  const ilkSira = (y) => yerler.indexOf(y);
  if (sira === "ad") kartSiralayici = (a, b) => turkce(a.ad, b.ad);
  else if (sira === "sure-kisa") kartSiralayici = (a, b) => (a.geziSuresi || 0) - (b.geziSuresi || 0) || turkce(a.ad, b.ad);
  else if (sira === "sure-uzun") kartSiralayici = (a, b) => (b.geziSuresi || 0) - (a.geziSuresi || 0) || turkce(a.ad, b.ad);
  else if (sira === "yakin" && konumum) {
    kartSiralayici = (a, b) => (a.harita ? mesafeKm(konumum, a.harita) : 1e9) - (b.harita ? mesafeKm(konumum, b.harita) : 1e9);
  } else kartSiralayici = (a, b) => ilkSira(a) - ilkSira(b);
}

function suzgecUygula() {
  const n = suzgecSayaci();
  suzgecSayisi.hidden = n === 0;
  suzgecSayisi.textContent = n;
  siralayiciKur();
  kartlariFiltrele();
}

suzgecAcDugmesi.addEventListener("click", function () {
  const acik = suzgecPaneli.hidden;
  suzgecPaneli.hidden = !acik;
  suzgecAcDugmesi.setAttribute("aria-expanded", String(acik));
});

secIl.addEventListener("change", () => { ilceleriDoldur(); suzgecUygula(); });
[secIlce, secTur, secSure].forEach((s) => s.addEventListener("change", suzgecUygula));
ozellikDugmeleri.forEach((d) => d.addEventListener("click", function () {
  d.setAttribute("aria-pressed", String(d.getAttribute("aria-pressed") !== "true"));
  suzgecUygula();
}));

secSirala.addEventListener("change", function () {
  suzgecNotu.textContent = "";
  if (secSirala.value !== "yakin") { suzgecUygula(); return; }
  if (!("geolocation" in navigator)) {
    suzgecNotu.textContent = "Bu cihaz konumunu paylaşamıyor; yakınlığa göre sıralanamadı.";
    secSirala.value = "onerilen"; suzgecUygula(); return;
  }
  suzgecNotu.textContent = "Konumun alınıyor… (Konumun yalnız bu cihazda sıralama için kullanılır, kaydedilmez.)";
  navigator.geolocation.getCurrentPosition(function (k) {
    konumum = { enlem: k.coords.latitude, boylam: k.coords.longitude };
    suzgecNotu.textContent = "Sana en yakın yerden en uzağa sıralandı.";
    suzgecUygula();
  }, function () {
    suzgecNotu.textContent = "Konum izni verilmediği için yakınlığa göre sıralanamadı.";
    secSirala.value = "onerilen"; suzgecUygula();
  }, { timeout: 10000, maximumAge: 600000 });
});

function suzgeciSifirla() {
  secIl.value = ""; ilceleriDoldur(); secIlce.value = ""; secTur.value = ""; secSure.value = "";
  ozellikDugmeleri.forEach((d) => d.setAttribute("aria-pressed", "false"));
  secSirala.value = "onerilen"; suzgecNotu.textContent = "";
  suzgecSayisi.hidden = true;
  kartSiralayici = null;
}

$(".suzgec-temizle").addEventListener("click", function () { suzgeciSifirla(); suzgecUygula(); });

function suzgecGoster() { suzgeciSifirla(); suzgecKutusu.hidden = false; }
function suzgecGizle() {
  suzgeciSifirla();
  suzgecKutusu.hidden = true;
  suzgecPaneli.hidden = true;
  suzgecAcDugmesi.setAttribute("aria-expanded", "false");
}

// Üst menüdeki kalp düğmesi: Favorilerim ekranını açar.
// Kartlardaki kalple aynı çizim; en az bir favori varsa içi dolu görünür (sayı yazmaz).
const favoriDugmesi = $("#favoriler-ac");

function favoriSayaciniGuncelle() {
  favoriDugmesi.classList.toggle("favori-var", favoriler.size > 0);
  favoriDugmesi.setAttribute("aria-label", "Favorilerim" + (favoriler.size ? " (" + favoriler.size + " yer)" : ""));
}

favoriDugmesi.addEventListener("click", function () {
  if (profil.gerekli("Favorilerini görmek için giriş yap ya da üye ol.")) listeEkraniniAc("favoriler");
});

favoriDinleyicileri.push(function () {
  favoriSayaciniGuncelle();
  // Kartlardaki kalpler
  gorunenKartlar.forEach(({ kart, yer }) => kalbiGuncelle($(".kart-favori", kart), yer));
  // Favorilerim ekranındaysak listeyi yenile (çıkarılan yer kaybolsun)
  if (document.body.dataset.ekran === "favoriler") {
    kartlariGoster(yerler.filter(favoriMi), { kategoriGoster: true });
    kartlariFiltrele();
  }
});
favoriSayaciniGuncelle();


// ---------------------------------------------------------------------
// 6. ZAMANIMA GÖRE ROTA
// Seçilen süreye sığan en çok yeri gezdiren sırayı bulur.
// Nasıl çalışır:
//   1. Seçilen türlere uyan yerleri aday olarak alır.
//   2. Her yer için tek başına süre = gidiş yolu + gezi süresi (+ dönüş yolu).
//   3. Süreye sığan yerleri en yakından uzağa sıralar.
//   4. Birden fazla yer aynı güne sığıyorsa bunların bütün olası sıralarını dener
//      ve en çok yeri gezdireni "birlikte gezebilirsin" önerisi olarak gösterir.
// Yol süreleri OpenStreetMap yol ağından (OSRM) alınır; internet yoksa kuş uçuşu
// mesafeden tahmin edilir.
// ---------------------------------------------------------------------

// İki nokta arasındaki kuş uçuşu mesafe (km) — haversine formülü
function kusUcusuKm(a, b) {
  const R = 6371; // Dünya'nın yarıçapı (km)
  const rad = (derece) => (derece * Math.PI) / 180;
  const dEnlem = rad(b.enlem - a.enlem);
  const dBoylam = rad(b.boylam - a.boylam);
  const h =
    Math.sin(dEnlem / 2) ** 2 +
    Math.cos(rad(a.enlem)) * Math.cos(rad(b.enlem)) * Math.sin(dBoylam / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Tahmini yol süresi (dakika)
function yolSuresi(a, b, ulasim) {
  const ayar = rotaAyarlari[ulasim];
  const km = kusUcusuKm(a, b) * ayar.yolKatsayisi;
  return Math.round((km / ayar.hiz) * 60 + ayar.ekSure);
}

function sureYazisi(dakika) {
  const saat = Math.floor(dakika / 60);
  const dk = dakika % 60;
  if (!saat) return dk + " dk";
  return saat + " sa" + (dk ? " " + dk + " dk" : "");
}

// Süre tablosu: noktalar arasındaki yol süreleri (dakika).
// noktalar[0] başlangıç, diğerleri yerler. tablo[i][j] = i'den j'ye süre.
// Önce OpenStreetMap yol ağından gerçek süreleri ister (OSRM); internet yoksa
// ya da cevap gelmezse kuş uçuşu tahmine döner.
async function sureTablosu(noktalar, ulasim) {
  const tahmini = () => ({
    kaynak: "tahmin",
    tablo: noktalar.map((a) => noktalar.map((b) => (a === b ? 0 : yolSuresi(a, b, ulasim))))
  });

  if (!navigator.onLine) return tahmini();

  const koordinatlar = noktalar.map((n) => n.boylam + "," + n.enlem).join(";");
  const adres = "https://router.project-osrm.org/table/v1/driving/" + koordinatlar +
    "?annotations=duration,distance";
  const iptal = new AbortController();
  const zaman = setTimeout(() => iptal.abort(), 8000);

  try {
    const yanit = await fetch(adres, { signal: iptal.signal });
    const veri = await yanit.json();
    if (veri.code !== "Ok") throw new Error(veri.code);
    const ayar = rotaAyarlari[ulasim];
    const tablo = veri.durations.map((satir, i) => satir.map(function (saniye, j) {
      if (i === j) return 0;
      if (ulasim === "yuruyerek") {
        // Yürüyüşte yol uzunluğunu yürüme hızına böleriz
        return Math.round((veri.distances[i][j] / 1000 / ayar.hiz) * 60);
      }
      return Math.round(saniye / 60 + ayar.ekSure);
    }));
    return { kaynak: "osrm", tablo };
  } catch (hata) {
    return tahmini();
  } finally {
    clearTimeout(zaman);
  }
}

// En iyi rotayı bulur: { sira: [yer numaraları], toplam, donus, yollar }
//   adaylar   : yer listesi (tabloda 1, 2, 3 … numaralarında)
//   tablo     : sureTablosu'ndan gelen süreler (0 = başlangıç)
function enIyiRota(adaylar, tablo, sureSiniri, donusVar) {
  let enIyi = null;

  function dene(konum, gecenSure, sira, kalanlar) {
    // Bu noktada rotayı bitirmeyi değerlendir
    const donus = donusVar && sira.length ? tablo[konum][0] : 0;
    const toplam = gecenSure + donus;
    if (sira.length && toplam <= sureSiniri) {
      const dahaIyi =
        !enIyi ||
        sira.length > enIyi.sira.length ||
        (sira.length === enIyi.sira.length && toplam < enIyi.toplam);
      if (dahaIyi) enIyi = { sira: sira.slice(), donus, toplam };
    }

    // Sıradaki yeri eklemeyi dene
    kalanlar.forEach(function (n) {
      const yeniSure = gecenSure + tablo[konum][n] + adaylar[n - 1].geziSuresi;
      if (yeniSure > sureSiniri) return; // dönüş eklenmeden bile sığmıyorsa bu dalı bırak
      sira.push(n);
      dene(n, yeniSure, sira, kalanlar.filter((m) => m !== n));
      sira.pop();
    });
  }

  dene(0, 0, [], adaylar.map((_, i) => i + 1));
  if (!enIyi) return null;

  // Okunabilir hâle getir
  let onceki = 0;
  const duraklar = enIyi.sira.map(function (n) {
    const durak = { yer: adaylar[n - 1], yol: tablo[onceki][n], gezi: adaylar[n - 1].geziSuresi };
    onceki = n;
    return durak;
  });
  return { duraklar, donus: enIyi.donus, toplam: enIyi.toplam };
}

// Harita kütüphanesi (Leaflet) yalnızca harita açılınca internetten yüklenir
let leafletSozu = null;
function leafletYukle() {
  if (window.L) return Promise.resolve(window.L);
  if (leafletSozu) return leafletSozu;
  leafletSozu = new Promise(function (tamam, hata) {
    const stil = document.createElement("link");
    stil.rel = "stylesheet";
    stil.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.append(stil);
    const betik = document.createElement("script");
    betik.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    betik.onload = () => (window.L ? tamam(window.L) : hata(new Error("Leaflet yok")));
    betik.onerror = () => { leafletSozu = null; hata(new Error("Leaflet yüklenemedi")); };
    document.head.append(betik);
    setTimeout(() => hata(new Error("zaman aşımı")), 12000);
  });
  return leafletSozu;
}

(function () {
  const form = $("#rota-formu");
  const baslangicSecimi = $("#rota-baslangic");
  const ozelSureAlani = $("#ozel-sure-alani");
  const ozelSure = $("#ozel-sure");
  const olusturDugmesi = $(".rota-olustur");
  const durum = $("#rota-durum");
  const sonuc = $("#rota-sonuc");

  // Hazır başlangıç noktalarını listeye ekle
  const hazirGrup = document.createElement("optgroup");
  hazirGrup.label = "Hazır noktalar";
  baslangicNoktalari.forEach(function (nokta, i) {
    const secenek = document.createElement("option");
    secenek.value = String(i);
    secenek.textContent = nokta.ad;
    hazirGrup.append(secenek);
  });
  baslangicSecimi.append(hazirGrup);
  const konumSecenegi = $('option[value="konum"]', baslangicSecimi);
  let konumum = null; // { enlem, boylam } — "Konumumu kullan" ile alınır

  // "Haritadan seç" seçeneği ve harita paneli
  const haritaSecenegi = document.createElement("option");
  haritaSecenegi.value = "harita";
  haritaSecenegi.textContent = "🗺️ Haritadan seç";
  konumSecenegi.after(haritaSecenegi);

  const haritaPaneli = document.createElement("div");
  haritaPaneli.className = "rota-harita-paneli";
  haritaPaneli.hidden = true;
  haritaPaneli.innerHTML =
    '<div class="rota-harita" aria-label="Başlangıç noktası seçme haritası"></div>' +
    '<p class="rota-harita-ipucu">Haritaya dokunarak başlangıç noktanı seç. İşareti sürükleyerek düzeltebilirsin.</p>';
  baslangicSecimi.after(haritaPaneli);

  let haritaNoktasi = null; // { enlem, boylam } — haritadan seçilen nokta
  let harita = null;
  let haritaIsareti = null;

  function haritaNoktasiniKoy(enlem, boylam) {
    haritaNoktasi = { enlem, boylam };
    haritaSecenegi.textContent = "🗺️ Haritada seçtiğin nokta";
    durum.textContent = "Başlangıç noktan haritadan seçildi. Şimdi rotanı oluşturabilirsin.";
  }

  async function haritayiAc() {
    haritaPaneli.hidden = false;
    if (harita) {
      harita.invalidateSize();
      return;
    }
    durum.textContent = "Harita yükleniyor…";
    try {
      const L = await leafletYukle();
      harita = L.map($(".rota-harita", haritaPaneli)).setView([36.9, 30.9], 9);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları'
      }).addTo(harita);

      // Tarihî yerleri küçük noktalarla göster
      yerler.filter((y) => y.harita).forEach(function (yer) {
        L.circleMarker([yer.harita.enlem, yer.harita.boylam], {
          radius: 6, color: "#a65f49", weight: 2, fillColor: "#fbf6f0", fillOpacity: 1
        }).addTo(harita).bindTooltip(yer.ad);
      });

      harita.on("click", function (olay) {
        const { lat, lng } = olay.latlng;
        if (haritaIsareti) {
          haritaIsareti.setLatLng(olay.latlng);
        } else {
          haritaIsareti = L.marker(olay.latlng, { draggable: true, title: "Başlangıç" }).addTo(harita);
          haritaIsareti.on("dragend", function () {
            const p = haritaIsareti.getLatLng();
            haritaNoktasiniKoy(p.lat, p.lng);
          });
        }
        haritaNoktasiniKoy(lat, lng);
      });
      durum.textContent = "Haritaya dokunarak başlangıç noktanı seç.";
    } catch (hata) {
      haritaPaneli.hidden = true;
      baslangicSecimi.value = "";
      durum.textContent = "Harita yüklenemedi; internet bağlantısı gerekiyor. Listeden hazır bir nokta seçebilirsin.";
    }
  }

  // "Kendim belirle" seçilince dakika kutusu açılır
  function sureAlaniniGuncelle() {
    const ozelSecildi = $('input[name="sure"]:checked', form)?.value === "ozel";
    ozelSureAlani.hidden = !ozelSecildi;
    ozelSure.disabled = !ozelSecildi;
    ozelSure.required = ozelSecildi;
  }

  $$('input[name="sure"]', form).forEach((secenek) =>
    secenek.addEventListener("change", sureAlaniniGuncelle)
  );
  sureAlaniniGuncelle();

  form.addEventListener("submit", function (olay) {
    olay.preventDefault();
    rotaOlustur();
  });

  // "Konumumu kullan" seçilince tarayıcıdan konum iste
  baslangicSecimi.addEventListener("change", function () {
    sonuc.hidden = true;
    if (baslangicSecimi.value === "harita") {
      haritayiAc();
      return;
    }
    haritaPaneli.hidden = true;
    if (baslangicSecimi.value !== "konum" || konumum) return;

    if (!navigator.geolocation) {
      durum.textContent = "Bu tarayıcı konum özelliğini desteklemiyor. Listeden hazır bir nokta seçebilirsin.";
      baslangicSecimi.value = "";
      return;
    }

    konumSecenegi.textContent = "📍 Konum alınıyor…";
    durum.textContent = "Tarayıcı konum izni sorarsa izin verebilirsin.";

    navigator.geolocation.getCurrentPosition(
      function (yanit) {
        konumum = { enlem: yanit.coords.latitude, boylam: yanit.coords.longitude };
        konumSecenegi.textContent = "📍 Konumum (alındı)";
        durum.textContent = "Konumun alındı. Şimdi rotanı oluşturabilirsin.";
      },
      function (hata) {
        konumSecenegi.textContent = "📍 Konumumu kullan";
        baslangicSecimi.value = "";
        durum.textContent =
          hata.code === 1 ? "Konum izni verilmedi. Listeden hazır bir nokta seçebilirsin." :
          hata.code === 3 ? "Konum alınması zaman aşımına uğradı. Tekrar deneyebilirsin." :
          "Konum alınamadı. Listeden hazır bir nokta seçebilirsin.";
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
    );
  });

  // Seçilen başlangıcı koordinata çevir
  function baslangicNoktasi() {
    const deger = baslangicSecimi.value;
    if (deger === "konum") return konumum ? { ad: "Mevcut konumun", ...konumum } : null;
    if (deger === "harita") return haritaNoktasi ? { ad: "Haritada seçtiğin nokta", ...haritaNoktasi } : null;
    if (deger === "") return null;
    return baslangicNoktalari[Number(deger)] || null;
  }

  function haritaBaglantisi(baslangic, rota, ulasim, donusVar) {
    const nokta = (k) => k.enlem + "," + k.boylam;
    const yerler = rota.duraklar.map((d) => nokta(d.yer.harita));
    const hedef = donusVar ? nokta(baslangic) : yerler.pop();
    const adres = new URL("https://www.google.com/maps/dir/");
    adres.searchParams.set("api", "1");
    adres.searchParams.set("origin", nokta(baslangic));
    adres.searchParams.set("destination", hedef);
    if (yerler.length) adres.searchParams.set("waypoints", yerler.join("|"));
    adres.searchParams.set("travelmode", ulasim === "yuruyerek" ? "walking" : "driving");
    return adres.toString();
  }

  function yolTarifi(baslangic, hedefler, ulasim, donusVar) {
    return haritaBaglantisi(baslangic, { duraklar: hedefler.map((yer) => ({ yer })) }, ulasim, donusVar);
  }

  function dugmeOlustur(sinif, yazi, tiklaninca) {
    const d = document.createElement("button");
    d.type = "button";
    d.className = sinif;
    d.textContent = yazi;
    d.addEventListener("click", () => tiklaninca(d));
    return d;
  }

  function baglantiOlustur(sinif, yazi, adres) {
    const a = document.createElement("a");
    a.className = sinif;
    a.href = adres;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = yazi;
    return a;
  }

  // Sonuç: süreye sığan yerler, en yakından uzağa
  function sonucuGoster(baslangic, siganlar, sigmayanlar, birlikte, sure, ulasim, donusVar, kaynak) {
    const parcalar = [];

    const baslik = document.createElement("p");
    baslik.className = "rota-ozet";
    baslik.innerHTML = "<strong></strong> <span></span>";
    baslik.querySelector("strong").textContent =
      sureYazisi(sure) + " içinde gezebileceğin " + siganlar.length + " yer";
    baslik.querySelector("span").textContent = "(" + baslangic.ad + " çıkışlı, en yakından uzağa)";
    parcalar.push(baslik);

    // Keşif rotan haritası: başlangıç + numaralı duraklar
    if (siganlar.length) {
      const haritaKutusu = document.createElement("figure");
      haritaKutusu.className = "rota-sonuc-haritasi";
      haritaKutusu.innerHTML = '<div class="rota-sonuc-harita" role="img"></div><figcaption></figcaption>';
      const sirali = birlikte && birlikte.duraklar.length >= 2 ? birlikte.duraklar.map((d) => d.yer) : siganlar.map((s) => s.yer);
      const tekRota = birlikte && birlikte.duraklar.length >= 2;
      $(".rota-sonuc-harita", haritaKutusu).setAttribute("aria-label",
        "Harita: " + baslangic.ad + " başlangıç, duraklar: " + sirali.map((y, i) => (i + 1) + ". " + y.ad).join(", "));
      $("figcaption", haritaKutusu).textContent = tekRota
        ? "Numaralar aynı gün gezme sırasını gösterir. Çizgiler yalnızca sırayı gösterir, gerçek yol değildir."
        : "Numaralar, başlangıca en yakından uzağa doğru sıralanmış yerleri gösterir.";
      parcalar.push(haritaKutusu);
      leafletYukle().then(function (L) {
        const kutu = $(".rota-sonuc-harita", haritaKutusu);
        if (!kutu.isConnected) return;
        const h = L.map(kutu, { scrollWheelZoom: false });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 18,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları'
        }).addTo(h);
        const isaret = (yazi, sinif) => L.divIcon({ className: "rota-isaret " + sinif, html: "<span>" + yazi + "</span>", iconSize: [30, 30], iconAnchor: [15, 15] });
        const bas = [baslangic.enlem, baslangic.boylam];
        L.marker(bas, { icon: isaret("B", "rota-isaret-bas"), title: baslangic.ad }).addTo(h).bindTooltip("Başlangıç: " + baslangic.ad);
        const noktalar = [bas];
        sirali.forEach(function (y, i) {
          const n = [y.harita.enlem, y.harita.boylam];
          noktalar.push(n);
          L.marker(n, { icon: isaret(i + 1, ""), title: y.ad }).addTo(h).bindTooltip((i + 1) + ". " + y.ad)
            .on("click", () => window.detayAc(y));
        });
        if (tekRota) {
          L.polyline(donusVar ? [...noktalar, bas] : noktalar, { color: "#b0614a", weight: 3, dashArray: "6 8", opacity: .85 }).addTo(h);
        }
        h.fitBounds(L.latLngBounds(noktalar).pad(0.25));
      }).catch(() => haritaKutusu.remove());
    }

    const liste = document.createElement("ol");
    liste.className = "rota-secenek-listesi";
    siganlar.forEach(function (s) {
      const li = document.createElement("li");
      const ad = document.createElement("strong");
      ad.textContent = s.yer.ad;
      const ayrinti = document.createElement("span");
      ayrinti.textContent =
        "Yol " + sureYazisi(s.yol) + " · Gezi " + sureYazisi(s.yer.geziSuresi) +
        (donusVar ? " · Dönüş " + sureYazisi(s.donus) : "") +
        " · Toplam " + sureYazisi(s.toplam);
      const dugmeler = document.createElement("div");
      dugmeler.className = "rota-secenek-dugmeleri";
      dugmeler.append(
        dugmeOlustur("rota-yer-detay", "Yeri incele", (d) => window.detayAc(s.yer, d)),
        baglantiOlustur("rota-yer-detay", "Yol tarifi ↗", yolTarifi(baslangic, [s.yer], ulasim, donusVar))
      );
      li.append(ad, ayrinti, dugmeler);
      liste.append(li);
    });
    parcalar.push(liste);

    // Birden fazla yer aynı güne sığıyorsa öneri
    if (birlikte && birlikte.duraklar.length >= 2) {
      const kutu = document.createElement("details");
      kutu.className = "rota-birlikte";
      const ozet = document.createElement("summary");
      ozet.textContent =
        "Aynı gün " + birlikte.duraklar.length + " yeri birlikte gezebilirsin: " +
        birlikte.duraklar.map((d) => d.yer.ad).join(" → ") +
        " (toplam " + sureYazisi(birlikte.toplam) + ")";
      const adimlar = document.createElement("ol");
      adimlar.className = "rota-adimlari";
      let gecen = 0;
      birlikte.duraklar.forEach(function (d, i) {
        gecen += d.yol;
        const li = document.createElement("li");
        li.className = "rota-yer";
        li.innerHTML = "<strong></strong><span></span>";
        li.querySelector("strong").textContent = (i + 1) + ". " + d.yer.ad;
        li.querySelector("span").textContent =
          "Yol " + sureYazisi(d.yol) + " · Gezi " + sureYazisi(d.gezi) +
          " · Varış: başlangıçtan " + sureYazisi(gecen) + " sonra";
        gecen += d.gezi;
        adimlar.append(li);
      });
      if (donusVar) {
        const li = document.createElement("li");
        li.className = "rota-uc";
        li.innerHTML = "<strong>Dönüş</strong><span></span>";
        li.querySelector("span").textContent = baslangic.ad + " · Yol " + sureYazisi(birlikte.donus);
        adimlar.append(li);
      }
      kutu.append(ozet, adimlar,
        baglantiOlustur("rota-harita", "Bu rotanın yol tarifini aç ↗",
          haritaBaglantisi(baslangic, birlikte, ulasim, donusVar)));
      parcalar.push(kutu);
    }

    if (sigmayanlar.length) {
      const p = document.createElement("p");
      p.className = "rota-sigmayan";
      p.textContent = "Bu süreye sığmayanlar: " +
        sigmayanlar.map((s) => s.yer.ad + " (en az " + sureYazisi(s.toplam) + ")").join(", ");
      parcalar.push(p);
    }

    // Rotayı kaydet: Hesabım > Kayıtlı Rotalarım
    if (siganlar.length) {
      const duraklar = birlikte && birlikte.duraklar.length >= 2 ? birlikte.duraklar.map((d) => d.yer) : [siganlar[0].yer];
      const adres = birlikte && birlikte.duraklar.length >= 2
        ? haritaBaglantisi(baslangic, birlikte, ulasim, donusVar)
        : yolTarifi(baslangic, [siganlar[0].yer], ulasim, donusVar);
      const kaydet = document.createElement("button");
      kaydet.type = "button";
      kaydet.className = "ikincil-dugme rota-kaydet";
      kaydet.textContent = "Rotayı kaydet";
      kaydet.addEventListener("click", function () {
        const kaydedildi = profil.rotaKaydet({
          yerler: duraklar.map((y) => y.ad),
          baslangic: baslangic.ad,
          ulasim: ulasim === "yuruyerek" ? "yürüyerek" : "arabayla",
          sure: sureYazisi(sure),
          adres,
          tarih: new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })
        });
        if (!kaydedildi) return;
        kaydet.disabled = true;
        kaydet.textContent = "Kaydedildi ✓";
        kisaBildirim("Rota Hesabım > Kayıtlı Rotalarım'a kaydedildi.");
      });
      parcalar.push(kaydet);
    }

    const not = document.createElement("p");
    not.className = "rota-not";
    not.textContent = (kaynak === "osrm"
      ? "Yol süreleri OpenStreetMap yol ağından hesaplandı (OSRM); trafik durumunu içermez. "
      : "İnternete bağlanılamadığı için yol süreleri kuş uçuşu mesafeden tahmin edildi. ") +
      "Gezi süreleri yaklaşık değerlerdir. Kesin yol tarifi için \"Yol tarifi\" bağlantısını kullan.";
    parcalar.push(not);

    sonuc.replaceChildren(...parcalar);
    sonuc.hidden = false;
  }

  async function rotaOlustur() {
    sonuc.hidden = true;
    if (!form.reportValidity()) return;

    const baslangic = baslangicNoktasi();
    if (!baslangic) {
      durum.textContent =
        baslangicSecimi.value === "konum" ? "Konumun henüz alınmadı. Biraz bekle ya da listeden hazır bir nokta seç." :
        baslangicSecimi.value === "harita" ? "Haritaya dokunarak bir başlangıç noktası seç." :
        "Önce bir başlangıç noktası seç.";
      baslangicSecimi.focus();
      return;
    }

    const turler = $$('input[name="yer-turu"]:checked', form).map((k) => k.value);
    if (turler.length === 0) {
      durum.textContent = "Gezmek istediğin yer türlerinden en az birini seç.";
      $('input[name="yer-turu"]', form).focus();
      return;
    }

    const sureSecimi = $('input[name="sure"]:checked', form);
    const sure = sureSecimi.value === "ozel" ? Number(ozelSure.value) : Number(sureSecimi.value);
    const ulasim = $('input[name="ulasim"]:checked', form).value;
    const donusVar = $("#rota-donus").checked;

    const uygunAltKategoriler = turler.flatMap((t) => rotaTurleri[t] || []);
    const adaylar = yerler.filter(
      (yer) => yer.harita && uygunAltKategoriler.includes(yer.altKategori)
    );

    if (adaylar.length === 0) {
      durum.textContent = "Seçtiğin türlerde henüz kayıtlı bir yer yok. Başka bir tür seçebilirsin.";
      return;
    }

    // Yol süreleri: başlangıç (0) ve adaylar (1, 2, 3 …) arasındaki tablo
    olusturDugmesi.disabled = true;
    durum.textContent = "Yol süreleri hesaplanıyor…";
    const { kaynak, tablo } = await sureTablosu([baslangic, ...adaylar.map((y) => y.harita)], ulasim);
    olusturDugmesi.disabled = false;

    // Her yer için tek başına gidiş + gezi (+ dönüş) süresi
    const hesaplar = adaylar.map(function (yer, i) {
      const yol = tablo[0][i + 1];
      const donus = donusVar ? tablo[i + 1][0] : 0;
      return { yer, yol, donus, toplam: yol + yer.geziSuresi + donus };
    });

    const siganlar = hesaplar.filter((h) => h.toplam <= sure).sort((a, b) => a.yol - b.yol);
    const sigmayanlar = hesaplar.filter((h) => h.toplam > sure).sort((a, b) => a.toplam - b.toplam);

    if (siganlar.length === 0) {
      durum.textContent =
        "Bu süreye hiçbir yer sığmıyor. En kısa seçenek yaklaşık " + sureYazisi(sigmayanlar[0].toplam) +
        " sürüyor. Daha uzun bir süre seçebilir" +
        (ulasim === "yuruyerek" ? " ya da arabayla gitmeyi deneyebilirsin." : "sin.");
      return;
    }

    // Birden fazla yer aynı güne sığıyor mu? (en çok yeri gezdiren sıra)
    let birlikte = null;
    if (siganlar.length >= 2) {
      // Yalnızca sığan yerlerle küçük bir tablo kur
      const sira = siganlar.map((s) => adaylar.indexOf(s.yer) + 1);
      const altTablo = [0, ...sira].map((i) => [0, ...sira].map((j) => tablo[i][j]));
      birlikte = enIyiRota(siganlar.map((s) => s.yer), altTablo, sure, donusVar);
    }

    durum.textContent = "Rotan hazır.";
    sonucuGoster(baslangic, siganlar, sigmayanlar, birlikte, sure, ulasim, donusVar, kaynak);
    sonuc.scrollIntoView({ block: "nearest" });
  }

  olusturDugmesi.addEventListener("click", rotaOlustur);
})();


// ---------------------------------------------------------------------
// 7. YER AYRINTI PENCERESİ
// ---------------------------------------------------------------------

const detayPenceresi = document.createElement("dialog");
const detay = {
  yer: null,
  fotograflar: [],
  sira: 0,
  acanDugme: null
};

(function () {
  const pencere = detayPenceresi;
  pencere.className = "yer-detay-penceresi";
  pencere.setAttribute("aria-labelledby", "detay-yer-adi");

  const bilgiSatiri = (simge, etiket, deger, sinif) =>
    `<div><dt><span class="detay-bilgi-simgesi" aria-hidden="true"><svg viewBox="0 0 24 24">${SIMGELER[simge]}</svg></span>${etiket}</dt>` +
    `<dd${sinif ? ` class="${sinif}"` : ""}>${deger}</dd></div>`;

  pencere.innerHTML = `
    <div class="detay-ust"></div>

    <div class="detay-galeri">
      <img class="detay-fotograf" alt="">
      <button type="button" class="detay-onceki" aria-label="Önceki fotoğraf" hidden>${svg(SIMGELER.solOk)}</button>
      <button type="button" class="detay-sonraki" aria-label="Sonraki fotoğraf" hidden>${svg(SIMGELER.sagOk)}</button>
      <div class="detay-noktalar" role="group" aria-label="Yer fotoğrafları"></div>
      <p class="detay-foto-hata" role="status" hidden>Fotoğraf yüklenemedi.</p>

      <button type="button" class="detay-kapat" aria-label="Yer listesine dön">${svg(SIMGELER.geri)}</button>

      <div class="detay-sag-dugmeler">
        <button type="button" class="detay-cam-dugme detay-favori">${svg(SIMGELER.kalp)}</button>
        <button type="button" class="detay-cam-dugme detay-paylas" aria-label="Bu yeri paylaş" title="Paylaş">${svg(SIMGELER.paylas)}</button>
      </div>

    </div>
    <p class="detay-foto-kunye" hidden></p>

    <div class="detay-icerik">
      <div class="detay-baslik-satiri">
        <h2 id="detay-yer-adi"></h2>
        <div class="detay-durum-dugmeleri">
          <button type="button" class="detay-istiyorum" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3Z"/></svg><span>Gitmek istiyorum</span></button>
          <button type="button" class="detay-gezdim" aria-pressed="false">${svg(SIMGELER.tik)}<span>Burayı gezdim</span></button>
        </div>
      </div>

      <dl class="detay-bilgiler">
        ${bilgiSatiri("mimar", "Mimarı", "", "detay-mimar")}
        ${bilgiSatiri("takvim", "Yapım / keşif tarihi", "", "detay-tarih")}
        ${bilgiSatiri("katman", "Kategorisi", "", "detay-kategori")}
        ${bilgiSatiri("konum", "Konumu", "", "detay-konum")}
        ${bilgiSatiri("kurum", "UNESCO durumu", "", "detay-unesco")}
      </dl>

      <!-- Tarihçe ve efsaneler: kaynaklı metin eklenince görünür (veri.js: tarihce, efsaneler) -->
      <section class="detay-bolum detay-tarihce" aria-labelledby="detay-tarihce-baslik" hidden>
        <div>
          <h3 id="detay-tarihce-baslik">Tarihsel Geçmiş</h3>
          <p class="detay-tarihce-metni"></p>
          <div class="detay-devami" id="detay-tarihce-devami" hidden></div>
          <button type="button" class="detay-devam-dugmesi" aria-expanded="false" aria-controls="detay-tarihce-devami" hidden><span>Devamını oku</span> <span class="detay-devam-ok" aria-hidden="true">▾</span></button>
          <p class="detay-metin-kaynak detay-tarihce-kaynak"></p>
        </div>
        <button type="button" class="detay-dinle" data-bolum="tarihce" aria-pressed="false">${svg(SIMGELER.oynat)} <span>Tanıtımı dinle</span></button>
      </section>

      <section class="detay-bolum detay-efsaneler" aria-labelledby="detay-efsane-baslik" hidden>
        <div>
          <h3 id="detay-efsane-baslik">Destanlar ve Efsaneler</h3>
          <p class="detay-efsane-metni"></p>
          <div class="detay-devami" id="detay-efsane-devami" hidden></div>
          <button type="button" class="detay-devam-dugmesi" aria-expanded="false" aria-controls="detay-efsane-devami" hidden><span>Devamını oku</span> <span class="detay-devam-ok" aria-hidden="true">▾</span></button>
          <p class="detay-metin-kaynak detay-efsane-kaynak"></p>
        </div>
        <button type="button" class="detay-dinle" data-bolum="efsaneler" aria-pressed="false">${svg(SIMGELER.oynat)} <span>Efsaneyi dinle</span></button>
      </section>

      <button type="button" class="detay-buyuk-dugme detay-3b-ac" hidden>
        ${svg(SIMGELER.kup)} 3B Modeli Görüntüle
      </button>
      <button type="button" class="detay-buyuk-dugme detay-gecmis-ac" title="Güncel görünüm ve geçmiş canlandırması">
        ${svg(SIMGELER.kitap)} Geçmişe Açılan Pencere
      </button>

      <section class="detay-bolum detay-yayinlar" aria-labelledby="detay-yayin-baslik" hidden>
        <h3 id="detay-yayin-baslik">İlgili Yayınlar</h3>
        <div class="detay-yayin-kartlari"></div>
      </section>

      <section class="detay-bolum detay-ziyaret" aria-labelledby="detay-ziyaret-baslik">
        <div>
          <h3 id="detay-ziyaret-baslik">Ziyaret Bilgileri</h3>
          <div class="detay-ziyaret-satiri">${svg(SIMGELER.saat)}<strong>Açılış–kapanış saatleri</strong><span><span class="detay-saat"></span><small class="detay-saat-notu" hidden></small></span></div>
          <div class="detay-ziyaret-satiri">${svg(SIMGELER.konum)}<strong>Adres ve yol tarifi</strong><a class="detay-metin-dugme detay-harita-baglantisi" target="_blank" rel="noopener noreferrer">Haritada gör ↗</a></div>
          <p class="detay-kaynak-notu"></p>
        </div>
        <div class="detay-harita-taslak">${svg(SIMGELER.konum)}<span>Harita ön izlemesi</span><small>Konum eklendiğinde gösterilecek</small></div>
        <iframe class="detay-harita" title="Haritada konum" loading="lazy" referrerpolicy="no-referrer-when-downgrade" hidden></iframe>
      </section>

      <a class="detay-kaynakca-baglantisi" target="_blank" rel="noopener">Bu yerin kaynakçası ↗</a>
    </div>
  `;

  // Üstte ana sayfadaki kemerli logo görünsün
  $(".detay-ust", pencere).append($(".ust-menu .logo").cloneNode(true));

  document.body.append(pencere);

  // "Devamını oku / Daha az göster": tarihçe ve efsanelerin uzun kısmı
  function devamiAc(bolum, ac) {
    const devami = $(".detay-devami", bolum);
    const dugme = $(".detay-devam-dugmesi", bolum);
    devami.hidden = !ac;
    dugme.setAttribute("aria-expanded", String(ac));
    $("span", dugme).textContent = ac ? "Daha az göster" : "Devamını oku";
    $(".detay-devam-ok", dugme).textContent = ac ? "▴" : "▾";
  }
  $$(".detay-devam-dugmesi", pencere).forEach(function (dugme) {
    dugme.addEventListener("click", function () {
      const bolum = dugme.closest(".detay-bolum");
      const acik = dugme.getAttribute("aria-expanded") === "true";
      devamiAc(bolum, !acik);
      // Kapatınca bölümün başı ekranda kalsın
      if (acik) bolum.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  });

  // "Burayı gezdim": Hesabım'daki gezdiğim yerler listesine eklenir
  const gezdimDugmesi = $(".detay-gezdim", pencere);
  const istiyorumDugmesi = $(".detay-istiyorum", pencere);
  istiyorumDugmesi.addEventListener("click", () => profil.istenenDegistir(detay.yer));
  function gezdimGuncelle() {
    if (!detay.yer) return;
    const istiyor = profil.istiyorMu(detay.yer);
    istiyorumDugmesi.setAttribute("aria-pressed", String(istiyor));
    $("span", istiyorumDugmesi).textContent = istiyor ? "Gitmek istediklerimde" : "Gitmek istiyorum";
    const gezdi = profil.gezdiMi(detay.yer);
    gezdimDugmesi.setAttribute("aria-pressed", String(gezdi));
    $("span", gezdimDugmesi).textContent = gezdi ? "Gezdim" : "Burayı gezdim";
    gezdimDugmesi.title = gezdi ? "Gezdiğim yerlerden çıkar" : "Gezdiğim yerlere ekle";
  }
  gezdimDugmesi.addEventListener("click", () => profil.gezildiDegistir(detay.yer));
  profil.dinle(gezdimGuncelle);

  // "Tanıtımı dinle" / "Efsaneyi dinle"
  // 1) Bölümün kaydedilmiş bir ses dosyası varsa (veri.js: sesDosyasi) o çalınır: insan sesi.
  // 2) Yoksa tarayıcının Türkçe sesi okur. Bilgisayardaki en doğal Türkçe ses seçilir:
  //    Edge'in "Natural" sesleri (Emel, Ahmet) > Google Türkçe > diğer Türkçe sesler.
  //    Doğal seslerde paragraf paragraf, ötekilerde cümle cümle okunur (duraklamalar doğal olsun).
  //    Kısaltmalar okunacak biçime çevrilir (MÖ → milattan önce, 161–180 → 161 ile 180).
  const dinleDugmeleri = $$(".detay-dinle", pencere);
  const DINLE_YAZISI = { tarihce: "Tanıtımı dinle", efsaneler: "Efsaneyi dinle" };
  let kayitliSes = null;
  let turkceSesler = [];
  function sesleriYukle() {
    if (!("speechSynthesis" in window)) return;
    turkceSesler = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.toLowerCase().replace("_", "-").startsWith("tr"));
  }
  if ("speechSynthesis" in window) {
    sesleriYukle();
    speechSynthesis.addEventListener("voiceschanged", sesleriYukle);
  }
  function sesPuani(v) {
    const ad = v.name.toLowerCase();
    if (ad.includes("natural")) return 4;
    if (ad.includes("online") || ad.includes("neural")) return 3;
    if (ad.includes("google")) return 2;
    return 1;
  }
  function enIyiSes() {
    if (!turkceSesler.length) sesleriYukle();
    return [...turkceSesler].sort((a, b) => sesPuani(b) - sesPuani(a))[0] || null;
  }
  function okunacakBicim(metin) {
    return String(metin)
      .replace(/\s?\[\d+\]/g, "")
      .replace(/[“”"«»]/g, "")
      .replace(/(?<!\p{L})MÖ(?!\p{L})/gu, "milattan önce")
      .replace(/(?<!\p{L})MS(?!\p{L})/gu, "milattan sonra")
      .replace(/(\d)\s?[–-]\s?(\d)/g, "$1 ile $2")
      .replace(/(\d)\s?km\b/g, "$1 kilometre")
      .replace(/(\d)\s?cm\b/g, "$1 santimetre")
      .replace(/(\d)\s?m\b/g, "$1 metre")
      .replace(/\s+/g, " ")
      .trim();
  }
  function okumaParcalari(yer, bolum, paragrafParagraf) {
    const veri = yer[bolum];
    const parcalar = [bolum === "tarihce" ? yer.ad + "." : "Destanlar ve efsaneler."];
    const ekle = function (metin) {
      const temiz = String(metin).replace(/\s?\[\d+\]/g, "").replace(/[“”"«»]/g, "");
      // Cümle sonlarında ve noktalı virgülde böl; "5. yüzyıl" gibi sıra sayılarında bölme
      const cumleler = paragrafParagraf ? [temiz] : temiz.split(/(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ])|(?<=;)\s+/);
      cumleler.map(okunacakBicim).forEach((c) => { if (c) parcalar.push(c); });
    };
    ekle(veri.metin);
    (veri.devami || []).forEach(function (p) {
      if (p.baslik) parcalar.push(p.baslik + ".");
      ekle(p.metin);
    });
    return parcalar;
  }
  function dinlemeyiDurdur() {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    if (kayitliSes) { kayitliSes.pause(); kayitliSes = null; }
    dinleDugmeleri.forEach(function (d) {
      d.setAttribute("aria-pressed", "false");
      $("span", d).textContent = DINLE_YAZISI[d.dataset.bolum];
    });
  }
  dinleDugmeleri.forEach(function (dugme) {
    dugme.addEventListener("click", function () {
      const bolum = dugme.dataset.bolum;
      const veri = detay.yer && detay.yer[bolum];
      if (!veri) return;
      const caliyordu = dugme.getAttribute("aria-pressed") === "true";
      dinlemeyiDurdur();
      if (caliyordu) return;

      if (veri.sesDosyasi) {
        // Kaydedilmiş insan sesi
        kayitliSes = new Audio(veri.sesDosyasi);
        kayitliSes.addEventListener("ended", dinlemeyiDurdur);
        kayitliSes.addEventListener("error", dinlemeyiDurdur);
        kayitliSes.play().catch(dinlemeyiDurdur);
      } else {
        if (!("speechSynthesis" in window)) return;
        const ses = enIyiSes();
        const dogal = Boolean(ses && sesPuani(ses) >= 3);
        const parcalar = okumaParcalari(detay.yer, bolum, dogal);
        parcalar.forEach(function (parca, i) {
          const okuma = new SpeechSynthesisUtterance(parca);
          okuma.lang = "tr-TR";
          if (ses) okuma.voice = ses;
          okuma.rate = dogal ? 1 : 0.95;
          okuma.pitch = 1;
          if (i === parcalar.length - 1) okuma.onend = dinlemeyiDurdur;
          okuma.onerror = (o) => { if (o.error !== "interrupted" && o.error !== "canceled") dinlemeyiDurdur(); };
          speechSynthesis.speak(okuma);
        });
        dugme.title = ses ? "Ses: " + ses.name : "";
      }
      dugme.setAttribute("aria-pressed", "true");
      $("span", dugme).textContent = "Durdur";
    });
  });
  pencere.addEventListener("close", dinlemeyiDurdur);

  const favoriKalbi = $(".detay-favori", pencere);
  favoriKalbi.addEventListener("click", () => favoriDegistir(detay.yer));
  favoriDinleyicileri.push((yer) => { if (detay.yer) kalbiGuncelle(favoriKalbi, detay.yer); });

  // Paylaş: telefonda paylaşma menüsü açılır; açılamazsa bağlantı kopyalanır.
  // Bağlantının sonundaki #yer-... kısmı, açılınca doğrudan bu yerin sayfasını getirir.
  $(".detay-paylas", pencere).addEventListener("click", async function () {
    const yer = detay.yer;
    // Bilgisayardaki dosyadan açılmışsa (file://) yayın adresi paylaşılır
    const kok = location.protocol === "file:" ? "https://aysenaz1402naz-beep.github.io/E-K/" : location.href.split("#")[0];
    const adres = kok + "#yer-" + yerKimligi(yer.ad);
    const veri = { title: yer.ad + " | EŞİK", text: yer.ad + " (" + yer.konum + ") EŞİK'te:", url: adres };
    if (navigator.share) {
      try { await navigator.share(veri); return; }
      catch (hata) { if (hata && hata.name === "AbortError") return; }
    }
    try {
      await navigator.clipboard.writeText(adres);
      kisaBildirim("Bağlantı kopyalandı. İstediğin yere yapıştırabilirsin.");
    } catch (hata) {
      kisaBildirim("Bağlantı: " + adres);
    }
  });

  const resim = $(".detay-fotograf", pencere);
  const onceki = $(".detay-onceki", pencere);
  const sonraki = $(".detay-sonraki", pencere);
  const noktalar = $(".detay-noktalar", pencere);
  const fotoHata = $(".detay-foto-hata", pencere);
  const fotoKunyeSatiri = $(".detay-foto-kunye", pencere);

  resim.addEventListener("error", function () {
    resim.hidden = true;
    fotoHata.hidden = false;
  });

  function fotografGoster(numara) {
    detay.sira = numara;
    const adet = detay.fotograflar.length;

    onceki.hidden = numara === 0 || adet === 0;
    sonraki.hidden = numara >= adet - 1;

    if (!adet) {
      fotoKunyeSatiri.hidden = true;
      resim.hidden = true;
      fotoHata.textContent = "Bu yerin fotoğrafları henüz eklenmedi.";
      fotoHata.hidden = false;
      return;
    }

    fotoHata.hidden = true;
    fotoHata.textContent = "Fotoğraf yüklenemedi.";
    resim.hidden = false;
    const adres = detay.fotograflar[numara];
    const kunye = fotoKunyesi(adres);
    resim.alt = (kunye && kunye.konu ? kunye.konu : detay.yer.ad) + " — " + (numara + 1) + ". fotoğraf";
    fotoKunyeYaz(fotoKunyeSatiri, kunye);
    resim.removeAttribute("data-yedek-denendi");
    resim.decoding = "async";
    resim.sizes = "(max-width: 760px) 100vw, 900px";
    resim.srcset = fotoBoyu(adres, 960) + " 960w, " + fotoBoyu(adres, 1280) + " 1280w";
    resim.src = fotoBoyu(adres, 960);
    // Sonraki fotoğrafı şimdiden indir: noktaya basınca beklemesin
    const siradakiFoto = detay.fotograflar[(numara + 1) % detay.fotograflar.length];
    if (siradakiFoto) fotoYukle(fotoBoyu(siradakiFoto, telefondaMi() ? 960 : 1280)).catch(() => {});

    $$("button", noktalar).forEach(function (dugme, i) {
      dugme.setAttribute("aria-pressed", String(i === numara));
    });
  }

  window.detayAc = function (yer, acanDugme) {
    detay.yer = yer;
    detay.acanDugme = acanDugme;
    detay.fotograflar = [...new Set(yer.fotograflar || [])];

    $("#detay-yer-adi", pencere).textContent = yer.ad;
    kalbiGuncelle(favoriKalbi, yer);
    gezdimGuncelle();
    $(".detay-kategori", pencere).textContent = yer.kategori;
    $(".detay-konum", pencere).textContent = yer.konum;

    const bilgi = yer.bilgi || {};
    $(".detay-mimar", pencere).replaceChildren(kaynakliMetin(bilgi.mimar || "Kaynakla doğrulanacak", yer));
    $(".detay-tarih", pencere).replaceChildren(kaynakliMetin(bilgi.tarih || "Kaynakla doğrulanacak", yer));
    $(".detay-unesco", pencere).replaceChildren(kaynakliMetin(bilgi.unesco || "Resmî kaynaktan doğrulanacak", yer));

    // Tarihçe, efsaneler: yalnızca kaynaklı metin varsa görünür
    // veri.devami varsa "Devamını oku / Daha az göster" ile açılıp kapanır.
    // [n] numaraları Geçmişe Açılan Pencere'nin kaynak listesine bağlanır (kaynak balonu).
    function kaynakliBolum(veri, metinAlani, kaynakAlani) {
      metinAlani.replaceChildren(kaynakliMetin(veri.metin, yer));
      const bolum = metinAlani.closest(".detay-bolum");
      const devami = $(".detay-devami", bolum);
      const dugme = $(".detay-devam-dugmesi", bolum);
      const paragraflar = veri.devami || [];
      devami.replaceChildren(...paragraflar.map(function (p) {
        const parca = document.createElement("div");
        parca.className = "detay-devami-parca";
        if (p.baslik) {
          const altBaslik = document.createElement("h4");
          altBaslik.textContent = p.baslik;
          parca.append(altBaslik);
        }
        const metin = document.createElement("p");
        metin.append(kaynakliMetin(p.metin, yer));
        parca.append(metin);
        return parca;
      }));
      devamiAc(bolum, false);
      dugme.hidden = paragraflar.length === 0;

      if (veri.kaynak) {
        kaynakAlani.replaceChildren("Kaynak: ");
        const a = document.createElement("a");
        a.href = veri.kaynak.adres;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = veri.kaynak.ad + " ↗";
        kaynakAlani.append(a);
      } else {
        kaynakAlani.replaceChildren("Numaralara dokunarak her bilginin kaynağını görebilirsin. ");
        const a = document.createElement("a");
        a.href = kaynakcaAdresi(yer);
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = "Bütün kaynaklar ↗";
        kaynakAlani.append(a);
      }
    }
    dinlemeyiDurdur();
    $(".detay-tarihce", pencere).hidden = !yer.tarihce;
    if (yer.tarihce) kaynakliBolum(yer.tarihce, $(".detay-tarihce-metni", pencere), $(".detay-tarihce-kaynak", pencere));
    const dinlenebilir = (v) => Boolean(v && (v.sesDosyasi || "speechSynthesis" in window));
    $(".detay-tarihce .detay-dinle", pencere).hidden = !dinlenebilir(yer.tarihce);
    $(".detay-efsaneler .detay-dinle", pencere).hidden = !dinlenebilir(yer.efsaneler);
    $(".detay-efsaneler", pencere).hidden = !yer.efsaneler;
    if (yer.efsaneler) kaynakliBolum(yer.efsaneler, $(".detay-efsane-metni", pencere), $(".detay-efsane-kaynak", pencere));

    // İlgili Yayınlar: boş tür gösterilmez; hiçbiri yoksa bölüm gizlenir
    // Her tür bir kart; kartın içindeki liste kendi içinde aşağı kayar (ince kaydırma çubuğu)
    const yayinTurleri = [["kitaplar", "Kitaplar", "kitap"], ["makaleler", "Makaleler", "belge"], ["dergiler", "Dergiler", "belge"]];
    const yayinlar = yer.yayinlar || {};
    const kartlar = yayinTurleri.filter(([anahtar]) => (yayinlar[anahtar] || []).length).map(function ([anahtar, baslik, simge]) {
      const kart = document.createElement("div");
      kart.className = "detay-yayin-karti";
      kart.innerHTML = svg(SIMGELER[simge]) + '<div><strong></strong><ul class="detay-yayin-liste" tabindex="0"></ul></div>';
      $("strong", kart).textContent = baslik;
      $("ul", kart).setAttribute("aria-label", baslik);
      yayinlar[anahtar].forEach(function (yayin) {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = yayin.adres;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = yayin.ad + " ↗";
        li.append(a);
        $("ul", kart).append(li);
      });
      return kart;
    });
    $(".detay-yayin-kartlari", pencere).replaceChildren(...kartlar);
    $(".detay-yayinlar", pencere).hidden = kartlar.length === 0;

    // 3B model: yalnızca lisanslı model varsa
    $(".detay-3b-ac", pencere).hidden = !(yer.modeller && yer.modeller.length);

    // Ziyaret saatleri (Kültür ve Turizm Bakanlığı)
    const ziyaret = yer.ziyaret || {};
    $(".detay-saat", pencere).textContent = ziyaret.saat
      ? ziyaret.saat + " · gişe " + ziyaret.gise + " · " + ziyaret.gunler
      : "Henüz eklenmedi";
    const saatNotu = $(".detay-saat-notu", pencere);
    saatNotu.textContent = ziyaret.saat
      ? ziyaret.donem + " saatleri; saatler mevsime göre değişir." + (ziyaret.not ? " " + ziyaret.not : "")
      : (ziyaret.not || "");
    saatNotu.hidden = !saatNotu.textContent;
    const kaynakNotu = $(".detay-kaynak-notu", pencere);
    kaynakNotu.replaceChildren();
    if (ziyaret.kaynak) {
      const a = document.createElement("a");
      a.href = ziyaret.adres;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = ziyaret.kaynak + " ↗";
      kaynakNotu.append("Kaynak: Kültür ve Turizm Bakanlığı, ", a, " · son kontrol " + ziyaret.kontrol + ". Gitmeden önce güncel saati kontrol et.");
    }
    kaynakNotu.hidden = !ziyaret.kaynak;

    // Kaynakça: ayrı sekmede, yalnızca bu yerin kaynakları
    const kaynakcaBaglantisi = $(".detay-kaynakca-baglantisi", pencere);
    const kaynakVar = yerKaynaklari(yer).length > 0;
    kaynakcaBaglantisi.hidden = !kaynakVar;
    kaynakcaBaglantisi.href = kaynakcaAdresi(yer);

    // Harita: Google Haritalar'da yer ve küçük harita önizlemesi
    const haritaBaglantisi = $(".detay-harita-baglantisi", pencere);
    const haritaCercevesi = $(".detay-harita", pencere);
    const haritaTaslagi = $(".detay-harita-taslak", pencere);
    if (yer.harita) {
      // Google'da yerin adı aranır (koordinat değil): kullanıcı adı yazınca ne çıkıyorsa o
      const aranan = encodeURIComponent(yer.haritaAdi || yer.ad);
      haritaBaglantisi.href = "https://www.google.com/maps/search/?api=1&query=" + aranan;
      haritaBaglantisi.hidden = false;
      haritaCercevesi.src = "https://maps.google.com/maps?q=" + aranan + "&z=15&output=embed";
      haritaCercevesi.hidden = !navigator.onLine;
      haritaTaslagi.hidden = navigator.onLine;
    } else {
      haritaBaglantisi.hidden = true;
      haritaCercevesi.hidden = true;
      haritaCercevesi.removeAttribute("src");
      haritaTaslagi.hidden = false;
    }

    noktalar.replaceChildren();
    if (detay.fotograflar.length > 1) {
      detay.fotograflar.forEach(function (adres, i) {
        const nokta = document.createElement("button");
        nokta.type = "button";
        nokta.setAttribute("aria-label", (i + 1) + ". fotoğrafı göster");
        nokta.addEventListener("click", () => fotografGoster(i));
        noktalar.append(nokta);
      });
    }

    fotografGoster(0);
    pencere.showModal();
    pencere.scrollTop = 0;
    document.body.classList.add("yer-detay-acik");
  };

  onceki.addEventListener("click", function () {
    if (detay.sira > 0) fotografGoster(detay.sira - 1);
  });

  sonraki.addEventListener("click", function () {
    if (detay.sira < detay.fotograflar.length - 1) fotografGoster(detay.sira + 1);
  });

  $(".detay-kapat", pencere).addEventListener("click", () => pencere.close());

  pencere.addEventListener("close", function () {
    document.body.classList.remove("yer-detay-acik");
    if (detay.acanDugme && detay.acanDugme.isConnected) detay.acanDugme.focus();
  });

  // Karttaki yer adına (veya kartın boş bir yerine) basınca ayrıntıyı aç
  kartAlani.addEventListener("click", function (olay) {
    if (olay.target.closest(".fotograf-kontrolleri")) return;

    const kart = olay.target.closest(".yer-karti");
    if (!kart) return;

    const kontrol = olay.target.closest("button, a, input, select, textarea");
    if (kontrol && !kontrol.matches(".yer-detay-ac")) return;

    const yer = kartinYeri.get(kart);
    if (yer) window.detayAc(yer, $(".yer-detay-ac", kart));
  });
})();


// ---------------------------------------------------------------------
// 7b. YORUMLAR
// Her yer sayfasının altında ziyaretçi yorumları: 1–5 yıldız + yazı.
// Herkes okuyabilir; yazmak için e-postası doğrulanmış bir hesap gerekir.
// Bir kişi bir yere tek yorum yazar (sonradan düzenleyebilir ya da silebilir).
// Uygunsuz yorumlar "Bildir" ile proje ekibine iletilir. Yorumlar ziyaretçi
// görüşüdür; kaynak olarak kullanılmaz.
// ---------------------------------------------------------------------

// Basit içerik süzgeci: küfür/hakaret, bağlantı ve kişisel iletişim bilgisi engellenir
const yorumSuzgeci = (function () {
  const YASAK = ["amk", "aq", "amq", "amına", "amina", "ananı", "anani", "orospu", "oç", "piç", "pic", "siktir", "sikerim", "sikeyim", "sikik", "yarrak", "yarak", "götveren", "pezevenk", "kahpe", "ibne", "gavat", "şerefsiz", "serefsiz", "haysiyetsiz", "gerizekalı", "gerizekali", "salak", "aptal", "mal", "dangalak", "ahmak", "lan", "fuck", "shit", "bitch"];
  const sade = (m) => m.toLocaleLowerCase("tr-TR").replace(/[^a-zçğıöşü0-9\s]/g, " ").replace(/(.)\1{2,}/g, "$1$1");
  return function (metin) {
    const t = String(metin || "").trim();
    if (t.length < 3) return "Yorumun en az 3 karakter olmalı.";
    if (t.length > 1000) return "Yorumun en fazla 1000 karakter olabilir.";
    if (/https?:\/\/|www\.|\.(com|net|org|tr)\b/i.test(t)) return "Yorumlara bağlantı eklenemez.";
    if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(t) || /(\+?90|0)?\s*5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/.test(t)) return "Güvenliğin için yoruma e-posta adresi ya da telefon numarası yazma.";
    const kelimeler = sade(t).split(/\s+/);
    if (kelimeler.some((k) => YASAK.includes(k))) return "Yorumunda uygun olmayan bir kelime var. Lütfen düzeltip yeniden gönder.";
    return "";
  };
})();

const yorumlar = (function () {
  const pencere = detayPenceresi;
  const bolum = document.createElement("section");
  bolum.className = "detay-bolum detay-yorumlar";
  bolum.setAttribute("aria-labelledby", "detay-yorum-baslik");
  bolum.hidden = false;
  bolum.innerHTML = `
    <div class="yorum-ust">
      <div>
        <h3 id="detay-yorum-baslik">Yorumlar</h3>
        <p class="yorum-alt-baslik">Ziyaret deneyimlerini paylaş.</p>
      </div>
      <p class="yorum-ozet" aria-live="polite"></p>
    </div>
    <ul class="yorum-listesi"></ul>
    <p class="yorum-durum" role="status"></p>
    <div class="yorum-yaz"></div>
    <p class="yorum-not">Yorumları herkes okuyabilir; yazmak için hesap gerekir. Yorumlar ziyaretçilerin kişisel görüşüdür, bilgi kaynağı değildir. Uygunsuz bir yorum görürsen "Bildir"e bas.</p>
  `;
  $(".detay-kaynakca-baglantisi", pencere).before(bolum);

  // Başlığın yanında ortalama puan
  const puanRozeti = document.createElement("button");
  puanRozeti.type = "button";
  puanRozeti.className = "detay-puan";
  puanRozeti.hidden = true;
  puanRozeti.addEventListener("click", () => bolum.scrollIntoView({ behavior: "smooth", block: "start" }));
  $("#detay-yer-adi", pencere).after(puanRozeti);

  const liste = $(".yorum-listesi", bolum);
  const durum = $(".yorum-durum", bolum);
  const yazAlani = $(".yorum-yaz", bolum);
  let yer = null;
  let kayitlar = [];
  let duzenleniyor = false;
  let istek = 0;
  const bildirilenler = new Set();

  const yildizlar = (puan) => "★★★★★".slice(0, puan) + "☆☆☆☆☆".slice(0, 5 - puan);
  const tarihYazisi = (ms) => (ms ? new Date(ms).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }) : "az önce");

  function benimYorumum() {
    const k = profil.kullanici;
    return k ? kayitlar.find((y) => y.uid === k.uid) : null;
  }

  function ozetCiz() {
    const ozet = $(".yorum-ozet", bolum);
    if (!kayitlar.length) {
      ozet.textContent = "";
      puanRozeti.hidden = true;
      return;
    }
    const ort = kayitlar.reduce((t, y) => t + y.puan, 0) / kayitlar.length;
    const yazi = ort.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    ozet.innerHTML = '<span class="yorum-ozet-puan"></span> <span class="yildizlar" aria-hidden="true"></span> <small></small>';
    $(".yorum-ozet-puan", ozet).textContent = yazi;
    $(".yildizlar", ozet).textContent = yildizlar(Math.round(ort));
    $("small", ozet).textContent = "(" + kayitlar.length + " yorum)";
    ozet.setAttribute("aria-label", "Ortalama puan " + yazi + ", " + kayitlar.length + " yorum");
    puanRozeti.hidden = false;
    puanRozeti.textContent = "★ " + yazi + " · " + kayitlar.length + " yorum";
    puanRozeti.setAttribute("aria-label", "Ortalama puan " + yazi + ", " + kayitlar.length + " yorum. Yorumlara git.");
  }

  function yorumOgesi(y) {
    const li = document.createElement("li");
    li.className = "yorum";
    const benim = profil.kullanici && y.uid === profil.kullanici.uid;
    li.innerHTML = '<span class="yorum-avatar" aria-hidden="true"></span><div class="yorum-govde"><div class="yorum-bas"><strong></strong><span class="yildizlar"></span><time></time></div><p class="yorum-metin"></p><div class="yorum-islemler"></div></div>';
    $(".yorum-avatar", li).textContent = (y.ad || "?").charAt(0).toLocaleUpperCase("tr-TR");
    $("strong", li).textContent = y.ad + (benim ? " (sen)" : "");
    $(".yildizlar", li).textContent = yildizlar(y.puan);
    $(".yildizlar", li).setAttribute("aria-label", y.puan + " yıldız");
    $("time", li).textContent = tarihYazisi(y.tarih) + (y.duzenleme ? " · düzenlendi" : "");
    $(".yorum-metin", li).textContent = y.metin;
    const islemler = $(".yorum-islemler", li);
    if (benim) {
      const duzenle = document.createElement("button");
      duzenle.type = "button";
      duzenle.className = "metin-dugme";
      duzenle.textContent = "Düzenle";
      duzenle.addEventListener("click", () => { duzenleniyor = true; yazAlaniCiz(); $("textarea", yazAlani).focus(); });
      const sil = document.createElement("button");
      sil.type = "button";
      sil.className = "metin-dugme";
      sil.textContent = "Sil";
      sil.addEventListener("click", function () {
        if (sil.dataset.onay !== "1") { sil.dataset.onay = "1"; sil.textContent = "Silmek için yeniden bas"; return; }
        sil.disabled = true;
        sunucu.yorumSil(yer.kimlik).then(function () {
          kayitlar = kayitlar.filter((x) => x !== y);
          duzenleniyor = false;
          ciz();
          kisaBildirim("Yorumun silindi.");
        }).catch(() => { sil.disabled = false; durum.textContent = "Yorum silinemedi. İnternet bağlantını kontrol et."; });
      });
      islemler.append(duzenle, sil);
    } else if (bildirilenler.has(y.id)) {
      const not = document.createElement("small");
      not.textContent = "Bildirildi, teşekkürler.";
      islemler.append(not);
    } else {
      const bildir = document.createElement("button");
      bildir.type = "button";
      bildir.className = "metin-dugme yorum-bildir";
      bildir.textContent = "Bildir";
      bildir.addEventListener("click", () => bildirimFormu(y, islemler));
      islemler.append(bildir);
    }
    return li;
  }

  function bildirimFormu(y, kutu) {
    if (!profil.gerekli("Bir yorumu bildirmek için giriş yap.")) return;
    const form = document.createElement("form");
    form.className = "yorum-bildirim";
    form.innerHTML = '<label>Neden bildiriyorsun? <select><option>Hakaret ya da küfür</option><option>Yanlış ya da yanıltıcı bilgi</option><option>Reklam ya da istenmeyen içerik</option><option>Kişisel bilgi içeriyor</option><option>Diğer</option></select></label><button type="submit" class="ikincil-dugme">Gönder</button><button type="button" class="metin-dugme">Vazgeç</button>';
    form.addEventListener("submit", function (o) {
      o.preventDefault();
      $("button[type=submit]", form).disabled = true;
      sunucu.yorumBildir(y.id, $("select", form).value).then(function () {
        bildirilenler.add(y.id);
        ciz();
        kisaBildirim("Bildirimin proje ekibine iletildi.");
      }).catch(() => { $("button[type=submit]", form).disabled = false; durum.textContent = "Bildirim gönderilemedi."; });
    });
    $("button[type=button]", form).addEventListener("click", () => ciz());
    kutu.replaceChildren(form);
    $("select", form).focus();
  }

  function yazAlaniCiz() {
    const k = profil.kullanici;
    const benim = benimYorumum();
    if (!k && profil.cihazModu) {
      yazAlani.innerHTML = '<div class="yorum-kilitli"><span>Yorum yazma, EŞİK\'in hesap sistemi açıldığında başlayacak.</span></div>';
      return;
    }
    if (!k) {
      yazAlani.innerHTML = '<div class="yorum-kilitli"><span>Yorum yazmak için giriş yap…</span></div><button type="button" class="ikincil-dugme yorum-giris">Giriş yap / Üye ol</button>';
      $(".yorum-giris", yazAlani).addEventListener("click", () => window.girisPenceresi.ac("Yorum yazmak için giriş yap ya da üye ol."));
      return;
    }
    if (!k.dogrulandi) {
      yazAlani.innerHTML = '<div class="yorum-kilitli"><span>Yorum yazabilmek için e-posta adresini doğrulaman gerekiyor. Gelen kutundaki bağlantıya tıkla.</span></div><div class="yorum-dugmeler"><button type="button" class="ikincil-dugme yorum-yeniden">Doğrulama e-postasını yeniden gönder</button><button type="button" class="metin-dugme yorum-dogruladim">Doğruladım</button></div>';
      $(".yorum-yeniden", yazAlani).addEventListener("click", function () {
        this.disabled = true;
        sunucu.dogrulamaGonder().then(() => kisaBildirim("Doğrulama e-postası gönderildi.")).catch(() => kisaBildirim("Şu an gönderilemedi, biraz sonra yeniden dene."));
      });
      $(".yorum-dogruladim", yazAlani).addEventListener("click", function () {
        sunucu.dogrulamayiYenile().then(function (yeni) {
          profil.kullaniciGuncelle(yeni);
          if (!yeni.dogrulandi) kisaBildirim("Henüz doğrulanmamış görünüyor. E-postandaki bağlantıya tıkladığından emin ol.");
        });
      });
      return;
    }
    if (benim && !duzenleniyor) { yazAlani.replaceChildren(); return; }
    const form = document.createElement("form");
    form.className = "yorum-formu";
    form.innerHTML = `
      <fieldset class="yorum-yildiz-sec">
        <legend>Burayı nasıl buldun?</legend>
        <div class="yorum-yildiz-kutu">${[5, 4, 3, 2, 1].map((p) => `<input type="radio" name="yorum-puan" id="yorum-puan-${p}" value="${p}"><label for="yorum-puan-${p}" title="${p} yıldız"><span class="gorunmez">${p} yıldız</span>★</label>`).join("")}</div>
      </fieldset>
      <label class="gorunmez" for="yorum-metni">Yorumun</label>
      <textarea id="yorum-metni" maxlength="1000" rows="3" placeholder="Daha detaylı bilgi için yorumuna yazabilirsin: neyi beğendin, ziyaret edecek birine ne önerirsin?"></textarea>
      <div class="yorum-form-alt">
        <small class="yorum-sayac">0 / 1000</small>
        <span class="yorum-dugmeler">
          ${benim ? '<button type="button" class="metin-dugme yorum-vazgec">Vazgeç</button>' : ""}
          <button type="submit" class="ana-dugme">${benim ? "Yorumu güncelle" : "Gönder"}</button>
        </span>
      </div>
      <p class="yorum-hata" role="alert"></p>
    `;
    const metin = $("textarea", form);
    const sayac = $(".yorum-sayac", form);
    if (benim) {
      metin.value = benim.metin;
      const secim = $("#yorum-puan-" + benim.puan, form);
      if (secim) secim.checked = true;
    }
    sayac.textContent = metin.value.length + " / 1000";
    metin.addEventListener("input", () => { sayac.textContent = metin.value.length + " / 1000"; });
    const vazgec = $(".yorum-vazgec", form);
    if (vazgec) vazgec.addEventListener("click", () => { duzenleniyor = false; yazAlaniCiz(); });
    form.addEventListener("submit", function (o) {
      o.preventDefault();
      const hata = $(".yorum-hata", form);
      const secili = $("input[name=yorum-puan]:checked", form);
      if (!secili) { hata.textContent = "Lütfen 1 ile 5 arasında yıldız seç."; return; }
      const sorun = yorumSuzgeci(metin.value);
      if (sorun) { hata.textContent = sorun; metin.focus(); return; }
      const ad = (profil.veri.ad || k.gorunenAd || "").trim();
      if (!ad) { hata.textContent = "Yorumunda görünecek bir ad gerekiyor. Hesap ayarlarından görünen adını yaz."; return; }
      const gonder = $("button[type=submit]", form);
      gonder.disabled = true;
      hata.textContent = "";
      const yeni = { ad: ad.slice(0, 30), puan: Number(secili.value), metin: metin.value.trim() };
      sunucu.yorumYaz(yer.kimlik, yeni, benim ? benim.tarih : 0).then(function () {
        kayitlar = kayitlar.filter((x) => x !== benim);
        kayitlar.unshift({ id: yer.kimlik + "_" + k.uid, yer: yer.kimlik, uid: k.uid, ...yeni, tarih: benim ? benim.tarih : Date.now(), duzenleme: benim ? Date.now() : 0 });
        duzenleniyor = false;
        ciz();
        kisaBildirim(benim ? "Yorumun güncellendi." : "Yorumun yayımlandı. Teşekkürler!");
      }).catch(function () {
        gonder.disabled = false;
        hata.textContent = "Yorum gönderilemedi. İnternet bağlantını kontrol edip yeniden dene.";
      });
    });
    yazAlani.replaceChildren(form);
  }

  function ciz() {
    kayitlar.sort((a, b) => (b.tarih || Infinity) - (a.tarih || Infinity));
    const k = profil.kullanici;
    const sirali = k ? [...kayitlar.filter((y) => y.uid === k.uid), ...kayitlar.filter((y) => y.uid !== k.uid)] : kayitlar;
    liste.replaceChildren(...sirali.map(yorumOgesi));
    if (!kayitlar.length && !durum.dataset.hata) durum.textContent = "Henüz yorum yok. İlk yorumu sen yaz!";
    else if (!durum.dataset.hata) durum.textContent = "";
    ozetCiz();
    yazAlaniCiz();
  }

  function yukle(yeniYer) {
    if (!sunucu.kurulu) {
      // Hesap sistemi henüz açık değil: bölüm görünür, örnek/uydurma yorum konmaz
      liste.replaceChildren();
      puanRozeti.hidden = true;
      $(".yorum-ozet", bolum).textContent = "";
      durum.textContent = "Henüz yorum yok.";
      yazAlaniCiz();
      return;
    }
    yer = Object.assign({}, yeniYer, { kimlik: yerKimligi(yeniYer.ad) });
    kayitlar = [];
    duzenleniyor = false;
    delete durum.dataset.hata;
    liste.replaceChildren();
    puanRozeti.hidden = true;
    $(".yorum-ozet", bolum).textContent = "";
    durum.textContent = "Yorumlar yükleniyor…";
    yazAlaniCiz();
    const bu = ++istek;
    const zamanAsimi = new Promise((_, red) => setTimeout(() => red(new Error("zaman aşımı")), 12000));
    Promise.race([sunucu.yorumlariOku(yer.kimlik), zamanAsimi]).then(function (gelen) {
      if (bu !== istek) return;
      kayitlar = gelen;
      ciz();
    }).catch(function () {
      if (bu !== istek) return;
      durum.dataset.hata = "1";
      durum.textContent = "Yorumlar şu an yüklenemedi. İnternet bağlantını kontrol et.";
    });
  }

  profil.dinle(function () { if (yer && pencere.open) ciz(); });

  const oncekiAc = window.detayAc;
  window.detayAc = function (secilenYer, acanDugme) {
    oncekiAc(secilenYer, acanDugme);
    yukle(secilenYer);
  };

  return { yukle };
})();


// ---------------------------------------------------------------------
// 7c. GİRİŞ / ÜYE OL
// E-posta + şifre ya da Google hesabıyla. Yalnızca gerekli bilgiler istenir:
// görünen ad, e-posta, şifre. Üye olurken Kullanım Koşulları ve Aydınlatma
// Metni onaylanır; 18 yaşından küçükler için veli izni hatırlatılır.
// ---------------------------------------------------------------------

const HATA_YAZILARI = {
  "auth/email-already-in-use": "Bu e-posta adresiyle zaten bir hesap var. \"Giriş yap\" sekmesini dene.",
  "auth/invalid-email": "E-posta adresi geçerli görünmüyor.",
  "auth/weak-password": "Şifre çok zayıf. En az 8 karakter kullan.",
  "auth/invalid-credential": "E-posta ya da şifre hatalı.",
  "auth/wrong-password": "E-posta ya da şifre hatalı.",
  "auth/user-not-found": "Bu e-posta adresiyle bir hesap bulunamadı.",
  "auth/too-many-requests": "Çok fazla deneme yapıldı. Birkaç dakika sonra yeniden dene.",
  "auth/network-request-failed": "İnternete bağlanılamadı. Bağlantını kontrol et.",
  "auth/popup-closed-by-user": "Google penceresi kapatıldı.",
  "auth/cancelled-popup-request": "Google penceresi kapatıldı.",
  "auth/popup-blocked": "Tarayıcı Google penceresini engelledi. Açılır pencerelere izin verip yeniden dene.",
  "auth/operation-not-supported-in-this-environment": "Google ile giriş, uygulama internette yayınlandığında çalışır. Şimdilik e-postayla devam et.",
  "auth/unauthorized-domain": "Google ile giriş bu adreste henüz açılmadı. Şimdilik e-postayla devam et.",
  "auth/requires-recent-login": "Güvenliğin için yeniden giriş yapman gerekiyor.",
  "auth/missing-password": "Şifreni yaz.",
  "auth/api-key-not-valid.-please-pass-a-valid-api-key.": "Üyelik sistemi ayarlarında bir sorun var (Firebase anahtarı geçersiz).",
  "auth/configuration-not-found": "Üyelik sistemi henüz tam kurulmamış (Firebase'de giriş yöntemleri açılmamış).",
  "auth/operation-not-allowed": "Bu giriş yöntemi henüz açılmamış."
};
function hataYazisi(hata, yedek) {
  return (hata && HATA_YAZILARI[hata.code]) || yedek || "Bir sorun oluştu. Biraz sonra yeniden dene.";
}

const girisPenceresi = (function () {
  const pencere = document.createElement("dialog");
  pencere.className = "giris-penceresi";
  pencere.setAttribute("aria-labelledby", "giris-baslik");
  const GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.8-5.8l-7.4-5.8c-2.1 1.4-4.8 2.2-8.4 2.2-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
  const GOZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  pencere.innerHTML = `
    <div class="giris-kart">
      <div class="giris-logo" aria-hidden="true"><img src="favicon.svg" alt=""><span>EŞİK</span></div>
      <div class="giris-sekmeler" role="tablist">
        <button type="button" role="tab" data-sekme="uye" aria-selected="true">Üye ol</button>
        <button type="button" role="tab" data-sekme="giris" aria-selected="false">Giriş yap</button>
      </div>
      <p class="giris-neden" hidden></p>
      <h2 id="giris-baslik" tabindex="-1">Hesabını oluştur</h2>
      <div class="giris-icerik">
        <button type="button" class="giris-google">${GOOGLE}<span>Google ile devam et</span></button>
        <p class="giris-ayrac"><span>veya e-posta ile</span></p>
        <form class="giris-formu" novalidate>
          <div class="giris-alan" data-sadece="uye">
            <label for="giris-ad">Görünen ad</label>
            <input id="giris-ad" type="text" maxlength="30" autocomplete="nickname" placeholder="Yorumlarında görünecek ad">
          </div>
          <div class="giris-alan">
            <label for="giris-eposta">E-posta</label>
            <input id="giris-eposta" type="email" autocomplete="email" placeholder="ornek@eposta.com" required>
          </div>
          <div class="giris-alan">
            <label for="giris-sifre">Şifre</label>
            <div class="giris-sifre-kutu">
              <input id="giris-sifre" type="password" minlength="8" autocomplete="new-password" required>
              <button type="button" class="giris-goz" aria-label="Şifreyi göster" aria-pressed="false">${GOZ}</button>
            </div>
            <small data-sadece="uye">En az 8 karakter</small>
            <button type="button" class="metin-dugme giris-unuttum" data-sadece="giris">Şifremi unuttum</button>
          </div>
          <p class="giris-hata" role="alert"></p>
          <button type="submit" class="ana-dugme giris-gonder">Üye ol</button>
          <p class="giris-onay-yazi" data-sadece="uye">Üye olarak <button type="button" class="metin-dugme" data-bilgi-ac="kosullar">Kullanım Koşulları</button> ve <button type="button" class="metin-dugme" data-bilgi-ac="aydinlatma">Aydınlatma Metni</button>'ni kabul edersin. 18 yaşından küçüksen velinin iznini almış olmalısın.</p>
        </form>
      </div>
      <p class="giris-basari" role="status" hidden></p>
      <button type="button" class="metin-dugme giris-devam">Üye olmadan devam et →</button>
    </div>
    <p class="giris-foto-kaynak"><a href="https://commons.wikimedia.org/wiki/File:Cardo_%28Perge%29.jpg" target="_blank" rel="noopener noreferrer">Perge, sütunlu cadde · Fotoğraf: Bernard Gagnon, Wikimedia Commons, CC BY-SA 3.0</a></p>
  `;
  document.body.append(pencere);
  const $g = (s) => $(s, pencere);
  // Arka planda Perge'nin sütunlu caddesi (Commons; kaynağı köşede ve Kaynakça'da)
  fotoYukle(commonsFoto("Cardo (Perge).jpg", telefondaMi() ? 960 : 1920))
    .then((f) => pencere.style.setProperty("--giris-foto", 'url("' + f.adres + '")'))
    .catch(() => {});
  const KURULUM_YAZISI = "Üyelik sistemi şu an kurulum aşamasında. Kurulum bitince buradan üye olabileceksin; şimdilik üye olmadan devam edebilirsin.";
  let sekme = "uye";
  let acanOge = null;
  let bekleyen = false;

  function sekmeSec(ad) {
    sekme = ad;
    $$(".giris-sekmeler [role=tab]", pencere).forEach((d) => d.setAttribute("aria-selected", String(d.dataset.sekme === ad)));
    $$("[data-sadece]", pencere).forEach((o) => { o.hidden = o.dataset.sadece !== ad; });
    $g("#giris-baslik").textContent = ad === "uye" ? "Hesabını oluştur" : "Tekrar hoş geldin";
    $g(".giris-gonder").textContent = ad === "uye" ? "Üye ol" : "Giriş yap";
    $g("#giris-sifre").autocomplete = ad === "uye" ? "new-password" : "current-password";
    $g(".giris-hata").textContent = "";
  }
  $$(".giris-sekmeler [role=tab]", pencere).forEach((d) => d.addEventListener("click", () => sekmeSec(d.dataset.sekme)));

  $g(".giris-goz").addEventListener("click", function () {
    const kutu = $g("#giris-sifre");
    const goster = kutu.type === "password";
    kutu.type = goster ? "text" : "password";
    this.setAttribute("aria-pressed", String(goster));
    this.setAttribute("aria-label", goster ? "Şifreyi gizle" : "Şifreyi göster");
  });
  $$("[data-bilgi-ac]", pencere).forEach((d) => d.addEventListener("click", () => window.bilgiAc && window.bilgiAc(d.dataset.bilgiAc, d)));

  function mesgul(evet) {
    bekleyen = evet;
    $$("button, input", pencere).forEach((o) => { if (!o.classList.contains("giris-kapat")) o.disabled = evet; });
  }

  function basarili(yazi) {
    const k = $g(".giris-basari");
    k.textContent = yazi;
    k.hidden = false;
    $g(".giris-icerik").hidden = true;
    $g(".giris-devam").textContent = "Devam et →";
    setTimeout(() => { if (pencere.open) pencere.close(); }, yazi.length > 60 ? 4500 : 1400);
  }

  $g(".giris-formu").addEventListener("submit", async function (o) {
    o.preventDefault();
    if (bekleyen) return;
    const hata = $g(".giris-hata");
    const ad = $g("#giris-ad").value.trim();
    const eposta = $g("#giris-eposta").value.trim();
    const sifre = $g("#giris-sifre").value;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(eposta)) { hata.textContent = "Geçerli bir e-posta adresi yaz."; $g("#giris-eposta").focus(); return; }
    if (sekme === "uye") {
      if (ad.length < 2) { hata.textContent = "Görünen adın en az 2 harf olmalı."; $g("#giris-ad").focus(); return; }
      if (yorumSuzgeci(ad + " iyi")) { hata.textContent = "Bu ad kullanılamaz, başka bir ad seç."; $g("#giris-ad").focus(); return; }
      if (sifre.length < 8) { hata.textContent = "Şifren en az 8 karakter olmalı."; $g("#giris-sifre").focus(); return; }
    } else if (!sifre) { hata.textContent = "Şifreni yaz."; $g("#giris-sifre").focus(); return; }
    if (!sunucu.kurulu) { hata.textContent = KURULUM_YAZISI; return; }
    hata.textContent = "";
    mesgul(true);
    try {
      if (sekme === "uye") {
        await sunucu.kayitOl({ ad, eposta, sifre });
        mesgul(false);
        basarili("Hoş geldin, " + ad + "! " + eposta + " adresine bir doğrulama bağlantısı gönderdik. Yorum yazabilmek için o bağlantıya tıkla.");
      } else {
        await sunucu.girisYap(eposta, sifre);
        mesgul(false);
        basarili("Giriş yapıldı.");
      }
    } catch (e) {
      mesgul(false);
      hata.textContent = hataYazisi(e);
    }
  });

  $g(".giris-google").addEventListener("click", async function () {
    if (bekleyen) return;
    if (!sunucu.kurulu) { $g(".giris-hata").textContent = KURULUM_YAZISI; return; }
    if (location.protocol === "file:") { $g(".giris-hata").textContent = HATA_YAZILARI["auth/operation-not-supported-in-this-environment"]; return; }
    mesgul(true);
    try {
      await sunucu.googleIleGiris();
      mesgul(false);
      basarili("Giriş yapıldı.");
    } catch (e) {
      mesgul(false);
      $g(".giris-hata").textContent = hataYazisi(e);
    }
  });

  $g(".giris-unuttum").addEventListener("click", async function () {
    const eposta = $g("#giris-eposta").value.trim();
    const hata = $g(".giris-hata");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(eposta)) { hata.textContent = "Önce e-posta adresini yaz, sonra \"Şifremi unuttum\"a bas."; $g("#giris-eposta").focus(); return; }
    if (!sunucu.kurulu) { hata.textContent = KURULUM_YAZISI; return; }
    try {
      await sunucu.sifreSifirla(eposta);
      hata.textContent = "";
      kisaBildirim("Şifre yenileme bağlantısı " + eposta + " adresine gönderildi (hesap varsa).");
    } catch (e) {
      hata.textContent = hataYazisi(e);
    }
  });

  $g(".giris-devam").addEventListener("click", () => pencere.close());
  pencere.addEventListener("click", (o) => { if (o.target === pencere) pencere.close(); });
  pencere.addEventListener("close", function () {
    $g("#giris-sifre").value = "";
    if (acanOge && acanOge.isConnected) acanOge.focus();
  });

  // Hesap açılınca pencere kendiliğinden kapanır
  profil.dinle(function () {
    if (profil.girisli && pencere.open && $g(".giris-basari").hidden) pencere.close();
  });

  function ac(neden, baslangicSekmesi) {
    acanOge = document.activeElement;
    // Hesap sistemi (Firebase) kurulu değilken form gösterilmez: çalışmayan bir üyelik ekranı olmasın
    const kapali = profil.cihazModu;
    $g(".giris-sekmeler").hidden = kapali;
    $g("#giris-baslik").textContent = kapali ? "Hesap sistemi yakında" : (sekme === "giris" ? "Giriş yap" : "Hesabını oluştur");
    if (kapali) {
      $g(".giris-icerik").hidden = true;
      $g(".giris-basari").hidden = true;
      const n = $g(".giris-neden");
      n.textContent = "EŞİK'in üyelik sistemi henüz açılmadı. Favorilerin, gezdiğin yerler ve rozetlerin şimdilik bu cihazda saklanıyor.";
      n.hidden = false;
      $g(".giris-devam").textContent = "Tamam";
      if (!pencere.open) pencere.showModal();
      $g("#giris-baslik").focus();
      return;
    }
    $g(".giris-icerik").hidden = false;
    $g(".giris-basari").hidden = true;
    $g(".giris-devam").textContent = "Üye olmadan devam et →";
    const nedenYazi = $g(".giris-neden");
    nedenYazi.textContent = neden || "";
    nedenYazi.hidden = !neden;
    sekmeSec(baslangicSekmesi || sekme);
    if (!pencere.open) pencere.showModal();
    // Odak başlığa konur: telefonda klavye kendiliğinden açılmasın
    $g("#giris-baslik").focus();
  }

  // İlk ziyarette karşılama: siteye ilk kez giren (ve giriş yapmamış) kişi
  // önce bu ekranı görür; "Üye olmadan devam et" ile siteye geçer. Bir kez gösterilir.
  // Paylaşılan bir yer bağlantısıyla gelen kişiye gösterilmez (doğrudan yer açılır).
  const KARSILAMA = "esik-karsilama";
  let karsilamaBakildi = false;
  function karsilamaKontrol() {
    if (karsilamaBakildi || !profil.hazir) return;
    karsilamaBakildi = true;
    let goruldu = false;
    try { goruldu = localStorage.getItem(KARSILAMA) === "1"; localStorage.setItem(KARSILAMA, "1"); } catch (e) { goruldu = false; }
    if (goruldu || profil.girisli || profil.cihazModu || location.hash.startsWith("#yer-") || location.hash.startsWith("#gorev-") || sessionStorage.getItem("esik-gorev")) return;
    if (document.querySelector("dialog[open]")) return;
    ac(null, "uye");
  }
  profil.dinle(karsilamaKontrol);
  karsilamaKontrol();

  return { ac };
})();
window.girisPenceresi = girisPenceresi;



// ---------------------------------------------------------------------
// 8. GEÇMİŞE AÇILAN PENCERE
// Bir yerin bugününü, zaman çizgisindeki geçmiş duraklarla karşılaştırır.
// Fotoğraf üstündeki işaretler bilginin ne kadar kesin olduğunu renkle gösterir.
// Veriler veri.js içindeki "gecmis" alanındadır.
// ---------------------------------------------------------------------

const GUVEN = {
  kesin: { ad: "Kesin", aciklama: "Bugün görülebiliyor ya da yazıt ve kazılarla belgelenmiş." },
  muhtemel: { ad: "Muhtemel", aciklama: "Kaynaklar destekliyor ama görüşler ayrışıyor." },
  tahmin: { ad: "Tahmin", aciklama: "Canlandırmada boşluğu doldurmak için yapılan bir seçim." }
};

// 3×3 matris yardımcıları (hizalama için)
function matrisCarp(a, b) {
  return a.map((satir, i) => b[0].map((_, j) => satir.reduce((t, _, k) => t + a[i][k] * b[k][j], 0)));
}
function matrisUygula(m, x, y) {
  const w = m[2][0] * x + m[2][1] * y + m[2][2];
  return [(m[0][0] * x + m[0][1] * y + m[0][2]) / w, (m[1][0] * x + m[1][1] * y + m[1][2]) / w];
}
function matrisCss(m) {
  return "matrix3d(" + [m[0][0], m[1][0], 0, m[2][0], m[0][1], m[1][1], 0, m[2][1], 0, 0, 1, 0, m[0][2], m[1][2], 0, m[2][2]].join(",") + ")";
}

const pencere = (function () {
  const ekran = document.createElement("dialog");
  ekran.className = "gecmis-penceresi";
  ekran.setAttribute("aria-labelledby", "gecmis-baslik");
  ekran.innerHTML = `
    <header class="gecmis-ust">
      <button type="button" class="gecmis-kapat" aria-label="Geri dön">${svg(SIMGELER.geri)}</button>
      <div class="gp-ust-yazi">
        <h2 id="gecmis-baslik">Geçmişe Açılan Pencere</h2>
        <p class="gp-yer-adi"></p>
      </div>
      <span class="gp-logo" aria-hidden="true"><img src="favicon.svg" alt=""><span>EŞİK</span></span>
    </header>

    <section class="gp-secim" aria-labelledby="gp-secim-baslik">
      <h3 id="gp-secim-baslik" class="gp-baslik">Hangi yerin geçmişine bakalım?</h3>
      <p class="gp-giris">Bir yer seç; bugününü aynı açıdan geçmişiyle karşılaştır.</p>
      <div class="gp-secim-arama">
        ${svg(SIMGELER.ara)}
        <input type="search" placeholder="Yer veya şehir ara" aria-label="Pencere için yer ara">
      </div>
      <p class="gp-secim-bos" hidden>Aramana uygun bir yer bulunamadı.</p>
      <div class="gp-secim-kartlari"></div>
    </section>

    <section class="gp-yer">
      <div class="gp-duzen">
      <div class="gp-sol">
      <ol class="gp-zaman" aria-label="Zaman durakları"></ol>

      <div class="gp-cerceve" style="--bolme:50%">
        <div class="gp-gecmis-katman"></div>
        <div class="gp-bugun-katman"></div>
        <span class="gp-etiket gp-etiket-sol">Güncel</span>
        <span class="gp-etiket gp-etiket-sag"></span>
        <div class="gp-cizgi" aria-hidden="true"><span>${svg(SIMGELER.cift)}</span></div>
        <input type="range" class="gp-kaydir" min="0" max="100" value="50"
               aria-label="Karşılaştırma çizgisi: solda güncel, sağda geçmiş">
        <div class="gp-isaretler"></div>
        <p class="gp-foto-hata" hidden></p>
      </div>
      <p class="gp-surukle-ipucu"><span aria-hidden="true">‹ ›</span> Karşılaştırmak için çizgiyi sürükle</p>

      <div class="gp-bilgi" aria-live="polite" hidden></div>
      </div>

      <div class="gp-sag">
      <div class="gp-kutular" role="group" aria-label="Bilgi bölümleri">
        <button type="button" class="gp-kutu" data-panel="donem" aria-expanded="true" aria-controls="gp-panel">
          <span class="gp-kutu-baslik">Dönem</span>
          <span class="gp-kutu-yazi gp-donem-yazisi"></span>
        </button>
        <button type="button" class="gp-kutu" data-panel="kaynaklar" aria-expanded="false" aria-controls="gp-panel">
          <span class="gp-kutu-baslik">Kaynaklar</span>
          <span class="gp-kutu-yazi">Dayanakları incele</span>
        </button>
        <button type="button" class="gp-kutu" data-panel="belirsizlikler" aria-expanded="false" aria-controls="gp-panel">
          <span class="gp-kutu-baslik">Belirsizlikler</span>
          <span class="gp-kutu-yazi">Tahminî bölümleri gör</span>
        </button>
        <button type="button" class="gp-kutu" data-panel="tahmini" aria-expanded="false" aria-controls="gp-panel">
          <span class="gp-kutu-baslik">Tahminî canlandırma</span>
          <span class="gp-kutu-yazi">Kitaplarda olmayanı tamamla</span>
        </button>
      </div>
      <p class="gp-not"></p>

      <section id="gp-panel" class="gp-panel" aria-live="polite"></section>
      </div>
      </div>

      <section class="gp-diger-isaretler" hidden>
        <h3>Bu karede gösterilemeyen bilgiler</h3>
        <ul></ul>
      </section>

      <section class="gp-belgeler" hidden>
        <h3>Bu dönemden başka görseller</h3>
        <div class="gp-belge-listesi"></div>
      </section>

      <p class="gp-kaynaklar">
        <a class="gp-kaynakca-baglantisi" target="_blank" rel="noopener">Bu yerin kaynakçası ↗</a>
        <span class="gp-foto-kaynak"></span>
      </p>
    </section>
  `;
  document.body.append(ekran);

  const $e = (secici) => $(secici, ekran);
  const secimBolumu = $e(".gp-secim");
  const yerBolumu = $e(".gp-yer");
  const zaman = $e(".gp-zaman");
  const cerceve = $e(".gp-cerceve");
  const gecmisKatman = $e(".gp-gecmis-katman");
  const bugunKatman = $e(".gp-bugun-katman");
  const kaydir = $e(".gp-kaydir");
  const isaretler = $e(".gp-isaretler");
  const bilgi = $e(".gp-bilgi");
  const panel = $e(".gp-panel");
  const fotoHata = $e(".gp-foto-hata");

  const durum = {
    yer: null, durak: null, nokta: null, panel: "donem",
    olcu: null,      // çerçevenin piksel genişliği/yüksekliği (eski görselin pikseliyle)
    donusum: null,   // güncel fotoğraf pikseli → çerçeve pikseli
    secimdenGeldi: false, acanDugme: null
  };

  // Yer verisinde pencere yoksa yalnızca güncel fotoğrafla basit bir pencere kur
  // Her yerin ilk durağı: yapay zekâ ile, kaynaklı bilgilere göre üretilmiş tahminî canlandırma
  const TAHMINI = {
    Aspendos: ["aspendos", "MS 2. yüzyıl", "Roma dönemi, tiyatro yeni bitmişken"],
    Perge: ["perge", "MS 2. yüzyıl", "Roma dönemi, sütunlu cadde ve kapı"],
    Karain: ["karain", "Buzul Çağı", "Yontma Taş Çağı'nda mağara ağzı"],
    Yivli: ["yivli-minare", "14. yüzyıl sonu", "1373'teki altı kubbeli cami ile"],
    Termessos: ["termessos", "MS 2. yüzyıl", "Roma dönemi, dağ kenti"],
    Alanya: ["alanya", "1230'lar", "Selçuklu dönemi, Kızıl Kule ve tersane"]
  };
  function tahminiEkle(yer, veri) {
    if (veri.tahminiEklendi) return veri;
    veri.tahminiEklendi = true;
    const t = TAHMINI[(yer.ad || "").split(" ")[0]];
    if (!t) return veri;
    veri.duraklar.unshift({
      id: "tahmini", etiket: "Tahminî canlandırma", altBaslik: t[1], tur: "tahmini",
      donem: t[1] + " · " + t[2], hiza: null, belgeler: [], kaynak: [],
      gorsel: "gorseller/tahmini/" + t[0] + ".jpg",
      aciklama: yer.ad + ", " + t[1] + " (" + t[2] + ") belki böyle görünüyordu. Bu resim, EŞİK'teki kaynaklı bilgilerden yazılan bir tarifle yapay zekâya (Canva) çizdirildi. Fotoğraf ya da dönemin belgesi değildir: genel düzen kaynaklara dayanır, ama renkler, insanlar ve küçük ayrıntılar tahmindir. Gerçek görünüm ve dönemin belgeleri için üstteki diğer durakları seç.",
      belirsizlik: "Resmin tamamı tahminî bir canlandırmadır. Kaynaklarda yazmayan her şey (renkler, kalabalık, bitkiler, süslemeler) yapay zekânın seçimidir."
    });
    return veri;
  }

  function pencereVerisi(yer) {
    if (yer.gecmis) return tahminiEkle(yer, yer.gecmis);
    return {
      bugun: { gorsel: kapakFotografi(yer), aciklama: "", kaynak: [] },
      duraklar: [{
        id: "hazirlaniyor", etiket: "Geçmiş", altBaslik: "Hazırlanıyor", tur: "canlandirma",
        donem: "Hazırlanıyor", hiza: null, belgeler: [],
        aciklama: "Bu yerin zaman durakları ve kaynakları henüz eklenmedi.",
        belirsizlik: "", kaynak: []
      }],
      noktalar: [],
      kaynaklar: []
    };
  }

  // "Kaynak: [1] [2]" satırı; numaraya basınca kaynak balonu açılır
  function kaynakSatiri(numaralar) {
    if (!numaralar || !numaralar.length) return "";
    return kaynakliMetin("Kaynak:" + numaralar.map((n) => " [" + n + "]").join(""), durum.yer);
  }

  function yeniOge(etiket, sinif, yazi) {
    const oge = document.createElement(etiket);
    if (sinif) oge.className = sinif;
    if (yazi !== undefined) oge.textContent = yazi;
    return oge;
  }

  // --- Kaydırma çizgisi: solda güncel, sağda geçmiş --------------------
  function cizgiyiKoy(yuzde) {
    yuzde = Math.round(Number(yuzde));
    kaydir.value = String(yuzde);
    cerceve.style.setProperty("--bolme", yuzde + "%");
    kaydir.setAttribute("aria-valuetext", "Güncel yüzde " + yuzde + ", geçmiş yüzde " + (100 - yuzde));
  }
  kaydir.addEventListener("input", () => cizgiyiKoy(kaydir.value));

  // --- Sahne: iki katman ------------------------------------------------
  // Hizalı durakta iki görsel de eski görselin piksel ölçüsünde bir kutuya konur;
  // kutu, çerçevenin genişliğine göre büyütülüp küçültülür.
  function olcegiGuncelle() {
    if (durum.olcu) cerceve.style.setProperty("--olcek", cerceve.clientWidth / durum.olcu[0]);
  }
  if ("ResizeObserver" in window) new ResizeObserver(olcegiGuncelle).observe(cerceve);
  else window.addEventListener("resize", olcegiGuncelle);

  function hizaKutusu(genislik, yukseklik) {
    const kutu = yeniOge("div", "gp-hiza");
    kutu.style.width = genislik + "px";
    kutu.style.height = yukseklik + "px";
    return kutu;
  }

  function resimOlustur(adres, alt, genislik, yukseklik) {
    const resim = document.createElement("img");
    resim.src = adres;
    resim.alt = alt;
    resim.decoding = "async";
    if (genislik) {
      resim.width = genislik;
      resim.height = yukseklik;
      resim.style.width = genislik + "px";
      resim.style.height = yukseklik + "px";
    }
    return resim;
  }

  function yerTutucu(baslik, metin) {
    const kutu = yeniOge("div", "gp-hazirlik");
    const ic = yeniOge("div");
    ic.append(yeniOge("strong", "", baslik), yeniOge("p", "", metin));
    kutu.append(ic);
    return kutu;
  }

  function sahneyiKur(veri, durak) {
    const bugun = veri.bugun;
    const hiza = durak.hiza;
    const yerAdi = durum.yer.ad;
    gecmisKatman.replaceChildren();
    bugunKatman.replaceChildren();
    fotoHata.hidden = true;

    let bugunResmi = null;
    cerceve.classList.toggle("gp-tahmini-mod", durak.tur === "tahmini");
    if (durak.tur === "tahmini") {
      durum.olcu = [1600, 1067];
      durum.donusum = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      const resim = resimOlustur(durak.gorsel, yerAdi + ", tahminî canlandırma (yapay zekâ ile üretildi): " + durak.donem);
      resim.className = "gp-tam-foto";
      resim.addEventListener("error", function () {
        gecmisKatman.replaceChildren(yerTutucu("Tahminî canlandırma yüklenemedi", "Resim dosyası bulunamadı: " + durak.gorsel));
      });
      gecmisKatman.append(resim);
    } else if (hiza) {
      const [x0, y0, g, y] = hiza.cerceve;
      durum.olcu = [g, y];
      durum.donusum = matrisCarp([[1, 0, -x0], [0, 1, -y0], [0, 0, 1]], hiza.donusum);

      const gecmisKutu = hizaKutusu(g, y);
      const gecmisResmi = resimOlustur(hiza.gorsel, yerAdi + ", " + durak.etiket + ": " + hiza.aciklama, hiza.genislik, hiza.yukseklik);
      gecmisResmi.style.transform = "translate(" + -x0 + "px," + -y0 + "px)";
      gecmisResmi.addEventListener("error", function () {
        gecmisKatman.replaceChildren(yerTutucu("Eski görsel yüklenemedi", "Bu görsel internetten yükleniyor; bağlantını kontrol et."));
      });
      gecmisKutu.append(gecmisResmi);
      gecmisKatman.append(gecmisKutu);

      const bugunKutu = hizaKutusu(g, y);
      bugunResmi = resimOlustur(bugun.gorsel, yerAdi + ", güncel: " + (bugun.aciklama || ""), bugun.genislik, bugun.yukseklik);
      bugunResmi.style.transform = matrisCss(durum.donusum);
      bugunKutu.append(bugunResmi);
      bugunKatman.append(bugunKutu);
    } else {
      // Aynı açıdan görsel yok: solda güncel fotoğrafın tamamı, sağda açıklama
      durum.olcu = bugun.genislik ? [bugun.genislik, bugun.yukseklik] : null;
      durum.donusum = bugun.genislik ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : null;
      if (bugun.gorsel) {
        bugunResmi = resimOlustur(bugun.gorsel, yerAdi + ", güncel" + (bugun.aciklama ? ": " + bugun.aciklama : ""));
        bugunResmi.className = "gp-tam-foto";
        bugunKatman.append(bugunResmi);
      } else {
        fotoHata.textContent = "Bu yerin fotoğrafı henüz eklenmedi.";
        fotoHata.hidden = false;
      }
      const hazirlaniyor = durak.id === "hazirlaniyor";
      gecmisKatman.append(yerTutucu(
        durak.etiket + " · " + durak.altBaslik,
        hazirlaniyor ? "Bu yerin geçmiş görünümü hazırlanıyor."
                     : "Bu dönemden aynı açıyı gösteren bir görsel bulamadık. Dönemin belgeleri aşağıda."
      ));
    }

    if (bugunResmi) {
      bugunResmi.addEventListener("error", function () {
        bugunResmi.remove();
        fotoHata.textContent = "Güncel fotoğraf yüklenemedi. Bağlantını kontrol et.";
        fotoHata.hidden = false;
      });
    }

    if (durum.olcu) cerceve.style.setProperty("--oran", durum.olcu[0] / durum.olcu[1]);
    else cerceve.style.removeProperty("--oran");
    cerceve.classList.toggle("gp-oransiz", !durum.olcu);
    cerceve.classList.toggle("gp-hizasiz", !hiza);
    olcegiGuncelle();
  }

  // --- İşaretler -----------------------------------------------------
  // İşaretin bu karedeki yeri (yüzde); karede değilse null
  function isaretKonumu(nokta) {
    if (nokta.foto && durum.donusum && durum.olcu) {
      const [x, y] = matrisUygula(durum.donusum, nokta.foto[0], nokta.foto[1]);
      const yx = (x / durum.olcu[0]) * 100;
      const yy = (y / durum.olcu[1]) * 100;
      return yx > 3 && yx < 97 && yy > 3 && yy < 97 ? [yx, yy] : null;
    }
    if (typeof nokta.x === "number") return [nokta.x, nokta.y];
    return null;
  }

  // durak alanı olan işaret yalnızca o durakta görünür
  function noktaBuDurakta(nokta) {
    return !nokta.durak || (durum.durak && nokta.durak === durum.durak.id);
  }

  function isaretleriCiz() {
    const veri = pencereVerisi(durum.yer);
    const disarida = [];
    const dugmeler = [];
    veri.noktalar.forEach(function (nokta, i) {
      if (!noktaBuDurakta(nokta)) return;
      const konum = isaretKonumu(nokta);
      if (!konum) { disarida.push(i); return; }
      const dugme = yeniOge("button", "gp-isaret gp-" + nokta.guven, String(i + 1));
      dugme.type = "button";
      dugme.dataset.sira = String(i);
      dugme.style.left = konum[0] + "%";
      dugme.style.top = konum[1] + "%";
      dugme.setAttribute("aria-label", (i + 1) + ". işaret: " + nokta.baslik + " (" + GUVEN[nokta.guven].ad + ")");
      dugme.setAttribute("aria-pressed", String(durum.nokta === i));
      dugme.addEventListener("click", () => noktaSec(i));
      dugmeler.push(dugme);
    });
    isaretler.replaceChildren(...dugmeler);
    isaretGorunumu();

    const liste = $e(".gp-diger-isaretler ul");
    liste.replaceChildren(...disarida.map(function (i) {
      const nokta = veri.noktalar[i];
      const li = document.createElement("li");
      const dugme = yeniOge("button", "gp-liste-isaret");
      dugme.type = "button";
      dugme.dataset.sira = String(i);
      dugme.append(yeniOge("span", "gp-nokta gp-" + nokta.guven), " " + (i + 1) + ". " + nokta.baslik);
      dugme.addEventListener("click", () => noktaSec(i));
      li.append(dugme);
      return li;
    }));
    $e(".gp-diger-isaretler").hidden = disarida.length === 0;
  }

  // İşaretler ilk açılışta görünmez; yalnız ilgili kutu açılınca çıkar:
  // Kaynaklar → kesin, Belirsizlikler → muhtemel ve tahmin, Tahminî canlandırma → tahmin
  function isaretGorunumu() {
    const p = durum.panel;
    isaretler.dataset.goster = p === "kaynaklar" ? "kesin" : p === "belirsizlikler" ? "belirsiz" : p === "tahmini" ? "tahmin" : "yok";
    isaretler.classList.toggle("gp-yalniz-belirsiz", p === "belirsizlikler");
  }

  function noktaSec(sira) {
    const nokta = pencereVerisi(durum.yer).noktalar[sira];
    durum.nokta = sira;
    $$(".gp-isaret", isaretler).forEach((d) => d.setAttribute("aria-pressed", String(Number(d.dataset.sira) === sira)));

    const baslik = yeniOge("h3", "", (sira + 1) + ". " + nokta.baslik);
    const rozet = yeniOge("span", "gp-rozet gp-" + nokta.guven, GUVEN[nokta.guven].ad);
    rozet.title = GUVEN[nokta.guven].aciklama;
    baslik.append(" ", rozet);
    const kapat = yeniOge("button", "gp-bilgi-kapat", "×");
    kapat.type = "button";
    kapat.setAttribute("aria-label", "Bilgiyi kapat");
    kapat.addEventListener("click", function () {
      bilgi.hidden = true;
      durum.nokta = null;
      $$(".gp-isaret", isaretler).forEach((d) => d.setAttribute("aria-pressed", "false"));
    });
    const kaynak = yeniOge("p", "gp-kucuk");
    kaynak.replaceChildren(kaynakSatiri(nokta.kaynak));
    bilgi.replaceChildren(kapat, baslik, yeniOge("p", "", nokta.metin), kaynak);
    bilgi.hidden = false;
  }

  // --- Alttaki üç kutu ve paneli ----------------------------------------
  function durakKaynaklari(veri, durak) {
    const numaralar = [...(durak.kaynak || [])];
    if (durak.hiza) numaralar.push(...(durak.hiza.kaynak || []));
    (durak.belgeler || []).forEach((b) => numaralar.push(...(b.kaynak || [])));
    numaralar.push(...(veri.bugun.kaynak || []));
    return [...new Set(numaralar)].filter((n) => veri.kaynaklar[n - 1]).sort((a, b) => a - b);
  }

  function paneliCiz() {
    const veri = pencereVerisi(durum.yer);
    const durak = durum.durak;
    $$(".gp-kutu", ekran).forEach((k) => k.setAttribute("aria-expanded", String(k.dataset.panel === durum.panel)));
    panel.replaceChildren();

    if (durum.panel === "donem") {
      panel.append(yeniOge("h3", "", durak.etiket + " · " + durak.altBaslik), yeniOge("p", "", durak.aciklama));
      if (durak.hiza) panel.append(yeniOge("p", "gp-kucuk", "Karşılaştırmadaki görsel: " + durak.hiza.aciklama));
      const kaynak = yeniOge("p", "gp-kucuk");
      kaynak.replaceChildren(kaynakSatiri(durak.kaynak));
      panel.append(kaynak);
    } else if (durum.panel === "kaynaklar") {
      panel.append(yeniOge("h3", "", "Bu görünümün dayanakları"));
      const numaralar = durakKaynaklari(veri, durak);
      if (!numaralar.length) {
        panel.append(yeniOge("p", "", "Bu yer için kaynak henüz eklenmedi."));
      } else {
        const liste = yeniOge("ol", "gp-kaynak-listesi");
        numaralar.forEach(function (n) {
          const k = veri.kaynaklar[n - 1];
          const li = document.createElement("li");
          li.value = n;
          li.append(k.kunye + " ");
          if (k.adres) {
            const a = yeniOge("a", "", "Kaynağa git ↗");
            a.href = k.adres;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            li.append(a);
          }
          liste.append(li);
        });
        panel.append(liste);
      }
    } else if (durum.panel === "tahmini") {
      panel.append(yeniOge("h3", "", "Tahminî canlandırma"));
      panel.append(yeniOge("p", "gp-tahmin-uyari", "Bu bölüm bir tahmindir. Her ayrıntı kitaplarda yazmaz; kaynakların sustuğu yerleri, kaynaklara en uygun biçimde tamamlayarak gösteriyoruz."));
      if (durak.tur === "canlandirma") {
        panel.append(yeniOge("p", "", "Karşılaştırmadaki geçmiş görünüm de bir canlandırmadır: " + (durak.donem || durak.altBaslik) + ". Onu hazırlayanlar da kalıntılardan yola çıkarak tahmin yürütmüştür."));
      }
      const tahminler = veri.noktalar.map((n, i) => [n, i]).filter(([n]) => n.guven === "tahmin" && noktaBuDurakta(n));
      if (tahminler.length) {
        panel.append(yeniOge("p", "gp-kucuk", "Resimde işaretli tahminler:"));
        const liste = yeniOge("ul", "gp-belirsiz-listesi");
        tahminler.forEach(function ([nokta, i]) {
          const li = document.createElement("li");
          const dugme = yeniOge("button", "gp-liste-isaret");
          dugme.type = "button";
          dugme.append(yeniOge("span", "gp-rozet gp-tahmin", "Tahmin"), " " + (i + 1) + ". " + nokta.baslik);
          dugme.addEventListener("click", () => noktaSec(i));
          li.append(dugme);
          liste.append(li);
        });
        panel.append(liste);
      }
      const yer = durum.yer;
      if (yer.modeller && yer.modeller.length) {
        panel.append(yeniOge("p", "", "EŞİK'in 3B modeli de bir tahminî canlandırmadır: ölçüsü kaynakta olan bölümler ölçüye göre, olmayanlar \"temsilî\" olarak yapıldı."));
        const ac = yeniOge("button", "gp-tahmin-3b", "3B tahminî canlandırmayı aç");
        ac.type = "button";
        ac.addEventListener("click", () => ucBoyut.ac(yer, ac));
        panel.append(ac);
      } else if (!tahminler.length && durak.tur !== "canlandirma") {
        panel.append(yeniOge("p", "", "Bu yer için tahminî canlandırma henüz hazırlanmadı."));
      }
    } else {
      panel.append(yeniOge("h3", "", "Kesin olmayan bölümler"));
      if (durak.belirsizlik) panel.append(yeniOge("p", "", durak.belirsizlik));
      const belirsizler = veri.noktalar
        .map((n, i) => [n, i])
        .filter(([n]) => n.guven !== "kesin" && noktaBuDurakta(n));
      if (belirsizler.length) {
        const liste = yeniOge("ul", "gp-belirsiz-listesi");
        belirsizler.forEach(function ([nokta, i]) {
          const li = document.createElement("li");
          const dugme = yeniOge("button", "gp-liste-isaret");
          dugme.type = "button";
          dugme.append(yeniOge("span", "gp-rozet gp-" + nokta.guven, GUVEN[nokta.guven].ad), " " + (i + 1) + ". " + nokta.baslik);
          dugme.addEventListener("click", () => noktaSec(i));
          li.append(dugme);
          liste.append(li);
        });
        panel.append(liste);
        panel.append(yeniOge("p", "gp-kucuk", "Resimde yalnızca bu işaretler gösteriliyor. Kesin bilgilerin işaretleri Kaynaklar kutusunda çıkar."));
      }
      const lejant = yeniOge("ul", "gp-lejant");
      Object.entries(GUVEN).forEach(function ([anahtar, g]) {
        const li = document.createElement("li");
        const ad = yeniOge("strong", "", g.ad + ":");
        li.append(yeniOge("span", "gp-nokta gp-" + anahtar), ad, " " + g.aciklama);
        lejant.append(li);
      });
      panel.append(lejant);
    }
    isaretGorunumu();
  }

  $$(".gp-kutu", ekran).forEach(function (kutu) {
    kutu.addEventListener("click", function () {
      durum.panel = kutu.dataset.panel;
      paneliCiz();
    });
  });

  // --- Ek görseller ----------------------------------------------------
  function belgeleriCiz(durak) {
    const belgeler = durak.belgeler || [];
    $e(".gp-belgeler").hidden = belgeler.length === 0;
    $e(".gp-belge-listesi").replaceChildren(...belgeler.map(function (b) {
      const sekil = yeniOge("figure", "gp-belge");
      const baglanti = yeniOge("a");
      baglanti.href = b.adres;
      baglanti.target = "_blank";
      baglanti.rel = "noopener noreferrer";
      baglanti.title = "Büyük hâlini yeni sekmede aç";
      const resim = resimOlustur(b.adres, durum.yer.ad + ": " + (b.aciklama || b.kisa));
      resim.loading = "lazy";
      resim.addEventListener("error", function () {
        baglanti.replaceChildren(yeniOge("span", "gp-belge-hata", "Görsel yüklenemedi"));
      });
      baglanti.append(resim);
      const yazi = yeniOge("figcaption");
      yazi.append(yeniOge("strong", "", b.kisa), " " + (b.aciklama || ""), " ", kaynakSatiri(b.kaynak));
      sekil.append(baglanti, yazi);
      return sekil;
    }));
  }

  // --- Zaman durakları -------------------------------------------------
  function zamaniCiz() {
    const veri = pencereVerisi(durum.yer);
    zaman.replaceChildren(...veri.duraklar.map(function (durak) {
      const li = document.createElement("li");
      const dugme = yeniOge("button", "gp-durak");
      dugme.type = "button";
      dugme.dataset.durak = durak.id;
      dugme.append(
        yeniOge("strong", "", durak.etiket),
        yeniOge("span", "", durak.altBaslik + (durak.hiza || durak.tur === "tahmini" ? "" : " · belgeler"))
      );
      dugme.addEventListener("click", () => durakSec(durak.id));
      li.append(dugme);
      return li;
    }));
  }

  function durakSec(id) {
    const veri = pencereVerisi(durum.yer);
    const durak = veri.duraklar.find((d) => d.id === id) || veri.duraklar[0];
    durum.durak = durak;

    $$(".gp-durak", zaman).forEach((d) => d.setAttribute("aria-pressed", String(d.dataset.durak === durak.id)));

    // Etikette görselin kaynağı da yazsın (ör. "Tahminî canlandırma · Lanckoroński (1890)")
    const hizaKaynak = durak.hiza && (durak.hiza.kaynak || [])[0];
    const hizaKunye = hizaKaynak && (veri.kaynaklar || [])[hizaKaynak - 1];
    const kisaKaynak = hizaKunye && window.esikAsistan ? " · " + window.esikAsistan.kisaAd(hizaKunye.kunye) : "";
    $e(".gp-etiket-sag").textContent = durak.tur === "tahmini" ? "Yapay zekâ ile tahminî"
      : durak.tur === "belge"
      ? "Geçmiş · " + durak.etiket + " belgesi"
      : kisaKaynak ? "Canlandırma" + kisaKaynak : "Geçmiş · Tahminî canlandırma";
    $e(".gp-etiket-sag").title = hizaKunye ? hizaKunye.kunye : "";
    $e(".gp-donem-yazisi").textContent = durak.donem || durak.altBaslik;
    $e(".gp-not").textContent = durak.tur === "tahmini"
      ? "Bu resim kaynaklara göre yapay zekâyla üretildi, fotoğraf değildir. Gerçeğini görmek için diğer durakları seç."
      : !durak.hiza
      ? "Bu dönem için aynı açıdan bir görsel yok; karşılaştırma yapılamıyor."
      : durak.tur === "belge"
        ? "Geçmiş görünümü dönemin çizimidir, fotoğraf değildir; ayrıntılar için Belirsizlikler'e bak."
        : "Geçmiş görünümü bir canlandırmadır; kesinliği olmayan bölümler ayrıca belirtilir.";

    sahneyiKur(veri, durak);
    cizgiyiKoy(durak.tur === "tahmini" ? 0 : 50);
    $e(".gp-surukle-ipucu").hidden = durak.tur === "tahmini";
    isaretleriCiz();
    paneliCiz();
    belgeleriCiz(durak);
  }

  // --- Bir yerin penceresini aç ---------------------------------------
  function yeriGoster(yer) {
    durum.yer = yer;
    durum.nokta = null;
    durum.panel = "donem";
    const veri = pencereVerisi(yer);

    secimBolumu.hidden = true;
    yerBolumu.hidden = false;
    $e(".gp-yer-adi").textContent = yer.ad;
    $e(".gp-yer-adi").hidden = false;
    bilgi.hidden = true;

    zamaniCiz();
    durakSec(veri.duraklar[0].id);

    const kaynakVar = veri.kaynaklar.length > 0;
    $e(".gp-kaynakca-baglantisi").hidden = !kaynakVar;
    $e(".gp-kaynakca-baglantisi").href = kaynakcaAdresi(yer);
    $e(".gp-foto-kaynak").textContent = veri.bugun.kaynakYazisi ? "Güncel fotoğraf: " + veri.bugun.kaynakYazisi : "";
    $e(".gp-kaynaklar").hidden = !kaynakVar && !veri.bugun.kaynakYazisi;
    ekran.scrollTop = 0;
  }

  // --- Yer seçim ekranı ------------------------------------------------
  function secimiGoster() {
    durum.yer = null;
    secimBolumu.hidden = false;
    yerBolumu.hidden = true;
    $e(".gp-yer-adi").hidden = true;

    const hazir = yerler.filter((y) => y.gecmis);
    const digerleri = yerler.filter((y) => !y.gecmis);

    const kartlar = [...hazir, ...digerleri].map(function (yer) {
      const dugme = yeniOge("button", "gp-secim-karti");
      dugme.type = "button";
      const foto = kapakFotografi(yer);
      dugme.innerHTML = "<span class=\"gp-secim-foto\"></span><strong></strong><span class=\"gp-secim-durum\"></span>";
      if (foto) {
        const resim = document.createElement("img");
        resim.alt = "";
        resim.loading = "lazy";
        resim.decoding = "async";
        kartFotografiAyarla(resim, foto, "(max-width: 760px) 50vw, 300px");
        dugme.querySelector(".gp-secim-foto").append(resim);
      }
      dugme.querySelector("strong").textContent = yer.ad;
      if (yer.gecmis) pencereVerisi(yer);
      const karsilastirma = yer.gecmis ? yer.gecmis.duraklar.filter((d) => d.hiza).length : 0;
      dugme.querySelector(".gp-secim-durum").textContent = yer.gecmis
        ? "Tahminî canlandırma · " + yer.gecmis.duraklar.filter((d) => d.tur !== "tahmini").length + " zaman durağı · " + (karsilastirma
          ? karsilastirma + " karşılaştırma"
          : yer.gecmis.duraklar.reduce((t, d) => t + (d.belgeler || []).length, 0) + " belge")
        : "Hazırlanıyor";
      if (!yer.gecmis) dugme.classList.add("gp-hazirlaniyor");
      else dugme.insertAdjacentHTML("beforeend", '<span class="gp-secim-ac" aria-hidden="true">Pencereyi aç ›</span>');
      dugme.addEventListener("click", () => yeriGoster(yer));
      dugme.dataset.arama = metniHazirla(yer.ad + " " + yer.konum + " " + yer.kategori);
      return dugme;
    });
    // Hazır olanlar büyük kartla, hazırlananlar "Yakında" başlığı altında küçük satırlarla
    const yakindaBasligi = yeniOge("h4", "gp-yakinda-baslik");
    yakindaBasligi.textContent = "Yakında açılacak pencereler";
    kartlar.splice(hazir.length, 0, yakindaBasligi);
    if (!digerleri.length) yakindaBasligi.hidden = true;
    $e(".gp-secim-kartlari").replaceChildren(...kartlar);
    secimAramasi.value = "";
    secimiSuz();
    ekran.scrollTop = 0;
  }

  const secimAramasi = $e(".gp-secim-arama input");
  function secimiSuz() {
    const aranan = metniHazirla(secimAramasi.value);
    let bulunan = 0;
    $$(".gp-secim-karti", ekran).forEach(function (kart) {
      kart.hidden = !kart.dataset.arama.includes(aranan);
      if (!kart.hidden) bulunan++;
    });
    $e(".gp-secim-bos").hidden = bulunan > 0;
    const yakindaBasligi = $e(".gp-yakinda-baslik");
    if (yakindaBasligi) yakindaBasligi.hidden = !$$(".gp-secim-karti.gp-hazirlaniyor", ekran).some((k) => !k.hidden);
  }
  secimAramasi.addEventListener("input", secimiSuz);

  function ac() {
    profil.pencereAcildi();
    ekran.showModal();
    document.body.classList.add("gecmis-acik");
    olcegiGuncelle();
  }

  // --- Geri / kapat -----------------------------------------------------
  $e(".gecmis-kapat").addEventListener("click", function () {
    if (durum.secimdenGeldi && durum.yer) {
      secimiGoster();
      $(".gp-secim-karti", ekran)?.focus();
    } else {
      ekran.close();
    }
  });

  ekran.addEventListener("close", function () {
    document.body.classList.remove("gecmis-acik");
    if (durum.acanDugme && durum.acanDugme.isConnected) durum.acanDugme.focus();
  });

  return {
    // Ayrıntı sayfasından: doğrudan o yerin penceresi
    yerIcinAc(yer, acanDugme) {
      durum.secimdenGeldi = false;
      durum.acanDugme = acanDugme;
      yeriGoster(yer);
      ac();
    },
    // Ana sayfadan: önce yer seçimi
    secimleAc(acanDugme) {
      durum.secimdenGeldi = true;
      durum.acanDugme = acanDugme;
      secimiGoster();
      ac();
    }
  };
})();

$(".detay-gecmis-ac", detayPenceresi).addEventListener("click", function () {
  pencere.yerIcinAc(detay.yer, this);
});

$("#pencere-ac").addEventListener("click", function () {
  pencere.secimleAc(this);
  pencereGorselleriniHazirla();
});

// 1890 çizimleri (Internet Archive) her istekte yeniden hazırlandığı için yavaş gelir.
// Pencere açılır açılmaz, kullanıcı daha yer seçerken arkada indirmeye başla.
let pencereHazirlandi = false;
function pencereGorselleriniHazirla() {
  if (pencereHazirlandi) return;
  pencereHazirlandi = true;
  yerler.forEach(function (yer) {
    (yer.gecmis && yer.gecmis.duraklar || []).forEach(function (durak) {
      if (durak.hiza && durak.hiza.gorsel) fotoYukle(durak.hiza.gorsel).catch(() => {});
    });
    if (yer.gecmis && yer.gecmis.bugun) fotoYukle(yer.gecmis.bugun.gorsel).catch(() => {});
  });
}


// ---------------------------------------------------------------------
// 9. MİNİ OYUNLAR
// ---------------------------------------------------------------------

(function () {
  const acDugmesi = $("#oyunlar-ac");

  const pencere = document.createElement("dialog");
  pencere.className = "oyun-penceresi";
  pencere.setAttribute("aria-labelledby", "oyun-pencere-basligi");
  pencere.innerHTML = `
    <div class="oyun-pencere-ust">
      <div>
        <h2 id="oyun-pencere-basligi">Mini Oyunlar</h2>
        <p>Oynayarak keşfet, öğrendiklerini pekiştir.</p>
      </div>
      <button type="button" class="oyun-pencere-kapat" aria-label="Oyunlar ekranını kapat" autofocus>×</button>
    </div>

    <div class="oyun-secim-kartlari">
      <article class="oyun-secim-karti oyun-tur-yapboz">
        <span class="oyun-simge" aria-hidden="true"><svg viewBox="0 0 48 48"><rect x="9" y="9" width="12" height="12" rx="2"/><rect x="23" y="9" width="12" height="12" rx="2"/><rect x="9" y="23" width="12" height="12" rx="2"/><rect x="27" y="27" width="12" height="12" rx="2" transform="rotate(12 33 33)"/><path d="M23 29v6h4" stroke-dasharray="2 2.5"/></svg></span>
        <div class="oyun-yazi">
          <h3>Yapboz</h3>
          <p>Parçaları birleştir, tarihî yerin fotoğrafını tamamla.</p>
          <p class="oyun-ozet"><span>9 parça</span><span>Fotoğraflı yerler</span></p>
        </div>
        <button type="button" data-oyun="Yapboz" aria-label="Yapbozu oyna">Oyna</button>
      </article>
      <article class="oyun-secim-karti oyun-tur-eslesme">
        <span class="oyun-simge" aria-hidden="true"><svg viewBox="0 0 48 48"><rect x="8" y="12" width="18" height="26" rx="3" transform="rotate(-8 17 25)"/><rect x="22" y="10" width="18" height="26" rx="3" transform="rotate(8 31 23)"/><path d="M27 22a4 4 0 0 1 8 0v7h-8Z"/></svg></span>
        <div class="oyun-yazi">
          <h3>Eşleştirme</h3>
          <p>Kartları aç, aynı tarihî yerin iki kartını bul.</p>
          <p class="oyun-ozet"><span>6 çift</span><span>12 kart</span></p>
        </div>
        <button type="button" data-oyun="Eşleştirme" aria-label="Eşleştirmeyi oyna">Oyna</button>
      </article>
      <article class="oyun-secim-karti oyun-tur-bilgi">
        <span class="oyun-simge" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M10 12h28a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H22l-8 6v-6h-4a3 3 0 0 1-3-3V15a3 3 0 0 1 3-3Z"/><path d="M20.5 19.5a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.2-1.5 2.3"/><circle cx="24" cy="29" r=".6"/></svg></span>
        <div class="oyun-yazi">
          <h3>Bilgi Testi</h3>
          <p>Kaynaklı sorularla tarihî yerleri ne kadar tanıdığını sına.</p>
          <p class="oyun-ozet"><span>8 soru</span><span>Her soru kaynaklı</span></p>
        </div>
        <button type="button" data-oyun="Bilgi" aria-label="Bilgi Testini başlat">Başla</button>
      </article>
    </div>

    <p class="oyun-secim-durumu" role="status"></p>
  `;
  // Oyun pencereleri ayrıntı penceresinden önce gelsin (eski sıra korunur)
  document.body.insertBefore(pencere, detayPenceresi);

  const secim = $(".oyun-secim-kartlari", pencere);
  const genelMesaj = $(".oyun-secim-durumu", pencere);
  const oyunlar = []; // her oyun: { alan, durdur() }

  function oyunuAc(oyun) {
    oyunlar.forEach((o) => { o.durdur(); o.alan.hidden = true; });
    secim.hidden = true;
    genelMesaj.hidden = true;
    oyun.alan.hidden = false;
    pencere.classList.add("oyun-oynaniyor");
    pencere.scrollTop = 0;
  }

  function secimeDon() {
    oyunlar.forEach((o) => { o.durdur(); o.alan.hidden = true; });
    secim.hidden = false;
    genelMesaj.hidden = false;
    pencere.classList.remove("oyun-oynaniyor");
  }

  acDugmesi.addEventListener("click", function () {
    if (pencere.open) return;
    pencere.showModal();
    document.body.classList.add("oyun-ekrani-acik");
  });

  $(".oyun-pencere-kapat", pencere).addEventListener("click", () => pencere.close());

  pencere.addEventListener("close", function () {
    secimeDon();
    document.body.classList.remove("oyun-ekrani-acik");
    acDugmesi.focus();
  });

  // ---- 9a. Yapboz ---------------------------------------------------
  (function () {
    const secDugmesi = $('[data-oyun="Yapboz"]', pencere);

    const alan = document.createElement("section");
    alan.className = "yapboz-onarim";
    alan.hidden = true;
    alan.innerHTML = `
      <div class="yapboz-baslik">
        <h3></h3>
        <button type="button" data-islem="geri" aria-label="Oyun seçimine dön">← Oyunlar</button>
      </div>

      <form class="puzzle-arama">
        <input type="search" placeholder="Yer veya şehir ara" aria-label="Yapboz için yer ara">
        <button type="submit">Ara</button>
      </form>

      <select class="puzzle-sonuclar" aria-label="Yapboz için yer seç" hidden></select>
      <p class="puzzle-arama-mesaji" role="status"></p>

      <div class="yapboz-tahtasi" role="group" aria-label="Dokuz parçalı yapboz"></div>
      <p class="yapboz-durum" role="status"></p>

      <div class="yapboz-islemler">
        <button type="button" data-islem="ipucu" aria-expanded="false">İpucu: Tam fotoğrafı göster</button>
        <button type="button" data-islem="yeniden">Yeniden başlat</button>
      </div>

      <img class="yapboz-ipucu" alt="" hidden>
    `;
    secim.after(alan);

    const baslik = $("h3", alan);
    const tahta = $(".yapboz-tahtasi", alan);
    const mesaj = $(".yapboz-durum", alan);
    const arama = $(".puzzle-arama", alan);
    const liste = $(".puzzle-sonuclar", alan);
    const aramaMesaji = $(".puzzle-arama-mesaji", alan);
    const ipucu = $(".yapboz-ipucu", alan);
    const ipucuDugmesi = $('[data-islem="ipucu"]', alan);
    const geriDugmesi = $('[data-islem="geri"]', alan);

    let yer = null;
    let parcalar = [];
    let secilen = null;
    let fotoOrani = 1; // fotoğrafın genişlik / yükseklik oranı
    let yapbozAdresi = ""; // açılan fotoğrafın adresi (960 piksel; gerekirse yedek)
    let yukleme = 0; // eski fotoğraf yüklemeleri sonradan araya girmesin

    const oyun = { alan, durdur: () => yukleme++ };
    oyunlar.push(oyun);

    const dogruSayisi = () => parcalar.filter((parca, konum) => parca === konum).length;

    function ipucuGizle() {
      ipucu.hidden = true;
      ipucuDugmesi.textContent = "İpucu: Tam fotoğrafı göster";
      ipucuDugmesi.setAttribute("aria-expanded", "false");
    }

    function ciz(odak) {
      tahta.replaceChildren();

      parcalar.forEach(function (parca, konum) {
        const dugme = document.createElement("button");
        dugme.type = "button";
        dugme.className = "yapboz-parcasi";
        dugme.style.backgroundImage = 'url("' + yapbozAdresi + '")';
        // Tahta karedir, parçalar eşit karelerdir. Fotoğraf ezilmez; ortadan kare olarak kırpılır.
        // (Yatay fotoğrafta sağdan-soldan, dikey fotoğrafta alttan-üstten eşit pay kesilir.)
        const sutun = parca % 3;
        const satir = Math.floor(parca / 3);
        if (fotoOrani >= 1) {
          dugme.style.backgroundSize = (300 * fotoOrani) + "% 300%";
          const x = (sutun + 1.5 * (fotoOrani - 1)) / (3 * fotoOrani - 1) * 100;
          dugme.style.backgroundPosition = x + "% " + (satir * 50) + "%";
        } else {
          dugme.style.backgroundSize = "300% " + (300 / fotoOrani) + "%";
          const y = (satir + 1.5 * (1 / fotoOrani - 1)) / (3 / fotoOrani - 1) * 100;
          dugme.style.backgroundPosition = (sutun * 50) + "% " + y + "%";
        }
        dugme.setAttribute("aria-label", (konum + 1) + ". konum, " + (parca + 1) + ". parça");
        dugme.setAttribute("aria-pressed", String(secilen === konum));

        dugme.addEventListener("click", function () {
          if (dogruSayisi() === 9) return;

          if (secilen === null) {
            secilen = konum;
          } else if (secilen === konum) {
            secilen = null;
          } else {
            [parcalar[secilen], parcalar[konum]] = [parcalar[konum], parcalar[secilen]];
            secilen = null;
          }
          ciz(konum);
        });

        tahta.append(dugme);
      });

      const bitti = dogruSayisi() === 9;
      mesaj.classList.toggle("yapboz-tamamlandi", bitti);
      tahta.classList.toggle("yapboz-bitti", bitti);

      if (bitti) {
        mesaj.textContent = "✓ Tebrikler! Yapbozu tamamladın.";
        profil.oyunBitti("yapboz", yer.ad, yukleme);
      } else if (secilen !== null) {
        mesaj.textContent = "Yer değiştirmek için ikinci parçaya bas.";
      } else {
        mesaj.textContent = dogruSayisi() + " / 9 parça doğru yerde. İki parçaya basarak yerlerini değiştir.";
      }

      // Klavyeyle oynarken odak bastığın parçada kalsın
      if (typeof odak === "number") tahta.children[odak].focus();
    }

    function baslat(kayit) {
      yer = kayit;
      const buYukleme = ++yukleme;

      baslik.textContent = yer.ad;
      if (typeof yerSeciminiGuncelle === "function") yerSeciminiGuncelle();
      mesaj.classList.remove("yapboz-tamamlandi");
      tahta.classList.remove("yapboz-bitti");
      mesaj.textContent = "Fotoğraf yükleniyor…";
      tahta.replaceChildren();

      ipucuGizle();
      ipucu.alt = yer.ad + " tamamlanmış fotoğrafı";

      fotoYukle(fotoBoyu(kapakFotografi(yer), 960)).then(function (foto) {
        if (buYukleme !== yukleme) return;

        // Fotoğrafın oranı: kare tahtaya ezilmeden kırpmak için
        yapbozAdresi = foto.adres;
        ipucu.src = foto.adres;
        fotoOrani = foto.genislik / foto.yukseklik || 1;

        parcalar = karistir([0, 1, 2, 3, 4, 5, 6, 7, 8]);
        if (dogruSayisi() === 9) [parcalar[0], parcalar[1]] = [parcalar[1], parcalar[0]];

        secilen = null;
        ciz();
      }).catch(function () {
        if (buYukleme !== yukleme) return;
        mesaj.textContent = "Bu yerin fotoğrafı yüklenemedi. Başka bir yer seçebilirsin.";
      });
    }

    arama.addEventListener("submit", function (olay) {
      olay.preventDefault();

      const aranan = metniHazirla($("input", arama).value);
      const bulunanlar = fotografliYerler()
        .filter((kayit) => metniHazirla(kayit.ad + " " + kayit.konum).includes(aranan));

      const ilk = document.createElement("option");
      ilk.value = "";
      ilk.textContent = "Bir yer seç…";

      liste.replaceChildren(ilk, ...bulunanlar.map(function (kayit) {
        const secenek = document.createElement("option");
        secenek.value = kayit.ad;
        secenek.textContent = kayit.ad;
        return secenek;
      }));

      liste.hidden = bulunanlar.length === 0;
      aramaMesaji.textContent = bulunanlar.length ? "" : "Uygun fotoğraflı yer bulunamadı.";
      if (bulunanlar.length) liste.focus();
    });

    liste.addEventListener("change", function () {
      const kayit = yerBul(liste.value);
      if (!kayit || !kapakFotografi(kayit)) return;
      baslat(kayit);
      liste.hidden = true;
    });

    // Yer seçimi: fotoğraflı küçük düğmeler (arama kutusunun yerine)
    const yerSecici = document.createElement("div");
    yerSecici.className = "yapboz-yerler";
    yerSecici.setAttribute("role", "group");
    yerSecici.setAttribute("aria-label", "Yapboz için yer seç");
    fotografliYerler().forEach(function (kayit) {
      const d = document.createElement("button");
      d.type = "button";
      d.dataset.yer = kayit.ad;
      d.innerHTML = '<img alt="" loading="lazy" decoding="async"><span></span>';
      $("img", d).src = fotoBoyu(kapakFotografi(kayit), 250);
      $("span", d).textContent = kayit.ad;
      d.addEventListener("click", () => baslat(kayit));
      yerSecici.append(d);
    });
    arama.before(yerSecici);
    const yerSeciminiGuncelle = () => $$("button", yerSecici).forEach((d) => d.setAttribute("aria-pressed", String(Boolean(yer) && d.dataset.yer === yer.ad)));

    secDugmesi.addEventListener("click", function () {
      const ilkYer = fotografliYerler()[0];
      if (!ilkYer) {
        genelMesaj.textContent = "Önce bir yere fotoğraf eklemeliyiz.";
        return;
      }

      oyunuAc(oyun);
      liste.hidden = true;
      arama.reset();
      aramaMesaji.textContent = "";

      baslat(ilkYer);
      geriDugmesi.focus();
    });

    geriDugmesi.addEventListener("click", function () {
      secimeDon();
      secDugmesi.focus();
    });

    $('[data-islem="yeniden"]', alan).addEventListener("click", function () {
      if (yer) baslat(yer);
    });

    ipucuDugmesi.addEventListener("click", function () {
      if (!ipucu.hidden) {
        ipucuGizle();
        return;
      }
      ipucu.hidden = false;
      ipucuDugmesi.textContent = "İpucunu gizle";
      ipucuDugmesi.setAttribute("aria-expanded", "true");
    });
  })();

  // ---- 9c. Bilgi Testi ---------------------------------------------------
  // Sorular veri.js'teki BILGI_SORULARI'ndan gelir; her biri kaynaklıdır.
  (function () {
    if (typeof BILGI_SORULARI === "undefined" || !BILGI_SORULARI.length) return;
    const SORU_SAYISI = 8;
    const HARFLER = ["A", "B", "C", "D"];

    const alan = document.createElement("section");
    alan.className = "bilgi-testi";
    alan.hidden = true;
    alan.innerHTML = `
      <div class="eslesme-ust">
        <h3>Bilgi Testi</h3>
        <button type="button" data-bilgi-testi="geri" aria-label="Oyun seçimine dön">← Oyunlar</button>
      </div>
      <div class="bt-ilerleme"><span class="bt-sayac"></span><span class="bt-cubuk"><span></span></span><span class="bt-puan"></span></div>
      <div class="bt-soru-alani">
        <p class="bt-yer"></p>
        <h4 class="bt-soru"></h4>
        <div class="bt-secenekler" role="group" aria-label="Seçenekler"></div>
        <div class="bt-geri-bildirim" role="status" hidden>
          <strong></strong> <span></span>
          <a class="bt-kaynak" target="_blank" rel="noopener noreferrer">Kaynağı incele ↗</a>
        </div>
        <button type="button" class="ana-dugme bt-sonraki" hidden>Sonraki soru →</button>
      </div>
      <div class="bt-sonuc" hidden>
        <p class="bt-sonuc-puan"></p>
        <p class="bt-sonuc-yazi"></p>
        <button type="button" class="ana-dugme bt-yeniden">Yeni test</button>
      </div>
    `;
    secim.after(alan);

    let sorular = [];
    let sira = 0;
    let dogruSayisi = 0;
    let turKimligi = 0;

    oyunlar.push({ alan, durdur() {} });

    const karistir = (dizi) => {
      const d = dizi.slice();
      for (let i = d.length - 1; i > 0; i--) {
        const k = Math.floor(Math.random() * (i + 1));
        [d[i], d[k]] = [d[k], d[i]];
      }
      return d;
    };

    function basla() {
      sorular = karistir(BILGI_SORULARI).slice(0, Math.min(SORU_SAYISI, BILGI_SORULARI.length));
      sira = 0;
      dogruSayisi = 0;
      turKimligi = Date.now();
      $(".bt-soru-alani", alan).hidden = false;
      $(".bt-sonuc", alan).hidden = true;
      soruyuGoster();
    }

    function soruyuGoster() {
      const q = sorular[sira];
      $(".bt-sayac", alan).textContent = "Soru " + (sira + 1) + " / " + sorular.length;
      $(".bt-cubuk span", alan).style.width = (sira / sorular.length) * 100 + "%";
      $(".bt-puan", alan).textContent = dogruSayisi + " doğru";
      $(".bt-yer", alan).textContent = q.yer;
      $(".bt-soru", alan).textContent = q.soru;
      $(".bt-geri-bildirim", alan).hidden = true;
      $(".bt-sonraki", alan).hidden = true;
      $(".bt-secenekler", alan).classList.toggle("bt-dogru-yanlis", q.secenekler.length === 2);
      $(".bt-secenekler", alan).replaceChildren(...q.secenekler.map(function (metin, i) {
        const d = document.createElement("button");
        d.type = "button";
        d.className = "bt-secenek";
        d.innerHTML = "<b></b><span></span>";
        $("b", d).textContent = q.secenekler.length === 2 ? (i === 0 ? "D" : "Y") : HARFLER[i];
        $("span", d).textContent = metin;
        d.addEventListener("click", () => cevapla(i));
        return d;
      }));
      $(".bt-secenek", alan).focus();
    }

    function cevapla(i) {
      const q = sorular[sira];
      const dugmeler = alan.querySelectorAll(".bt-secenek");
      dugmeler.forEach((d, k) => {
        d.disabled = true;
        if (k === q.dogru) d.classList.add("dogru");
        else if (k === i) d.classList.add("yanlis");
      });
      const bildi = i === q.dogru;
      if (bildi) dogruSayisi++;
      $(".bt-puan", alan).textContent = dogruSayisi + " doğru";
      const geri = $(".bt-geri-bildirim", alan);
      geri.classList.toggle("bt-bildi", bildi);
      $("strong", geri).textContent = bildi ? "Doğru!" : "Yanlış.";
      $("span", geri).textContent = q.aciklama;
      const yer = yerBul(q.yer);
      const kaynak = $(".bt-kaynak", geri);
      // Sorunun [n] kaynağı (yerin numaralı listesi); yoksa metnin eski tek kaynağı
      const numarali = yer && (q.kaynak || []).map((n) => yerKaynaklari(yer)[n - 1]).find((k) => k && k.adres);
      const eski = yer && yer[q.alan] && yer[q.alan].kaynak;
      const hedef = numarali ? { adres: numarali.adres, ad: numarali.kunye } : eski;
      kaynak.hidden = !(hedef && hedef.adres);
      if (hedef && hedef.adres) {
        kaynak.href = hedef.adres;
        kaynak.title = hedef.ad || "";
      }
      geri.hidden = false;
      const sonraki = $(".bt-sonraki", alan);
      sonraki.textContent = sira + 1 < sorular.length ? "Sonraki soru →" : "Sonucu gör →";
      sonraki.hidden = false;
      sonraki.focus();
    }

    function sonucuGoster() {
      $(".bt-cubuk span", alan).style.width = "100%";
      $(".bt-soru-alani", alan).hidden = true;
      $(".bt-sonuc", alan).hidden = false;
      const oran = dogruSayisi / sorular.length;
      $(".bt-sonuc-puan", alan).textContent = dogruSayisi + " / " + sorular.length;
      $(".bt-sonuc-yazi", alan).textContent = oran === 1
        ? "Kusursuz! Bütün soruları bildin."
        : oran >= 0.6
          ? "Çok iyi! Bilmediğin soruların kaynaklarına göz atabilirsin."
          : "Yer sayfalarındaki Tarihsel Geçmiş bölümlerini okuyup yeniden dene.";
      profil.bilgiTestiBitti(dogruSayisi, sorular.length, turKimligi);
      $(".bt-yeniden", alan).focus();
    }

    $(".bt-sonraki", alan).addEventListener("click", function () {
      sira++;
      if (sira < sorular.length) soruyuGoster();
      else sonucuGoster();
    });
    $(".bt-yeniden", alan).addEventListener("click", basla);
    $('[data-bilgi-testi="geri"]', alan).addEventListener("click", function () {
      secimeDon();
      $('[data-oyun="Bilgi"]', pencere).focus();
    });
    $('[data-oyun="Bilgi"]', pencere).addEventListener("click", function () {
      oyunuAc(oyunlar.find((o) => o.alan === alan));
      basla();
    });
  })();

  // ---- 9b. Eşleştirme -------------------------------------------------
  (function () {
    const secDugmesi = $('[data-oyun="Eşleştirme"]', pencere);

    const alan = document.createElement("section");
    alan.className = "eslesme-onarim";
    alan.hidden = true;
    alan.innerHTML = `
      <div class="eslesme-ust">
        <h3>Tarihî yerleri eşleştir</h3>
        <button type="button" data-eslesme="geri" aria-label="Oyun seçimine dön">← Oyunlar</button>
      </div>

      <p class="eslesme-mesaj" role="status"></p>
      <div class="eslesme-tahta" role="group" aria-label="Eşleştirme kartları"></div>
      <button type="button" data-eslesme="yeniden">Yeniden başlat</button>
    `;
    secim.after(alan);

    const tahta = $(".eslesme-tahta", alan);
    const mesaj = $(".eslesme-mesaj", alan);
    const geriDugmesi = $('[data-eslesme="geri"]', alan);

    let acik = [];
    let bulunan = 0;
    let toplam = 0;
    let bekleniyor = false;
    let zamanlayici = null;

    const oyun = {
      alan,
      durdur() {
        clearTimeout(zamanlayici);
      }
    };
    oyunlar.push(oyun);

    function kartiCiz(kart) {
      kart.dugme.replaceChildren();
      kart.dugme.classList.toggle("bulundu", kart.bulundu);

      if (kart.acik || kart.bulundu) {
        const resim = document.createElement("img");
        kartFotografiAyarla(resim, kapakFotografi(kart.yer), "(max-width: 760px) 45vw, 220px");
        resim.alt = "";
        resim.addEventListener("error", () => (resim.hidden = true));

        const ad = document.createElement("span");
        ad.textContent = kart.yer.ad;

        kart.dugme.append(resim, ad);
        kart.dugme.setAttribute("aria-label", kart.yer.ad + (kart.bulundu ? ", eşleşti" : ", açık"));
      } else {
        kart.dugme.innerHTML = '<span class="kart-arka" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 21V10a7 7 0 0 1 14 0v11"/><path d="M8.5 21v-9.5a3.5 3.5 0 0 1 7 0V21"/></svg></span>';
        kart.dugme.setAttribute("aria-label", (kart.sira + 1) + ". kapalı kartı aç");
      }

      kart.dugme.setAttribute("aria-disabled", String(kart.bulundu));
    }

    function kartAc(kart) {
      if (bekleniyor || kart.acik || kart.bulundu) return;

      kart.acik = true;
      acik.push(kart);
      kartiCiz(kart);

      if (acik.length !== 2) return;

      const [ilk, ikinci] = acik;

      if (ilk.yer.ad === ikinci.yer.ad) {
        ilk.bulundu = true;
        ikinci.bulundu = true;
        bulunan++;
        kartiCiz(ilk);
        kartiCiz(ikinci);
        acik = [];

        tahta.classList.toggle("eslesme-bitti", bulunan === toplam);
        if (bulunan === toplam) profil.oyunBitti("eslestirme", null, Date.now());
        mesaj.textContent = bulunan === toplam
          ? "Tebrikler! Bütün yerleri eşleştirdin."
          : bulunan + " / " + toplam + " çift bulundu. Eşleşen yer: " + ilk.yer.ad;
        return;
      }

      bekleniyor = true;
      mesaj.textContent = "Farklı yerler. Kartların konumlarını hatırla.";

      zamanlayici = setTimeout(function () {
        ilk.acik = false;
        ikinci.acik = false;
        kartiCiz(ilk);
        kartiCiz(ikinci);
        acik = [];
        bekleniyor = false;
        zamanlayici = null;
        mesaj.textContent = bulunan + " / " + toplam + " çift bulundu.";
      }, 1200);
    }

    function baslat() {
      clearTimeout(zamanlayici);
      zamanlayici = null;
      acik = [];
      bulunan = 0;
      bekleniyor = false;
      tahta.replaceChildren();
      tahta.classList.remove("eslesme-bitti");

      // Fotoğraflı yerlerden rastgele en fazla altısı
      const secilenYerler = karistir(fotografliYerler()).slice(0, 6);
      toplam = secilenYerler.length;

      const deste = karistir(secilenYerler.flatMap((yer) => [yer, yer]));

      deste.forEach(function (yer, sira) {
        const dugme = document.createElement("button");
        dugme.type = "button";
        dugme.className = "eslesme-kart";

        const kart = { yer, sira, dugme, acik: false, bulundu: false };
        dugme.addEventListener("click", () => kartAc(kart));

        kartiCiz(kart);
        tahta.append(dugme);
      });

      mesaj.textContent = toplam
        ? "0 / " + toplam + " çift bulundu. İki kart aç."
        : "Önce bir yere fotoğraf eklemeliyiz.";
    }

    secDugmesi.addEventListener("click", function () {
      oyunuAc(oyun);
      baslat();
      geriDugmesi.focus();
    });

    geriDugmesi.addEventListener("click", function () {
      secimeDon();
      secDugmesi.focus();
    });

    $('[data-eslesme="yeniden"]', alan).addEventListener("click", baslat);
  })();
})();



// ---------------------------------------------------------------------
// 10. PAYLAŞILAN BAĞLANTI
// Bağlantının sonu #yer-aspendos-antik-tiyatrosu gibiyse o yerin sayfası açılır.
// ---------------------------------------------------------------------

function baglantidakiYeriAc() {
  const parca = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (!parca.startsWith("yer-")) return;
  const yer = yerler.find((y) => "yer-" + yerKimligi(y.ad) === parca);
  if (yer && !document.querySelector(".yer-detay-penceresi[open]")) window.detayAc(yer, null);
}

baglantidakiYeriAc();
window.addEventListener("hashchange", baglantidakiYeriAc);


// ---------------------------------------------------------------------
// 11. HESABIM ve HESAP AYARLARI
// Cihazda saklanan profil: giriş/şifre yok, hiçbir bilgi internete gitmez.
// Sol menü: Favorilerim, Gitmek İstediklerim, Oyun İlerlemem,
// Gezdiğim Yerler, Kayıtlı Rotalarım.
// ---------------------------------------------------------------------

const hesabim = (function () {
  const EK = {
    kisi: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    ayar: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    yerImi: '<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
    oyun: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10v4M5 12h4M15.5 11.5h.01M18 13.5h.01"/>',
    gezildi: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><path d="m9 10 2 2 4-4"/>',
    rota: '<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5"/>',
    cikis: '<path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M15 8l4 4-4 4M19 12H9"/>',
    kamera: '<path d="M4 8h3l2-3h6l2 3h3v11H4V8Z"/><circle cx="12" cy="13" r="3.5"/>',
    cop: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    ok: '<path d="m9 6 6 6-6 6"/>',
    harita: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6Z"/><path d="M9 4v14M15 6v14"/>',
    yapboz: '<path d="M4 4h6v2a2 2 0 1 0 4 0V4h6v6h-2a2 2 0 1 0 0 4h2v6h-6v-2a2 2 0 1 0-4 0v2H4v-6h2a2 2 0 1 0 0-4H4V4Z"/>',
    kart: '<rect x="3" y="5" width="12" height="15" rx="2"/><path d="M9 3h10a2 2 0 0 1 2 2v13"/>'
  };
  const simge = (ad) => svg(SIMGELER[ad] || EK[ad]);

  const ROZETLER = [
    { ad: "İlk adım", aciklama: "Bir yeri favorilerine ekle.", simge: "kalp", tamam: () => favoriler.size >= 1 },
    { ad: "Gezgin", aciklama: "Bir yeri gezdim olarak işaretle.", simge: "konum", tamam: (v) => v.gezilen.length >= 1 },
    { ad: "Pamfilya yolcusu", aciklama: "Aspendos ve Perge'yi gez.", simge: "rota",
      tamam: (v) => v.gezilen.includes("Aspendos Antik Tiyatrosu") && v.gezilen.includes("Perge Antik Kenti") },
    { ad: "Üç durak", aciklama: "Üç farklı yeri gez.", simge: "konum", tamam: (v) => v.gezilen.length >= 3 },
    { ad: "Selçuklu izinde", aciklama: "Yivli Minare ve Alanya Kalesi'ni gez.", simge: "rota",
      tamam: (v) => v.gezilen.includes("Yivli Minare") && v.gezilen.includes("Alanya Kalesi") },
    { ad: "Büyük kâşif", aciklama: "Uygulamadaki bütün yerleri gez.", simge: "harita", tamam: (v) => v.gezilen.length === yerler.length },
    { ad: "Geçmişe bakan", aciklama: "Geçmişe Açılan Pencere'yi aç.", simge: "kitap", tamam: (v) => v.pencere },
    { ad: "Yapbozcu", aciklama: "Bir yapbozu tamamla.", simge: "yapboz", tamam: (v) => v.oyunlar.yapboz >= 1 },
    { ad: "Hafıza ustası", aciklama: "Eşleştirme oyununu bitir.", simge: "kart", tamam: (v) => v.oyunlar.eslestirme >= 1 },
    { ad: "Tarih meraklısı", aciklama: "Bilgi Testi'nde 8 sorunun en az 6'sını bil.", simge: "kitap", tamam: (v) => (v.bilgiEnIyi || 0) >= 75 }
  ];

  const BOLUMLER = [
    { id: "favoriler", ad: "Favorilerim", simge: "kalp", aciklama: "Kaydettiğin yerler burada." },
    { id: "istenen", ad: "Gitmek İstediklerim", simge: "yerImi", aciklama: "Gitmek istediğin yerleri burada biriktir." },
    { id: "oyun", ad: "Oyun İlerlemem", simge: "oyun", aciklama: "Oyunların ve kazandığın rozetler." },
    { id: "gezilen", ad: "Gezdiğim Yerler", simge: "gezildi", aciklama: "Gittiğin yerleri işaretle, rozet kazan." },
    { id: "rotalar", ad: "Kayıtlı Rotalarım", simge: "rota", aciklama: "Zamanıma Göre Rota'da kaydettiğin rotalar." }
  ];

  const pencere = document.createElement("dialog");
  pencere.className = "hesap-penceresi";
  pencere.setAttribute("aria-labelledby", "hesap-baslik");
  pencere.innerHTML = `
    <header class="sayfa-ust">
      <button type="button" class="geri-dugmesi hesap-kapat" aria-label="Geri dön">${svg(SIMGELER.geri)}</button>
      <h2 id="hesap-baslik">Hesabım</h2>
      <span class="sayfa-logo" aria-hidden="true"><img src="favicon.svg" alt=""><span>EŞİK</span></span>
    </header>

    <div class="hesap-gorunum" data-gorunum="ana">
      <section class="hesap-afis">
        <span class="hesap-avatar" aria-hidden="true"></span>
        <div class="hesap-afis-yazi">
          <strong class="hesap-ad"></strong>
          <span class="hesap-eposta"></span>
        </div>
        <button type="button" class="ikincil-dugme hesap-ayarlar-ac">${simge("ayar")} Hesap ayarları</button>
      </section>

      <div class="hesap-govde">
        <nav class="hesap-menu" aria-label="Hesabım bölümleri">
          <ul></ul>
          <button type="button" class="hesap-menu-ogesi hesap-cikis">${simge("cikis")}<span>Hesabımdan çık</span></button>
        </nav>
        <section class="hesap-icerik" aria-live="polite">
          <h3 class="hesap-icerik-baslik"></h3>
          <p class="hesap-icerik-aciklama"></p>
          <div class="hesap-icerik-govde"></div>
        </section>
      </div>
    </div>

    <div class="hesap-gorunum" data-gorunum="ayarlar" hidden>
      <div class="ayar-izgara">
        <section class="ayar-kart">
          <h3>Profil Bilgileri</h3>
          <div class="ayar-foto">
            <span class="hesap-avatar buyuk" aria-hidden="true"></span>
            <label class="ikincil-dugme ayar-foto-sec">${simge("kamera")} Fotoğrafı değiştir
              <input type="file" accept="image/*" hidden>
            </label>
            <button type="button" class="metin-dugme ayar-foto-kaldir">Fotoğrafı kaldır</button>
          </div>
          <label class="ayar-etiket" for="ayar-ad">Görünen ad</label>
          <input id="ayar-ad" class="ayar-kutu" type="text" maxlength="30" autocomplete="nickname">
          <small class="ayar-ipucu">Yorumlarında bu ad görünür.</small>
          <label class="ayar-etiket" for="ayar-sehir">Şehir <span class="ayar-istege">(isteğe bağlı)</span></label>
          <input id="ayar-sehir" class="ayar-kutu" type="text" maxlength="30" autocomplete="address-level1" placeholder="Örneğin Antalya">
          <label class="ayar-etiket" for="ayar-eposta">E-posta</label>
          <input id="ayar-eposta" class="ayar-kutu" type="email" autocomplete="email">
          <div class="ayar-eposta-sifre" hidden>
            <label class="ayar-etiket" for="ayar-eposta-sifre">E-postanı değiştirmek için şu anki şifren</label>
            <input id="ayar-eposta-sifre" class="ayar-kutu" type="password" autocomplete="current-password">
          </div>
          <small class="ayar-ipucu ayar-eposta-not">E-posta değişikliği doğrulama gerektirir: yeni adresine gelen bağlantıya tıklayınca değişir.</small>
          <button type="button" class="ana-dugme ayar-kaydet">Değişiklikleri kaydet</button>
          <p class="ayar-durum" role="status"></p>
        </section>

        <div class="ayar-sag">
          <section class="ayar-kart">
            <h3>Giriş ve Güvenlik</h3>
            <div class="ayar-satir-bilgi ayar-dogrulama"></div>
            <button type="button" class="ayar-satir ayar-sifre">${simge("kilit")}<span>Şifre değiştir<small>E-postana şifre yenileme bağlantısı gönderilir.</small></span>${simge("ok")}</button>
            <p class="ayar-satir-yazi ayar-google-not" hidden>Google ile giriş yapıyorsun; şifreni Google hesabından yönetirsin.</p>
          </section>
          <section class="ayar-kart">
            <h3>Gizlilik ve Verilerim</h3>
            <p class="ayar-satir-yazi">${simge("kilit")} Yalnızca görünen adın, e-postan, isteğe bağlı şehrin ve fotoğrafın, uygulamada kaydettiklerin ve yorumların saklanır. Kimseyle paylaşılmaz, reklam için kullanılmaz.</p>
            <button type="button" class="ayar-satir ayar-indir">${simge("kitap")}<span>Verilerimi indir<small>Hesabında saklanan her şeyin bir kopyası (JSON dosyası).</small></span>${simge("ok")}</button>
            <button type="button" class="ayar-satir ayar-aydinlatma">${simge("kitap")}<span>Aydınlatma Metni</span>${simge("ok")}</button>
          </section>
          <section class="ayar-kart">
            <h3>Hesap Yönetimi</h3>
            <button type="button" class="ayar-satir ayar-cikis">${simge("cikis")}<span>Çıkış yap</span>${simge("ok")}</button>
            <button type="button" class="ayar-satir tehlike ayar-sil">${simge("cop")}<span>Hesabımı sil<small>Hesabın, kaydettiklerin ve yorumların kalıcı olarak silinir. İşlemden önce onay istenir.</small></span>${simge("ok")}</button>
            <form class="ayar-sil-onay" hidden>
              <p>Bu işlem geri alınamaz. Emin misin?</p>
              <div class="ayar-sil-sifre" hidden>
                <label class="ayar-etiket" for="ayar-sil-sifre">Onaylamak için şifren</label>
                <input id="ayar-sil-sifre" class="ayar-kutu" type="password" autocomplete="current-password">
              </div>
              <div class="ayar-sil-dugmeler">
                <button type="submit" class="ana-dugme tehlike-dugme">Hesabımı kalıcı olarak sil</button>
                <button type="button" class="metin-dugme ayar-sil-vazgec">Vazgeç</button>
              </div>
              <p class="ayar-sil-hata" role="alert"></p>
            </form>
          </section>
        </div>
      </div>
      <p class="ayar-alt"><button type="button" class="metin-dugme" data-bilgi-ac="kosullar">Kullanım Koşulları</button> · <button type="button" class="metin-dugme" data-bilgi-ac="aydinlatma">Aydınlatma Metni</button> · <button type="button" class="metin-dugme ayar-geri">← Hesabım'a dön</button></p>
    </div>
  `;
  document.body.append(pencere);

  const $h = (secici) => $(secici, pencere);
  let bolum = "favoriler";
  let gorunum = "ana";
  let acanDugme = null;

  // Sol menü
  $h(".hesap-menu ul").replaceChildren(...BOLUMLER.map(function (b) {
    const li = document.createElement("li");
    const dugme = document.createElement("button");
    dugme.type = "button";
    dugme.className = "hesap-menu-ogesi";
    dugme.dataset.bolum = b.id;
    dugme.innerHTML = simge(b.simge) + "<span></span>";
    $("span", dugme).textContent = b.ad;
    dugme.addEventListener("click", function () { bolum = b.id; ciz(); });
    li.append(dugme);
    return li;
  }));

  function avatarCiz(kutu, v) {
    kutu.replaceChildren();
    kutu.classList.toggle("fotolu", Boolean(v.foto));
    if (v.foto) {
      const resim = document.createElement("img");
      resim.src = v.foto;
      resim.alt = "";
      kutu.append(resim);
    } else if (v.ad) {
      kutu.textContent = v.ad.charAt(0).toLocaleUpperCase("tr-TR");
    } else {
      kutu.innerHTML = simge("kisi");
    }
  }

  // Yer kartı (görsellerdeki gibi: fotoğraf, ad, konum, İncele, kalp)
  function yerKarti(yer, ek) {
    const kart = document.createElement("article");
    kart.className = "hesap-yer-karti";
    kart.innerHTML = '<div class="hesap-yer-foto"></div><div class="hesap-yer-yazi"><h4></h4><p class="konum-satiri"></p><div class="hesap-yer-alt"></div></div>';
    const foto = kapakFotografi(yer);
    if (foto) {
      const resim = document.createElement("img");
      resim.alt = "";
      resim.loading = "lazy";
      kartFotografiAyarla(resim, foto, "(max-width: 760px) 40vw, 200px");
      $(".hesap-yer-foto", kart).append(resim);
    }
    $("h4", kart).textContent = yer.ad;
    $(".konum-satiri", kart).innerHTML = svg(SIMGELER.konum) + "<span></span>";
    $(".konum-satiri span", kart).textContent = yer.konum;
    const incele = document.createElement("button");
    incele.type = "button";
    incele.className = "metin-dugme incele";
    incele.textContent = "İncele →";
    incele.addEventListener("click", () => window.detayAc(yer, incele));
    $(".hesap-yer-alt", kart).append(...(ek ? [ek] : []), incele);

    const kalp = document.createElement("button");
    kalp.type = "button";
    kalp.className = "kart-favori";
    kalp.innerHTML = svg(SIMGELER.kalp);
    kalbiGuncelle(kalp, yer);
    kalp.addEventListener("click", () => favoriDegistir(yer));
    $(".hesap-yer-foto", kart).append(kalp);
    return kart;
  }

  function bosMesaj(metin) {
    const p = document.createElement("p");
    p.className = "hesap-bos";
    p.textContent = metin;
    return p;
  }

  function izgara(kartlar) {
    const kutu = document.createElement("div");
    kutu.className = "hesap-kartlar";
    kutu.append(...kartlar);
    return kutu;
  }

  function bolumCiz(v) {
    const govde = $h(".hesap-icerik-govde");
    if (bolum === "favoriler") {
      const liste = yerler.filter(favoriMi);
      govde.replaceChildren(liste.length ? izgara(liste.map((y) => yerKarti(y))) :
        bosMesaj("Henüz favorin yok. Yer kartlarındaki kalbe basarak ekleyebilirsin."));
    } else if (bolum === "istenen") {
      const liste = yerler.filter((y) => profil.istiyorMu(y));
      govde.replaceChildren(liste.length ? izgara(liste.map(function (y) {
        const kaldir = document.createElement("button");
        kaldir.type = "button";
        kaldir.className = "metin-dugme";
        kaldir.textContent = "Listeden çıkar";
        kaldir.addEventListener("click", () => profil.istenenDegistir(y));
        return yerKarti(y, kaldir);
      })) : bosMesaj("Listen boş. Bir yerin sayfasındaki \"Gitmek istiyorum\" düğmesine basarak ekleyebilirsin."));
    } else if (bolum === "gezilen") {
      govde.replaceChildren(izgara(yerler.map(function (y) {
        const gezdi = profil.gezdiMi(y);
        const dugme = document.createElement("button");
        dugme.type = "button";
        dugme.className = "hesap-gezdim";
        dugme.setAttribute("aria-pressed", String(gezdi));
        dugme.setAttribute("aria-label", y.ad + (gezdi ? ": gezdim, çıkarmak için bas" : ": gezdim olarak işaretle"));
        dugme.innerHTML = svg(SIMGELER.tik) + "<span></span>";
        $("span", dugme).textContent = gezdi ? "Gezdim" : "Gezmedim";
        dugme.addEventListener("click", () => profil.gezildiDegistir(y));
        return yerKarti(y, dugme);
      })));
    } else if (bolum === "oyun") {
      const ozet = document.createElement("div");
      ozet.className = "hesap-oyun-ozet";
      const yapbozYerleri = v.yapbozYerleri.length ? v.yapbozYerleri.join(", ") : "henüz yok";
      [["yapboz", "Yapboz", v.oyunlar.yapboz + " kez tamamlandı", "Tamamlanan yerler: " + yapbozYerleri],
       ["kart", "Eşleştirme", v.oyunlar.eslestirme + " kez bitirildi", "Bütün çiftleri bulduğunda sayılır."],
       ["kitap", "Bilgi Testi", (v.oyunlar.bilgi || 0) + " kez çözüldü", "En iyi sonuç: %" + (v.bilgiEnIyi || 0)]]
        .forEach(function ([s, ad, sayi, alt]) {
          const k = document.createElement("div");
          k.className = "hesap-oyun-kart";
          k.innerHTML = simge(s) + "<div><strong></strong><span></span><small></small></div>";
          $("strong", k).textContent = ad;
          $("span", k).textContent = sayi;
          $("small", k).textContent = alt;
          ozet.append(k);
        });
      const baslik = document.createElement("h4");
      baslik.className = "hesap-alt-baslik";
      let acik = 0;
      const rozetler = document.createElement("ul");
      rozetler.className = "hesap-rozetler";
      rozetler.append(...ROZETLER.map(function (r) {
        const tamam = r.tamam(v);
        if (tamam) acik++;
        const li = document.createElement("li");
        li.className = "hesap-rozet" + (tamam ? " acik" : "");
        li.innerHTML = '<span class="hesap-rozet-simge">' + simge(r.simge) + "</span><strong></strong><small></small>";
        $("strong", li).textContent = r.ad;
        $("small", li).textContent = tamam ? "Kazandın!" : r.aciklama;
        li.setAttribute("aria-label", r.ad + (tamam ? ", kazanıldı" : ", kilitli: " + r.aciklama));
        return li;
      }));
      baslik.textContent = "Rozetlerim · " + acik + " / " + ROZETLER.length;
      // Seviye: kazanılan rozet sayısına göre
      const SEVIYELER = [[0, "Yolun başında"], [2, "Meraklı gezgin"], [4, "Kâşif"], [7, "Usta kâşif"], [ROZETLER.length, "Efsane gezgin"]];
      let sv = 0; SEVIYELER.forEach(([e], i) => { if (acik >= e) sv = i; });
      const sonraki = SEVIYELER[sv + 1];
      const seviye = document.createElement("div");
      seviye.className = "hesap-seviye";
      seviye.innerHTML = '<div><small>Seviyen</small><strong></strong></div><div class="hesap-seviye-cubuk"><span></span></div><p></p>';
      $("strong", seviye).textContent = (sv + 1) + ". seviye · " + SEVIYELER[sv][1];
      $(".hesap-seviye-cubuk span", seviye).style.width = Math.round(100 * acik / ROZETLER.length) + "%";
      $("p", seviye).textContent = (sonraki ? "Sonraki seviye (" + sonraki[1] + ") için " + (sonraki[0] - acik) + " rozet daha. " : "En yüksek seviyedesin! ") +
        "Gezdiğin her yer ve tamamladığın her oyun rozet kazandırır." + (profil.cihazModu ? " Arkadaşlarınla sıralama, hesap sistemi açıldığında başlayacak." : "");
      const oyna = document.createElement("button");
      oyna.type = "button";
      oyna.className = "ana-dugme";
      oyna.textContent = "Oyunlara git →";
      oyna.addEventListener("click", function () { pencere.close(); $("#oyunlar-ac")?.click(); });
      govde.replaceChildren(seviye, ozet, baslik, rozetler, oyna);
    } else if (bolum === "rotalar") {
      if (!v.rotalar.length) {
        const git = document.createElement("button");
        git.type = "button";
        git.className = "ana-dugme";
        git.textContent = "Rota oluştur →";
        git.addEventListener("click", function () { pencere.close(); window.rotaAc ? window.rotaAc() : $("#rota-baslik")?.scrollIntoView({ behavior: "smooth" }); });
        govde.replaceChildren(bosMesaj("Henüz kayıtlı rotan yok. Zamanıma Göre Rota'da rotanı oluşturup \"Rotayı kaydet\"e bas."), git);
        return;
      }
      const liste = document.createElement("ul");
      liste.className = "hesap-rotalar";
      liste.append(...v.rotalar.map(function (r, i) {
        const li = document.createElement("li");
        li.innerHTML = '<div class="hesap-rota-simge">' + simge("rota") + '</div><div class="hesap-rota-yazi"><strong></strong><span></span><small></small></div><div class="hesap-rota-dugmeler"></div>';
        $("strong", li).textContent = r.yerler.join(" → ");
        $("span", li).textContent = r.baslangic + " çıkışlı · " + r.ulasim + " · " + r.sure;
        $("small", li).textContent = "Kaydedilme: " + r.tarih;
        const ac = document.createElement("a");
        ac.className = "ikincil-dugme";
        ac.href = r.adres;
        ac.target = "_blank";
        ac.rel = "noopener noreferrer";
        ac.textContent = "Yol tarifini aç ↗";
        const sil = document.createElement("button");
        sil.type = "button";
        sil.className = "metin-dugme";
        sil.textContent = "Sil";
        sil.addEventListener("click", () => profil.rotaSil(i));
        $(".hesap-rota-dugmeler", li).append(ac, sil);
        return li;
      }));
      govde.replaceChildren(liste);
    }
  }

  function ciz() {
    const v = profil.veri;
    $$(".hesap-avatar", pencere).forEach((k) => avatarCiz(k, v));
    const k = profil.kullanici;
    $h(".hesap-ad").textContent = v.ad || (k && k.gorunenAd) || "Gezgin";
    $h(".hesap-eposta").textContent = k ? k.eposta : (profil.cihazModu ? "Bilgilerin bu cihazda saklanıyor" : "");
    $h(".hesap-ayarlar-ac").hidden = !k;
    $h(".hesap-cikis").hidden = !k;
    ustDugmeGuncelle();
    if (!k && !profil.cihazModu && pencere.open) { pencere.close(); return; }

    const b = BOLUMLER.find((x) => x.id === bolum);
    $$(".hesap-menu-ogesi[data-bolum]", pencere).forEach(function (d) {
      const secili = d.dataset.bolum === bolum;
      d.classList.toggle("secili", secili);
      if (secili) d.setAttribute("aria-current", "page"); else d.removeAttribute("aria-current");
    });
    $h(".hesap-icerik-baslik").textContent = b.ad;
    $h(".hesap-icerik-aciklama").textContent = b.aciklama;
    bolumCiz(v);

    $$(".hesap-gorunum", pencere).forEach((g) => { g.hidden = g.dataset.gorunum !== gorunum; });
    $h("#hesap-baslik").textContent = gorunum === "ayarlar" ? "Hesap Ayarları" : "Hesabım";
  }

  profil.dinle(ciz);
  favoriDinleyicileri.push(function () { if (pencere.open) ciz(); });

  // --- Hesap ayarları ---
  const adKutusu = $h("#ayar-ad");
  const sehirKutusu = $h("#ayar-sehir");
  const epostaKutusu = $h("#ayar-eposta");
  const durum = $h(".ayar-durum");
  const silOnay = $h(".ayar-sil-onay");

  function ayarlariDoldur() {
    const k = profil.kullanici;
    if (!k) return;
    adKutusu.value = profil.veri.ad || k.gorunenAd || "";
    sehirKutusu.value = profil.veri.sehir || "";
    epostaKutusu.value = k.eposta;
    epostaKutusu.readOnly = !k.sifreli;
    $h(".ayar-eposta-not").textContent = k.sifreli
      ? "E-posta değişikliği doğrulama gerektirir: yeni adresine gelen bağlantıya tıklayınca değişir."
      : "Google ile giriş yaptığın için e-postan Google hesabından gelir.";
    $h(".ayar-eposta-sifre").hidden = true;
    $h("#ayar-eposta-sifre").value = "";
    $h(".ayar-sifre").hidden = !k.sifreli;
    $h(".ayar-google-not").hidden = k.sifreli;
    const dogrulama = $h(".ayar-dogrulama");
    dogrulama.replaceChildren();
    const yazi = document.createElement("p");
    yazi.className = "ayar-satir-yazi";
    yazi.innerHTML = svg(SIMGELER.tik) + "<span></span>";
    $("span", yazi).textContent = k.dogrulandi ? "E-posta adresin doğrulandı." : "E-posta adresin henüz doğrulanmadı. Yorum yazabilmek için gelen kutundaki bağlantıya tıkla.";
    yazi.classList.toggle("uyari", !k.dogrulandi);
    dogrulama.append(yazi);
    if (!k.dogrulandi) {
      const gonder = document.createElement("button");
      gonder.type = "button";
      gonder.className = "ikincil-dugme";
      gonder.textContent = "Doğrulama e-postasını yeniden gönder";
      gonder.addEventListener("click", function () {
        gonder.disabled = true;
        sunucu.dogrulamaGonder().then(() => kisaBildirim("Doğrulama e-postası " + k.eposta + " adresine gönderildi."))
          .catch((e) => { gonder.disabled = false; kisaBildirim(hataYazisi(e)); });
      });
      const yenile = document.createElement("button");
      yenile.type = "button";
      yenile.className = "metin-dugme";
      yenile.textContent = "Doğruladım";
      yenile.addEventListener("click", () => sunucu.dogrulamayiYenile().then((yeni) => { profil.kullaniciGuncelle(yeni); ayarlariDoldur(); }));
      dogrulama.append(gonder, yenile);
    }
    silOnay.hidden = true;
    $h(".ayar-sil-sifre").hidden = !k.sifreli;
    $h("#ayar-sil-sifre").value = "";
    $h(".ayar-sil-hata").textContent = "";
  }

  function gorunumAc(ad) {
    gorunum = ad;
    if (ad === "ayarlar") { ayarlariDoldur(); durum.textContent = ""; }
    ciz();
    pencere.scrollTop = 0;
  }
  $h(".hesap-ayarlar-ac").addEventListener("click", () => gorunumAc("ayarlar"));
  $h(".ayar-geri").addEventListener("click", () => gorunumAc("ana"));
  $$("[data-bilgi-ac]", pencere).forEach((d) => d.addEventListener("click", () => window.bilgiAc && window.bilgiAc(d.dataset.bilgiAc, d)));
  $h(".ayar-aydinlatma").addEventListener("click", function () { window.bilgiAc && window.bilgiAc("aydinlatma", this); });

  epostaKutusu.addEventListener("input", function () {
    const k = profil.kullanici;
    $h(".ayar-eposta-sifre").hidden = !k || !k.sifreli || epostaKutusu.value.trim() === k.eposta;
  });

  $h(".ayar-kaydet").addEventListener("click", async function () {
    const k = profil.kullanici;
    if (!k) return;
    const ad = adKutusu.value.trim();
    if (ad.length < 2) { durum.textContent = "Görünen adın en az 2 harf olmalı."; adKutusu.focus(); return; }
    if (yorumSuzgeci(ad + " iyi")) { durum.textContent = "Bu ad kullanılamaz, başka bir ad seç."; adKutusu.focus(); return; }
    profil.bilgileriGuncelle({ ad, sehir: sehirKutusu.value });
    sunucu.adGuncelle(ad).catch(() => {});
    const yeniEposta = epostaKutusu.value.trim();
    if (k.sifreli && yeniEposta && yeniEposta !== k.eposta) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(yeniEposta)) { durum.textContent = "Yeni e-posta adresi geçerli görünmüyor."; return; }
      const sifre = $h("#ayar-eposta-sifre").value;
      if (!sifre) { durum.textContent = "E-postanı değiştirmek için şu anki şifreni yaz."; $h("#ayar-eposta-sifre").focus(); return; }
      this.disabled = true;
      try {
        await sunucu.epostaDegistir(yeniEposta, sifre);
        durum.textContent = "Bilgilerin kaydedildi. " + yeniEposta + " adresine bir doğrulama bağlantısı gönderdik; tıklayınca e-postan değişecek.";
        epostaKutusu.value = k.eposta;
        $h(".ayar-eposta-sifre").hidden = true;
        $h("#ayar-eposta-sifre").value = "";
      } catch (e) {
        durum.textContent = "Ad ve şehir kaydedildi, ama e-posta değiştirilemedi: " + hataYazisi(e);
      }
      this.disabled = false;
      return;
    }
    durum.textContent = "Kaydedildi.";
  });
  adKutusu.addEventListener("keydown", (o) => { if (o.key === "Enter") $h(".ayar-kaydet").click(); });

  // Fotoğraf: tarayıcıda 160 px'e küçültülür, hesapla birlikte saklanır
  $h(".ayar-foto-sec input").addEventListener("change", function () {
    const dosya = this.files && this.files[0];
    this.value = "";
    if (!dosya) return;
    const okuyucu = new FileReader();
    okuyucu.onload = function () {
      const resim = new Image();
      resim.onload = function () {
        const kenar = 160;
        const tuval = document.createElement("canvas");
        tuval.width = kenar;
        tuval.height = kenar;
        const kisa = Math.min(resim.width, resim.height);
        tuval.getContext("2d").drawImage(resim, (resim.width - kisa) / 2, (resim.height - kisa) / 2, kisa, kisa, 0, 0, kenar, kenar);
        profil.fotoDegistir(tuval.toDataURL("image/jpeg", 0.8));
        durum.textContent = "Fotoğraf güncellendi.";
      };
      resim.onerror = () => { durum.textContent = "Bu dosya açılamadı. Başka bir fotoğraf dene."; };
      resim.src = okuyucu.result;
    };
    okuyucu.readAsDataURL(dosya);
  });
  $h(".ayar-foto-kaldir").addEventListener("click", function () {
    profil.fotoDegistir("");
    durum.textContent = "Fotoğraf kaldırıldı.";
  });

  $h(".ayar-sifre").addEventListener("click", function () {
    const k = profil.kullanici;
    if (!k) return;
    sunucu.sifreSifirla(k.eposta).then(() => kisaBildirim("Şifre yenileme bağlantısı " + k.eposta + " adresine gönderildi."))
      .catch((e) => kisaBildirim(hataYazisi(e)));
  });

  // Verilerimi indir (KVKK: kişinin kendi verisine erişim hakkı)
  $h(".ayar-indir").addEventListener("click", async function () {
    const k = profil.kullanici;
    if (!k) return;
    let yorumlarim = [];
    try { yorumlarim = await sunucu.benimYorumlarim(); } catch (e) { /* yorumlar alınamazsa yine de profil indirilir */ }
    const disa = {
      aciklama: "EŞİK hesabında saklanan verilerin kopyası",
      indirilme: new Date().toISOString(),
      hesap: { eposta: k.eposta, epostaDogrulandi: k.dogrulandi, girisYontemi: k.google ? "Google" : "E-posta ve şifre" },
      profil: profil.veri,
      yorumlar: yorumlarim.map((y) => ({ yer: y.yer, puan: y.puan, metin: y.metin, tarih: y.tarih ? new Date(y.tarih).toISOString() : "" }))
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(disa, null, 2)], { type: "application/json" }));
    a.download = "esik-verilerim.json";
    document.body.append(a);
    a.click();
    a.remove();
  });

  // Hesabı silme: önce onay, sonra (e-posta hesaplarında) şifre
  $h(".ayar-sil").addEventListener("click", function () {
    silOnay.hidden = false;
    const k = profil.kullanici;
    (k && k.sifreli ? $h("#ayar-sil-sifre") : $(".tehlike-dugme", silOnay)).focus();
  });
  $h(".ayar-sil-vazgec").addEventListener("click", () => { silOnay.hidden = true; });
  silOnay.addEventListener("submit", async function (o) {
    o.preventDefault();
    const k = profil.kullanici;
    if (!k) return;
    const hata = $h(".ayar-sil-hata");
    const sifre = $h("#ayar-sil-sifre").value;
    if (k.sifreli && !sifre) { hata.textContent = "Onaylamak için şifreni yaz."; return; }
    const dugme = $(".tehlike-dugme", silOnay);
    dugme.disabled = true;
    hata.textContent = "Siliniyor…";
    try {
      await sunucu.hesabiSil(sifre);
      pencere.close();
      kisaBildirim("Hesabın ve bütün verilerin silindi.");
    } catch (e) {
      dugme.disabled = false;
      hata.textContent = hataYazisi(e, "Hesap silinemedi. Biraz sonra yeniden dene.");
    }
  });

  // Çıkış
  async function cikisYap() {
    try { await sunucu.cikisYap(); } catch (e) { /* yok say */ }
    if (pencere.open) pencere.close();
    kisaBildirim("Çıkış yaptın. Görüşmek üzere!");
  }
  $h(".hesap-kapat").addEventListener("click", function () {
    if (gorunum === "ayarlar") gorunumAc("ana"); else pencere.close();
  });
  $h(".hesap-cikis").addEventListener("click", cikisYap);
  $h(".ayar-cikis").addEventListener("click", cikisYap);
  pencere.addEventListener("close", function () {
    gorunum = "ana";
    if (acanDugme && acanDugme.isConnected) acanDugme.focus();
  });

  // Üst menüdeki düğme: girişte ad, değilse "Giriş yap"
  function ustDugmeGuncelle() {
    const ust = $("#hesabim-ac");
    if (!ust) return;
    const k = profil.kullanici;
    const acik = k || profil.cihazModu;
    $(".hesap-dugmesi-yazi", ust).textContent = k ? (profil.veri.ad || k.gorunenAd || "Hesabım") : (acik ? "Hesabım" : "Giriş yap");
    ust.setAttribute("aria-label", acik ? "Hesabım" : "Giriş yap ya da üye ol");
  }

  function ac(dugme, hangiBolum) {
    if (!profil.gerekli()) return;
    acanDugme = dugme || null;
    gorunum = "ana";
    bolum = hangiBolum || "favoriler";
    ciz();
    if (!pencere.open) pencere.showModal();
    pencere.scrollTop = 0;
  }

  const ustDugme = $("#hesabim-ac");
  if (ustDugme) ustDugme.addEventListener("click", () => ac(ustDugme));
  ciz();

  return { ac };
})();


// ---------------------------------------------------------------------
// 12. ANA SAYFA: manşet fotoğrafları, kısa yollar, alt bilgi, bilgi sayfaları
// ---------------------------------------------------------------------

(function () {
  // --- Manşet: yerlerin fotoğrafları sırayla değişir ---
  const manset = $(".manset");
  const noktaAlani = $(".manset-noktalar");
  const durdur = $(".manset-durdur");
  const yerYazisi = $(".manset-yer");
  const incele = $(".manset-incele");
  const liste = yerler.filter((y) => kapakFotografi(y));
  const azHareket = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let sira = 0;
  let zamanlayici = null;
  let duraklatildi = azHareket;

  // Manşet fotoğrafı: telefonda 960, bilgisayarda 1280 piksel
  const mansetAdresi = (yer) => fotoBoyu(kapakFotografi(yer), telefondaMi() ? 960 : 1280);
  let gosterimNo = 0;

  function goster(i) {
    if (!liste.length) return;
    sira = (i + liste.length) % liste.length;
    const yer = liste[sira];
    const buGosterim = ++gosterimNo;
    // Fotoğraf hazır olunca değiştir: geçişte boş/kararmış ekran görünmesin
    fotoYukle(mansetAdresi(yer)).then(function (foto) {
      if (buGosterim !== gosterimNo) return;
      manset.style.backgroundImage =
        "linear-gradient(90deg, rgb(20 16 12 / 68%), rgb(20 16 12 / 20%) 65%, rgb(20 16 12 / 8%)), url(\"" + foto.adres + "\")";
    }).catch(() => {});
    // Sıradakini şimdiden indir
    if (liste.length > 1) fotoYukle(mansetAdresi(liste[(sira + 1) % liste.length])).catch(() => {});
    yerYazisi.textContent = yer.ad;
    incele.setAttribute("aria-label", yer.ad + " sayfasını incele");
    $$("button", noktaAlani).forEach((n, k) => n.setAttribute("aria-pressed", String(k === sira)));
  }

  function baslat() {
    clearInterval(zamanlayici);
    if (!duraklatildi && liste.length > 1) zamanlayici = setInterval(() => goster(sira + 1), 6000);
  }

  noktaAlani.replaceChildren(...liste.map(function (yer, i) {
    const nokta = document.createElement("button");
    nokta.type = "button";
    nokta.setAttribute("aria-label", (i + 1) + ". fotoğraf: " + yer.ad);
    nokta.addEventListener("click", () => { goster(i); baslat(); });
    return nokta;
  }));

  function durdurGuncelle() {
    durdur.setAttribute("aria-pressed", String(duraklatildi));
    durdur.setAttribute("aria-label", duraklatildi ? "Fotoğraf geçişini başlat" : "Fotoğraf geçişini durdur");
    durdur.innerHTML = duraklatildi
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7L8 5Z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>';
  }
  durdur.addEventListener("click", function () { duraklatildi = !duraklatildi; durdurGuncelle(); baslat(); });
  incele.addEventListener("click", function (olay) {
    if (!liste.length) return;
    olay.preventDefault();
    window.detayAc(liste[sira], incele);
  });
  // Sekme arkadayken geçiş dursun
  document.addEventListener("visibilitychange", () => (document.hidden ? clearInterval(zamanlayici) : baslat()));
  durdurGuncelle();
  goster(0);
  baslat();

  // --- Kısa yollar ---
  $(".tumunu-gor").addEventListener("click", () => listeEkraniniAc("tum-yerler"));
  $(".rota-konum-dugmesi").addEventListener("click", function () {
    const secim = $("#rota-baslangic");
    secim.value = "konum";
    secim.dispatchEvent(new Event("change"));
  });

  // --- Alt bilgi bağlantıları ---
  $$(".alt-bolum [data-alt]").forEach(function (dugme) {
    dugme.addEventListener("click", function () {
      const hedef = dugme.dataset.alt;
      if (hedef === "tum-yerler" || hedef === "favoriler") listeEkraniniAc(hedef);
      else if (hedef === "pencere") $("#pencere-ac").click();
      else if (hedef === "oyunlar") $("#oyunlar-ac").click();
    });
  });
  $$(".alt-bolum [data-hesap]").forEach((d) => d.addEventListener("click", () => hesabim.ac(d, d.dataset.hesap)));

  // --- Bilgi sayfaları (Proje hakkında, SSS, Gizlilik) ---
  const BILGILER = {
    proje: {
      baslik: "Proje Hakkında",
      bolumler: [
        ["EŞİK nedir?", "EŞİK, Türkiye'nin kültürel mirasını etkileşimli haritalar, geçmişe açılan tahminî canlandırmalar, 3B modeller ve eğitici oyunlarla keşfetmeyi sağlayan bir web ve mobil uygulama projesidir. İlk örnek olarak Antalya'dan altı tarihî yer eklendi; yeni yerler eklendikçe kapsam genişleyecek. TÜBİTAK 2204-A Lise Öğrencileri Araştırma Projeleri kapsamında hazırlanan bir öğrenci projesidir."],
        ["Neyi amaçlıyor?", "Kültürel mirası, kaynağı gösterilen bilgilerle tanıtmak; Geçmişe Açılan Pencere ile bir yapının bugünkü hâlini aynı açıdan geçmiş görünümleriyle karşılaştırmak; rota ve oyunlarla keşfi kolaylaştırmak."],
        ["İçerik kuralı", "Kaynağını gördüğümüz bilgiyi ekliyoruz, kaynağı olmayanı göstermiyoruz. Kesin olmayan bilgiler \"muhtemel\" ya da \"tahmin\" diye ayrıca işaretlenir."],
        ["Nasıl yaptık? 1. Kaynak toplama", "Tarihsel bilgiler Kültür ve Turizm Bakanlığı müze sayfaları, UNESCO listeleri, akademik kitap ve makalelerden; ziyaret saatleri resmî sayfalardan alındı. Metinler kopyalanmadı, kendi cümlelerimizle özetlendi ve her birinin altına kaynağı yazıldı."],
        ["Nasıl yaptık? 2. Geçmişe Açılan Pencere", "Bugünkü fotoğraf ile 1890 tarihli ölçekli çizimlerde aynı noktaları (sütun köşeleri, niş kenarları gibi) eşleştirdik. Bu nokta çiftlerinden \"homografi\" denen bir dönüşüm hesaplanır: çizim, fotoğrafın bakış açısına göre eğilip bükülerek üstüne oturtulur. Böylece kaydırıcıyla iki görüntü aynı kadrede karşılaştırılabilir."],
        ["Nasıl yaptık? 3. Zamanıma Göre Rota", "Yol süreleri OpenStreetMap yol ağı üzerinden OSRM ile hesaplanır. Her yerin yaklaşık gezi süresi eklenir ve seçilen süreye sığan yerler, aynı gün birlikte gezilebilecek en uygun sırayla önerilir. İnternet yoksa kuş uçuşu mesafeden tahmin yapılır ve bu ekranda açıkça yazılır."],
        ["Nasıl yaptık? 4. Erişilebilirlik ve gizlilik", "Uygulama klavyeyle kullanılabilir, ekran okuyucular için açıklamalar içerir ve telefonda da çalışır. Tarihçe, \"Tanıtımı dinle\" ile sesli okunabilir. Üyelikte yalnızca gerekli bilgiler (görünen ad, e-posta) istenir; telefon, adres ya da doğum tarihi istenmez. Kullanıcı verilerini indirebilir ve hesabını kalıcı olarak silebilir."],
        ["Nasıl yaptık? 5. Hesaplar ve yorumlar", "Hesaplar ve yorumlar Google'ın Firebase hizmetinde tutulur. Kimin hangi veriyi okuyup yazabileceğini sunucudaki güvenlik kuralları belirler: herkes yalnızca kendi hesabını görebilir, bir kişi bir yere tek yorum yazabilir. Yorum yazmak için e-postanın doğrulanması gerekir; küfür, bağlantı ve telefon numarası içeren yorumlar gönderilmeden engellenir; uygunsuz yorumlar \"Bildir\" ile ekibe iletilir."],
        ["Nasıl yaptık? 6. Test", "Uygulamanın düğmeleri, oyunları, rotası, kaynak bağlantıları ve görüntü hizalaması otomatik testlerle denetlenir. Her değişiklikten sonra testler yeniden çalıştırılır."]
      ]
    },
    sss: {
      baslik: "Sık Sorulan Sorular",
      bolumler: [
        ["Bilgiler nereden geliyor?", "Her bilginin yanındaki küçük numara kaynağını gösterir. Bütün kaynakların listesi Kaynakça sayfasındadır."],
        ["EŞİK Asistanı nasıl çalışır?", "Asistan internete bağlı bir sohbet robotu değildir. Sorunu, uygulamadaki kaynaklı bilgilerle (tarihçe, efsaneler, bilgi kutusu, Geçmişe Açılan Pencere notları, ziyaret saatleri) karşılaştırır ve en uygun cümleleri kaynak numaralarıyla gösterir. Her cevabın altındaki \"Kaynaklar\" bağlantısı Kaynakça'ya gider; \"Dinle\" cevabı sesli okur. Kaynaklarda cevabı yoksa uydurmaz, \"bulamadım\" der. Bu yüzden internetsiz de çalışır."],
        ["Geçmiş görünümleri gerçek fotoğraf mı?", "Hayır. Geçmiş görünümleri ya dönemin çizimleridir (örneğin 1890 tarihli ölçekli çizimler) ya da uzmanların tahminî canlandırmalarıdır; ekranda hangisi olduğu yazar. Pencere ilk açıldığında görülen \"Tahminî canlandırma\" resimleri ise kaynaklardaki bilgilerden yazılan tariflerle yapay zekâya (Canva) çizdirildi; genel düzen kaynaklara dayanır, renkler, insanlar ve küçük ayrıntılar tahmindir."],
        ["Neden üye olmalıyım?", "Bütün yerleri, Geçmişe Açılan Pencere'yi, rotaları ve oyunları üye olmadan kullanabilirsin. Üye olursan favorilerini, gitmek istediğin ve gezdiğin yerleri, rotalarını ve oyun ilerlemeni kaydedebilir, hangi cihazdan girersen gir onlara ulaşabilir ve yorum yazabilirsin."],
        ["Bilgilerim nerede saklanıyor?", "Hesabın ve kaydettiklerin Google'ın Firebase hizmetinde saklanır. Ayrıntılar Aydınlatma Metni'ndedir. Hesap ayarlarından verilerini indirebilir ya da hesabını silebilirsin."],
        ["Yorumumu kimler görür?", "Yorumunu, görünen adınla birlikte herkes okuyabilir. E-postan hiçbir zaman gösterilmez. Yorumunu istediğin zaman düzenleyebilir ya da silebilirsin."],
        ["Rota süreleri ne kadar doğru?", "Yol süreleri OpenStreetMap yol ağından hesaplanır, trafiği içermez. Gezi süreleri yaklaşıktır. Yola çıkmadan önce yol tarifini ve ziyaret saatlerini kontrol et."],
        ["Fotoğraflar kimin?", "Fotoğraflar Wikimedia Commons'tan, kullanım izni açık fotoğraflardır. Çekenlerin adları ve lisansları Kaynakça'da yazar."],
        ["3B modeller kimin?", "\"★ EŞİK modeli\" yazan modeller bu projede yapıldı: Aspendos Tiyatrosu (bugün ve Roma dönemi), Aspendos kenti ve su kemerleri, Perge Stadyumu ve Hellenistik kuleleri, Karain Mağarası kesit şeması, Yivli Minare ve camisi, Termessos Tiyatrosu, Alanya'daki Kızıl Kule ve Tersane. Kaynaklardaki ölçüler bir bilgisayar programına yazıldı ve program yapıları bu ölçülerle kurdu; kaynakta ölçüsü olmayan ayrıntılar her modelin \"Bu modeli nasıl yaptık?\" bölümünde yazılıdır. Öteki modeller Sketchfab'de açık lisansla (CC BY 4.0) paylaşılmış modellerdir. Modeli yapanın adı ve lisans, model ekranında ve Kaynakça'da yazar."],
        ["Bilgi Testi'ndeki sorular nereden?", "Her soru, yer sayfalarındaki kaynaklı Tarihsel Geçmiş metinlerinden hazırlandı. Cevapladıktan sonra \"Kaynağı incele\" ile sorunun kaynağına gidebilirsin."]
      ]
    },
    gizlilik: {
      baslik: "Gizlilik",
      bolumler: [
        ["Hangi bilgileri topluyoruz?", "Yalnızca üye olursan: görünen adın, e-posta adresin, isteğe bağlı olarak şehrin ve profil fotoğrafın; favorilerin, gitmek istediğin ve gezdiğin yerler, kayıtlı rotaların, oyun ilerlemen ve yazdığın yorumlar. Telefon, adres, doğum tarihi ya da kimlik bilgisi istemiyoruz. Üye olmadan gezenlerden hiçbir kişisel bilgi alınmaz."],
        ["Nerede saklanıyor?", "Bilgiler Google'ın Firebase hizmetinde (Firebase Authentication ve Cloud Firestore) saklanır. Şifren bize hiç görünmez; Google tarafından şifrelenerek tutulur."],
        ["Kimler görebilir?", "Hesabındaki bilgileri yalnızca sen görebilirsin. Yorumların ve görünen adın herkese açıktır. E-postan hiçbir zaman gösterilmez. Bilgiler reklam için kullanılmaz, kimseye satılmaz ya da verilmez."],
        ["Konum", "Konumun yalnızca \"Konumumu kullan\"a bastığında, tarayıcının izniyle alınır ve sadece rota hesabında kullanılır; kaydedilmez."],
        ["Dış hizmetler", "Fotoğraflar Wikimedia Commons ve Internet Archive'dan yüklenir; harita önizlemesi Google Haritalar'dan, rota haritası OpenStreetMap'ten, 3B modeller Sketchfab'den, yol süreleri OSRM'den gelir. Bu hizmetler, her web sitesinde olduğu gibi isteğin geldiği adresi görebilir. Rota hesaplarken seçtiğin başlangıç noktası ve yerlerin koordinatları OSRM'e gönderilir."],
        ["Haklarını kullanmak", "Hesabım › Hesap ayarları'ndan bilgilerini düzeltebilir, \"Verilerimi indir\" ile bir kopyasını alabilir ve \"Hesabımı sil\" ile hesabını ve bütün verilerini kalıcı olarak silebilirsin."]
      ]
    },
    aydinlatma: {
      baslik: "Aydınlatma Metni",
      bolumler: [
        ["Bu metin ne?", "6698 sayılı Kişisel Verilerin Korunması Kanunu'na (KVKK) göre, kişisel verilerin hangi amaçla ve nasıl işlendiğini sana açıkça anlatmamız gerekir. Bu metin bunu anlatır."],
        ["Veri sorumlusu", "EŞİK, TÜBİTAK 2204-A Lise Öğrencileri Araştırma Projeleri kapsamında hazırlanan bir öğrenci projesidir. Veri sorumlusu EŞİK proje ekibidir." + (window.ESIK_ILETISIM_EPOSTA ? " İletişim: " + window.ESIK_ILETISIM_EPOSTA : "")],
        ["İşlenen veriler", "Kimlik ve iletişim: görünen ad, e-posta adresi. İsteğe bağlı: şehir, profil fotoğrafı. Kullanım: favoriler, gitmek istenen ve gezilen yerler, kayıtlı rotalar, oyun ilerlemesi. Yorumlar: puan, yorum metni ve tarihi. Güvenlik: Google'ın giriş sırasında tuttuğu teknik kayıtlar."],
        ["Amaç", "Hesabını oluşturmak ve korumak; kaydettiklerini farklı cihazlardan sana göstermek; yorum yazabilmeni sağlamak; uygunsuz içeriği önlemek. Veriler bu amaçlar dışında kullanılmaz; reklam ya da pazarlama yapılmaz."],
        ["Hukuki sebep", "Üyelik sözleşmesinin kurulması ve uygulanması (KVKK madde 5/2-c) ve hizmetin güvenliği için meşru menfaat (madde 5/2-f)."],
        ["Aktarım", "Veriler, hizmeti sağlayan Google'ın (Firebase) sunucularında saklanır; bu sunucular yurt dışında olabilir. Bunun dışında kimseye aktarılmaz."],
        ["Saklama süresi", "Veriler hesabın açık kaldığı sürece saklanır. Hesabını sildiğinde hesabın, kaydettiklerin ve yorumların kalıcı olarak silinir."],
        ["Haklarınız (KVKK madde 11)", "Verilerinin işlenip işlenmediğini öğrenme, bilgi isteme, düzeltilmesini ya da silinmesini isteme ve itiraz etme hakkın vardır. Bilgilerini Hesap ayarları'ndan düzeltebilir, \"Verilerimi indir\" ile kopyasını alabilir, \"Hesabımı sil\" ile silebilirsin."],
        ["18 yaşından küçükler", "18 yaşından küçüksen üye olmadan önce velini bilgilendir ve iznini al. Yorumlarında adres, telefon ya da okul adı gibi kişisel bilgiler paylaşma."]
      ]
    },
    kosullar: {
      baslik: "Kullanım Koşulları",
      bolumler: [
        ["Kısaca", "EŞİK'i ücretsiz kullanabilirsin. Üye olarak aşağıdaki kuralları kabul etmiş olursun."],
        ["Hesabın", "Hesabını yalnızca sen kullanırsın; şifreni kimseyle paylaşma. Gerçek bir e-posta adresi kullan; yorum yazmak için bu adresi doğrulaman gerekir."],
        ["Yorum kuralları", "Saygılı ol: hakaret, küfür, ayrımcılık ve tehdit içeren yorumlar yasaktır. Reklam, bağlantı ve kişisel iletişim bilgisi paylaşılmaz. Başkasının yazısını ya da fotoğrafını izinsiz kullanma. Yorumun, yerle ilgili kendi deneyimin olsun."],
        ["Denetim", "Kurallara uymayan yorumlar uyarı yapılmadan kaldırılabilir; kuralları tekrar tekrar çiğneyen hesaplar kapatılabilir. Uygunsuz bir yorum görürsen \"Bildir\" düğmesini kullan."],
        ["Bilgilerin doğruluğu", "Yer bilgileri kaynaklarıyla birlikte verilir; ziyaret saatleri ve yollar değişebilir. Yola çıkmadan önce resmî kaynaklardan kontrol et. Yorumlar ziyaretçilerin kişisel görüşüdür, bilgi kaynağı değildir."],
        ["Hesabı kapatmak", "Hesabını istediğin zaman Hesap ayarları › Hesabımı sil ile kapatabilirsin."]
      ]
    }
  };
  const bilgiPenceresi = $(".bilgi-penceresi");
  let bilgiAcan = null;
  function bilgiAc(anahtar, dugme) {
    const b = BILGILER[anahtar];
    bilgiAcan = dugme;
    $("#bilgi-baslik", bilgiPenceresi).textContent = b.baslik;
    $(".bilgi-icerik", bilgiPenceresi).replaceChildren(...b.bolumler.map(function ([soru, cevap]) {
      const bolum = document.createElement("section");
      const h = document.createElement("h3");
      h.textContent = soru;
      const p = document.createElement("p");
      p.textContent = cevap;
      bolum.append(h, p);
      return bolum;
    }));
    bilgiPenceresi.showModal();
  }
  window.bilgiAc = bilgiAc;
  $$("[data-bilgi]").forEach((d) => d.addEventListener("click", () => bilgiAc(d.dataset.bilgi, d)));
  $(".bilgi-kapat", bilgiPenceresi).addEventListener("click", () => bilgiPenceresi.close());
  bilgiPenceresi.addEventListener("close", () => { if (bilgiAcan && bilgiAcan.isConnected) bilgiAcan.focus(); });
})();


// ---------------------------------------------------------------------
// 13. 3B MODEL
// Sketchfab'daki CC BY lisanslı modeller gömülü görüntüleyiciyle açılır.
// İnternet gerekir; model sahibinin adı ve lisansı her zaman gösterilir.
// ---------------------------------------------------------------------

const ucBoyut = (function () {
  const pencere = document.createElement("dialog");
  pencere.className = "ucb-penceresi";
  pencere.setAttribute("aria-labelledby", "ucb-baslik");
  pencere.innerHTML = `
    <header class="sayfa-ust">
      <button type="button" class="geri-dugmesi ucb-kapat" aria-label="Geri dön">${svg(SIMGELER.geri)}</button>
      <div class="ucb-baslik-yazi">
        <h2 id="ucb-baslik"></h2>
        <p>3B Model</p>
      </div>
      <span class="sayfa-logo" aria-hidden="true"><img src="favicon.svg" alt=""><span>EŞİK</span></span>
    </header>
    <div class="ucb-secim" role="group" aria-label="Model seçimi"></div>
    <div class="ucb-sahne">
      <iframe class="ucb-cerceve" title="3B model" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen></iframe>
      <div class="ucb-kendi" hidden></div>
      <p class="ucb-yukleniyor" role="status" hidden>Model yükleniyor…</p>
      <p class="ucb-cevrimdisi" hidden>3B model internetten yükleniyor. Bağlantını kontrol et.</p>
    </div>
    <p class="ucb-ipucu">Döndürmek için sürükle · Yakınlaştırmak için kaydır ya da iki parmakla büyüt</p>
    <div class="ucb-alt">
      <button type="button" class="ikincil-dugme ucb-sifirla">↺ Görünümü sıfırla</button>
      <p class="ucb-kaynak"></p>
    </div>
    <details class="ucb-yontem" hidden>
      <summary>Bu modeli nasıl yaptık?</summary>
      <ol></ol>
    </details>
  `;
  document.body.append(pencere);
  const $u = (s) => $(s, pencere);
  const cerceve = $u(".ucb-cerceve");
  let acanDugme = null;
  let yer = null;
  let sira = 0;

  // ---- EŞİK ekibinin kendi modelleri (Sketchfab'e bağlı değil) ----
  // Model, "modeller/<kimlik>.js" dosyasında base64 olarak durur; böylece
  // uygulama dosyadan (file://) açıldığında da yüklenebilir. Görüntüleyici:
  // Google'ın açık kaynaklı <model-viewer> bileşeni.
  const MODEL_GORUNTULEYICI = "https://cdn.jsdelivr.net/npm/@google/model-viewer@4.3.0/dist/model-viewer.min.js";
  const kendiAlani = $u(".ucb-kendi");
  const yukleniyor = $u(".ucb-yukleniyor");
  const blobAdresleri = {};
  let goruntuleyiciSozu = null;

  function goruntuleyiciYukle() {
    if (customElements.get("model-viewer")) return Promise.resolve();
    if (!goruntuleyiciSozu) {
      goruntuleyiciSozu = new Promise(function (tamam, hata) {
        const s = document.createElement("script");
        s.type = "module";
        s.src = MODEL_GORUNTULEYICI;
        s.onerror = () => { goruntuleyiciSozu = null; hata(new Error("görüntüleyici")); };
        document.head.append(s);
        customElements.whenDefined("model-viewer").then(tamam);
      });
    }
    return goruntuleyiciSozu;
  }

  function modelVerisiYukle(m) {
    if (blobAdresleri[m.kimlik]) return Promise.resolve(blobAdresleri[m.kimlik]);
    return new Promise(function (tamam, hata) {
      function coz() {
        const b64 = window.ESIK_MODELLERI && window.ESIK_MODELLERI[m.kimlik];
        if (!b64) { hata(new Error("model")); return; }
        const ikili = atob(b64);
        const bayt = new Uint8Array(ikili.length);
        for (let i = 0; i < ikili.length; i++) bayt[i] = ikili.charCodeAt(i);
        blobAdresleri[m.kimlik] = URL.createObjectURL(new Blob([bayt], { type: "model/gltf-binary" }));
        tamam(blobAdresleri[m.kimlik]);
      }
      if (window.ESIK_MODELLERI && window.ESIK_MODELLERI[m.kimlik]) { coz(); return; }
      const s = document.createElement("script");
      s.src = m.dosya;
      s.onload = coz;
      s.onerror = () => hata(new Error("model"));
      document.head.append(s);
    });
  }

  function kendiModeliGoster(m) {
    cerceve.hidden = true;
    cerceve.removeAttribute("src");
    kendiAlani.hidden = false;
    yukleniyor.hidden = false;
    yukleniyor.textContent = "Model yükleniyor…";
    const istek = (kendiModeliGoster.sayac = (kendiModeliGoster.sayac || 0) + 1);
    Promise.all([goruntuleyiciYukle(), modelVerisiYukle(m)]).then(function ([, adres]) {
      if (istek !== kendiModeliGoster.sayac || !pencere.open) return;
      const mv = document.createElement("model-viewer");
      mv.setAttribute("src", adres);
      mv.setAttribute("alt", m.ad + ", EŞİK ekibinin 3B modeli");
      mv.setAttribute("camera-controls", "");
      mv.setAttribute("touch-action", "pan-y");
      mv.setAttribute("shadow-intensity", "0.6");
      mv.setAttribute("exposure", "1");
      if (m.kamera) mv.setAttribute("camera-orbit", m.kamera);
      if (m.hedef) mv.setAttribute("camera-target", m.hedef);
      mv.setAttribute("environment-image", "neutral");
      mv.addEventListener("load", () => { yukleniyor.hidden = true; });
      mv.addEventListener("error", () => { yukleniyor.textContent = "Model açılamadı."; });
      kendiAlani.replaceChildren(mv);
    }).catch(function (e) {
      if (istek !== kendiModeliGoster.sayac) return;
      yukleniyor.textContent = e.message === "görüntüleyici"
        ? "3B görüntüleyici internetten yükleniyor. Bağlantını kontrol et."
        : "Model dosyası bulunamadı.";
    });
  }

  function kaynakBaglantisi(adres, yazi) {
    const a = document.createElement("a");
    a.href = adres; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = yazi;
    return a;
  }

  function modeliYukle() {
    const m = yer.modeller[sira];
    $$(".ucb-secim button", pencere).forEach((d, i) => d.setAttribute("aria-pressed", String(i === sira)));
    const yontem = $u(".ucb-yontem");
    yontem.hidden = !(m.kendi && m.yontem);
    if (m.kendi) {
      kendiModeliGoster(m);
      const kaynak = $u(".ucb-kaynak");
      if (m.tur === "olcu") {
        kaynak.replaceChildren("Model: " + m.yazar + " · kaynaklardaki ölçülerle bilgisayar programıyla kuruldu · Ölçüler: ",
          kaynakBaglantisi(m.olcuKaynak.adres, m.olcuKaynak.ad + " ↗"),
          " · Lisans: ", kaynakBaglantisi(m.lisansAdresi, m.lisans));
      } else {
        kaynak.replaceChildren("Model: " + m.yazar + " · " + m.arac + " ile " + m.fotoSayisi + " fotoğraftan üretildi · Fotoğraflar: ",
          kaynakBaglantisi(m.fotoKaynak.adres, m.fotoKaynak.ad + " ↗"),
          " · Lisans: ", kaynakBaglantisi(m.lisansAdresi, m.lisans));
      }
      if (m.yontem) $("ol", yontem).replaceChildren(...m.yontem.map((adim) => { const li = document.createElement("li"); li.textContent = adim; return li; }));
      $u(".ucb-cevrimdisi").hidden = true;
      $u(".ucb-ipucu").textContent = "Döndürmek için sürükle · Yakınlaştırmak için kaydır ya da iki parmakla büyüt · Kaydırmak için iki parmakla sürükle";
      return;
    }
    kendiModeliGoster.sayac = (kendiModeliGoster.sayac || 0) + 1;
    kendiAlani.hidden = true;
    kendiAlani.replaceChildren();
    yukleniyor.hidden = true;
    cerceve.hidden = false;
    $u(".ucb-ipucu").textContent = "Döndürmek için sürükle · Yakınlaştırmak için kaydır ya da iki parmakla büyüt";
    cerceve.src = "https://sketchfab.com/models/" + m.uid + "/embed?autostart=1&ui_infos=0&ui_watermark_link=0&ui_theme=dark&dnt=1";
    cerceve.title = m.ad + " (3B model)";
    const kaynak = $u(".ucb-kaynak");
    kaynak.replaceChildren("Model: ");
    const a1 = document.createElement("a");
    a1.href = m.sayfa; a1.target = "_blank"; a1.rel = "noopener noreferrer"; a1.textContent = "“" + m.ad + "” ↗";
    const a2 = document.createElement("a");
    a2.href = m.lisansAdresi; a2.target = "_blank"; a2.rel = "noopener noreferrer"; a2.textContent = m.lisans;
    kaynak.append(a1, " · " + m.yazar + ", Sketchfab · Lisans: ", a2);
    $u(".ucb-cevrimdisi").hidden = navigator.onLine;
  }

  function ac(secilenYer, dugme) {
    yer = secilenYer;
    acanDugme = dugme || null;
    sira = 0;
    $u("#ucb-baslik").textContent = yer.ad;
    const secim = $u(".ucb-secim");
    secim.hidden = yer.modeller.length < 2;
    secim.replaceChildren(...yer.modeller.map(function (m, i) {
      const d = document.createElement("button");
      d.type = "button";
      d.className = "ucb-model";
      d.textContent = m.kendi ? (m.kisaAd || "★ EŞİK modeli") : (i + 1) + ". model · " + m.yazar;
      if (m.kendi) d.classList.add("ucb-model-kendi");
      d.title = m.ad;
      d.addEventListener("click", () => { sira = i; modeliYukle(); });
      return d;
    }));
    modeliYukle();
    pencere.showModal();
  }

  $u(".ucb-sifirla").addEventListener("click", modeliYukle);
  $u(".ucb-kapat").addEventListener("click", () => pencere.close());
  pencere.addEventListener("close", function () {
    cerceve.removeAttribute("src");
    kendiModeliGoster.sayac = (kendiModeliGoster.sayac || 0) + 1;
    kendiAlani.replaceChildren();
    if (acanDugme && acanDugme.isConnected) acanDugme.focus();
  });

  const detayDugmesi = $(".detay-3b-ac", detayPenceresi);
  detayDugmesi.addEventListener("click", function () {
    const ad = $("#detay-yer-adi", detayPenceresi).textContent;
    const secilen = yerBul(ad);
    if (secilen && secilen.modeller) ac(secilen, detayDugmesi);
  });

  return { ac };
})();


// ---------------------------------------------------------------------
// 14. UYGULAMA GÖRÜNÜMÜ (telefon)
// Telefonda EŞİK bir uygulama gibi görünür:
//   - ekranın altında sabit sekme çubuğu: Ana sayfa · Rota · Pencere · Oyunlar · Hesabım
//   - Zamanıma Göre Rota ayrı bir ekranda açılır (ana sayfa kısa kalır)
//   - ara sayfaların (yer sayfası, pencere, oyunlar, hesap, bilgi, 3B) üstünde
//     ortak bir çubuk: solda geri, ortada EŞİK
// Bilgisayarda bunlar CSS ile gizlidir; görünüm eskisi gibi kalır.
// ---------------------------------------------------------------------

(function () {
  const telefonMu = () => window.matchMedia("(max-width: 760px)").matches;

  const TAM_SAYFALAR = ".yer-detay-penceresi, .gecmis-penceresi, .oyun-penceresi, .hesap-penceresi, .bilgi-penceresi, .ucb-penceresi";
  const GERI_DUGMELERI = ".detay-kapat, .gecmis-kapat, .oyun-pencere-kapat, .hesap-kapat, .bilgi-kapat, .ucb-kapat";

  // --- Rota ekranı ----------------------------------------------------
  function rotaEkraniniAc() {
    document.body.dataset.ekran = "rota";
    $$(".manset, .manset-kontrolleri, .rota-serit, .kategoriler, #one-cikanlar, .ozellikler")
      .forEach((bolum) => (bolum.hidden = true));
    $(".rota-alani").hidden = false;
    if (!menuKatmani.hidden) menuyuKapat();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  // Başka yerlerden de kullanılır (ör. Hesabım'daki "Rota oluştur")
  window.rotaAc = function () {
    if (telefonMu()) rotaEkraniniAc();
    else $("#rota-baslik")?.scrollIntoView({ behavior: "smooth" });
  };

  $(".rota-serit").addEventListener("click", rotaEkraniniAc);

  // Rota ekranındayken arama kutusuna dokunulursa ana sayfaya dön (sonuçlar orada)
  aramaKutusu.addEventListener("focus", function () {
    if (document.body.dataset.ekran === "rota") anaSayfayaDon();
  });

  // --- Alt sekme çubuğu -----------------------------------------------
  const SIMGE = {
    ana: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h5v-6h3v6h5V10"/>',
    rota: '<circle cx="6" cy="18.5" r="2.2"/><path d="M18 10.5s-3.2-2.9-3.2-5.4a3.2 3.2 0 0 1 6.4 0c0 2.5-3.2 5.4-3.2 5.4Z"/><path d="M8.5 18.5H15a3 3 0 0 0 0-6h-5a3 3 0 0 1 0-6h2.5" stroke-dasharray="2 2.4"/>',
    pencere: '<path d="M5 21V10a7 7 0 0 1 14 0v11Z"/><path d="M5 15h14M12 3.2V21"/>',
    oyunlar: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10.2v3.6M5.2 12h3.6"/><circle cx="15.5" cy="11.3" r=".4"/><circle cx="18" cy="13.6" r=".4"/>',
    hesap: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'
  };
  const SEKMELER = [["ana", "Ana sayfa"], ["rota", "Rota"], ["pencere", "Pencere"], ["oyunlar", "Oyunlar"], ["hesap", "Hesabım"]];

  const cubuk = document.createElement("nav");
  cubuk.className = "alt-sekmeler";
  cubuk.setAttribute("aria-label", "Uygulama bölümleri");
  cubuk.innerHTML = SEKMELER.map(([kimlik, ad]) =>
    `<button type="button" data-sekme="${kimlik}"><svg viewBox="0 0 24 24" aria-hidden="true">${SIMGE[kimlik]}</svg><span>${ad}</span></button>`
  ).join("");
  document.body.append(cubuk);

  function hepsiniKapat() {
    $$("dialog[open]").forEach((pencere) => pencere.close());
    if (!menuKatmani.hidden) menuyuKapat();
  }

  function sekmeAc(kimlik) {
    hepsiniKapat();
    // Kapanan pencereler odağı kendilerini açan düğmeye geri verir (sayfa oraya kayar);
    // asıl işi ondan sonra yap ki ekran doğru yerde kalsın.
    setTimeout(function () {
      if (kimlik === "ana") {
        if (document.body.dataset.ekran) anaSayfayaDon();
        else window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (kimlik === "rota") rotaEkraniniAc();
      else if (kimlik === "pencere") $("#pencere-ac").click();
      else if (kimlik === "oyunlar") $("#oyunlar-ac").click();
      else if (kimlik === "hesap") $("#hesabim-ac").click();
      durumGuncelle();
    }, 30);
  }

  $$("button", cubuk).forEach((dugme) => dugme.addEventListener("click", () => sekmeAc(dugme.dataset.sekme)));

  // --- Açık sayfaları izle: çubuk en üstteki sayfaya taşınır -----------
  // Açılır pencereler (dialog) sayfanın geri kalanını devre dışı bırakır;
  // çubuk tıklanabilir kalsın diye en üstteki açık sayfanın içine taşınır.
  const yigin = [];
  let etkin = "ana";

  function durumGuncelle() {
    const ust = yigin[yigin.length - 1];
    if (ust) {
      if (ust.matches(".gecmis-penceresi")) etkin = "pencere";
      else if (ust.matches(".oyun-penceresi")) etkin = "oyunlar";
      else if (ust.matches(".hesap-penceresi")) etkin = "hesap";
      // yer sayfası, bilgi ve 3B sayfalarında önceki sekme seçili kalır
    } else {
      etkin = document.body.dataset.ekran === "rota" ? "rota" : "ana";
    }
    $$("button", cubuk).forEach(function (dugme) {
      if (dugme.dataset.sekme === etkin) dugme.setAttribute("aria-current", "page");
      else dugme.removeAttribute("aria-current");
    });
    const hedef = ust || document.body;
    if (cubuk.parentNode !== hedef) hedef.append(cubuk);
  }

  function ustCubukEkle(pencere) {
    if ($(".uygulama-ust", pencere)) return;
    const ust = document.createElement("div");
    ust.className = "uygulama-ust";
    ust.innerHTML =
      `<button type="button" class="uygulama-geri" aria-label="Geri dön">${svg(SIMGELER.geri)}</button>` +
      `<span class="uygulama-logo" aria-hidden="true"><img src="favicon.svg" alt=""><span>EŞİK</span></span>` +
      `<span class="uygulama-bos"></span>`;
    // Sayfanın kendi geri düğmesine basar: böylece iç adımlar (ör. Ayarlar → Hesabım) korunur
    $(".uygulama-geri", ust).addEventListener("click", function () {
      // Bir oyun oynanırken geri: oyun seçimine dön (oyunlar ekranını kapatma)
      if (pencere.classList.contains("oyun-oynaniyor")) {
        const oyunGeri = $$('[data-islem="geri"], [data-eslesme="geri"], [data-bilgi-testi="geri"]', pencere).find((d) => d.offsetParent);
        if (oyunGeri) { oyunGeri.click(); return; }
      }
      const geri = $(GERI_DUGMELERI, pencere);
      if (geri) geri.click();
      else pencere.close();
    });
    pencere.prepend(ust);
  }

  function pencereDegisti(pencere) {
    if (!(pencere instanceof HTMLDialogElement) || !pencere.matches(TAM_SAYFALAR)) return;
    const sira = yigin.indexOf(pencere);
    if (pencere.open && sira < 0) {
      ustCubukEkle(pencere);
      yigin.push(pencere);
    } else if (!pencere.open && sira >= 0) {
      yigin.splice(sira, 1);
    }
  }

  new MutationObserver(function (kayitlar) {
    kayitlar.forEach((kayit) => pencereDegisti(kayit.target));
    durumGuncelle();
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open", "data-ekran"] });

  // Sayfa bir paylaşım bağlantısıyla açıldıysa yer sayfası zaten açık olabilir
  $$("dialog[open]").forEach(pencereDegisti);
  durumGuncelle();

  // --- Menüye "Proje ve Kaynakça" bağlantıları (telefonda alt bilgi gizli) ---
  const altProje = $(".alt-bolum [aria-labelledby='alt-proje']");
  if (altProje) {
    const ek = document.createElement("div");
    ek.className = "menu-ek";
    ek.innerHTML = '<h3>Proje ve Kaynakça</h3>';
    $$("button, a", altProje).forEach(function (asil) {
      const kopya = asil.cloneNode(true);
      kopya.removeAttribute("data-bilgi");
      if (kopya.tagName === "BUTTON") {
        kopya.addEventListener("click", function () {
          menuyuKapat();
          asil.click();
        });
      }
      ek.append(kopya);
    });
    $("#kategori-menusu").append(ek);
  }
})();


// ---------------------------------------------------------------------
// 15. İNTERNETSİZ ÇALIŞMA (yüklenebilir uygulama)
// Uygulama internette yayınlanınca (https) sw.js devreye girer: uygulamanın
// dosyaları ve fotoğraflar telefona kaydedilir, internet yokken de açılır.
// İnternet varken bütün yerlerin fotoğrafları ve 1890 çizimleri arka planda
// bir kez indirilir (veri tasarrufu açıksa indirilmez).
// Bilgisayarda dosyayı doğrudan açınca (file://) bu bölüm hiçbir şey yapmaz.
// ---------------------------------------------------------------------

function internetsizFotoListesi() {
  const liste = new Set();
  const telefon = telefondaMi();
  yerler.forEach(function (yer) {
    (yer.fotograflar || []).forEach(function (f) {
      liste.add(fotoBoyu(f, 500));
      liste.add(fotoBoyu(f, 960));
      if (!telefon) liste.add(fotoBoyu(f, 1280));
    });
  });
  liste.add(commonsFoto("Cardo (Perge).jpg", telefon ? 960 : 1920)); // giriş ekranı
  yerler.forEach(function (yer) {
    const g = yer.gecmis;
    if (!g) return;
    if (g.bugun && g.bugun.gorsel) { liste.add(g.bugun.gorsel); liste.add(fotoBoyu(g.bugun.gorsel, 960)); }
    (g.duraklar || []).forEach(function (d) {
      if (d.hiza && d.hiza.gorsel) {
        liste.add(d.hiza.gorsel);
        liste.add(d.hiza.gorsel.replace(/!\d+,\d+/, "!1200,1200")); // ana sayfa kartı
      }
      (d.belgeler || []).forEach((b) => b.adres && liste.add(b.adres));
    });
  });
  // 3B: kendi modellerimiz ve görüntüleyici (sergide internetsiz açılsın)
  yerler.forEach((yer) => (yer.modeller || []).forEach((m) => { if (m.kendi && m.dosya) liste.add(m.dosya); }));
  liste.add("https://cdn.jsdelivr.net/npm/@google/model-viewer@4.3.0/dist/model-viewer.min.js");
  return [...liste].filter(Boolean);
}

(function internetsizCalisma() {
  if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
  window.addEventListener("load", async function () {
    try {
      await navigator.serviceWorker.register("sw.js");
      const kayit = await navigator.serviceWorker.ready;
      const baglanti = navigator.connection || {};
      if (!navigator.onLine || baglanti.saveData || /2g/.test(baglanti.effectiveType || "")) return;
      // Sayfa açılışını yavaşlatmasın: biraz sonra, arka planda
      setTimeout(function () {
        if (kayit.active) kayit.active.postMessage({ tur: "fotograflari-indir", adresler: internetsizFotoListesi() });
      }, 5000);
    } catch (hata) {
      console.warn("İnternetsiz çalışma açılamadı:", hata);
    }
  });
})();


// ---------------------------------------------------------------------
// 16. ANA SAYFA TANITIM KARTLARININ GÖRSELLERİ
// Pencere kartı: Geçmişe Açılan Pencere'deki hizalamanın aynısıyla
// Aspendos'un bugünü (solda) ve Roma dönemi canlandırması (sağda).
// Oyunlar kartı: kapak fotoğrafından 3×3 mini yapboz.
// Görsellere dokununca ilgili bölüm açılır.
// ---------------------------------------------------------------------

(function tanitimKartlari() {
  const pencereKutusu = $(".kp-pencere");
  if (pencereKutusu && typeof GECMIS_ASPENDOS !== "undefined") {
    const veri = GECMIS_ASPENDOS;
    const durak = (veri.duraklar || []).find((d) => d.hiza);
    if (durak && veri.bugun && veri.bugun.gorsel) {
      const h = durak.hiza;
      const [x0, y0, G, Y] = h.cerceve;
      const donusum = matrisCarp([[1, 0, -x0], [0, 1, -y0], [0, 0, 1]], h.donusum);

      const katman = (sinif) => {
        const k = document.createElement("div");
        k.className = "kp-katman " + sinif;
        const ic = document.createElement("div");
        ic.className = "kp-ic";
        ic.style.width = G + "px";
        ic.style.height = Y + "px";
        k.append(ic);
        return [k, ic];
      };

      const [gecmisK, gecmisIc] = katman("kp-gecmis");
      const cizim = document.createElement("img");
      cizim.alt = "";
      cizim.decoding = "async";
      cizim.src = h.gorsel.replace(/!\d+,\d+/, "!1200,1200"); // kart için hafif boy
      cizim.style.width = h.genislik + "px";
      cizim.style.height = h.yukseklik + "px";
      cizim.style.transform = "translate(" + -x0 + "px," + -y0 + "px)";
      gecmisIc.append(cizim);

      const [bugunK, bugunIc] = katman("kp-bugun");
      const foto = document.createElement("img");
      foto.alt = "";
      foto.decoding = "async";
      foto.src = fotoBoyu(veri.bugun.gorsel, 960);
      foto.style.width = veri.bugun.genislik + "px";
      foto.style.height = veri.bugun.yukseklik + "px";
      foto.style.transform = matrisCss(donusum);
      bugunIc.append(foto);

      const cizgi = document.createElement("span");
      cizgi.className = "kp-cizgi";
      cizgi.innerHTML = "<span>‹ ›</span>";
      const sol = document.createElement("span");
      sol.className = "kp-etiket kp-sol";
      sol.textContent = "Bugün";
      const sag = document.createElement("span");
      sag.className = "kp-etiket kp-sag";
      sag.textContent = durak.etiket;
      pencereKutusu.append(gecmisK, bugunK, cizgi, sol, sag);

      // Sahneyi kutuyu dolduracak biçimde ölçekle ve ortala
      const olcekle = function () {
        const w = pencereKutusu.clientWidth, hh = pencereKutusu.clientHeight;
        if (!w || !hh) return;
        const o = Math.max(w / G, hh / Y);
        const sx = (w - G * o) / 2, sy = (hh - Y * o) / 2;
        [gecmisIc, bugunIc].forEach((ic) => { ic.style.transform = "translate(" + sx + "px," + sy + "px) scale(" + o + ")"; });
      };
      olcekle();
      if ("ResizeObserver" in window) new ResizeObserver(olcekle).observe(pencereKutusu);
      else window.addEventListener("resize", olcekle);

      pencereKutusu.addEventListener("click", () => $("#pencere-ac").click());
    }
  }

  const oyunKutusu = $(".kp-oyun");
  if (oyunKutusu && yerler.length) {
    const adres = "url(\"" + fotoBoyu(kapakFotografi(yerler[0]), 500) + "\")";
    const tahta = document.createElement("div");
    tahta.className = "kp-tahta";
    for (let i = 0; i < 9; i++) {
      const parca = document.createElement("span");
      parca.className = "kp-parca" + (i === 8 ? " kp-bos" : "");
      if (i !== 8) {
        parca.style.backgroundImage = adres;
        parca.style.backgroundPosition = (i % 3) * 50 + "% " + Math.floor(i / 3) * 50 + "%";
      }
      tahta.append(parca);
    }
    const ucan = document.createElement("span");
    ucan.className = "kp-ucan";
    ucan.style.backgroundImage = adres;
    ucan.style.backgroundPosition = "100% 100%";
    tahta.append(ucan);
    oyunKutusu.append(tahta);
    oyunKutusu.addEventListener("click", () => $("#oyunlar-ac").click());
  }
})();

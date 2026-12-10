// =====================================================================
// EŞİK — İnternetsiz çalışma (Service Worker)
//
// Ne yapar?
//  1. Uygulamanın kendi dosyalarını (sayfa, tasarım, kod, yazı tipleri,
//     simgeler) telefona kaydeder. İnternet yokken de uygulama açılır.
//  2. Açılan fotoğrafları ve 1890 çizimlerini ayrı bir dolapta saklar.
//     Bir kez görülen fotoğraf internetsiz de görünür.
//  3. Sayfa isterse (internet varken) bütün yerlerin fotoğraflarını
//     önceden indirir; böylece sergide ya da ankette internet gerekmez.
//
// Kendi dosyalarımızda önce internete bakılır (en yeni sürüm gelsin),
// internet yoksa kayıtlı kopya kullanılır. Fotoğraflarda önce kayıtlı
// kopyaya bakılır (hız için).
//
// Yalnızca internette yayınlanınca (https) çalışır; bilgisayarda dosyayı
// çift tıklayıp açınca (file://) devreye girmez, uygulama yine çalışır.
// =====================================================================

const SURUM = "v42";
const KABUK_DOLABI = "esik-kabuk-" + SURUM;
const FOTO_DOLABI = "esik-fotograflar";      // sürümler arasında korunur
const EN_FAZLA_FOTO = 400;

const KABUK = [
  "./",
  "./index.html",
  "./kaynakca.html",
  "./style.css?v=42",
  "./script.js?v=42",
  "./asistan.js?v=42",
  "./gorev.js?v=42",
  "./veri.js?v=42",
  "./sunucu.js?v=42",
  "./firebase-ayarlari.js?v=42",
  "./kaynakca.js?v=42",
  "./favicon.svg",
  "./manifest.webmanifest",
  "./simgeler/simge-192.png",
  "./simgeler/simge-512.png",
  "./simgeler/simge-maskable-512.png",
  "./simgeler/apple-touch-icon.png",
  "./fontlar/Gelasio-Degisken.woff",
  "./fontlar/Gelasio-Italik-Degisken.woff",
  "./fontlar/Inter-400.woff",
  "./fontlar/Inter-500.woff",
  "./fontlar/Inter-600.woff",
  "./fontlar/Inter-700.woff"
];

// Fotoğrafların geldiği adresler (3B görüntüleyici de aynı yolla saklanır)
const FOTO_SUNUCULARI = ["upload.wikimedia.org", "commons.wikimedia.org", "iiif.archive.org", "www.livius.org"];

self.addEventListener("install", function (olay) {
  olay.waitUntil(
    caches.open(KABUK_DOLABI)
      .then((dolap) => dolap.addAll(KABUK.map((a) => new Request(a, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", function (olay) {
  olay.waitUntil(
    caches.keys()
      .then((adlar) => Promise.all(adlar
        .filter((ad) => ad.startsWith("esik-kabuk-") && ad !== KABUK_DOLABI)
        .map((ad) => caches.delete(ad))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", function (olay) {
  const istek = olay.request;
  if (istek.method !== "GET") return;
  const adres = new URL(istek.url);

  if (adres.origin === self.location.origin) {
    olay.respondWith(kendiDosyamiz(istek));
  } else if (adres.hostname === "cdn.jsdelivr.net" && adres.pathname.includes("/model-viewer@")) {
    olay.respondWith(fotograf(istek));   // 3B görüntüleyici: bir kez inince saklanır
  } else if (FOTO_SUNUCULARI.includes(adres.hostname) && (istek.destination === "image" || /\.(jpe?g|png|webp)(\?|$)/i.test(adres.pathname))) {
    olay.respondWith(fotograf(istek));
  }
  // Öteki her şey (harita, rota, üyelik, 3B modeller) olduğu gibi internetten gelir.
});

// Kendi dosyalarımız: önce internet, olmazsa kayıtlı kopya
async function kendiDosyamiz(istek) {
  const dolap = await caches.open(KABUK_DOLABI);
  try {
    const yanit = await fetch(istek);
    if (yanit.ok && yanit.type === "basic") dolap.put(istek, yanit.clone());
    return yanit;
  } catch (hata) {
    const kayitli = await dolap.match(istek) || await dolap.match(istek, { ignoreSearch: true });
    if (kayitli) return kayitli;
    if (istek.mode === "navigate") return (await dolap.match("./index.html")) || Response.error();
    return Response.error();
  }
}

// Fotoğraflar: önce kayıtlı kopya, yoksa internet (kaydederek)
async function fotograf(istek) {
  const dolap = await caches.open(FOTO_DOLABI);
  const kayitli = await dolap.match(istek.url);
  if (kayitli) return kayitli;
  try {
    return await indirVeKaydet(dolap, istek.url, istek);
  } catch (hata) {
    // İnternet yok: aynı fotoğrafın başka boyu kayıtlıysa onu göster
    const benzeri = await ayniFotografinBaskaBoyu(dolap, istek.url);
    return benzeri || Response.error();
  }
}

async function indirVeKaydet(dolap, adres, asilIstek) {
  let yanit = null;
  try {
    yanit = await fetch(adres, { mode: "cors", credentials: "omit" });
  } catch (e) { yanit = null; }
  if (yanit && yanit.ok) {
    await dolap.put(adres, yanit.clone());
    dolapSinirla(dolap);
    return yanit;
  }
  // Sunucu ortak kullanıma izin vermiyorsa yalnız göster (kaydetmeden)
  return fetch(asilIstek || adres, { mode: "no-cors" });
}

function dosyaAnahtari(adres) {
  const s = decodeURIComponent(String(adres));
  const commons = s.match(/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/([^/]+)\//) || s.match(/Special:FilePath\/([^?]+)/);
  if (commons) return "commons:" + commons[1].replace(/ /g, "_");
  const iiif = s.match(/iiif\.archive\.org\/iiif\/([^/]+)\/([^/]+)\//);
  if (iiif) return "iiif:" + iiif[1] + "/" + iiif[2];
  return null;
}

async function ayniFotografinBaskaBoyu(dolap, adres) {
  const anahtar = dosyaAnahtari(adres);
  if (!anahtar) return null;
  const istekler = await dolap.keys();
  const eslesen = istekler.filter((k) => dosyaAnahtari(k.url) === anahtar);
  if (!eslesen.length) return null;
  // En büyük boyu tercih et
  eslesen.sort((a, b) => boyu(b.url) - boyu(a.url));
  return dolap.match(eslesen[0]);
}

function boyu(adres) {
  const m = String(adres).match(/\/(\d+)px-/) || String(adres).match(/width=(\d+)/) || String(adres).match(/!(\d+),/);
  return m ? Number(m[1]) : 0;
}

let sinirlaniyor = false;
async function dolapSinirla(dolap) {
  if (sinirlaniyor) return;
  sinirlaniyor = true;
  try {
    const istekler = await dolap.keys();
    for (let i = 0; i < istekler.length - EN_FAZLA_FOTO; i++) await dolap.delete(istekler[i]);
  } finally { sinirlaniyor = false; }
}

// Sayfadan gelen istek: fotoğrafları internetsiz kullanım için önceden indir
self.addEventListener("message", function (olay) {
  const veri = olay.data || {};
  if (veri.tur !== "fotograflari-indir" || !Array.isArray(veri.adresler)) return;
  olay.waitUntil(onceden(veri.adresler, olay.source));
});

async function onceden(adresler, kaynak) {
  const dolap = await caches.open(FOTO_DOLABI);
  const kabuk = await caches.open(KABUK_DOLABI);
  const eksik = [];
  for (const a of adresler) {
    const tam = new URL(a, self.location.href);
    if (tam.origin === self.location.origin) {
      // Kendi dosyamız (ör. 3B model): uygulama dolabına
      if (!(await kabuk.match(tam.href))) {
        try { const y = await fetch(tam.href); if (y.ok) await kabuk.put(tam.href, y); } catch (e) { /* atla */ }
      }
      continue;
    }
    if (!(await dolap.match(a))) eksik.push(a);
  }
  let biten = 0;
  const isci = async function () {
    while (eksik.length) {
      const a = eksik.shift();
      try { await indirVeKaydet(dolap, a); } catch (e) { /* atla */ }
      biten++;
    }
  };
  await Promise.all([isci(), isci(), isci()]);
  if (kaynak && kaynak.postMessage) kaynak.postMessage({ tur: "fotograflar-hazir", sayi: biten, toplam: adresler.length });
}

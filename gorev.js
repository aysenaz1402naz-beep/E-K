// =====================================================================
// GÖREV MODU (sınıf uygulaması için)
// Bağlantı ...#gorev-perge gibiyse: o yer doğrudan açılır, yerin
// sayfasında adım adım görev listesi ve geri sayım görünür, öğrenci
// sayfayı kapatırsa "Bugün yalnız Perge'yi geziyoruz" uyarısı çıkar.
// Öğretmen "Görevden çık" ile normal kullanıma dönebilir.
// =====================================================================
(function () {
  "use strict";
  const ANAHTAR = "esik-gorev";
  const SURE_DK = 30;
  const esles = decodeURIComponent(location.hash).match(/^#gorev-([a-z0-9-]+)/);
  if (esles) sessionStorage.setItem(ANAHTAR, esles[1]);
  const kimlik = sessionStorage.getItem(ANAHTAR);
  if (!kimlik || typeof yerler === "undefined" || typeof window.detayAc !== "function") return;

  const kucult = (s) => s.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const yer = yerler.find((y) => kucult(y.ad).startsWith(kimlik));
  if (!yer) { sessionStorage.removeItem(ANAHTAR); return; }
  const kisa = yer.ad.split(/\s+/)[0];

  if (!sessionStorage.getItem(ANAHTAR + "-bas")) sessionStorage.setItem(ANAHTAR + "-bas", String(Date.now()));
  const baslangic = Number(sessionStorage.getItem(ANAHTAR + "-bas"));
  const yapilan = new Set(JSON.parse(sessionStorage.getItem(ANAHTAR + "-adim") || "[]"));
  const kaydet = () => sessionStorage.setItem(ANAHTAR + "-adim", JSON.stringify([...yapilan]));
  document.body.classList.add("gorev-modu");

  const detayP = () => document.querySelector(".yer-detay-penceresi");
  const ADIMLAR = [
    { id: "tarihce", ad: "Tarihsel Geçmiş", ac: () => { const b = detayP()?.querySelector(".detay-tarihce"); b?.scrollIntoView({ behavior: "smooth", block: "start" }); } },
    { id: "pencere", ad: "Geçmişe Açılan Pencere", ac: () => detayP()?.querySelector(".detay-gecmis-ac")?.click() },
    { id: "3b", ad: "3B Model", ac: () => detayP()?.querySelector(".detay-3b-ac")?.click() },
    { id: "rehber", ad: "EŞİK Rehber'e soru sor", ac: () => window.asistaniAc && window.asistaniAc(yer) },
    { id: "yapboz", ad: kisa + " yapbozunu çöz", ac: yapbozuAc }
  ];

  // Yapboz: yerin sayfası kapanır, oyun ekranında yalnız bu yerin yapbozu açılır;
  // oyun kapanınca öğrenci doğrudan yerin sayfasına döner.
  let oyunda = false;
  function yapbozuAc() {
    const p = detayP();
    oyunda = true;
    if (p && p.open) p.close();
    const ac = document.getElementById("oyunlar-ac");
    if (!ac) { oyunda = false; yeriAc(); return; }
    ac.click();
    const oyunP = document.querySelector(".oyun-penceresi");
    const sec = oyunP && oyunP.querySelector('[data-oyun="Yapboz"]');
    if (sec) sec.click();
    const yerD = oyunP && [...oyunP.querySelectorAll(".yapboz-yerler button")].find((d) => d.dataset.yer === yer.ad);
    if (yerD) yerD.click();
    if (oyunP) oyunP.querySelectorAll(".yapboz-yerler button").forEach((d) => { d.hidden = d.dataset.yer !== yer.ad; });
  }

  // Yerin sayfasındaki görev kutusu
  const kutu = document.createElement("section");
  kutu.className = "gorev-kutusu";
  kutu.setAttribute("aria-label", "Bugünkü görevin");
  kutu.innerHTML =
    '<div class="gorev-ust"><strong>Bugünkü görevin: ' + kisa + "'yi tanı</strong>" +
    '<span class="gorev-sure" aria-live="off"></span></div>' +
    '<ol class="gorev-adimlar">' +
    ADIMLAR.map((a, i) => '<li><button type="button" data-adim="' + a.id + '"><span class="gorev-tik" aria-hidden="true"></span>' + (i + 1) + ". " + a.ad + "</button></li>").join("") +
    "</ol>" +
    '<p class="gorev-not">Bugün yalnız ' + kisa + "'yi geziyoruz. Bir adıma basınca o bölüm açılır.</p>";

  function adimlariBoya() {
    kutu.querySelectorAll("[data-adim]").forEach((d) => d.classList.toggle("yapildi", yapilan.has(d.dataset.adim)));
  }
  kutu.addEventListener("click", function (o) {
    const d = o.target.closest("[data-adim]");
    if (!d) return;
    const adim = ADIMLAR.find((a) => a.id === d.dataset.adim);
    yapilan.add(adim.id); kaydet(); adimlariBoya();
    adim.ac();
  });
  adimlariBoya();

  function sureyiYaz() {
    const kalan = SURE_DK * 60 - Math.floor((Date.now() - baslangic) / 1000);
    const el = kutu.querySelector(".gorev-sure");
    if (kalan <= 0) { el.textContent = "Süre doldu"; el.classList.add("bitti"); return; }
    el.textContent = "Kalan süre " + Math.floor(kalan / 60) + ":" + String(kalan % 60).padStart(2, "0");
  }
  sureyiYaz();
  setInterval(sureyiYaz, 1000);

  function kutuyuYerlestir() {
    const p = detayP();
    if (!p) return;
    const ust = p.querySelector(".detay-ust");
    if (ust && kutu.previousElementSibling !== ust) ust.after(kutu);
    // Adım kendiliğinden yapıldı say: ilgili düğmeye öğrenci doğrudan basarsa
    if (!p.dataset.gorevDinle) {
      p.dataset.gorevDinle = "1";
      p.addEventListener("click", function (o) {
        let id = null;
        if (o.target.closest(".detay-gecmis-ac")) id = "pencere";
        else if (o.target.closest(".detay-3b-ac")) id = "3b";
        else if (o.target.closest(".detay-devam-dugmesi")) id = "tarihce";
        if (id) { yapilan.add(id); kaydet(); adimlariBoya(); }
      });
    }
  }

  // Sayfa kapanırsa uyarı perdesi
  const perde = document.createElement("div");
  perde.className = "gorev-perdesi";
  perde.hidden = true;
  perde.innerHTML =
    '<div class="gorev-perde-kart" role="dialog" aria-modal="true" aria-labelledby="gorev-perde-baslik">' +
    '<h2 id="gorev-perde-baslik">Bugün yalnız ' + kisa + "'yi geziyoruz</h2>" +
    "<p>Görev listesindeki adımlara " + kisa + " sayfasından devam et.</p>" +
    '<button type="button" class="gorev-don">' + kisa + "'ye dön</button>" +
    '<button type="button" class="gorev-cik">Görevden çık (öğretmen)</button></div>';
  document.body.appendChild(perde);

  function yeriAc() { perde.hidden = true; window.detayAc(yer, null); kutuyuYerlestir(); }
  perde.querySelector(".gorev-don").addEventListener("click", yeriAc);
  perde.querySelector(".gorev-cik").addEventListener("click", function () {
    ["", "-bas", "-adim"].forEach((k) => sessionStorage.removeItem(ANAHTAR + k));
    document.body.classList.remove("gorev-modu");
    perde.remove(); kutu.remove();
    document.querySelectorAll(".yapboz-yerler button[hidden]").forEach((d) => { d.hidden = false; });
    if (location.hash.startsWith("#gorev-")) history.replaceState(null, "", location.pathname + location.search);
  });

  document.addEventListener("close", function (o) {
    if (!document.body.classList.contains("gorev-modu")) return;
    if (!o.target.matches) return;
    if (o.target.matches(".yer-detay-penceresi") && !oyunda) perde.hidden = false;
    if (o.target.matches(".oyun-penceresi") && oyunda) { oyunda = false; yeriAc(); }
  }, true);

  const ilk = detayP();
  if (ilk && ilk.open) kutuyuYerlestir(); else yeriAc();
})();

// =====================================================================
// EŞİK — KAYNAKÇA SAYFASI
// Yerlerin kaynakları ve veri.js'teki SITE_KAYNAKLARI listesinden oluşturulur.
// Arama ve tür sekmeleriyle süzülebilir. Yeni bir kaynak veri.js'e
// eklendiğinde bu sayfada kendiliğinden görünür.
// =====================================================================

(function () {
  const TURLER = {
    bilgi: { ad: "Tarihsel bilgi", sekme: "Tarihsel Bilgiler", simge: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>' },
    gorsel: { ad: "Görsel", sekme: "Görseller", simge: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="15.5" cy="9.5" r="1.5"/><path d="m3 17 5-5 4 4 3-3 6 6"/>' },
    model: { ad: "3B model", sekme: "3B Modeller", simge: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5M12 12 3 7m9 5v10"/>' },
    kitap: { ad: "Kitap", sekme: "Kitap ve Makaleler", simge: '<path d="M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-6-2-10 1Zm0 0v16"/>' },
    makale: { ad: "Makale", sekme: "Kitap ve Makaleler", simge: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11h7M9 15h7M9 19h4"/>' },
    diger: { ad: "Harita ve ziyaret", sekme: "Diğer", simge: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>' }
  };
  const SEKMELER = [["tumu", "Tümü"], ["bilgi", "Tarihsel Bilgiler"], ["gorsel", "Görseller"], ["model", "3B Modeller"], ["yayin", "Kitap ve Makaleler"], ["diger", "Diğer"]];

  const metniHazirla = (m) => String(m).toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");

  // Bütün kaynakları tek listede topla
  const kayitlar = [];
  yerler.forEach(function (yer) {
    const kaynaklar = yerKaynaklari(yer);
    kaynaklar.forEach((k, i) => kayitlar.push({ ...k, tur: k.tur || "bilgi", ilgili: yer.ad, kimlik: yerKimligi(yer.ad) + "-" + (i + 1), numara: i + 1 }));
  });
  SITE_KAYNAKLARI.forEach(function (g) {
    g.kaynaklar.forEach((k) => kayitlar.push({ ...k, tur: k.tur || g.tur || "diger", ilgili: g.baslik }));
  });

  const liste = document.querySelector("#site-kaynakcasi");
  const sekmeAlani = document.querySelector(".kaynakca-sekmeler");
  const arama = document.querySelector("#kaynak-ara");
  const bos = document.querySelector(".kaynakca-bos");
  let secili = "tumu";

  const sekmeyeUyar = (k, sekme) => sekme === "tumu" || k.tur === sekme || (sekme === "yayin" && (k.tur === "kitap" || k.tur === "makale"));

  // Satırlar
  const satirlar = kayitlar.map(function (k) {
    const tur = TURLER[k.tur] || TURLER.diger;
    const li = document.createElement("li");
    li.className = "kaynak-satiri";
    if (k.kimlik) li.id = k.kimlik;
    li.innerHTML =
      '<div class="kaynak-tur"><svg viewBox="0 0 24 24" aria-hidden="true">' + tur.simge + '</svg><span></span></div>' +
      '<div class="kaynak-govde"><p class="kaynak-kunye"></p><p class="kaynak-meta"></p></div>';
    li.querySelector(".kaynak-tur span").textContent = tur.ad;
    li.querySelector(".kaynak-kunye").textContent = (k.numara ? "[" + k.numara + "] " : "") + k.kunye;
    li.querySelector(".kaynak-meta").textContent = (k.numara ? "İlgili yer: " : "Bölüm: ") + k.ilgili;
    if (k.adres) {
      const a = document.createElement("a");
      a.className = "kaynak-git";
      a.href = k.adres;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "Kaynağa git ↗";
      li.append(a);
    }
    li.dataset.arama = metniHazirla(k.kunye + " " + k.ilgili + " " + tur.ad);
    return { li, k };
  });
  liste.replaceChildren(...satirlar.map((s) => s.li));

  // Sekmeler
  sekmeAlani.replaceChildren(...SEKMELER.map(function ([anahtar, ad]) {
    const sayi = kayitlar.filter((k) => sekmeyeUyar(k, anahtar)).length;
    const d = document.createElement("button");
    d.type = "button";
    d.setAttribute("role", "tab");
    d.dataset.sekme = anahtar;
    d.innerHTML = "<span></span><small></small>";
    d.querySelector("span").textContent = ad;
    d.querySelector("small").textContent = sayi;
    d.hidden = sayi === 0;
    d.addEventListener("click", () => { secili = anahtar; suz(); });
    return d;
  }));

  function suz() {
    const aranan = metniHazirla(arama.value.trim());
    let gorunen = 0;
    satirlar.forEach(function ({ li, k }) {
      const goster = sekmeyeUyar(k, secili) && li.dataset.arama.includes(aranan);
      li.hidden = !goster;
      if (goster) gorunen++;
    });
    sekmeAlani.querySelectorAll("button").forEach((d) => d.setAttribute("aria-selected", String(d.dataset.sekme === secili)));
    bos.hidden = gorunen > 0;
  }
  arama.addEventListener("input", suz);
  suz();

  // Adres #aspendos-antik-tiyatrosu-3 gibiyse o kaynağı göster ve vurgula
  function hedefeGit() {
    const kimlik = decodeURIComponent(location.hash.slice(1));
    if (!kimlik) return;
    const hedef = document.getElementById(kimlik);
    if (!hedef) {
      // #aspendos-antik-tiyatrosu gibi yalnızca yer adı verildiyse o yerin kaynaklarını süz
      const yer = yerler.find((y) => yerKimligi(y.ad) === kimlik);
      if (yer) { secili = "tumu"; arama.value = yer.ad; suz(); }
      return;
    }
    secili = "tumu";
    arama.value = "";
    suz();
    document.querySelectorAll(".kaynakca-hedef").forEach((o) => o.classList.remove("kaynakca-hedef"));
    hedef.classList.add("kaynakca-hedef");
    hedef.scrollIntoView({ block: "center" });
  }
  hedefeGit();
  window.addEventListener("hashchange", hedefeGit);
})();

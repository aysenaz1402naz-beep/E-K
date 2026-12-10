// =====================================================================
// EŞİK — 15. EŞİK ASİSTANI ve YER SAYFASINDA KAYNAKLAR
//
// Asistan, uygulamadaki KAYNAKLI bilgilerden cevap verir: yerlerin tarihçesi,
// efsaneleri, bilgi kutusu, ziyaret saatleri, Geçmişe Açılan Pencere'nin
// işaretleri ve "Belirsizlikler" notları. İnternete bağlı bir sohbet robotu
// değildir; bu yüzden bilgi uydurmaz, internetsiz de çalışır ve her cevabın
// altında "Bilgiler:" satırında kaynaklarını gösterir. Kaynaklarda cevabı
// olmayan soruya "bulamadım" der (projenin içerik kuralı).
//
// Nasıl çalışır? Bütün kaynaklı cümleler küçük "bilgi kartlarına" bölünür.
// Soru da kelimelerine ayrılır; eş anlamlı sözcükler eklenir (ör. "kaç kişi"
// → kapasite, seyirci). En çok ortak (ve en seyrek) kelimeyi taşıyan kartlar
// cevap olur. Kelime kökleri için basit bir ön ek eşleşmesi kullanılır
// ("mimarı" ↔ "mimar").
// =====================================================================

(function () {
  "use strict";
  if (typeof yerler === "undefined") return;

  // ---------- Yardımcılar ----------
  const hazirla = (m) => String(m || "")
    .toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i").replace(/[’'`]/g, " ");

  const DURAK = new Set(("ve veya ile de da mi mu mı mü ne bu su o bir icin gibi kadar daha en cok cok " +
    "olan olarak oldu olur var yok ki ise ama fakat hangi nedir neydi midir mudur nasil neden niye " +
    "kac kim kimdi kimin nerede nereden nereye zaman ben sen biz onu onun bunu bunun sunu soyle " +
    "acaba bana bize anlat soyler misin misin musun lutfen hakkinda ile ilgili icinde uzerinde sonra " +
    "once her tum butun yapti yapildi").split(" "));

  function kelimeler(metin) {
    return hazirla(metin).replace(/\[\d+\]/g, " ").split(/[^a-z0-9]+/)
      .filter((k) => k.length > 1 && !DURAK.has(k));
  }

  // İki kelime aynı kökten mi? ("mimari" ↔ "mimar", "kardesler" ↔ "kardes")
  function kokEsit(a, b) {
    if (a === b) return true;
    if (/^\d+$/.test(a) || /^\d+$/.test(b)) return false;
    const kisa = a.length < b.length ? a : b, uzun = a.length < b.length ? b : a;
    return kisa.length >= 4 && uzun.startsWith(kisa) && uzun.length - kisa.length <= 5;
  }

  // Eş anlamlılar: soruda geçerse aramaya bu kelimeler de eklenir
  const ES_ANLAM = [
    [/kac kisi|kapasite|kisilik|seyirci|izleyici|sigar|kac insan/, "kapasite kisi seyirci oturma sira"],
    [/mimar|kim yap|kim insa|tasarla/, "mimar zenon yapti insa"],
    [/kim yaptir|bagis|kim odedi|kim finanse/, "bagis kardes yaptirdi curtius"],
    [/kurucu|kim kurdu|kurulus|ne zaman kurul/, "kurdu kurulus kuruldu mopsos"],
    [/ne zaman|hangi donem|hangi yil|kac yil|tarihi|yasi|ne kadar eski/, "donem yuzyil ms mo yil"],
    [/efsane|hikaye|mit|soylence|masal/, "efsane efsanesine"],
    [/sutun/, "sutun sutunlar"],
    [/heykel/, "heykel heykeller heykeltiraslik nis"],
    [/kazi|arkeolog|kim kaz/, "kazi kazilar"],
    [/cati|tavan|ortu/, "cati ahsap ortu"],
    [/selcuklu|saray/, "selcuklu saray"],
    [/unesco|dunya miras/, "unesco miras liste"],
    [/su kemer|su yolu|kemer/, "su kemer kemerleri sifon"],
    [/festival|opera|bale|konser/, "festival opera bale"],
    [/iskender/, "iskender"],
    [/olcu|buyukluk|yukseklik|genislik|metre|kac m/, "metre yuksekligi genis olcu"],
    [/bugun|simdi|gunumuz/, "bugun"],
    [/maket/, "maket"],
    [/cini/, "cini"],
    [/tas|malzeme|tugla|mermer/, "tas tugla mermer malzeme"],
    [/kazi|arkeolog/, "kazi arkeolog"],
    [/fosil|insan|neandertal|tas devri|paleolitik/, "insan paleolitik katman"],
    [/minare|yiv/, "minare yivli"],
    [/kule|kizil/, "kule kizil"],
    [/stadyum|stadium/, "stadyum"],
    [/tiyatro/, "tiyatro"],
    [/korun|koruma/, "korunmus koruma"]
  ];

  // Niyetler: kaynaklı metinden değil, yerin kayıtlı alanlarından cevaplanır
  const NIYET = [
    ["saat", /saat|kacta|acik mi|acilis|kapanis|kapan|acilir|gise|hangi gun|ziyaret saat/],
    ["konum", /nerede|nerde|konum|adres|nasil gid|yol tarif|harita|hangi ilce|hangi sehir/],
    ["sure", /ne kadar surer|kac saat|kac dakika|gezi sure|gezmek ne kadar/],
    ["model", /3b|3d|uc boyut|model/],
    ["pencere", /pencere|1890|canlandirma|eski hali|gecmis hali/],
    ["belirsiz", /celis|ayris|farkli sayi|tutarsiz|belirsiz|hangisi dogru|neden farkli/]
  ];

  // Yer adları ve takma adları
  const YER_ADI = [
    [/aspendos|belkis/, "Aspendos"],
    [/perge/, "Perge"],
    [/karain|magara/, "Karain"],
    [/yivli|minare/, "Yivli"],
    [/termessos|solymos/, "Termessos"],
    [/alanya|kizil kule|tersane/, "Alanya"]
  ];
  function adaGoreYer(parca) { return yerler.find((y) => y.ad.indexOf(parca) === 0 || y.ad.includes(parca)); }

  // ---------- Bilgi kartları ----------
  // { yer, metin, baslik, kaynak:[n], tur, kelimeler }
  const KARTLAR = [];

  function cumlelere(metin) {
    // Kısaltmalardaki noktada cümle bölünmesin (Prof. Dr. Arif …)
    const korunan = String(metin).replace(/\b(Prof|Dr|Doç|Ord|St|Av|vb|örn|bkz|yy)\./g, "$1\u2024").replace(/(^|\s)([IVX]{1,4})\.(?=\s+[A-ZÇĞİÖŞÜ])/g, "$1$2\u2024");
    return korunan.split(/(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ“"(0-9])/)
      .map((c) => c.replace(/\u2024/g, ".").trim()).filter(Boolean);
  }
  function numaralar(metin) { return [...String(metin).matchAll(/\[(\d+)\]/g)].map((e) => Number(e[1])); }

  // Bir paragrafı kartlara böl. Numarası olmayan cümle, aynı paragrafta
  // kendisinden sonra gelen ilk numaralı cümlenin kaynağını alır (yazım düzenimiz böyle).
  function paragrafEkle(yer, metin, baslik, tur, ekKaynak) {
    if (!metin) return;
    // Pencere işaretleri ve belirsizlik notları kısa ve bütündür: tek kart olarak sakla
    if (tur === "pencere" || tur === "belirsiz") {
      let kaynak = numaralar(metin);
      if (!kaynak.length && ekKaynak) kaynak = ekKaynak.slice();
      if (!kaynak.length) return;
      KARTLAR.push({ yer, metin: String(metin).trim(), baslik, kaynak, tur, sira: 0, kelime: kelimeler((baslik || "") + " " + metin) });
      return;
    }
    const cumleler = cumlelere(metin);
    // Komşu iki cümleyi birlikte saklarız: tek cümle bazen bağlamsız kalır
    cumleler.forEach((c, i) => {
      let kaynak = numaralar(c);
      if (!kaynak.length) {
        for (let j = i + 1; j < cumleler.length && !kaynak.length; j++) kaynak = numaralar(cumleler[j]);
        if (!kaynak.length) for (let j = i - 1; j >= 0 && !kaynak.length; j--) kaynak = numaralar(cumleler[j]);
      }
      if (!kaynak.length && ekKaynak) kaynak = ekKaynak.slice();
      if (!kaynak.length) return; // kaynaksız cümle cevap olamaz
      KARTLAR.push({ yer, metin: c, baslik, kaynak, tur, sira: i, kelime: kelimeler((baslik || "") + " " + c) });
    });
  }

  yerler.forEach((yer) => {
    const t = yer.tarihce || {};
    paragrafEkle(yer, t.metin, "Tanıtım", "tarih");
    (t.devami || []).forEach((d) => paragrafEkle(yer, d.metin, d.baslik, "tarih"));
    const e = yer.efsaneler || {};
    paragrafEkle(yer, e.metin, "Efsane", "efsane");
    (e.devami || []).forEach((d) => paragrafEkle(yer, d.metin, d.baslik, "efsane"));
    const b = yer.bilgi || {};
    if (b.mimar) paragrafEkle(yer, "Mimarı: " + b.mimar + ".", "Bilgi kutusu", "bilgi");
    if (b.tarih) paragrafEkle(yer, "Yapım tarihi: " + b.tarih + ".", "Bilgi kutusu", "bilgi");
    if (b.unesco) paragrafEkle(yer, "UNESCO: " + b.unesco + ".", "Bilgi kutusu", "bilgi");
    const g = yer.gecmis;
    if (g) {
      (g.noktalar || []).forEach((n) => paragrafEkle(yer, n.metin, n.baslik, "pencere", n.kaynak));
      (g.duraklar || []).forEach((d) => {
        paragrafEkle(yer, d.aciklama, d.ad || d.baslik || "Geçmişe Açılan Pencere", "pencere", d.kaynak);
        if (d.belirsizlik) paragrafEkle(yer, d.belirsizlik, "Belirsizlik", "belirsiz", d.kaynak);
      });
      (g.belirsizlikler || []).forEach((d) => paragrafEkle(yer, d.metin || d, d.baslik || "Belirsizlik", "belirsiz", d.kaynak));
    }
  });

  // Kelimelerin seyrekliği (sık geçen kelime az puan alır)
  const SIKLIK = new Map();
  KARTLAR.forEach((k) => new Set(k.kelime).forEach((w) => SIKLIK.set(w, (SIKLIK.get(w) || 0) + 1)));
  const agirlik = (w) => Math.log(1 + KARTLAR.length / (1 + (SIKLIK.get(w) || 0)));

  function puanla(kart, aranan) {
    let puan = 0;
    aranan.forEach((w) => {
      if (kart.kelime.some((k) => kokEsit(k, w))) puan += agirlik(w);
    });
    if (kart.tur === "bilgi") puan *= 1.15;
    return puan;
  }

  // ---------- Soru çözümleme ----------
  function soruyuCoz(soru, baglamYer) {
    const h = hazirla(soru);
    let yer = null;
    for (const [desen, ad] of YER_ADI) if (desen.test(h)) { yer = adaGoreYer(ad); break; }
    const yerAdiGecti = !!yer;
    if (!yer) yer = baglamYer || null;
    const niyetler = NIYET.filter(([, desen]) => desen.test(h)).map(([ad]) => ad);
    let aranan = kelimeler(soru);
    const kavramlar = [];
    ES_ANLAM.forEach(([desen, ek]) => { if (desen.test(h)) { aranan = aranan.concat(ek.split(" ")); kavramlar.push(ek.split(" ")); } });
    // Yer adlarını aramadan çıkar (her kartta zaten geçebilir, puanı bozar)
    aranan = [...new Set(aranan)].filter((w) => !/^(aspendos|perge|karain|yivli|termessos|alanya|antik|kenti|kent|tiyatrosu|magarasi|kalesi)$/.test(w));
    return { h, yer, yerAdiGecti, niyetler, aranan, kavramlar };
  }

  // ---------- Cevap üretimi ----------
  // Cevap: { paragraflar:[{metin, yer}], kaynaklar:[{yer,n}], not, oneriler }
  function cevapla(soru, baglamYer) {
    const c = soruyuCoz(soru, baglamYer);
    const h = c.h;

    if (/^(merhaba|selam|gunaydin|iyi aksamlar|hey)\b/.test(h) && c.aranan.length <= 1)
      return { yazi: "Merhaba! EŞİK'teki tarihî yerler hakkında sorabilirsin. Cevaplarımı yalnız EŞİK'teki kaynaklı bilgilerden veririm.", oneriler: ornekSorular(c.yer) };
    if (/tesekkur|sagol|eyvallah/.test(h))
      return { yazi: "Rica ederim! Başka merak ettiğin bir şey olursa buradayım.", oneriler: ornekSorular(c.yer) };
    if (/sen kimsin|nasil calis|yapay zeka misin|kaynagin ne/.test(h))
      return { yazi: "Ben EŞİK Asistanı'yım. İnternetten değil, yalnız bu uygulamadaki kaynaklı bilgilerden cevap veririm: UNESCO, Kültür ve Turizm Bakanlığı, Antalya İl Kültür ve Turizm Müdürlüğü ve bilimsel yayınlar. Cevabını bulamadığım soruyu uydurmam, \"bulamadım\" derim. Her cevabın altındaki \"Kaynaklar\" bağlantısından kaynağa gidebilirsin.", oneriler: ornekSorular(c.yer) };

    const yer = c.yer;
    const paragraflar = [];
    const kaynaklar = [];
    const kaynakEkle = (y, liste) => liste.forEach((n) => {
      if (!kaynaklar.some((k) => k.yer === y && k.n === n)) kaynaklar.push({ yer: y, n });
    });

    // Kayıtlı alanlardan gelen cevaplar
    if (yer && c.niyetler.includes("saat")) {
      const z = yer.ziyaret;
      if (z && z.saat) {
        paragraflar.push({ yer, metin: `${yer.ad}: ${z.gunler || ""} ${z.saat}${z.gise ? ", gişe " + z.gise + "'da kapanır" : ""} (${(z.donem || "").toLocaleLowerCase("tr-TR")}). Saatler mevsime göre değişir; gitmeden önce kontrol et.` });
        return { paragraflar, disKaynak: z.adres ? [{ ad: "Kültür ve Turizm Bakanlığı (" + z.kaynak + "), son kontrol " + z.kontrol, adres: z.adres }] : [], oneriler: ornekSorular(yer) };
      }
      paragraflar.push({ yer, metin: `${yer.ad} için kaynaklı bir ziyaret saati henüz eklenmedi.` });
      return { paragraflar, oneriler: ornekSorular(yer) };
    }
    if (yer && c.niyetler.includes("konum") && c.aranan.length <= 3) {
      paragraflar.push({ yer, metin: `${yer.ad}, ${yer.konum || "Antalya"} sınırlarında. Yer sayfasındaki "Haritada gör" düğmesi yol tarifini açar.` });
      const ilk = KARTLAR.find((k) => k.yer === yer && k.baslik === "Tanıtım");
      if (ilk) { paragraflar.push({ yer, metin: ilk.metin }); kaynakEkle(yer, ilk.kaynak); }
      return { paragraflar, kaynaklar, oneriler: ornekSorular(yer), harita: yer };
    }
    if (yer && c.niyetler.includes("sure") && yer.geziSuresi) {
      paragraflar.push({ yer, metin: `${yer.ad} için önerdiğimiz gezi süresi yaklaşık ${yer.geziSuresi} dakika. Zamanıma Göre Rota bu süreyi yol süresiyle birlikte hesaplar.` });
      return { paragraflar, oneriler: ornekSorular(yer) };
    }
    if (yer && c.niyetler.includes("model") && c.aranan.length <= 3) {
      const ad = (yer.modeller || []).filter((m) => m.kendi).map((m) => m.ad).filter(Boolean);
      paragraflar.push({ yer, metin: ad.length
        ? `${yer.ad} için EŞİK'in kendi ölçü modelleri: ${ad.join(", ")}. Yer sayfasındaki "3B Modeli Görüntüle" düğmesiyle açabilirsin. Kaynakta ölçüsü olmayan ayrıntılar modelin "Bu modeli nasıl yaptık?" bölümünde "temsilî" diye yazar.`
        : `${yer.ad} için 3B model yer sayfasındaki "3B Modeli Görüntüle" düğmesinde.` });
      return { paragraflar, oneriler: ornekSorular(yer) };
    }

    // Kaynaklı metinlerde ara
    let aday = KARTLAR;
    if (yer) aday = aday.filter((k) => k.yer === yer);
    if (c.niyetler.includes("belirsiz")) aday = aday.filter((k) => k.tur === "belirsiz" || /farkli|ayri|ise |oysa|belirsiz|tartisma/.test(hazirla(k.metin)));
    if (c.niyetler.includes("pencere")) aday = aday.filter((k) => k.tur === "pencere" || k.tur === "belirsiz");

    if (!c.aranan.length && yer) {
      // "Aspendos'u anlat" gibi: tanıtımı ver
      aday = KARTLAR.filter((k) => k.yer === yer && k.baslik === "Tanıtım").slice(0, 3);
      aday.forEach((k) => { paragraflar.push({ yer, metin: k.metin }); kaynakEkle(yer, k.kaynak); });
      if (paragraflar.length) return { paragraflar, kaynaklar, oneriler: ornekSorular(yer) };
    }

    // Soruda bir kavram (ör. "kim kurdu", "kaç kişi") varsa kart o kavramı taşımalı
    if (c.kavramlar.length) aday = aday.filter((k) => c.kavramlar.some((liste) => liste.some((w) => k.kelime.some((x) => kokEsit(x, w)))));
    // Efsaneyi yalnız efsane sorulunca ver
    if (!/efsane|hikaye|mit|soylence|masal/.test(h)) aday = aday.filter((k) => k.tur !== "efsane");
    const sirali = aday.map((k) => ({ k, p: puanla(k, c.aranan) })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p);
    const enIyi = sirali[0] ? sirali[0].p : 0;
    // Yeterince güçlü eşleşme yoksa uydurma
    const esik = Math.max(1.2, c.aranan.length > 2 ? 1.6 : 1.2);
    if (enIyi < esik) {
      return {
        yazi: (yer ? `${yer.ad} hakkında` : "EŞİK'teki") + " kaynaklarda bu sorunun cevabını bulamadım. Uydurmamak için cevap vermiyorum." +
          (yer ? "" : " Sorunun içinde yerin adını yazarsan (ör. Aspendos, Perge) daha iyi ararım.") + " Şunları sorabilirsin:",
        oneriler: ornekSorular(yer)
      };
    }
    const secilen = [];
    for (const { k, p } of sirali) {
      if (p < enIyi * 0.6 || secilen.length >= 3) break;
      if (secilen.some((s) => s.metin === k.metin || benzer(s, k))) continue;
      // Aynı yerden olsun (soruda yer adı yoksa en iyi kartın yeri)
      if (secilen.length && k.yer !== secilen[0].yer) continue;
      secilen.push(k);
    }
    // Bulunan cümlenin hemen ardından gelen cümle aynı konuyu sürdürüyorsa ekle
    const ilk = secilen[0];
    const komsu = KARTLAR.find((k) => k.yer === ilk.yer && k.baslik === ilk.baslik && k.sira === ilk.sira + 1);
    if (komsu && secilen.length < 3 && !secilen.includes(komsu) && /^(bu|bunun|ancak|ama|oysa|ayrica|yani|bugun)/.test(hazirla(komsu.metin))) secilen.splice(1, 0, komsu);

    secilen.forEach((k) => {
      paragraflar.push({ yer: k.yer, metin: k.metin, baslik: k.baslik, tur: k.tur });
      kaynakEkle(k.yer, k.kaynak);
    });
    const not = secilen.some((k) => k.tur === "efsane") ? "Bu bir efsanedir; tarihsel belge değildir."
      : secilen.some((k) => k.tur === "belirsiz") ? "Kaynaklar bu konuda birbirini tutmuyor; ayrıntı Geçmişe Açılan Pencere'nin \"Belirsizlikler\" bölümünde." : "";
    return { paragraflar, kaynaklar, not, oneriler: ornekSorular(ilk.yer, soru) };
  }

  // İki kart neredeyse aynı şeyi mi söylüyor?
  function benzer(a, b) {
    const A = new Set(a.kelime), B = new Set(b.kelime);
    let ortak = 0; A.forEach((w) => { if (B.has(w)) ortak++; });
    return ortak / Math.min(A.size, B.size) > 0.45;
  }

  // ---------- Örnek sorular ----------
  const ORNEK = {
    Aspendos: ["Tiyatronun mimarı kim?", "Kaç kişilik?", "Kaynaklar kapasitede neden farklı sayılar veriyor?", "Sahne duvarında kaç sütun vardı?", "Selçuklular tiyatroyu ne yaptı?", "Su kemerleri nasıl çalışıyordu?", "Kral ve iki mimar efsanesi ne?", "Kaçta açılıyor?"],
    Perge: ["Perge tiyatrosu kaç kişilik?", "Perge stadyumu kaç kişilik?", "Roma Perge'yi ne zaman aldı?", "Stadyumda kaç dükkân vardı?", "Perge kaçta açılıyor?"],
    Karain: ["Karain'de insanlar ne zamandan beri yaşadı?", "Karain'de neler bulundu?", "Karain nerede?"],
    Yivli: ["Yivli Minare kaç metre?", "Yivli Minare'yi kim yaptırdı?", "Minarenin gövdesi neden yivli?"],
    Termessos: ["Termessos'u İskender neden alamadı?", "Termessos tiyatrosu kaç sıralı?", "Termessos'un efsanesi ne?"],
    Alanya: ["Kızıl Kule ne zaman yapıldı?", "Kızıl Kule'de kaç mazgal var?", "Tersane ne işe yarıyordu?"]
  };
  function yerAnahtari(yer) {
    if (!yer) return null;
    const h = hazirla(yer.ad);
    for (const [desen, ad] of YER_ADI) if (desen.test(h)) return ad;
    return null;
  }
  function ornekSorular(yer, haric) {
    const anahtar = yerAnahtari(yer);
    let liste = anahtar ? ORNEK[anahtar] : ["Aspendos Tiyatrosu'nun mimarı kim?", "Perge'deki kuleler ne zaman yapıldı?", "Yivli Minare kaç metre?", "Termessos'un efsanesi ne?", "Karain'de neler bulundu?", "Kızıl Kule ne zaman yapıldı?"];
    liste = liste.filter((s) => s !== haric);
    return liste.slice(0, 4);
  }

  // ---------- Kaynakların kısa adı ----------
  function kisaAd(kunye) {
    const k = String(kunye || "").replace(/^T\.C\.\s*/, "");
    const yil = k.match(/\((\d{4})[a-z]?\)/);
    let ad = k.split(/\s*\(\d{4}|\.\s/)[0];
    if (/^[^,]+,\s?[A-ZÇĞİÖŞÜ](\.|\s|$)/.test(ad)) ad = ad.split(",")[0]; // "Sear, F." → "Sear"
    if (/kultur portal/i.test(hazirla(k))) ad = "Kültür Portalı";
    else if (/unesco/i.test(k)) ad = "UNESCO";
    else if (/muze\.gov\.tr|turkishmuseums/i.test(hazirla(k))) ad = "Bakanlık müze sitesi";
    else if (/il kultur ve turizm/.test(hazirla(k))) ad = "Antalya İl Kültür ve Turizm Müd.";
    if (ad.length > 42) ad = ad.slice(0, 40).trim() + "…";
    return ad + (yil && !ad.includes(yil[1]) ? " (" + yil[1] + ")" : "");
  }
  function kaynakTuru(k) {
    const h = hazirla((k.kunye || "") + " " + (k.adres || ""));
    if (/unesco/.test(h)) return ["unesco", "UNESCO"];
    if (/gov\.tr|bakanlig|mudurlug|belediye|kultur portal/.test(h)) return ["resmi", "Resmî kurum"];
    if (k.tur === "kitap" || k.tur === "makale" || /\(\d{4}\)\.|journal|dergi|universit|press|yayin/.test(h)) return ["bilimsel", "Bilimsel yayın"];
    if (k.tur === "gorsel" || k.tur === "canlandirma" || /fotograf|commons/.test(h)) return ["gorsel", "Görsel"];
    return ["diger", "Diğer"];
  }

  // ---------- Asistan penceresi ----------
  const pencere = document.createElement("dialog");
  pencere.className = "asistan-penceresi";
  pencere.setAttribute("aria-labelledby", "asistan-baslik");
  pencere.innerHTML = `
    <div class="asistan-ust">
      <span class="asistan-logo" aria-hidden="true">${asistanSimgesi()}</span>
      <span class="asistan-ayrac" aria-hidden="true"></span>
      <div class="asistan-baslik-kutu">
        <h2 id="asistan-baslik">EŞİK Rehber</h2>
        <p class="asistan-alt">Tüm yerler</p>
      </div>
      <button type="button" class="asistan-kapat" aria-label="Kapat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    </div>
    <div class="asistan-hizli" role="group" aria-label="Hızlı sorular"></div>
    <div class="asistan-baglam" hidden><span></span><button type="button">Tüm yerler</button></div>
    <div class="asistan-akis" aria-live="polite"></div>
    <form class="asistan-form">
      <label class="gorunmez" for="asistan-soru">Sorunu yaz</label>
      <input id="asistan-soru" type="text" autocomplete="off" maxlength="200" placeholder="Bir soru sor...">
      <button type="submit"><span>Gönder</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5 21 3Z"/></svg></button>
    </form>`;
  document.body.append(pencere);

  const akis = pencere.querySelector(".asistan-akis");
  const form = pencere.querySelector(".asistan-form");
  const giris = pencere.querySelector("#asistan-soru");
  const baglamKutusu = pencere.querySelector(".asistan-baglam");
  let baglamYer = null;

  function asistanSimgesi() {
    return '<svg viewBox="0 0 24 24"><path d="M12 3.5c4.97 0 9 3.36 9 7.5s-4.03 7.5-9 7.5c-1.1 0-2.15-.16-3.12-.46L4 20l1.35-3.9C3.88 14.8 3 13 3 11c0-4.14 4.03-7.5 9-7.5Z"/><path class="yildiz" d="M12 6.8l1.05 2.95 2.95 1.05-2.95 1.05L12 14.8l-1.05-2.95L8 10.8l2.95-1.05Z"/></svg>';
  }

  const altBaslik = pencere.querySelector(".asistan-alt");
  const hizli = pencere.querySelector(".asistan-hizli");
  let sonCevap = null;
  function baglamiYaz() {
    baglamKutusu.hidden = true;
    altBaslik.textContent = baglamYer ? baglamYer.ad : "Tüm yerler";
    giris.placeholder = baglamYer ? "Bu yer hakkında bir soru sor..." : "Bir soru sor... (ör. Aspendos'u kim yaptı?)";
    hizli.replaceChildren();
    hizli.hidden = !baglamYer;
    if (!baglamYer) return;
    [
      ["Bu yeri anlat", () => sor("Bu yeri anlat", baglamYer.ad)],
      ["Kim yaptı?", () => kimYapti()],
      ["Bir efsanesini anlat", () => efsaneAnlat()],
      ["Daha basit anlat", () => basitAnlat()]
    ].forEach(([ad, is]) => {
      const d = document.createElement("button");
      d.type = "button"; d.textContent = ad; d.addEventListener("click", is);
      hizli.append(d);
    });
  }

  function kimYapti() {
    const yer = baglamYer;
    mesaj("kullanici", "Kim yaptı?");
    const paragraflar = [], kaynaklar = [];
    const mimar = KARTLAR.find((k) => k.yer === yer && /^Mimarı:/.test(k.metin));
    if (mimar) { paragraflar.push({ yer, metin: mimar.metin }); (mimar.kaynak || []).forEach((n) => kaynaklar.push({ yer, n })); }
    let ek = {};
    try { ek = cevapla("mimarı kim yaptırdı", yer); } catch (h) { console.error(h); }
    (ek.paragraflar || []).filter((p) => !/su yolu|kemer/i.test(p.metin) || !paragraflar.length).slice(0, mimar ? 1 : 2).forEach((p) => {
      if (!paragraflar.some((q) => q.metin === p.metin)) paragraflar.push(p);
    });
    (ek.kaynaklar || []).forEach((k) => { if (!kaynaklar.some((q) => q.yer === k.yer && q.n === k.n)) kaynaklar.push(k); });
    if (!paragraflar.length) {
      const tan = KARTLAR.find((k) => k.yer === yer && k.baslik === "Tanıtım");
      return cevapGoster(tan
        ? { yazi: "EŞİK'teki kaynaklarda " + yer.ad + "'ni yapan tek bir kişinin adı geçmiyor. Kaynakların söylediği:", paragraflar: [{ yer, metin: tan.metin }], kaynaklar: (tan.kaynak || []).map((n) => ({ yer, n })), oneriler: ornekSorular(yer) }
        : { yazi: "Bunu kaynaklarda bulamadım. Uydurmamak için cevap vermiyorum.", oneriler: ornekSorular(yer) });
    }
    cevapGoster({ paragraflar, kaynaklar, oneriler: ornekSorular(yer, "Kim yaptı?") });
  }

  function efsaneAnlat() {
    const yer = baglamYer;
    const efs = KARTLAR.filter((k) => k.yer === yer && k.tur === "efsane");
    mesaj("kullanici", "Bir efsanesini anlat");
    if (!efs.length) return cevapGoster({ yazi: yer.ad + " için kaynaklı bir efsane bulamadım. Uydurmamak için anlatmıyorum. Şunları sorabilirsin:", oneriler: ornekSorular(yer) });
    const k = efs[0], paragraflar = [{ yer, metin: k.metin, baslik: k.baslik, tur: "efsane" }];
    const devam = KARTLAR.filter((x) => x.yer === yer && x.baslik === k.baslik && x.sira > k.sira).slice(0, 2);
    devam.forEach((x) => paragraflar.push({ yer, metin: x.metin, tur: "efsane" }));
    const kaynaklar = [];
    [k, ...devam].forEach((x) => (x.kaynak || []).forEach((n) => { if (!kaynaklar.some((q) => q.n === n)) kaynaklar.push({ yer, n }); }));
    const zatenDiyor = paragraflar.some((p) => /efsanedir/.test(p.metin));
    cevapGoster({ paragraflar, kaynaklar, not: zatenDiyor ? "" : "Bu bir efsanedir; tarihsel belge değildir." });
  }

  // Son cevabı kısaltır: her paragrafın ilk cümlesi, en çok iki cümle
  function basitAnlat() {
    mesaj("kullanici", "Daha basit anlat");
    let temel = sonCevap && sonCevap.paragraflar && sonCevap.paragraflar.length ? sonCevap : cevapla(baglamYer.ad, baglamYer);
    const kisa = [];
    (temel.paragraflar || []).forEach((p) => {
      if (kisa.length >= 1) return;
      const ilk = (cumlelere(p.metin)[0] || p.metin).trim();
      if (ilk) kisa.push({ yer: p.yer, metin: ilk });
    });
    if (!kisa.length) return cevapGoster({ yazi: "Önce bir soru sor, sonra cevabı daha kısa anlatayım.", oneriler: ornekSorular(baglamYer) });
    cevapGoster({ yazi: "Kısaca:", paragraflar: kisa, kaynaklar: temel.kaynaklar, disKaynak: temel.disKaynak });
  }
  baglamKutusu.querySelector("button").addEventListener("click", () => {
    baglamYer = null; baglamiYaz();
    mesaj("asistan", { yazi: "Tamam, artık bütün yerlerde arıyorum. Sorunda yerin adını yazarsan daha iyi bulurum.", oneriler: ornekSorular(null) });
  });

  function oneriDugmeleri(liste) {
    const kutu = document.createElement("div");
    kutu.className = "asistan-oneriler";
    liste.forEach((s) => {
      const d = document.createElement("button");
      d.type = "button"; d.textContent = s;
      d.addEventListener("click", () => sor(s));
      kutu.append(d);
    });
    return kutu;
  }

  function mesaj(kim, icerik) {
    const balon = document.createElement("div");
    balon.className = "asistan-mesaj asistan-" + kim;
    if (kim === "kullanici") {
      balon.textContent = icerik;
    } else {
      if (icerik.yazi) { const p = document.createElement("p"); p.textContent = icerik.yazi; balon.append(p); }
      let oncekiYer = null;
      (icerik.paragraflar || []).forEach((par) => {
        if (par.baslik && par.baslik !== "Tanıtım" && par.baslik !== "Bilgi kutusu") {
          const b = document.createElement("span");
          b.className = "asistan-etiket" + (par.tur === "efsane" ? " efsane" : par.tur === "belirsiz" ? " belirsiz" : "");
          b.textContent = (par.yer !== oncekiYer && !baglamYer ? par.yer.ad + " · " : "") + par.baslik;
          balon.append(b);
        } else if (par.yer !== oncekiYer && !baglamYer && par.yer) {
          const b = document.createElement("span"); b.className = "asistan-etiket"; b.textContent = par.yer.ad; balon.append(b);
        }
        oncekiYer = par.yer;
        const p = document.createElement("p");
        p.append(typeof kaynakliMetin === "function" ? kaynakliMetin(par.metin, par.yer) : par.metin);
        balon.append(p);
      });
      if (icerik.not) { const n = document.createElement("p"); n.className = "asistan-not"; n.textContent = icerik.not; balon.append(n); }
      if (icerik.harita) {
        const a = document.createElement("a"); a.className = "asistan-dugme"; a.target = "_blank"; a.rel = "noopener noreferrer";
        a.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(icerik.harita.haritaAdi || icerik.harita.ad);
        a.textContent = "Haritada gör ↗"; balon.append(a);
      }
      // Bilgiler: … (fotoğraf künyesi gibi küçük satır; Kaynakça'ya gider)
      const kaynaklar = icerik.kaynaklar || [];
      const dis = icerik.disKaynak || [];
      if (kaynaklar.length || dis.length) {
        const satir = document.createElement("p");
        satir.className = "asistan-bilgiler";
        satir.append("Bilgiler: ");
        const gorulen = new Set();
        kaynaklar.forEach(({ yer, n }) => {
          const k = yerKaynaklari(yer)[n - 1];
          if (!k) return;
          const ad = kisaAd(k.kunye);
          if (gorulen.has(ad)) return;
          if (gorulen.size) satir.append(" · ");
          gorulen.add(ad);
          const a = document.createElement("a");
          a.href = kaynakcaAdresi(yer, n); a.target = "_blank"; a.rel = "noopener";
          a.textContent = ad; a.title = k.kunye;
          satir.append(a);
        });
        dis.forEach((k) => {
          if (satir.childNodes.length > 1) satir.append(" · ");
          const a = document.createElement("a"); a.href = k.adres; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = k.ad;
          satir.append(a);
        });
        balon.append(satir);
      }
      // Dinle | Kaynaklar
      const okunacak = [icerik.yazi, ...(icerik.paragraflar || []).map((p) => p.metin)].filter((x) => x && x !== "…").join(" ").replace(/\s*\[\d+(?:[,\s]*\d+)*\]/g, "");
      if ((icerik.paragraflar || []).length && okunacak) {
        const alt = document.createElement("div");
        alt.className = "asistan-eylem";
        if ("speechSynthesis" in window) {
          const d = document.createElement("button");
          d.type = "button";
          d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg><span>Dinle</span>';
          d.addEventListener("click", () => {
            if (d.classList.contains("caliyor")) { speechSynthesis.cancel(); return; }
            speechSynthesis.cancel();
            pencere.querySelectorAll(".asistan-eylem .caliyor").forEach((x) => { x.classList.remove("caliyor"); x.querySelector("span").textContent = "Dinle"; });
            const u = new SpeechSynthesisUtterance(okunacak);
            u.lang = "tr-TR";
            const ses = speechSynthesis.getVoices().find((v) => /^tr/i.test(v.lang || ""));
            if (ses) u.voice = ses;
            const bitti = () => { d.classList.remove("caliyor"); d.querySelector("span").textContent = "Dinle"; };
            u.onend = bitti; u.onerror = bitti;
            d.classList.add("caliyor"); d.querySelector("span").textContent = "Durdur";
            speechSynthesis.speak(u);
          });
          alt.append(d);
        }
        const ilkK = (icerik.kaynaklar || [])[0];
        if (ilkK || dis.length) {
          if (alt.childElementCount) { const ay = document.createElement("span"); ay.className = "asistan-eylem-ayrac"; ay.setAttribute("aria-hidden", "true"); alt.append(ay); }
          const a = document.createElement("a");
          a.href = ilkK ? kaynakcaAdresi(ilkK.yer, ilkK.n) : dis[0].adres;
          a.target = "_blank"; a.rel = "noopener";
          a.textContent = "Kaynaklar";
          alt.append(a);
        }
        balon.append(alt);
      }
      if (icerik.oneriler && icerik.oneriler.length) balon.append(oneriDugmeleri(icerik.oneriler.slice(0, 3)));
    }
    let eklenen = balon;
    if (kim !== "kullanici") {
      eklenen = document.createElement("div");
      eklenen.className = "asistan-satir";
      const av = document.createElement("span");
      av.className = "asistan-avatar"; av.setAttribute("aria-hidden", "true"); av.innerHTML = asistanSimgesi();
      eklenen.append(av, balon);
    }
    akis.append(eklenen);
    akis.scrollTop = akis.scrollHeight;
    if (kim !== "kullanici") eklenen.scrollIntoView({ block: "nearest" });
    return eklenen;
  }

  function cevapGoster(cevap) {
    const bekle = mesaj("asistan", { yazi: "…" });
    bekle.classList.add("asistan-yaziyor");
    setTimeout(() => { bekle.remove(); if (cevap.paragraflar && cevap.paragraflar.length) sonCevap = cevap; mesaj("asistan", cevap); }, 350);
  }

  // gosterilen: sohbette görünen soru; sorgu: aramada kullanılan metin (hızlı düğmeler için)
  function sor(gosterilen, sorgu) {
    gosterilen = String(gosterilen || "").trim();
    if (!gosterilen) return;
    mesaj("kullanici", gosterilen);
    let cevap;
    try { cevap = cevapla(sorgu || gosterilen, baglamYer); }
    catch (hata) { console.error(hata); cevap = { yazi: "Bir hata oldu, sorunu biraz farklı yazar mısın?", oneriler: ornekSorular(baglamYer) }; }
    cevapGoster(cevap);
  }

  form.addEventListener("submit", (olay) => {
    olay.preventDefault();
    const s = giris.value; giris.value = ""; sor(s);
  });
  pencere.querySelector(".asistan-kapat").addEventListener("click", () => pencere.close());
  pencere.addEventListener("close", () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); });
  pencere.addEventListener("click", (olay) => { if (olay.target === pencere) pencere.close(); });

  function asistaniAc(yer, ilkSoru) {
    const degisti = yer !== baglamYer || !akis.childElementCount;
    baglamYer = yer || null;
    baglamiYaz();
    if (degisti) {
      akis.replaceChildren(); sonCevap = null;
      mesaj("asistan", {
        yazi: (baglamYer ? baglamYer.ad + " hakkında ne merak ediyorsun?" : "Merhaba! EŞİK'teki tarihî yerler hakkında ne merak ediyorsun?") +
          " Cevaplarımı yalnız EŞİK'teki kaynaklı bilgilerden veririm.",
        oneriler: ornekSorular(baglamYer)
      });
    }
    if (!pencere.open) pencere.showModal();
    if (ilkSoru) sor(ilkSoru);
    else if (!matchMedia("(max-width: 760px)").matches) giris.focus();
  }
  window.asistaniAc = asistaniAc;

  // Ana sayfada yüzen düğme
  const yuzen = document.createElement("button");
  yuzen.type = "button";
  yuzen.className = "asistan-yuzen";
  yuzen.innerHTML = asistanSimgesi() + "<span>Asistana sor</span>";
  yuzen.setAttribute("aria-label", "EŞİK Asistanı'na soru sor");
  yuzen.addEventListener("click", () => asistaniAc(null));
  document.body.append(yuzen);
  // Telefonda yüzen düğme kartların üstüne biner; orada üst çubuktaki simge kullanılır
  const ustSimge = document.createElement("button");
  ustSimge.type = "button";
  ustSimge.className = "simge-dugmesi asistan-ust-simge";
  ustSimge.innerHTML = asistanSimgesi();
  ustSimge.setAttribute("aria-label", "EŞİK Rehber'e soru sor");
  ustSimge.title = "EŞİK Rehber";
  ustSimge.addEventListener("click", () => asistaniAc(null));
  const favDugme = document.getElementById("favoriler-ac");
  if (favDugme) favDugme.before(ustSimge);

  // ---------- Yer sayfası: Asistan kartı + yeni Kaynaklar bölümü ----------
  function yerSayfasiniZenginlestir(yer) {
    const detay = document.querySelector(".yer-detay-penceresi");
    if (!detay || !yer) return;
    const baglanti = detay.querySelector(".detay-kaynakca-baglantisi");
    if (!baglanti) return;
    detay.querySelectorAll(".detay-asistan, .detay-kaynaklar").forEach((e) => e.remove());

    // Fotoğrafın sağ alt köşesinde: o yere özel mini asistan düğmesi
    const galeri = detay.querySelector(".detay-galeri");
    if (galeri) {
      let kose = galeri.querySelector(".detay-asistan-kose");
      if (!kose) {
        kose = document.createElement("button");
        kose.type = "button";
        kose.className = "detay-asistan-kose";
        kose.innerHTML = asistanSimgesi();
        kose.title = "Bu yer hakkında soru sor";
        galeri.append(kose);
      }
      kose.setAttribute("aria-label", yer.ad + " hakkında EŞİK Asistanı'na soru sor");
      kose.onclick = (olay) => { olay.stopPropagation(); asistaniAc(yer); };
    }

    // Kaynaklar bölümü
    const liste = yerKaynaklari(yer);
    const bolum = document.createElement("section");
    bolum.className = "detay-bolum detay-kaynaklar";
    if (liste.length) {
      // Yalnız "Kaynaklar" yazan tek bir satır: üstüne gelince renk değiştirir, basınca Kaynakça açılır
      baglanti.hidden = true;
      bolum.className = "detay-kaynaklar";
      const a = document.createElement("a");
      a.className = "detay-kaynaklar-satir";
      a.href = kaynakcaAdresi(yer); a.target = "_blank"; a.rel = "noopener";
      a.innerHTML = '<span>Kaynaklar</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
      a.setAttribute("aria-label", "Kaynaklar: bu yerin kaynakçasını aç");
      bolum.append(a);
    } else {
      bolum.hidden = true;
    }
    const yorumlar = detay.querySelector(".detay-yorumlar");
    if (bolum.hidden) bolum.remove();
    else (yorumlar || detay.querySelector(".detay-ziyaret") || baglanti).after(bolum);
  }

  const oncekiDetayAc = window.detayAc;
  if (typeof oncekiDetayAc === "function") {
    window.detayAc = function (yer, acanDugme) {
      oncekiDetayAc(yer, acanDugme);
      try { yerSayfasiniZenginlestir(yer); } catch (hata) { console.error("Asistan/kaynaklar:", hata); }
    };
  }

  // Deneme ve geliştirme için
  window.esikAsistan = { cevapla, KARTLAR, kisaAd };
})();

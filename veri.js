// =====================================================================
// EŞİK — VERİLER
// Uygulamadaki bütün kategoriler ve tarihî yerler bu dosyada durur.
// Yeni bir yer eklemek için "yerler" listesine yeni bir kayıt eklemek yeterli.
// =====================================================================

// Menüdeki beş ana kategori ve alt başlıkları
// ---------------------------------------------------------------------
// FOTOĞRAF ADRESLERİ (Wikimedia Commons)
// Fotoğraflar doğrudan Wikimedia'nın görsel sunucusundan (upload.wikimedia.org)
// istenir: araya yönlendirme girmez, daha hızlı gelir.
// Wikimedia yalnızca standart genişlikleri hızlı verir:
//   250, 330, 500, 960, 1280, 1920 piksel. Başka genişlik istenmez.
// Klasör adı, dosya adının MD5 özetinin ilk harfleridir (önceden hesaplandı).
// Doğrudan adres açılmazsa (ör. fotoğraf istenen genişlikten küçükse)
// uygulama eski yola, Special:FilePath adresine kendiliğinden döner (script.js).
// ---------------------------------------------------------------------
const COMMONS_KLASOR = {
  "Perge_Hellenistic_Gate_in_2012_6966.jpg": "0/0e",
  "Perge_theatre_in_2022.jpg": "8/86",
  "Perge_Stadium_in_2012_7306.jpg": "0/09",
  "Perge_theatre_march_2018_6024.jpg": "4/4e",
  "Nympheaum_of_Hadrian_(Perge)_01.jpg": "c/cb",
  "Agora_(Perge)_01.jpg": "c/ca",
  "Southern_Baths,_Perge_02.jpg": "5/5c",
  "Colonnade,_Perge_01.jpg": "8/89",
  "20180111_Atatürk@Antalya_5219_(40110733391).jpg": "2/2f",
  "Amphitheatre_Termessos.jpg": "1/17",
  "Antalya_Museum_Diorama_of_Karain_cave_6463.jpg": "a/a7",
  "Museum_of_Anatolian_Civilizations_Upper_Paleolithic_period_from_Karain_Cave_in_2014_07.jpg": "3/3a",
  "Karain_cave_antalya_museum_turkey_paleolitik.JPG": "2/2e",
  "Karain_Mağarası_Grekçe_Kitabe.jpg": "5/5a",
  "Alanya_Befestigungsanlagen_39.jpg": "e/e8",
  "Antalya'daki_Aspendos_Antik_Tiyatrosu'nun_içten_fotoğrafı..jpg": "2/23",
  "Aqueduct_of_Aspendos_02.jpg": "3/3b",
  "Aspendos_08_02_2013_Theater_2.jpg": "7/7f",
  "Aspendos_Amphitheatre.jpg": "6/60",
  "Aspendos_Aqueduct_3263_panorama.jpg": "8/8a",
  "Aspendos_Basilica_Antalya_Turkey.jpg": "6/6d",
  "Aspendosgenis.jpg": "f/f5",
  "Aspendos_Theatre,_Turkey_(86552).jpg": "a/a4",
  "Aspendos_Theatre_Scaenae_frons_whole_breadth_4777.jpg": "7/7a",
  "Aspendos_Theatre_Scaenae_frons_whole_breadth_7341.jpg": "b/ba",
  "Cardo_(Perge).jpg": "9/90",
  "Eurymedon_Bridge_(Aspendos)_2018-09-20_12-45-42_ILCE-6500_DSC08766_DxO_(32183834808).jpg": "d/de",
  "Karain_-_Cave_Chamber.jpg": "0/00",
  "Karain_Mağarası_Dışardan_Görünüm.jpg": "f/fb",
  "Museum_of_Anatolian_Civilizations_Middle_Paleolithic_from_Karain_Cave_finds_in_2014_05.jpg": "6/61",
  "Perge_nymphaeum.jpg": "0/0d",
  "Red_Tower_(Foreground),_Alanya_Castle_(Background),_Alanya,_Türkiye.jpg": "5/5e",
  "Roman_Gate_(Perge)_02.jpg": "d/d7",
  "Termessos_-_Theater.jpg": "e/e9",
  "Termessos_Colonnaded_street_3364.jpg": "0/0e",
  "Termessos_Theatre_at_or_from_south_side_3668.jpg": "c/c8",
  "View_to_Alanya_from_Castle.jpg": "9/96",
  "Yivli_Minare_Mosque_01.jpg": "b/b0",
  "Yivli_Minare_Mosque_04.jpg": "e/eb",
  "Yivli_Minaret_Mosque_Antalya.jpg": "f/fa"
};

const STANDART_GENISLIKLER = [250, 330, 500, 960, 1280, 1920];

function commonsKodla(ad) {
  return encodeURIComponent(ad).replace(/\(/g, "%28").replace(/\)/g, "%29");
}

// Commons'taki bir fotoğrafın istenen genişlikteki hâli (varsayılan 1280)
function commonsFoto(dosyaAdi, genislik) {
  const ad = dosyaAdi.replace(/ /g, "_");
  const w = STANDART_GENISLIKLER.find((g) => g >= (genislik || 1280)) || 1920;
  const kodlu = commonsKodla(ad);
  const klasor = COMMONS_KLASOR[ad];
  if (!klasor) return "https://commons.wikimedia.org/wiki/Special:FilePath/" + kodlu + "?width=" + w;
  return "https://upload.wikimedia.org/wikipedia/commons/thumb/" + klasor + "/" + kodlu + "/" + w + "px-" + kodlu;
}

// Aynı Commons fotoğrafının başka genişlikteki hâli (başka adresleri olduğu gibi bırakır)
function fotoBoyu(adres, genislik) {
  const w = STANDART_GENISLIKLER.find((g) => g >= genislik) || 1920;
  return String(adres || "")
    .replace(/(upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/.+\/)\d+px-/, "$1" + w + "px-")
    .replace(/(Special:FilePath\/[^?]+\?width=)\d+/, "$1" + w);
}

// Doğrudan adres açılmazsa kullanılacak yedek adres (yoksa null)
function yedekFoto(adres) {
  const m = String(adres || "").match(/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/([^/]+)\/(\d+)px-/);
  return m ? "https://commons.wikimedia.org/wiki/Special:FilePath/" + m[1] + "?width=" + m[2] : null;
}

const kategoriler = [
  {
    ad: "Dinî ve inanç yapıları",
    simge: "♧",
    alt: [
      "Manastırlar",
      "Kiliseler ve şapeller",
      "Camiler ve mescitler",
      "Sinagoglar",
      "Tapınaklar",
      "Külliyeler",
      "Türbeler ve ziyaretgâhlar",
      "Medreseler"
    ]
  },
  {
    ad: "Tarihî ve arkeolojik alanlar",
    simge: "▥",
    alt: [
      "Antik kentler",
      "Höyükler",
      "Tümülüsler",
      "Nekropoller (antik mezarlık alanları)",
      "Kaya mezarları",
      "Antik tiyatrolar",
      "Tarihî yerleşim alanları",
      "Arkeolojik kazı alanları"
    ]
  },
  {
    ad: "Tarihî mimari yapılar",
    simge: "♜",
    alt: [
      "Kaleler ve hisarlar",
      "Surlar ve burçlar",
      "Saraylar ve köşkler",
      "Kervansaraylar",
      "Hanlar ve hamamlar",
      "Tarihî köprüler",
      "Su kemerleri",
      "Tarihî çeşmeler"
    ]
  },
  {
    ad: "Kültürel ve anıtsal alanlar",
    simge: "◇",
    alt: [
      "Anıtlar ve anıt mezarlar",
      "Tarihî meydanlar",
      "Tarihî mezarlıklar",
      "Şehitlikler",
      "Kültürel miras alanları",
      "Geleneksel tarihî yerleşimler"
    ]
  },
  {
    ad: "Diğer özel alanlar",
    simge: "⌘",
    alt: [
      "Tarihî mağaralar",
      "Kaya oyma yerleşimleri",
      "Yeraltı şehirleri",
      "Tarihî endüstriyel yapılar",
      "Geleneksel üretim ve zanaat alanları",
      "Tarihî bahçeler ve peyzaj alanları"
    ]
  }
];

// Ana sayfadaki kısa kategori düğmeleri hangi alt kategoriyi açar
const kisaYollar = {
  "Antik Kentler": "Antik kentler",
  "Tarihî Camiler": "Camiler ve mescitler",
  "Manastırlar": "Manastırlar",
  "Kaleler": "Kaleler ve hisarlar"
};

// ---------------------------------------------------------------------
// GEÇMİŞE AÇILAN PENCERE VERİLERİ
//
// Her yerin penceresi şu parçalardan oluşur:
//   bugun     : Güncel fotoğraf { gorsel, genislik, yukseklik, aciklama, kaynakYazisi, kaynak }
//               genislik/yukseklik fotoğrafın piksel boyutudur (hizalama ve işaretler için).
//   duraklar  : Geçmişteki zaman durakları (eskiden yeniye sıralı)
//       tur   : "canlandirma" (tahminî çizim) veya "belge" (dönemin çizimi/fotoğrafı)
//       donem : Alttaki "Dönem" kutusunda görünen kısa yazı
//       hiza  : Aynı kareden karşılaştırma. Yoksa (null) karşılaştırma yerine "görsel yok" yazar.
//               Ayrıntısı Aspendos verisinin içinde anlatılıyor.
//       belgeler   : Aynı açıdan olmayan ek görseller { adres, kisa, aciklama, kaynak }
//       belirsizlik: "Belirsizlikler" kutusunda görünen açıklama
//   noktalar  : İşaretler. foto: [x, y] güncel fotoğraftaki piksel konumudur; işaret her
//               durağın çerçevesine kendiliğinden taşınır. foto yoksa işaret resmin altında
//               liste olarak görünür. durak: "id" verilirse işaret yalnızca o durakta görünür.
//   Kural: görsel kaynağı olmayan dönem durak olarak eklenmez; bilgisi işaretlerde yer alır.
//       guven : "kesin"    → bugün görülebiliyor veya yazıtla/kazıyla belgelenmiş
//               "muhtemel" → kaynaklar destekliyor ama görüşler ayrışıyor
//               "tahmin"   → canlandırmada boşluğu doldurmak için yapılan seçim
//       kaynak: aşağıdaki kaynaklar listesindeki numaralar
//   kaynaklar : Numaralı kaynak listesi. "eksik: true" künyenin tamamlanması gerektiğini gösterir.
// ---------------------------------------------------------------------

const GECMIS_ASPENDOS = {
  // Güncel fotoğraf: sahne binası karşıdan. Hizalama bu fotoğrafın piksellerine göre yapıldı.
  bugun: {
    gorsel: commonsFoto("Aspendos Theatre Scaenae frons whole breadth 4777.jpg"),
    genislik: 1280,
    yukseklik: 852,
    aciklama: "Sahne binasının cephesi, oturma basamaklarından karşıdan bakış (2011).",
    kaynakYazisi: "Dick Osseman, 2011 (Wikimedia Commons, CC BY-SA 4.0)",
    kaynak: [10]
  },

  // hiza: aynı kareden kaydırmalı karşılaştırma
  //   gorsel, genislik, yukseklik : eski görsel ve piksel boyutu
  //   cerceve  : eski görselde gösterilecek bölge [x, y, genişlik, yükseklik]
  //   donusum  : güncel fotoğrafın pikselini eski görselin pikseline taşıyan 3×3 matris
  //              (iki görselde aynı noktalar eşleştirilerek hesaplandı: kapılar, saçaklar, alınlık)
  // belgeler: aynı açıdan olmayan, karşılaştırma için ek görseller
  duraklar: [
    {
      id: "antik",
      etiket: "MS 2. yüzyıl",
      altBaslik: "Roma dönemi",
      tur: "canlandirma",
      donem: "Roma dönemi · Niemann'ın canlandırması",
      hiza: {
        gorsel: "https://iiif.archive.org/iiif/stdtepamphylie01lancuoft$248/pct:0,0,50,100/!2400,2400/90/default.jpg",
        genislik: 2400,
        yukseklik: 822,
        cerceve: [270, 60, 1250, 620],
        donusum: [
          [1.0111434146, -0.037679545677, 202.91051961],
          [0.0036370077029, 0.99617046591, -34.779642931],
          [-0.000016972046109, -0.000052398499767, 1]
        ],
        aciklama: "Mimar George Niemann'ın sahne duvarı canlandırması. Lanckoroński (1890), Levha XXIV.",
        kaynak: [5]
      },
      belgeler: [
        {
          adres: "https://iiif.archive.org/iiif/stdtepamphylie01lancuoft$251/pct:6.5,13.5,82,75.5/!1400,1400/90/default.jpg",
          kisa: "Niemann'ın iç görünüş canlandırması",
          aciklama: "Aynı çizerin tiyatroyu içeriden gösteren canlandırması: sahne duvarı sütunları, heykelleri ve sahnenin üstündeki ahşap çatıyla. Lanckoroński (1890), Levha XXVII.",
          kaynak: [5]
        },
        {
          adres: "https://www.livius.org/storage/8690/conversions/aspendus_theater_model_mncr-default.jpg",
          kisa: "Roma'daki maket",
          aciklama: "Roma'daki Museo della Civiltà Romana'da sergilenen 1:100 ölçekli tiyatro maketi (A. Berretti, 20. yüzyılın ilk yarısı). Yapıyı dışarıdan gösteriyor; sahnenin üstü açık. Fotoğraf: Tineke Meinema (CC0).",
          kaynak: [6, 7]
        }
      ],
      aciklama:
        "Tiyatro, İmparator Marcus Aurelius döneminde (MS 161–180) Curtius ailesinden iki " +
        "kardeşin bağışıyla yapıldı; mimarı Zenon'du. Karşılaştırmadaki " +
        "çizim, mimar George Niemann'ın 1890'da yayımlanan canlandırması: sahne duvarını " +
        "sütunları ve alınlıklarıyla birlikte çizmiş. Aşağıda iki canlandırma daha var; " +
        "hangi ayrıntılarda birbirlerinden ayrılıyorlar?",
      belirsizlik:
        "Bu bir canlandırmadır. Bugün kayıp olan sütunlar, heykeller ve süslemeler çizerin " +
        "yorumudur. Turuncu ve mor işaretler, kaynakların kesin bilgi vermediği bölümleri gösterir.",
      kaynak: [1, 2, 3, 5]
    },
    {
      id: "1890",
      etiket: "1890",
      altBaslik: "Lanckoroński heyeti",
      tur: "belge",
      donem: "1890 · Ölçekli çizim (belge)",
      hiza: {
        gorsel: "https://iiif.archive.org/iiif/stdtepamphylie01lancuoft$249/full/!2000,2000/90/default.jpg",
        genislik: 2000,
        yukseklik: 1370,
        cerceve: [195, 115, 1390, 975],
        donusum: [
          [1.978085904, -0.1043866467, 55.01059402],
          [0.04515606027, 1.888740565, -197.7672625],
          [0.00005334496988, -0.00007510702871, 1]
        ],
        aciklama: "Sahne duvarının sol yarısı ve ortası, heyetin gördüğü hâliyle. George Niemann'ın ölçekli çizimi. Lanckoroński (1890), Levha XXV.",
        kaynak: [5]
      },
      belgeler: [
        {
          adres: "https://iiif.archive.org/iiif/stdtepamphylie01lancuoft$244/pct:3.5,15,75.5,71/!1400,1400/90/default.jpg",
          kisa: "Akropolden görünüş",
          aciklama: "Tiyatronun akropolden görünüşü. Lanckoroński (1890), Levha XX.",
          kaynak: [5]
        }
      ],
      aciklama:
        "Avusturyalı Karl Lanckoroński'nin heyeti Pamfilya kentlerini inceledi; mimar George " +
        "Niemann'ın çizimleri 1890'da Viyana'da yayımlandı. Karşılaştırmadaki çizim, sahne " +
        "duvarının o günkü hâlidir: sütunlar o zaman da yoktu. Çizgiyi kaydırıp 130 yılda " +
        "neyin değiştiğine bak.",
      belirsizlik:
        "Bu çizim bir belgedir: heyet duvarı ölçerek çizdi. Yine de elle yapılmış bir çizim " +
        "olduğu için küçük ayrıntılar fotoğraftakiyle birebir aynı olmayabilir.",
      kaynak: [5]
    }
  ],

  noktalar: [
    {
      foto: [648, 500], guven: "kesin",
      baslik: "Sahne binası",
      metin:
        "Tiyatronun en gösterişli bölümü, sahnenin arkasında yükselen iki katlı cephedir. " +
        "Bu duvar bugün de ayakta.",
      kaynak: [1, 2]
    },
    {
      foto: [462, 444], guven: "muhtemel",
      baslik: "Kayıp sütunlar",
      metin:
        "Cephe bir zamanlar mermerle kaplıydı ve 40 sütunla süslüydü. Sütunların neredeyse hepsi " +
        "bugün yok. Duvardaki çıkıntılı taşların bu sütun düzenini taşıdığı düşünülüyor.",
      kaynak: [1, 2]
    },
    {
      foto: [288, 340], guven: "tahmin",
      baslik: "Nişlerdeki heykeller",
      metin:
        "Cephedeki nişlerde heykeller vardı. Kullandığımız kaynaklar hangi heykellerin durduğunu " +
        "söylemiyor; bu yüzden canlandırmalardaki heykeller çizerin yorumudur.",
      kaynak: [2]
    },
    {
      guven: "kesin",
      baslik: "Kemerli galeri",
      metin:
        "Oturma basamaklarının en üstünü kemerli bir galeri çevreler. Roma dönemine ait ve " +
        "büyük ölçüde korunmuş durumda.",
      kaynak: [1]
    },
    {
      guven: "muhtemel",
      baslik: "Kaç kişi sığardı?",
      metin:
        "Kapasite tahminleri kaynağa göre değişiyor. Ören yerindeki tabelada 15.000 yazıyor. " +
        "Oturma yerini ölçen hesaplar çok daha küçük: UNESCO dosyası kişi başına 45 cm sayarak " +
        "7.300–7.600 kişi buluyor, mimarlık tarihçisi Frank Sear ise 6.100–7.650 kişi. " +
        "Kaynakları karşılaştırmak bu yüzden önemli.",
      kaynak: [2, 3, 1]
    },
    {
      guven: "kesin",
      baslik: "Orkestra",
      metin:
        "Sahnenin önündeki yarım daire biçimli alan. Genişliği yaklaşık 24 metre.",
      kaynak: [1]
    },
    {
      foto: [930, 205], guven: "muhtemel",
      baslik: "Kayıp ahşap çatı",
      metin:
        "UNESCO kaydına göre sahne binası büyük olasılıkla ahşap bir çatıyla örtülüydü; bu çatı " +
        "günümüze ulaşmadı. George Niemann'ın 1890 canlandırmasında bu çatı çizilmiş; Roma'daki " +
        "makette ise sahnenin üstü açık bırakılmış. Çatının nasıl göründüğünü kesin olarak bilmiyoruz.",
      kaynak: [3, 5, 6]
    },
    {
      guven: "kesin",
      baslik: "Selçuklu sarayı",
      metin:
        "13. yüzyılda Anadolu Selçukluları sahne binasını onarıp saraya dönüştürdü. Binanın " +
        "içine ahşap katlar ve çinilerle süslü bir saray mescidi yapıldı; bunların çoğu " +
        "1930'lardaki onarımda yok oldu. Tiyatronun bu kadar iyi korunmasında bu kullanımın " +
        "payı var. Kaynaklar dönüşümün hangi sultan döneminde yapıldığında ayrışıyor: ören " +
        "yerindeki tabela I. Alaeddin Keykubad'ı, Antalya Müzesi'ndeki etiket ve bir akademik " +
        "makale yüzyılın ortasını, II. Gıyaseddin Keyhüsrev dönemini işaret ediyor.",
      kaynak: [3, 9, 8, 4]
    },
    {
      foto: [651, 263],
      guven: "muhtemel",
      baslik: "Selçuklu alçı kabartması",
      metin:
        "Roma döneminde alınlıkta Dionysos kabartması vardı. 13. yüzyılda bunun üstü boyalı " +
        "alçıdan bir kabartmayla örtüldü. 19. yüzyılda buraya gelen gezgin Charles Texier, " +
        "alınlıkta çıplak bir kadın figürü gördüğünü yazdı. Alçı bugün yok; izleri kornişin " +
        "altında seçilebiliyor. Figürün Şirin olduğu, makalenin yazarının yorumudur.",
      kaynak: [4]
    },
    {
      foto: [606, 251],
      guven: "muhtemel",
      baslik: "Kornişteki taş büstler (Selçuklu)",
      metin:
        "Alınlığın iki yanındaki kornişte taş büstler bugün de yerinde: solda üç, sağda iki ve " +
        "bir parça. 1890'daki heyetin çiziminde de kabaca görülüyorlar. Duggan bunları Selçuklu " +
        "işi sayıyor ve alçı kabartmayla birlikte bir sahne oluşturduklarını düşünüyor.",
      kaynak: [4, 5]
    },
    {
      foto: [770, 287],
      guven: "muhtemel",
      baslik: "Selçuklu ahşap döşemesi",
      metin:
        "Saraya dönüşünce sahne binasının içine ahşap katlar yapıldı. Alınlıktaki kabartmaya, " +
        "alınlığın hemen altına kurulmuş bir ahşap döşemeden bakılıyordu. İşaret bu " +
        "döşemenin yaklaşık yerini gösterir; tam yüksekliği bilinmiyor.",
      kaynak: [4]
    }
  ],

  kaynaklar: [
    {
      tur: "kitap",
      kunye: "Sear, F. (2006). Roman Theatres: An Architectural Study. Oxford University Press. Aktaran: The Ancient Theatre Archive, \"Aspendus Theatre\".",
      adres: "https://ancienttheatrearchive.com/theatre/aspendus-theatremodern-belkiz-turkey"
    },
    {
      tur: "bilgi",
      kunye: "Aspendos Tiyatrosu, ören yerindeki bilgi tabelası (Türkçe, Almanca, İngilizce). Metin: The Historical Marker Database.",
      adres: "https://www.hmdb.org/m.asp?m=84194"
    },
    {
      tur: "bilgi",
      kunye: "UNESCO Dünya Mirası Merkezi (2015). Geçici Liste: The Theatre and Aqueducts of the Ancient City of Aspendos.",
      adres: "https://whc.unesco.org/en/tentativelists/6036/"
    },
    {
      tur: "makale",
      kunye: "Duggan, T. M. P. (2011). An interpretation of some unpublished in situ and recorded Rum Seljuk 13th c. external and internal figural relief work on the Belkıs (Aspendos) Palace, Antalya. Gephyra, 8, 143–184.",
      adres: "https://dergipark.org.tr/en/download/article-file/172200"
    },
    {
      tur: "kitap",
      kunye: "Lanckoroński, K. (Ed.) (1890). Städte Pamphyliens und Pisidiens. Cilt 1: Pamphylien. Viyana: F. Tempsky. (Telif süresi dolmuş; Internet Archive dijital kopyası.)",
      adres: "https://archive.org/details/stdtepamphylie01lancuoft"
    },
    {
      tur: "gorsel",
      kunye: "Meinema, T. Aspendus, Theater, Model [Fotoğraf]. Livius.org. Lisans: CC0 1.0 Universal.",
      adres: "https://www.livius.org/pictures/turkey/serik-aspendus/aspendus-theater/aspendus-theater-model/"
    },
    {
      tur: "gorsel",
      kunye: "Berretti, A. Model of the Theatre of Aspendos, on a scale of 1:100. Museo della Civiltà Romana, Roma. Google Arts & Culture kaydı.",
      adres: "https://artsandculture.google.com/asset/model-of-the-theatre-of-aspendos-on-a-scale-of-1-100/TgE0e1oNhLQfwA"
    },
    {
      tur: "bilgi",
      kunye: "Osseman, D. (2015). Antalya Museum, Tile panel (Aspendos Selçuklu sarayı çinileri) [Müze etiketi metni]. pbase.com.",
      adres: "https://pbase.com/dosseman/image/159297105"
    },
    {
      tur: "bilgi",
      kunye: "Aspendos ören yeri genel bilgi tabelası (Türkçe, Almanca, İngilizce). Metin: The Historical Marker Database.",
      adres: "https://www.hmdb.org/m.asp?m=84193"
    },
    {
      tur: "gorsel",
      kunye: "Osseman, D. (2011). Aspendos Theatre Scaenae frons whole breadth 4777 [Fotoğraf]. Wikimedia Commons. Lisans: CC BY-SA 4.0.",
      adres: "https://commons.wikimedia.org/wiki/File:Aspendos_Theatre_Scaenae_frons_whole_breadth_4777.jpg"
    },
    // 11-17: Tarihsel Geçmiş ve efsaneler için eklenen resmî kaynaklar (29 Kasım 2026'da bakıldı)
    {
      tur: "bilgi",
      kunye: "Antalya İl Kültür ve Turizm Müdürlüğü. Aspendos. T.C. Kültür ve Turizm Bakanlığı (antalya.ktb.gov.tr), 29 Kasım 2026'da bakıldı.",
      adres: "https://antalya.ktb.gov.tr/TR-67535/aspendos.html"
    },
    {
      tur: "bilgi",
      kunye: "T.C. Kültür ve Turizm Bakanlığı. Aspendos – Antalya. Türkiye Kültür Portalı (sayfanın kaynağı: \"Aspendos\", Dünden Bugüne Antalya, II. Cilt, Antalya İl Kültür ve Turizm Müdürlüğü, 2012), 29 Kasım 2026'da bakıldı.",
      adres: "https://www.kulturportali.gov.tr/turkiye/antalya/gezilecekyer/aspendos"
    },
    {
      tur: "bilgi",
      kunye: "T.C. Kültür ve Turizm Bakanlığı. Aspendos Su Kemerleri – Antalya. Türkiye Kültür Portalı, 29 Kasım 2026'da bakıldı.",
      adres: "https://www.kulturportali.gov.tr/turkiye/antalya/gezilecekyer/aspendos-su-kemerleri-"
    },
    {
      tur: "bilgi",
      kunye: "T.C. Kültür ve Turizm Bakanlığı. Aspendos Örenyeri (muze.gov.tr, Türkçe sayfa), 29 Kasım 2026'da bakıldı.",
      adres: "https://muze.gov.tr/muze-detay?SectionId=ASP01&DistId=ASP"
    },
    {
      tur: "bilgi",
      kunye: "T.C. Kültür ve Turizm Bakanlığı. Antalya Aspendos Archaeological Site. Turkish Museums (turkishmuseums.com, İngilizce sayfa), 29 Kasım 2026'da bakıldı.",
      adres: "https://turkishmuseums.com/museum/detail/1963-antalya-aspendos-archaeological-site/1963/4"
    },
    {
      tur: "bilgi",
      kunye: "Turkish Museums, T.C. Kültür ve Turizm Bakanlığı (2021, 5 Kasım). The Duel of Two Architects: A Legend of Aspendos [Blog yazısı].",
      adres: "https://www.turkishmuseums.com/blog/detail/the-duel-of-two-architects-a-legend-of-aspendos/10043/4"
    },
    {
      tur: "bilgi",
      kunye: "T.C. Kültür ve Turizm Bakanlığı. Kültür Turizmi – Antalya. Türkiye Kültür Portalı, 29 Kasım 2026'da bakıldı.",
      adres: "https://www.kulturportali.gov.tr/turkiye/antalya/turizmaktiviteleri/kultur"
    }
  ]
};

// ---------------------------------------------------------------------
// Geçmişe Açılan Pencere: öteki yerler (v28)
// Biçim GECMIS_ASPENDOS ile aynıdır. Tek fark: kaynak listesi yerin kendi
// kaynak listesinin devamıdır (ekKaynaklar). Böylece Tarihsel Geçmiş'teki
// [1]–[4] gibi numaralar ile buradaki numaralar aynı listeyi gösterir.
// Kural: görsel kaynağı olmayan dönem durak olarak eklenmez.
// ---------------------------------------------------------------------

// Lanckoroński'nin kitabı (1890–1892), Internet Archive dijital kopyası
const LANCKORONSKI_1 = "https://iiif.archive.org/iiif/stdtepamphylie01lancuoft$";
const LANCKORONSKI_2 = "https://iiif.archive.org/iiif/stdtepamphylie02lancuoft$";

const GECMIS_PERGE = {
  // Kaynak numaraları: 1–4 Perge'nin kendi kaynakları, 5 Lanckoroński, 6 güncel fotoğraf
  bugun: {
    // Fotoğraf 960 piksel genişliğinde; daha büyük boyu olmadığı için özgün dosya kullanılıyor
    gorsel: "https://upload.wikimedia.org/wikipedia/commons/5/56/Turkey-2372_%282216260475%29.jpg",
    genislik: 960,
    yukseklik: 1280,
    aciklama: "Hellenistik kapının iki yuvarlak kulesi, güneybatıdan (2005).",
    kaynakYazisi: "Dennis G. Jarvis, 2005 (Wikimedia Commons, CC BY-SA 2.0)",
    kaynak: [6]
  },
  duraklar: [
    {
      id: "antik",
      etiket: "MÖ 3. yüzyıl",
      altBaslik: "Hellenistik dönem",
      tur: "canlandirma",
      donem: "Hellenistik dönem · Niemann'ın tamamlama çizimi",
      hiza: null,
      belgeler: [
        {
          adres: LANCKORONSKI_1 + "89/pct:20,25,60,47/!1400,1400/0/default.jpg",
          kisa: "Kulenin tamamlanmış hâli",
          aciklama: "Heyetin mimarı George Niemann'ın tamamlama çizimi: öndeki kule, bugün yıkık olan üst bölümüyle birlikte eksiksiz çizilmiş. Lanckoroński (1890), Şekil 48.",
          kaynak: [5]
        }
      ],
      aciklama:
        "Kentin ana kapısı, MÖ 3. yüzyılda yapılan iki yuvarlak kulenin arasındaydı. " +
        "1890'daki heyet, doğudaki kulenin iyi korunmuş bölümlerine bakarak kulelerin " +
        "eksiksiz hâlini çizdi. Bu çizim aynı açıdan olmadığı için kaydırarak " +
        "karşılaştırılamıyor; aşağıda açıp bakabilirsin.",
      belirsizlik:
        "Bu bir canlandırmadır. Kulelerin bugün yıkık olan üst katları, pencereleri ve " +
        "çatısı çizerin yorumudur.",
      kaynak: [1, 2, 5]
    },
    {
      id: "1890",
      etiket: "1890",
      altBaslik: "Lanckoroński heyeti",
      tur: "belge",
      donem: "1890 · Heyetin çizimi (belge)",
      hiza: {
        gorsel: LANCKORONSKI_1 + "88/261,1039,1826,1178/full/0/default.jpg",
        genislik: 1826,
        yukseklik: 1178,
        cerceve: [20, 20, 1786, 1138],
        donusum: [
          [2.0484, 0, -111.8],
          [0, 2.33, -211.6],
          [0, 0, 1]
        ],
        aciklama: "Ana kapının yuvarlak kuleleri, güneybatıdan. Lanckoroński (1890), Şekil 47.",
        kaynak: [5]
      },
      belgeler: [],
      aciklama:
        "Avusturyalı Karl Lanckoroński'nin heyeti 1880'lerde Perge'yi inceledi; çizimler " +
        "1890'da Viyana'da yayımlandı. Karşılaştırmadaki çizim, kulelerin o günkü hâlidir. " +
        "Çizgiyi kaydırıp kulelerde neyin değiştiğine bak.",
      belirsizlik:
        "Bu çizim bir belgedir, ama elle yapılmıştır. Fotoğraf ile çizim aynı noktalardan " +
        "eşleştirildi; ağaçlar, toprak ve dağınık taşlar birebir örtüşmeyebilir.",
      kaynak: [5]
    }
  ],
  noktalar: [
    {
      foto: [446, 380], guven: "kesin",
      baslik: "Hellenistik kuleler",
      metin:
        "İki yuvarlak kule MÖ 3. yüzyıldan kalır ve Perge'nin simgesidir. Hellenistik " +
        "dönemde kent güneye doğru büyümüş ve surlarla çevrilmişti.",
      kaynak: [1, 2]
    },
    {
      foto: [560, 510], guven: "kesin",
      baslik: "Ana kapı",
      metin: "Kentin ana kapısı bu iki kulenin arasındaydı.",
      kaynak: [1]
    },
    {
      foto: [700, 400], guven: "kesin",
      baslik: "Kulelerin ölçüsü",
      metin:
        "1890'daki heyet kuleleri ölçtü: her birinin çapı 11,70 metre, duvar kalınlığı " +
        "2,20 metredir.",
      kaynak: [5]
    },
    {
      foto: [700, 215], guven: "tahmin",
      baslik: "Kayıp üst katlar",
      metin:
        "Kulelerin tepesi bugün yıkık. Niemann'ın tamamlama çiziminde kuleler daha yüksek " +
        "ve üstleri örtülü. Bu bölüm çizerin yorumudur; kesin biçimini bilmiyoruz.",
      kaynak: [5]
    },
    {
      guven: "kesin",
      baslik: "Kapıdan çeşmeye cadde",
      metin:
        "Kapıdan anıtsal çeşmeye kadar yaklaşık 500 metre süren caddenin iki yanında " +
        "dükkânlar vardı. Caddenin ortasından bir su kanalı akıyordu.",
      kaynak: [1]
    },
    {
      guven: "kesin",
      baslik: "Heykeller nerede?",
      metin:
        "Perge kendi heykel atölyeleriyle tanınırdı ve kadınların heykelleri de kentte önemli " +
        "bir yer tutuyordu (örneğin Plancia Magna). Kazılarda çıkan heykeller bugün Antalya " +
        "Müzesi'nde. Kulelerin ve caddenin eski hâlini düşünürken heykelleri de hatırla: " +
        "1890 çiziminde görünmüyorlar; Perge'de düzenli kazılar ancak 1946'da başladı.",
      kaynak: [1, 2, 3]
    },
    {
      guven: "muhtemel",
      baslik: "Stadyum ne zaman yapıldı?",
      metin:
        "Kaynaklar ayrışıyor: Kültür Portalı stadyumun MÖ 2. yüzyılda yapıldığını yazar, " +
        "stadyumları inceleyen bir makale ise büyük olasılıkla MS 2. yüzyıl der. Aradaki fark " +
        "yaklaşık 300 yıl.",
      kaynak: [3, 4]
    },
    {
      guven: "kesin",
      baslik: "Roma'nın parlak çağı",
      metin:
        "Bugün ayakta duran yapıların çoğu, kentin en parlak çağı olan MS 2. ve 3. " +
        "yüzyıllardan kalır.",
      kaynak: [1]
    }
  ],
  ekKaynaklar: [
    {
      tur: "kitap",
      kunye: "Lanckoroński, K. (Ed.) (1890). Städte Pamphyliens und Pisidiens. Cilt 1: Pamphylien. Viyana: F. Tempsky. (Telif süresi dolmuş; Internet Archive dijital kopyası.)",
      adres: "https://archive.org/details/stdtepamphylie01lancuoft"
    },
    {
      tur: "gorsel",
      kunye: "Jarvis, D. G. (2005). Turkey-2372 [Fotoğraf]. Wikimedia Commons. Lisans: CC BY-SA 2.0.",
      adres: "https://commons.wikimedia.org/wiki/File:Turkey-2372_(2216260475).jpg"
    }
  ]
};

const GECMIS_YIVLI = {
  // Kaynak numaraları: 1–4 Yivli Minare'nin kendi kaynakları, 5 Lanckoroński, 6 güncel fotoğraf
  bugun: {
    gorsel: commonsFoto("20180111 Atatürk@Antalya 5219 (40110733391).jpg"),
    genislik: 1280,
    yukseklik: 1919,
    aciklama: "Yivli Minare, Kaleiçi'nden (2018).",
    kaynakYazisi: "Ray Swi-hymn, 2018 (Wikimedia Commons, CC BY-SA 2.0)",
    kaynak: [6]
  },
  duraklar: [
    {
      id: "1890",
      etiket: "1890",
      altBaslik: "Lanckoroński heyeti",
      tur: "belge",
      donem: "1890 · Heyetin çizimi (belge)",
      hiza: {
        gorsel: LANCKORONSKI_1 + "55/1233,693,854,1490/full/0/default.jpg",
        genislik: 854,
        yukseklik: 1490,
        cerceve: [60, 60, 580, 1360],
        donusum: [
          [0.7233051029154999, -0.002333137208782899, -272.93713252979853],
          [0.003898878011179441, 0.7256177970265736, 37.532468727642375],
          [4.925187567142401e-06, -9.365716677128141e-06, 1]
        ],
        aciklama: "Minare, heyetin gördüğü hâliyle. Lanckoroński (1890), Şekil 19.",
        kaynak: [5]
      },
      belgeler: [
        {
          adres: LANCKORONSKI_1 + "225/pct:14,7,64,91/!1400,1400/90/default.jpg",
          kisa: "Antalya'nın görünüşü",
          aciklama: "1880'lerde Antalya. Kentin siluetinde minareler seçiliyor. Lanckoroński (1890), Levha I.",
          kaynak: [5]
        }
      ],
      aciklama:
        "Avusturyalı Karl Lanckoroński'nin heyeti Antalya'dan geçerken minareyi de çizdi; " +
        "çizim 1890'da Viyana'da yayımlandı. Çizgiyi kaydırıp minarenin tepesine bak: " +
        "külah o gün başka biçimdeydi.",
      belirsizlik:
        "Bu çizim bir belgedir, ama elle yapılmıştır. Fotoğraf ile çizim minarenin " +
        "köşelerinden eşleştirildi; çevredeki evler ve ağaçlar aynı değildir.",
      kaynak: [5]
    }
  ],
  noktalar: [
    {
      foto: [826, 230], guven: "kesin",
      baslik: "Külah",
      metin:
        "Minarenin sivri külahı 1973'te Vakıflar Genel Müdürlüğü tarafından yenilendi. " +
        "1890 çiziminde külahın biçimi bugünkünden farklı görünüyor.",
      kaynak: [1, 5]
    },
    {
      foto: [826, 1060], guven: "kesin",
      baslik: "Sekiz yiv",
      metin:
        "Tuğla gövde sekiz yarım silindir dilimden oluşur; minare adını bu yivlerden alır. " +
        "Yivler kalın gövdeye zarif bir görünüm verir.",
      kaynak: [2]
    },
    {
      foto: [900, 760], guven: "muhtemel",
      baslik: "Kayıp çiniler",
      metin:
        "Kırmızı tuğla gövde bir zamanlar lacivert ve turkuaz çinilerle süslüydü. " +
        "Çinilerin gövdede tam olarak nerelerde olduğunu kaynaklarımız söylemiyor.",
      kaynak: [1]
    },
    {
      foto: [826, 1790], guven: "kesin",
      baslik: "Taş kaide",
      metin: "Minare 6,5 m yüksekliğinde ve 5,5 m genişliğinde kare bir taş kaide üzerinde durur.",
      kaynak: [1]
    },
    {
      guven: "kesin",
      baslik: "Kiliseden camiye",
      metin:
        "Anadolu Selçukluları Antalya'yı 1226'da aldı. 1230'da aynı yerdeki yıkık bir " +
        "kilisenin duvarlarından yararlanılarak bir cami yapıldı.",
      kaynak: [1, 2]
    },
    {
      guven: "kesin",
      baslik: "Altı kubbeli cami (1373)",
      metin:
        "Kapıdaki yazıta göre bugünkü cami 1373'te Hamitoğullarından Mehmet Bey'in " +
        "yaptırdığı yapıdır. İbadet alanı altı kubbeyle örtülüdür; çatıyı antik sütun " +
        "başlıkları taşıyan 12 sütun tutar.",
      kaynak: [1]
    },
    {
      guven: "kesin",
      baslik: "Onarımlar",
      metin:
        "Minare 1953'te ve 1961'de onarıldı. İbadet alanı 2007–2010 arasında onarılırken " +
        "caminin altında antik su kanalları bulundu.",
      kaynak: [1]
    }
  ],
  ekKaynaklar: [
    {
      tur: "kitap",
      kunye: "Lanckoroński, K. (Ed.) (1890). Städte Pamphyliens und Pisidiens. Cilt 1: Pamphylien. Viyana: F. Tempsky. (Telif süresi dolmuş; Internet Archive dijital kopyası.)",
      adres: "https://archive.org/details/stdtepamphylie01lancuoft"
    },
    {
      tur: "gorsel",
      kunye: "Ray Swi-hymn (2018). 20180111 Atatürk@Antalya 5219 [Fotoğraf]. Wikimedia Commons. Lisans: CC BY-SA 2.0.",
      adres: "https://commons.wikimedia.org/wiki/File:20180111_Atat%C3%BCrk@Antalya_5219_(40110733391).jpg"
    }
  ]
};

const GECMIS_TERMESSOS = {
  // Kaynak numaraları: 1–6 Termessos'un kendi kaynakları, 7 Lanckoroński (2. cilt), 8 güncel fotoğraf
  bugun: {
    gorsel: commonsFoto("Amphitheatre Termessos.jpg"),
    genislik: 1280,
    yukseklik: 852,
    aciklama: "Tiyatronun oturma yerleri ve sahne binası.",
    kaynakYazisi: "Saffron Blaze (Wikimedia Commons, CC BY-SA 3.0)",
    kaynak: [8]
  },
  duraklar: [
    {
      id: "1892",
      etiket: "1892",
      altBaslik: "Lanckoroński heyeti",
      tur: "belge",
      donem: "1892 · Heyetin çizimleri (belge)",
      hiza: null,
      belgeler: [
        {
          adres: LANCKORONSKI_2 + "268/pct:8,7.5,72,90/!1400,1400/90/default.jpg",
          kisa: "Tiyatronun kalıntısı",
          aciklama: "Sahne binası arkadan, solda Güllük Dağı'nın doruğu. Lanckoroński (1892), Levha XII.",
          kaynak: [7]
        },
        {
          adres: LANCKORONSKI_2 + "269/pct:5,15,88,68/!1400,1400/0/default.jpg",
          kisa: "Tiyatro",
          aciklama: "Sahne binası ve oturma yerleri. Lanckoroński (1892), Levha XIII.",
          kaynak: [7]
        }
      ],
      aciklama:
        "Lanckoroński'nin heyeti Pamfilya'dan sonra Pisidya kentlerini de inceledi; " +
        "Termessos çizimleri 1892'de kitabın ikinci cildinde yayımlandı. Bugünkü fotoğrafla " +
        "aynı açıdan bir çizim bulamadık; bu yüzden kaydırarak karşılaştırma yok. " +
        "Çizimleri aşağıda açıp fotoğrafla kendin karşılaştırabilirsin.",
      belirsizlik:
        "Levha XIII'te sahnenin önünde sütunlar çizilmiş; bugün bu sütunlar ayakta değil. " +
        "Levhanın başlığı yalnızca \"Tiyatro\" diyor; çizimin o günkü hâli mi yoksa bir " +
        "tamamlama mı olduğunu kaynakta doğrulayamadık.",
      kaynak: [7]
    }
  ],
  noktalar: [
    {
      foto: [867, 175], guven: "kesin",
      baslik: "Sahne binası",
      metin: "Sahne binası iki katlı ve beş kapılıdır. Sahne 29 m uzunluğunda, 5,4 m genişliğindedir.",
      kaynak: [5]
    },
    {
      foto: [1100, 470], guven: "kesin",
      baslik: "Oturma yerleri",
      metin:
        "Oturma yeri yaklaşık 66 m genişliğinde ve yarım daireden büyüktür: altta 19, " +
        "üstte 8 sıra vardır.",
      kaynak: [5]
    },
    {
      guven: "kesin",
      baslik: "Körfeze bakan tiyatro",
      metin: "Yamaca oturan tiyatro Antalya Körfezi'ne bakar.",
      kaynak: [1]
    },
    {
      guven: "kesin",
      baslik: "Dağdaki kent",
      metin:
        "Surlarla çevrili kent deniz seviyesinden yaklaşık 1.050 metre yüksektedir; bugün " +
        "Güllük Dağı-Termessos Milli Parkı'nın içindedir.",
      kaynak: [2, 1]
    }
  ],
  ekKaynaklar: [
    {
      tur: "kitap",
      kunye: "Lanckoroński, K. (Ed.) (1892). Städte Pamphyliens und Pisidiens. Cilt 2: Pisidien. Viyana: F. Tempsky. (Telif süresi dolmuş; Internet Archive dijital kopyası.)",
      adres: "https://archive.org/details/stdtepamphylie02lancuoft"
    },
    {
      tur: "gorsel",
      kunye: "Saffron Blaze. Amphitheatre Termessos [Fotoğraf]. Wikimedia Commons. Lisans: CC BY-SA 3.0.",
      adres: "https://commons.wikimedia.org/wiki/File:Amphitheatre_Termessos.jpg"
    }
  ]
};

const GECMIS_ALANYA = {
  // Kaynak numaraları: 1–4 Alanya Kalesi'nin kendi kaynakları, 5 Beaufort, 6 güncel fotoğraf
  bugun: {
    gorsel: commonsFoto("Red Tower (Foreground), Alanya Castle (Background), Alanya, Türkiye.jpg"),
    genislik: 1280,
    yukseklik: 946,
    aciklama: "Önde Kızıl Kule, arkada kalenin surları ve İçkale (2024).",
    kaynakYazisi: "Julian Lupyan, 2024 (Wikimedia Commons, CC0)",
    kaynak: [6]
  },
  duraklar: [
    {
      id: "1817",
      etiket: "1817",
      altBaslik: "Beaufort'un gravürü",
      tur: "belge",
      donem: "1817 · Denizden çizim (belge)",
      hiza: null,
      belgeler: [
        {
          adres: "https://upload.wikimedia.org/wikipedia/commons/2/2a/Alaya%2C_the_antient_Coracesium_-_Beaufort_Francis_F_-_1817.jpg",
          kisa: "Alaya, denizden",
          aciklama: "İngiliz denizci Francis Beaufort'un kitabındaki gravür: yarımada denizden. Üstündeki küçük yazılar kalenin bölümlerini adlandırıyor.",
          kaynak: [5]
        }
      ],
      aciklama:
        "İngiliz denizci Francis Beaufort, Anadolu'nun güney kıyısının haritasını " +
        "çıkarırken Alanya'yı denizden çizdi; gravür 1817'de Londra'da yayımlandı. " +
        "Bugünkü fotoğrafla aynı açıdan olmadığı için kaydırarak " +
        "karşılaştırma yok. Gravürü aşağıda açıp yazılarını oku.",
      belirsizlik:
        "Gravür denizden uzak bir noktadan çizilmiş. Üstündeki ölçüler (\"120 feet\" gibi) " +
        "Beaufort'un tahminidir, ölçüm değildir.",
      kaynak: [5]
    }
  ],
  noktalar: [
    {
      foto: [983, 700], guven: "kesin",
      baslik: "Kızıl Kule",
      metin:
        "I. Alaeddin Keykubad yaptırdı; yazıtına göre yapımına Nisan 1226'da başlandı. " +
        "Sekizgen kule doğu yüzünde 33 m yüksekliğindedir. Beaufort gravüründe " +
        "\"120 feet\" (yaklaşık 37 m) diye yazmış: gözle yapılmış bir tahmin.",
      kaynak: [3, 5]
    },
    {
      foto: [818, 110], guven: "kesin",
      baslik: "İçkale",
      metin:
        "Yarımadanın en yüksek yerindeki İçkale, yönetimin ve ordunun merkeziydi; " +
        "denizden yüksekliği 250 metreyi bulur.",
      kaynak: [2]
    },
    {
      foto: [286, 370], guven: "kesin",
      baslik: "Surlar",
      metin:
        "Surların uzunluğu 6,5 km'yi, burçların sayısı 140'ı bulur. Surlar Kızıl Kule'den " +
        "başlar ve yarımadayı dolanıp yine Kızıl Kule'de biter.",
      kaynak: [2]
    },
    {
      guven: "kesin",
      baslik: "Tersane",
      metin:
        "Selçuklu tersanesi 1227'de yapıldı. Beaufort gravürde kıyıdaki kemerleri " +
        "\"Galley arches\" (kadırga kemerleri) diye adlandırmış.",
      kaynak: [2, 5]
    }
  ],
  ekKaynaklar: [
    {
      tur: "gorsel",
      kunye: "Beaufort, F. (1817). Alaya, the antient Coracesium [Gravür]. Karamania, or a Brief Description of the South Coast of Asia-Minor kitabından, Londra. Wikimedia Commons, kamu malı.",
      adres: "https://commons.wikimedia.org/wiki/File:Alaya,_the_antient_Coracesium_-_Beaufort_Francis_F_-_1817.jpg"
    },
    {
      tur: "gorsel",
      kunye: "Lupyan, J. (2024). Red Tower (Foreground), Alanya Castle (Background), Alanya, Türkiye [Fotoğraf]. Wikimedia Commons. Lisans: CC0.",
      adres: "https://commons.wikimedia.org/wiki/File:Red_Tower_(Foreground),_Alanya_Castle_(Background),_Alanya,_T%C3%BCrkiye.jpg"
    }
  ]
};

const GECMIS_KARAIN = {
  // Kaynak numaraları: 1–7 Karain'in kendi kaynakları, 8–13 görseller
  bugun: {
    gorsel: commonsFoto("Karain Mağarası Dışardan Görünüm.jpg"),
    genislik: 1280,
    yukseklik: 1707,
    aciklama: "Mağaranın ağzı, dışarıdan (2023).",
    kaynakYazisi: "Qozden, 2023 (Wikimedia Commons, CC BY-SA 4.0)",
    kaynak: [8]
  },
  duraklar: [
    {
      id: "paleolitik",
      etiket: "Paleolitik",
      altBaslik: "Yontma Taş Çağı",
      tur: "canlandirma",
      donem: "Yontma Taş Çağı · Müze dioraması ve buluntular",
      hiza: null,
      belgeler: [
        {
          adres: commonsFoto("Antalya Museum Diorama of Karain cave 6463.jpg", 960),
          kisa: "Antalya Müzesi dioraması",
          aciklama: "Antalya Müzesi'nde mağaranın insanlar yaşarken nasıl görünmüş olabileceğini gösteren küçük bir maket (diorama). Fotoğraf: Dick Osseman, 2015.",
          kaynak: [9]
        },
        {
          adres: commonsFoto("Museum of Anatolian Civilizations Middle Paleolithic from Karain Cave finds in 2014 05.jpg", 960),
          kisa: "Orta Paleolitik taş aletler",
          aciklama: "Karain'de bulunan Orta Paleolitik taş aletler, Anadolu Medeniyetleri Müzesi (Ankara). Fotoğraf: Dick Osseman, 2014.",
          kaynak: [10]
        },
        {
          adres: commonsFoto("Museum of Anatolian Civilizations Upper Paleolithic period from Karain Cave in 2014 07.jpg", 960),
          kisa: "Üst Paleolitik buluntular",
          aciklama: "Karain'in Üst Paleolitik katmanlarından buluntular, Anadolu Medeniyetleri Müzesi (Ankara). Fotoğraf: Dick Osseman, 2014.",
          kaynak: [11]
        },
        {
          adres: commonsFoto("Karain cave antalya museum turkey paleolitik.JPG", 960),
          kisa: "Antalya Müzesi'ndeki buluntular",
          aciklama: "Antalya Müzesi'nde sergilenen Karain buluntuları. Fotoğraf: Bruno Giordano, 2007.",
          kaynak: [12]
        }
      ],
      aciklama:
        "Karain'de yaklaşık 500.000 yıl önce avcı-toplayıcılar yaşadı. O çağdan elbette " +
        "fotoğraf ya da çizim yok; elimizdeki görsel kaynaklar kazılarda bulunan aletler " +
        "ve müzedeki bir canlandırma. Bu yüzden kaydırarak karşılaştırma yok.",
      belirsizlik:
        "Diorama bir canlandırmadır: insanların giysileri, ateşin yeri ve mağaranın içi " +
        "müzenin yorumudur. Taş ve kemik aletler ise gerçek buluntulardır.",
      kaynak: [1]
    },
    {
      id: "roma",
      etiket: "Roma dönemi",
      altBaslik: "Grekçe yazıt",
      tur: "belge",
      donem: "Roma dönemi · Mağaradaki yazıt (belge)",
      hiza: null,
      belgeler: [
        {
          adres: commonsFoto("Karain Mağarası Grekçe Kitabe.jpg", 960),
          kisa: "Kayadaki Grekçe yazıt",
          aciklama: "Mağara ağzının çevresindeki kayaya oyulmuş Grekçe yazıt. Fotoğraf: Qozden, 2023.",
          kaynak: [13]
        }
      ],
      aciklama:
        "Mağara Roma dönemine kadar kullanıldı. Dış duvarlardaki adak yazıtları, burada " +
        "bir dağ tanrıçasına tapınıldığını düşündürüyor.",
      belirsizlik:
        "Yazıtların Türkçe çevirisini kaynaklarımızda bulamadık; bu yüzden ne yazdığını " +
        "burada vermiyoruz.",
      kaynak: [1, 2]
    }
  ],
  noktalar: [
    {
      foto: [546, 1100], guven: "kesin",
      baslik: "Mağaranın ağzı",
      metin:
        "Ağız güney-güneydoğuya bakar. Mağara önündeki ovadan 150 metre, denizden " +
        "430–450 metre yüksektedir.",
      kaynak: [4, 2]
    },
    {
      guven: "kesin",
      baslik: "11 metrelik dolgu",
      metin:
        "Mağara Alt Paleolitik'ten Roma dönemine kadar kullanıldı; bu yüzden yaklaşık " +
        "11 metre kalınlığında bir kültür dolgusu oluştu.",
      kaynak: [1, 2]
    },
    {
      guven: "kesin",
      baslik: "Buzul Çağı'nın hayvanları",
      metin:
        "Kazılarda bugün Anadolu'da yaşamayan gergedan, fil ve su aygırının kalıntıları " +
        "bulundu.",
      kaynak: [1]
    },
    {
      guven: "muhtemel",
      baslik: "Mağaranın önündeki göl",
      metin:
        "Araştırmalara göre mağaranın önündeki ovanın ortasında Buzul Çağı'nda bir göl " +
        "vardı.",
      kaynak: [3]
    },
    {
      guven: "kesin",
      baslik: "Kutsal mağara",
      metin: "Mağara ağzının çevresinde nişler ve Grekçe yazıtlar vardır.",
      kaynak: [2, 3]
    }
  ],
  ekKaynaklar: [
    {
      tur: "gorsel",
      kunye: "Qozden (2023). Karain Mağarası Dışardan Görünüm [Fotoğraf]. Wikimedia Commons. Lisans: CC BY-SA 4.0.",
      adres: "https://commons.wikimedia.org/wiki/File:Karain_Ma%C4%9Faras%C4%B1_D%C4%B1%C5%9Fardan_G%C3%B6r%C3%BCn%C3%BCm.jpg"
    },
    {
      tur: "gorsel",
      kunye: "Osseman, D. (2015). Antalya Museum Diorama of Karain cave 6463 [Fotoğraf]. Wikimedia Commons. Lisans: CC BY-SA 4.0.",
      adres: "https://commons.wikimedia.org/wiki/File:Antalya_Museum_Diorama_of_Karain_cave_6463.jpg"
    },
    {
      tur: "gorsel",
      kunye: "Osseman, D. (2014). Museum of Anatolian Civilizations Middle Paleolithic from Karain Cave finds in 2014 05 [Fotoğraf]. Wikimedia Commons. Lisans: CC BY-SA 4.0.",
      adres: "https://commons.wikimedia.org/wiki/File:Museum_of_Anatolian_Civilizations_Middle_Paleolithic_from_Karain_Cave_finds_in_2014_05.jpg"
    },
    {
      tur: "gorsel",
      kunye: "Osseman, D. (2014). Museum of Anatolian Civilizations Upper Paleolithic period from Karain Cave in 2014 07 [Fotoğraf]. Wikimedia Commons. Lisans: CC BY-SA 4.0.",
      adres: "https://commons.wikimedia.org/wiki/File:Museum_of_Anatolian_Civilizations_Upper_Paleolithic_period_from_Karain_Cave_in_2014_07.jpg"
    },
    {
      tur: "gorsel",
      kunye: "Giordano, B. (2007). Karain cave antalya museum turkey paleolitik [Fotoğraf]. Wikimedia Commons. Lisans: CC BY-SA 3.0.",
      adres: "https://commons.wikimedia.org/wiki/File:Karain_cave_antalya_museum_turkey_paleolitik.JPG"
    },
    {
      tur: "gorsel",
      kunye: "Qozden (2023). Karain Mağarası Grekçe Kitabe [Fotoğraf]. Wikimedia Commons. Lisans: CC BY-SA 4.0.",
      adres: "https://commons.wikimedia.org/wiki/File:Karain_Ma%C4%9Faras%C4%B1_Grek%C3%A7e_Kitabe.jpg"
    }
  ]
};

// Bir yerin adından kaynakça sayfası için kimlik üretir: "Yivli Minare" → "yivli-minare"
function yerKimligi(ad) {
  return ad
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}


// Tarihî yerler
//   ad          : Yerin adı (her yerde bu adla tanınır, benzersiz olmalı)
//   konum       : İlçe, il
//   kategori    : Kartta görünen kısa tür
//   altKategori : Menüdeki alt kategorilerden biri (filtreleme için)
//   oneCikan    : true ise ana sayfadaki "Öne çıkan yerler"de görünür
//   fotograflar : İlki kapak fotoğrafıdır. Hepsi Wikimedia Commons'tan, özgür lisanslı;
//                 künyeleri SITE_KAYNAKLARI "Fotoğraflar" bölümünde.
//   harita    : Haritadaki yeri (enlem, boylam). Kaynak: SITE_KAYNAKLARI "Konum bilgileri"
//   haritaAdi   : (isteğe bağlı) "Haritada gör"de Google'da aranacak ad; yoksa yerin adı aranır
//   geziSuresi  : Rota için tahmini gezi süresi (dakika). Bu sayılar tahmindir, istersen değiştir.
//   bilgi       : (isteğe bağlı) ayrıntı sayfasındaki mimar, tarih, UNESCO satırları
//   yayinlar    : (isteğe bağlı) İlgili Yayınlar: kitaplar, makaleler, dergiler { ad, adres }.
//                 Kaynağı olmayan bölüm sayfada hiç görünmez.
//   modeller    : (isteğe bağlı) 3B modeller (Sketchfab, CC BY lisanslı) { uid, ad, yazar, lisans, sayfa }
//                 ya da EŞİK'in kendi modeli { kendi:true, tur:"olcu"|"foto", kimlik, dosya, ad, kisaAd, yazar, lisans, yontem[] }
//   tarihce     : (isteğe bağlı) { metin, kaynak: { ad, adres } } resmî kaynaktan özet (kendi cümlelerimizle)
//   kaynaklar   : (isteğe bağlı) [{ kunye, adres }] numaralı kaynaklar; Pencere'si olmayan yerlerde
//                 tarihce/efsaneler metnindeki [n] bu listeye bağlanır
//   efsaneler   : (isteğe bağlı) aynı biçimde; efsane olduğu açıkça yazılır
//   tarihce/efsaneler içinde (isteğe bağlı):
//                 devami : [{ baslik, metin }] "Devamını oku" ile açılan paragraflar
//                 [n]    : metinde Geçmişe Açılan Pencere kaynak listesindeki n. kaynağa bağlantı
//                 kaynak yoksa altta "numaralara dokun" notu ve kaynakça bağlantısı çıkar
//   yayinlar    : kitaplar, makaleler, dergiler; her kartın listesi kendi içinde aşağı kayar
//   tarihce/efsaneler.sesDosyasi : (isteğe bağlı) kaydedilmiş anlatım, ör. "sesler/aspendos-tarihce.mp3";
//                 varsa "dinle" düğmesi bunu çalar, yoksa tarayıcının Türkçe sesi okur
//   ziyaret     : (isteğe bağlı) açılış-kapanış saatleri. Kaynak: Kültür ve Turizm Bakanlığı
//                 (muze.gov.tr / turkishmuseums.com). Saatler mevsime göre değişir;
//                 "kontrol" tarihinde bakıldı, ara ara yeniden kontrol edilmeli.
//   gecmis      : (isteğe bağlı) Geçmişe Açılan Pencere verisi (yukarıya bakın)
// Bir yerin numaralı kaynakları: Geçmişe Açılan Pencere'si olan yerde onun listesi,
// öteki yerlerde yerin kendi "kaynaklar" listesi. Metindeki [n] bu listedeki n. kaynaktır.
function yerKaynaklari(yer) {
  return (yer && ((yer.gecmis && yer.gecmis.kaynaklar) || yer.kaynaklar)) || [];
}

const yerler = [
  {
    ad: "Aspendos Antik Tiyatrosu",
    // Kaynak numaraları [n] → GECMIS_ASPENDOS.kaynaklar (1 Sear, 2 tiyatro tabelası, 3 UNESCO,
    // 11 İl Kültür ve Turizm Müd., 12 Kültür Portalı, 13 Kültür Portalı su kemerleri,
    // 14 muze.gov.tr, 15 turkishmuseums.com, 16 Bakanlık efsane yazısı, 17 Kültür Portalı kültür turizmi)
    // Kaynaklar 29 Kasım 2026'da karşılaştırıldı (proje notu: aspendos-kaynak-dogrulama).
    tarihce: {
      metin: "Aspendos, Serik'in yaklaşık 8 km doğusunda, Köprüçay'ın (antik adıyla Eurymedon) yakınındaki bir tepenin düzlüğünde kurulmuş bir Pamfilya kentidir [11]. Kent, yalnız Anadolu'nun değil bütün Akdeniz dünyasının en iyi korunmuş Roma dönemi tiyatrosuyla ünlüdür [11]. Bugün en çok tiyatrosu ve su kemerleri gezilir [11].",
      devami: [
        {
          baslik: "Adı ve ilk dönemleri",
          metin: "MÖ 5. yüzyılda basılan sikkelerde kentin adı “Estvediys” olarak geçer. Anadolu kökenli bu ad, burada çok eski zamanlardan beri insanların yaşadığını gösterir [11]. Aspendos, Pamfilya'da kendi adına sikke basan ilk kentlerden biriydi [14]. MÖ 6. yüzyılda kent Perslerin egemenliğindeydi [11]."
        },
        {
          baslik: "Ticaret ve zenginlik",
          metin: "Kent, gelişmesini yanındaki nehre ve çevresindeki verimli topraklara borçludur; nehir onu Akdeniz'e bağlıyordu [11]. En önemli ihraç ürünü Kapria Gölü'nden çıkarılan tuzdu; şarap, zeytinyağı, tahıl ve yaş meyve de satılırdı. Aspendos atları Akdeniz'in en çok aranan atlarındandı; kentin sikkeleri de Akdeniz'in en geçerli paraları arasındaydı [12]."
        },
        {
          baslik: "Savaşlar ve Büyük İskender",
          metin: "MÖ 468'de Köprüçay'ın ağzındaki Pers donanması, Atinalı komutan Kimon'a yenildi [11]; Kültür Portalı bu tarihi MÖ 467 olarak verir [12]. MÖ 333'te Büyük İskender geldiğinde Aspendoslular hileyle direnmeye çalıştı ama sonunda teslim oldu [11]. İskender kente her yıl 100 talent altın ve 4.000 at vergisi koydu, bir de Makedon askerî birliği yerleştirdi [15]. İskender'in ölümünden sonra kent Helenistik krallıkların eline geçti, MÖ 133'te de Roma'ya bağlandı [11]."
        },
        {
          baslik: "Roma döneminde en parlak çağ",
          metin: "Aspendos en parlak dönemini Roma yönetiminde, MS 2. ve 3. yüzyıllarda yaşadı; bugün görülen yapıların çoğu bu döneme aittir [11]. Tiyatronun yaslandığı, bir kısmı surla çevrili tepede kent merkezi vardı: agora, bazilika, anıtsal çeşme, meclis binası, anıtsal tak, cadde ve Helenistik dönemden bir tapınak [11]."
        },
        {
          baslik: "Tiyatro",
          metin: "Tiyatro, İmparator Marcus Aurelius döneminde (MS 161–180) yapıldı; mimarı Theodoros oğlu Zenon'dur [11]. Girişin iki yanındaki Grekçe ve Latince yazıtlar, yapıyı Curtius ailesinden iki zengin kardeşin yaptırdığını gösterir [12] [3]. Tiyatro tanrılara ve dönemin imparatorlarına adanmıştı [11]. Sahne binasının cephesi yaklaşık 100 metre genişliğinde ve 22 metre yüksekliğindedir. Oturma yeri, ortadaki bir geçitle (diazoma) altta 20, üstte 21 sıraya ayrılır; sahne binasında beş kapı vardır [3]."
        },
        {
          baslik: "Kaç kişi sığar?",
          metin: "Kaynaklar farklı sayılar veriyor. İl Kültür ve Turizm Müdürlüğü 15.000–20.000 [11], Bakanlığın müze sitesi yaklaşık 12.000 [14], ören yerindeki tabela 15.000 kişi diyor [2]. UNESCO dosyasındaki hesap, kişi başına 45 cm oturma yeri sayarak 7.300–7.600 kişi buluyor; merdivenlere de oturulursa 8.500 [3]. Mimarlık tarihçisi Frank Sear'ın hesabı da 6.100–7.650 kişidir [1]. Yani oturma yerini ölçerek yapılan hesaplar, yaygın sayılardan çok daha küçük çıkıyor."
        },
        {
          baslik: "Selçuklu sarayı",
          metin: "Selçuklular bölgeyi 12. yüzyılda aldı [11]. 13. yüzyılda tiyatro onarıldı ve bir süre saray olarak kullanıldı [3]. Cephedeki kırmızı zikzak boyalar ve mavi çiniler bu döneme aittir; çinilerin bir kısmı Antalya Müzesi'nde [3]. Hangi sultanın döneminde yapıldığı konusunda kaynaklar ayrışıyor; Geçmişe Açılan Pencere'deki “Selçuklu sarayı” işaretinde bu tartışma anlatılıyor."
        },
        {
          baslik: "Su kemerleri",
          metin: "Kentin suyu, kuş uçumu yaklaşık 15 km uzaklıktaki Pınarbaşı kaynaklarından kanal, köprü ve tünellerle getirildi [13]. Kuzey–güney yönünde uzanan yaklaşık 1 km'lik kemerli köprünün iki ucunda su basınç kuleleri vardır [11]. UNESCO dosyasına göre bu yaklaşık 30 metrelik kuleler birer “ters sifon”dur; aralarında 924 metre vardır ve 1,7 km genişliğindeki vadiyi aşarlar. Bir yazıta dayanan çalışmaya göre su yolunu MS 2. yüzyılda Tiberius Claudius Italicus 2 milyon denarius harcayarak yaptırdı [3]."
        },
        {
          baslik: "Cumhuriyet dönemi ve bugün",
          metin: "Atatürk 1930'da Aspendos'u ziyaret etti ve tiyatronun onarılıp yeniden kullanılması talimatını verdi [12]. Tiyatro bugün de sahne olarak kullanılıyor: her yaz Uluslararası Aspendos Opera ve Bale Festivali burada yapılıyor [17]. Tiyatro ve su kemerleri 13 Nisan 2015'ten beri UNESCO Dünya Mirası Geçici Listesi'nde; alan 1994'ten beri 1. derece arkeolojik sit ve 3. derece doğal sittir [3]."
        }
      ]
    },
    efsaneler: {
      metin: "Bir Yunan efsanesine göre Aspendos'u, Truva Savaşı'ndan sonra Pamfilya'ya gelen kahraman Mopsos ve onunla gelen Argoslu göçmenler kurdu [14]. Bu, tarihsel bir belge değil, bir efsanedir.",
      devami: [
        {
          baslik: "Kral, kızı ve iki mimar",
          metin: "Bakanlığın anlattığı bir efsaneye göre Aspendos kralı, kızını kent halkı için en yararlı eseri yapan kişiyle evlendireceğini duyurur. Mimar iki kardeşten biri su kemerlerini, öteki tiyatroyu yapar. Kral önce suyu uzaklardan getiren su kemerlerini beğenir, ama adil olmak için tiyatroyu da görmeye gider. Arka sıralarda dolaşırken sahneden gelen bir fısıltı duyar: “Kızını benimle evlendirmelisin.” Sesin sahnedeki mimardan geldiğini görünce tiyatronun akustiğine hayran kalır ve kızını tiyatronun mimarı Zenon'a verir [16]."
        },
        {
          baslik: "Efsane ve belge",
          metin: "Tiyatroyu Zenon'un yaptığını yazıtlardan biliyoruz [3]. Efsanede su kemerlerini Zenon'un kardeşi yapar; UNESCO dosyası ise yazıta dayanarak su yolunu yaptıran kişi olarak Tiberius Claudius Italicus'u anar [3]. Bu yüzden efsaneyi bir belge gibi değil, bir hikâye olarak okumak gerekir."
        }
      ]
    },
    modeller: [
      {
        kendi: true, tur: "olcu", kimlik: "aspendos-bugun", dosya: "modeller/aspendos-bugun.js",
        ad: "Aspendos Tiyatrosu — bugün (ölçü modeli)", kisaAd: "★ EŞİK modeli · Bugün",
        yazar: "EŞİK projesi", olcuKaynak: { ad: "UNESCO (2015) ve Sear (2006)", adres: "https://whc.unesco.org/en/tentativelists/6036/" },
        lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/",
        kamera: "0deg 62deg 150m", hedef: "0m 6m 12m",
        yontem: [
          "Ölçüleri kaynaklardan aldık: sahne binasının cephesi yaklaşık 100 m genişliğinde ve 22 m yüksekliğinde; oturma yeri ortadaki geçitle altta 20, üstte 21 sıraya ayrılıyor; sahneye 5 kapı açılıyor; en üstte kemerli bir galeri var (UNESCO dosyası). Orkestranın genişliği yaklaşık 24 m (Sear, 2006).",
          "Bu ölçüleri bir bilgisayar programına yazdık; program basamakları, sahne binasını ve galeriyi tek tek hesaplayıp 3B modeli kurdu (3B-calisma/aspendos_olcu_modeli.py).",
          "Yüzeylerdeki tuğla, taş, kurşun ve toprak desenleri de programla çizildi (3B-calisma/doku.py). Bunlar fotoğraf değildir; malzemeyi tanıtmak için temsilîdir.",
          "Kaynakta ölçüsü bulunmayan ayrıntılar temsilîdir, yani yaklaşık seçtik: basamak yüksekliği ve derinliği, merdiven sayısı, kapı ve pencere ölçüleri, galerideki kemer sayısı.",
          "Model basitleştirilmiştir: süslemeler, yıkık bölümler ve taşların dokusu gösterilmez. Amaç, yapının bütününü ve oranlarını göstermektir."
        ]
      },
      {
        kendi: true, tur: "olcu", kimlik: "aspendos-roma", dosya: "modeller/aspendos-roma.js",
        ad: "Aspendos Tiyatrosu — Roma dönemi (canlandırma)", kisaAd: "★ EŞİK modeli · Roma dönemi",
        yazar: "EŞİK projesi", olcuKaynak: { ad: "UNESCO (2015) ve Sear (2006)", adres: "https://whc.unesco.org/en/tentativelists/6036/" },
        lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/",
        kamera: "0deg 62deg 150m", hedef: "0m 6m 12m",
        yontem: [
          "Ölçüleri kaynaklardan aldık: sahne binasının cephesi yaklaşık 100 m genişliğinde ve 22 m yüksekliğinde; oturma yeri ortadaki geçitle altta 20, üstte 21 sıraya ayrılıyor; sahneye 5 kapı açılıyor; en üstte kemerli bir galeri var (UNESCO dosyası). Orkestranın genişliği yaklaşık 24 m (Sear, 2006).",
          "Bu ölçüleri bir bilgisayar programına yazdık; program basamakları, sahne binasını ve galeriyi tek tek hesaplayıp 3B modeli kurdu (3B-calisma/aspendos_olcu_modeli.py).",
          "Yüzeylerdeki tuğla, taş, kurşun ve toprak desenleri de programla çizildi (3B-calisma/doku.py). Bunlar fotoğraf değildir; malzemeyi tanıtmak için temsilîdir.",
          "Kaynakta ölçüsü bulunmayan ayrıntılar temsilîdir, yani yaklaşık seçtik: basamak yüksekliği ve derinliği, merdiven sayısı, kapı ve pencere ölçüleri, galerideki kemer sayısı.",
          "Model basitleştirilmiştir: süslemeler, yıkık bölümler ve taşların dokusu gösterilmez. Amaç, yapının bütününü ve oranlarını göstermektir.",
          "Roma dönemi canlandırması: cephenin 40 sütunla süslü olduğu kaynaklarda geçiyor (Sear, 2006; ören yeri tabelası); sütunları iki katta 20'şer olarak yerleştirdik, ama nasıl dizildikleri temsilîdir.",
          "UNESCO dosyasına göre sahnenin üstü büyük olasılıkla ahşap bir çatıyla örtülüydü; çatının biçimi ve eğimi bizim tahminimizdir (Geçmişe Açılan Pencere'deki 'Kayıp ahşap çatı' işaretine bak)."
        ]
      },
      {
        kendi: true, tur: "olcu", kimlik: "aspendos-kent", dosya: "modeller/aspendos-kent.js",
        ad: "Aspendos kenti ve su kemerleri (yerleşim şeması)", kisaAd: "★ EŞİK modeli · Kent ve su kemerleri",
        yazar: "EŞİK projesi", olcuKaynak: { ad: "UNESCO (2015) ve Antalya İl Kültür ve Turizm Müdürlüğü", adres: "https://whc.unesco.org/en/tentativelists/6036/" },
        lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/",
        kamera: "115deg 58deg 1500m", hedef: "0m 20m -420m",
        yontem: [
          "Bu model tek bir yapıyı değil, kentin bütününü gösteren bir yerleşim şemasıdır: tiyatro, arkasındaki tepe ve kuzeydeki su kemerleri.",
          "Kaynaklardan aldıklarımız: tiyatro, kent merkezinin bulunduğu tepenin yamacına yaslanır; tepede agora, bazilika, anıtsal çeşme, meclis binası, anıtsal tak, cadde ve Helenistik dönemden bir tapınak vardır (Antalya İl Kültür ve Turizm Müdürlüğü). Su kemerleri kuzey–güney uzanır, yaklaşık 1 km'dir; iki ucunda yaklaşık 30 m yüksekliğinde birer su basınç kulesi vardır ve kuleler arası 924 m'dir (UNESCO dosyası). Sahne binası yaklaşık 100 m geniş, 22 m yüksektir.",
          "Bu ölçüleri bir bilgisayar programına yazdık; program tepeyi, tiyatroyu, kuleleri ve kemerleri hesaplayıp modeli kurdu (3B-calisma/olcu_modelleri.py).",
          "Yüzeylerdeki taş, tuğla ve çimen desenleri de programla çizildi (3B-calisma/doku.py). Bunlar fotoğraf değildir; malzemeyi tanıtmak için temsilîdir.",
          "Temsilî (yaklaşık seçilen) kısımlar: tepenin biçimi ve yüksekliği; tepedeki yapıların yeri, ölçüsü ve biçimi (kaynaklar yalnız var olduklarını söylüyor); kemerlerin yüksekliği, sayısı ve aralığı; kuleler ile tepe arasındaki bağlantı. Su yolu modelde düz çizildi. Tiyatro bu modelde basitleştirildi; ayrıntılı hâli öteki iki modelde."
        ]
      },
      { uid: "4603ed81b7844eb383c0a77f3b491958", ad: "Roman Theatre of Aspendos | TURKEY", yazar: "Arqueomodel3D", profil: "https://sketchfab.com/juanbrualla", lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/", sayfa: "https://sketchfab.com/3d-models/roman-theatre-of-aspendos-turkey-4603ed81b7844eb383c0a77f3b491958" },
      { uid: "d126e0606ce044268220c4f3df5f612a", ad: "Ancient Aspendos Theater", yazar: "aysenur", profil: "https://sketchfab.com/aysenur", lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/", sayfa: "https://sketchfab.com/3d-models/ancient-aspendos-theater-d126e0606ce044268220c4f3df5f612a" }
    ],
    yayinlar: {
      kitaplar: [
        { ad: "Lanckoroński (1890). Städte Pamphyliens und Pisidiens, Cilt 1", adres: "https://archive.org/details/stdtepamphylie01lancuoft" },
        { ad: "Sear (2006). Roman Theatres: An Architectural Study", adres: "https://ancienttheatrearchive.com/theatre/aspendus-theatremodern-belkiz-turkey" }
      ],
      makaleler: [
        { ad: "Duggan (2011). Belkıs (Aspendos) Sarayı'ndaki 13. yüzyıl Selçuklu kabartmaları", adres: "https://dergipark.org.tr/en/pub/gephyra/article/194024" }
      ],
      dergiler: [
        { ad: "Gephyra, 8. sayı (2011), Akdeniz Üniversitesi", adres: "https://dergipark.org.tr/en/pub/gephyra/issue/18376" }
      ]
    },
    ziyaret: { saat: "08.00–17.00", gise: "16.30", gunler: "Her gün açık", donem: "Kış dönemi", kaynak: "muze.gov.tr", adres: "https://muze.gov.tr/muze-detay?SectionId=ASP01&DistId=ASP", kontrol: "25 Kasım 2026" },
    harita: { enlem: 36.93889, boylam: 31.17222 },
    geziSuresi: 60,
    konum: "Serik, Antalya",
    kategori: "Antik tiyatro",
    altKategori: "Antik tiyatrolar",
    oneCikan: true,
    fotograflar: [
      // Yalnız tiyatronun fotoğrafları (su kemeri, bazilika, köprü fotoğrafları
      // tiyatro sayfasında yanıltıcı olduğu için galeriden çıkarıldı; künyeleri Kaynakça'da)
      commonsFoto("Aspendosgenis.jpg"),
      commonsFoto("Aspendos 08 02 2013 Theater 2.jpg"),
      commonsFoto("Aspendos Theatre Scaenae frons whole breadth 4777.jpg"),
      commonsFoto("Antalya'daki Aspendos Antik Tiyatrosu'nun içten fotoğrafı..jpg"),
      commonsFoto("Aspendos Amphitheatre.jpg"),
    ],
    // Ayrıntı sayfasındaki bilgi satırları (köşeli parantezdeki sayılar kaynak numarası)
    bilgi: {
      mimar: "Zenon, Theodoros oğlu [1]",
      tarih: "MS 161–180, İmparator Marcus Aurelius dönemi [1]",
      unesco: "Dünya Mirası Geçici Listesi'nde [3]"
    },
    gecmis: GECMIS_ASPENDOS
  },
  {
    ad: "Perge Antik Kenti",
    gecmis: GECMIS_PERGE,
    // Kaynak numaraları [n] → bu yerin kaynaklar listesi (9 Aralık 2026'da bakıldı)
    kaynaklar: [
      { kunye: "T.C. Kültür ve Turizm Bakanlığı. Perge Örenyeri (muze.gov.tr).", adres: "https://muze.gov.tr/muze-detay?SectionId=PRG01&DistId=PRG" },
      { kunye: "UNESCO Dünya Mirası Merkezi. Archaeological Site of Perge (Geçici Liste, 2009).", adres: "https://whc.unesco.org/en/tentativelists/5411/" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı, Kültür Portalı. Perge Antik Kenti (kaynağı: Sonkaya, K., Antalya Tanıtım Kitapçığı, Antalya İl Kültür ve Turizm Müdürlüğü, 2016).", adres: "https://www.kulturportali.gov.tr/turkiye/antalya/gezilecekyer/perge" },
      { kunye: "Erdoğan, Ş., Atalay, M. ve Yoruç Çotuk, M. (2004). Sport Sites in Ancient Anatolia: Stadiums. Journal of Olympic History, 12(3).", adres: "https://openaccess.marmara.edu.tr/bitstreams/f17e35c4-072b-4d0d-b526-ca8d05e457a8/download" }
    ],
    bilgi: { mimar: "Tek bir mimarı yok; kent yüzyıllar içinde gelişti", tarih: "Kuleler MÖ 3. yüzyıl; en parlak dönemi MS 2.–3. yüzyıl [1]", unesco: "Dünya Mirası Geçici Listesi'nde, 2009'dan beri [2]" },
    tarihce: {
      metin: "Perge, Antalya'nın yaklaşık 18 km doğusunda, Aksu'da kurulmuş eski bir Pamfilya kentidir [2]. Roma döneminde Anadolu'nun en düzenli planlı kentlerinden biri oldu; mermer heykelleriyle de ünlüdür [3]. Bugün ayakta duran yapıların çoğu, kentin en parlak çağı olan MS 2. ve 3. yüzyıllardan kalır [1].",
      devami: [
        { baslik: "Çok eski bir yerleşim", metin: "Perge'de bulunan en eski izler Geç Kalkolitik Çağ'a uzanır; Erken Tunç Çağı'ndan itibaren burada sürekli yaşandığı düşünülür [2]. Boğazköy'de bulunan çivi yazılı bir bronz tablette, MÖ 13. yüzyıla ait bir antlaşmada geçen “Parha” adı Perge ile ilişkilendirilir. Ancak bu döneme ait kalıntılar henüz bulunamadı [2]." },
        { baslik: "Hellenistik kuleler", metin: "Hellenistik dönemde kent güneye doğru büyüdü ve surlarla çevrildi [2]. Girişteki iki yuvarlak kule MÖ 3. yüzyıldan kalır ve Perge'nin simgesidir; kentin ana kapısı bu iki kulenin arasındaydı [1]." },
        { baslik: "Roma döneminde düzenli bir kent", metin: "Roma, Perge'yi MÖ 133'te Bergama Krallığı'nın mirasıyla aldı; kent MS 3. yüzyılın ortalarına kadar zenginleşip anıtsal yapılar yaptı [2]. Kent planı, biri doğu–batı, öteki kuzey–güney yönünde uzanan iki ana caddeye dayanır [3]. Kapıdan anıtsal çeşmeye kadar yaklaşık 500 metre süren caddenin iki yanında dükkânlar vardı [1]. Caddenin ortasından akan su kanalı dört anıtsal çeşmeyi, bölgenin en büyük iki hamamını ve dükkânları besliyordu [1]." },
        { baslik: "Heykeller kenti", metin: "Perge, kendi heykel atölyeleriyle tanınan bir kentti [2]. Kazılarda çıkan heykeller, Antalya Müzesi'ni Türkiye'nin en önemli heykel müzelerinden biri yaptı [3]. Kültür Portalı, tiyatrodan çıkan heykellerin Perge heykeltıraşlığının kendine özgü bir okulu (ekolü) olduğunu gösterdiğini yazar [3]. Bu eserler bugün Antalya Müzesi'nde sergileniyor [1] [3]." },
        { baslik: "Kadınların yönetimdeki yeri", metin: "UNESCO dosyası, Perge'de kadınların kent yönetiminde etkin olduğunu yazar ve bunun önemli kadınların heykelleriyle de vurgulandığını söyler; örnek olarak Plancia Magna'yı anar (dosyada adı “Platia Magna” diye yazılır) [2]." },
        { baslik: "Tiyatro ve stadyum", metin: "Tiyatro 15.000 kişiliktir; oturma yerlerinin karşısındaki iki katlı, süslü sahne binası MS 2. yüzyılda yapıldı. Buradan çıkan eserler Antalya Müzesi'ndeki “Perge Tiyatrosu Salonu”nda sergileniyor [3]. Stadyum yaklaşık 12.000 kişilik olup antik dünyanın en iyi korunmuş stadyumlarındandır [1] [3]. Arenası 34 m genişliğinde ve 234 m uzunluğundadır; doğu yanındaki 30 odanın 20'si dükkândı [4]. Stadyumun ne zaman yapıldığı konusunda kaynaklar ayrışıyor: Kültür Portalı MÖ 2. yüzyıl [3], bir makale büyük olasılıkla MS 2. yüzyıl diyor [4]." },
        { baslik: "Aziz Paulus ve sonraki dönemler", metin: "Aziz Paulus, yolculukları sırasında Perge'ye birkaç kez uğradı [1]; Kültür Portalı onun kente Aksu Nehri yoluyla geldiğini yazar [3]. Ziyaretçilerin girdiği cadde, bugün bir yürüyüş rotası olan Aziz Paulus Yolu'nun başlangıcıdır [1]. Perge 5. yüzyıldan sonra Doğu Roma'nın, ardından Selçukluların, Hamitoğullarının ve Osmanlıların yönetiminde kaldı [2]." },
        { baslik: "Kazılar ve bugün", metin: "Perge'de düzenli kazılar 1946'da İstanbul Üniversitesi ile başladı [2]; ilk kazıları Prof. Dr. Arif Müfid Mansel yönetti [1]. 1970'lerde Prof. Dr. Jale İnan, 1990'larda Prof. Dr. Haluk Abbasoğlu kazıları sürdürdü; 2012'den beri kazıları Antalya Müzesi Müdürlüğü yürütüyor [1]. Perge'nin Antalya'ya uzaklığı kaynaklarda 17 km [1] ve 18 km [2] olarak geçer. Alan 1981'den beri yasayla korunan bir arkeolojik sittir ve 2009'dan beri UNESCO Dünya Mirası Geçici Listesi'ndedir [2] [3]." }
      ]
    },
    modeller: [
      {
        kendi: true, tur: "olcu", yazar: "EŞİK projesi", lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/",
        kimlik: "perge-stadyum", dosya: "modeller/perge-stadyum.js",
        ad: "Perge Stadyumu (ölçü modeli)", kisaAd: "★ EŞİK modeli · Stadyum",
        olcuKaynak: { ad: "Erdoğan, Atalay ve Yoruç Çotuk (2004), Journal of Olympic History", adres: "https://openaccess.marmara.edu.tr/bitstreams/f17e35c4-072b-4d0d-b526-ca8d05e457a8/download" },
        kamera: "65deg 58deg 240m", hedef: "0m 0m 0m",
        yontem: [
          "Ölçüleri hakemli bir makaleden aldık: arena 34 m geniş ve 234 m uzun; stadyum at nalı biçiminde; güney ucu açık ve giriş bu tarafta (anıtsal kapı bugün ayakta değil, yalnız parçaları bulundu); oturma sıraları beşik tonozlu bir yapının üstünde duruyor.",
          "Aynı makaleye göre doğu yanında, oturma yerinin altında dışa açılan 30 oda var: her üçüncüsü (10 oda) arenaya geçit, kalan 20'si dükkân. Modelde doğu cephesindeki 30 kemer ve arenaya açılan 10 geçit bu bilgiye göre yerleştirildi.",
          "Bu ölçüleri bir bilgisayar programına yazdık; program arenayı, sıraları ve kemerleri hesaplayıp modeli kurdu (3B-calisma/olcu_modelleri.py).",
          "Yüzeylerdeki tuğla, taş, kurşun ve toprak desenleri de programla çizildi (3B-calisma/doku.py). Bunlar fotoğraf değildir; malzemeyi tanıtmak için temsilîdir.",
          "Temsilî (yaklaşık seçilen) kısımlar: sıra sayısı (12) ve basamak ölçüleri, arena çevresindeki duvarın yüksekliği, kemerlerin biçimi, batı cephesi ve kuzey yayının dış yüzü. Kaynaklarda kapasite için farklı sayılar geçtiği (12.000 ve 30.000) için model kapasiteye göre kurulmadı."
        ]
      },
      {
        kendi: true, tur: "olcu", yazar: "EŞİK projesi", lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/",
        kimlik: "perge-kuleler", dosya: "modeller/perge-kuleler.js",
        ad: "Perge Hellenistik kapı kuleleri (ölçü modeli)", kisaAd: "★ EŞİK modeli · Kuleler",
        olcuKaynak: { ad: "Lanckoroński (1890) ve muze.gov.tr", adres: "https://archive.org/details/stdtepamphylie01lancuoft" },
        kamera: "-155deg 78deg 75m", hedef: "0m 9m 0m",
        yontem: [
          "Kaynaklardan aldıklarımız: iki yuvarlak kule MÖ 3. yüzyıldan kalır ve kentin ana kapısı bu iki kulenin arasındaydı (muze.gov.tr). 1890'daki Lanckoroński heyeti kuleleri ölçtü: çapları 11,70 m, duvar kalınlıkları 2,20 m. Modelde kuleler bu ölçülerle, içi boş olarak kuruldu.",
          "Bu ölçüleri bir bilgisayar programına yazdık; program kuleleri, pencereleri ve surları hesaplayıp modeli kurdu (3B-calisma/olcu_modelleri.py).",
          "Yüzeylerdeki taş ve toprak desenleri de programla çizildi (3B-calisma/doku.py). Bunlar fotoğraf değildir; malzemeyi tanıtmak için temsilîdir.",
          "Temsilî (yaklaşık seçilen) kısımlar: kulelerin bugünkü yükseklikleri ve yıkık üst kenarlarının biçimi, pencerelerin sayısı ve yeri, iki kule arasındaki uzaklık, kapı geçidi ve surların yüksekliği, yerdeki taşlar. Kulelerin eksiksiz hâli için Geçmişe Açılan Pencere'deki Niemann çizimine bak."
        ]
      },
      {
        kendi: true, tur: "olcu", yazar: "EŞİK projesi", lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/",
        kimlik: "perge-kuleler-tam", dosya: "modeller/perge-kuleler-tam.js",
        ad: "Perge kuleleri — tamamlanmış hâli (canlandırma)", kisaAd: "★ EŞİK modeli · Kuleler (canlandırma)",
        olcuKaynak: { ad: "Lanckoroński (1890), Şekil 48", adres: "https://archive.org/details/stdtepamphylie01lancuoft" },
        kamera: "-155deg 78deg 75m", hedef: "0m 10m 0m",
        yontem: [
          "Bu model bir canlandırmadır, belge değildir. Heyetin mimarı George Niemann'ın tamamlama çizimine dayanır (Lanckoroński 1890, Şekil 48: \"Ana kapının yuvarlak kuleleri, tamamlanmış\"). Çizimde üst kat bir silmeyle ayrılır ve hafifçe dışa taşar; üst katta dikdörtgen pencereler ve aralarında yuvarlak süsler, saçağın üstünde küçük dişler, arkadaki kulede alçak sivri bir çatı görülür.",
          "Kulelerin çapı (11,70 m) heyetin ölçüsüdür. Bu bilgileri bir bilgisayar programına yazdık; program kuleleri kurdu (3B-calisma/olcu_modelleri.py). Yüzey desenleri programla çizildi ve temsilîdir.",
          "Temsilî (yaklaşık seçilen) kısımlar: kulelerin yüksekliği (çizimdeki orandan kestirildi), pencere ve süs sayısı, çatının eğimi ve iki kuleye de çatı konması, kuleler arasındaki kapı duvarı ve geçidin biçimi, surların yüksekliği. Bugünkü yıkık hâliyle karşılaştırmak için öteki Perge modeline bak."
        ]
      },
      { uid: "4bd1329b23714dcdb3e2885192719739", ad: "Perge city | TURKEY", yazar: "Arqueomodel3D", profil: "https://sketchfab.com/juanbrualla", lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/", sayfa: "https://sketchfab.com/3d-models/perge-city-turkey-4bd1329b23714dcdb3e2885192719739" },
      { uid: "2fe8951f44b3453abe45705f3cf7d52f", ad: "Perge Stadium | TURKEY", yazar: "Arqueomodel3D", profil: "https://sketchfab.com/juanbrualla", lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/", sayfa: "https://sketchfab.com/3d-models/perge-stadium-turkey-2fe8951f44b3453abe45705f3cf7d52f" }
    ],
    yayinlar: {
      kitaplar: [
        { ad: "Lanckoroński (1890). Städte Pamphyliens und Pisidiens, Cilt 1 (Perge bölümü ve çizimleri)", adres: "https://archive.org/details/stdtepamphylie01lancuoft" }
      ],
      makaleler: [
        { ad: "Erdoğan, Atalay ve Yoruç Çotuk (2004). Sport Sites in Ancient Anatolia: Stadiums", adres: "https://openaccess.marmara.edu.tr/bitstreams/f17e35c4-072b-4d0d-b526-ca8d05e457a8/download" }
      ]
    },
    ziyaret: { saat: "08.00–17.00", gise: "16.30", gunler: "Her gün açık", donem: "Kış dönemi", not: "Antik tiyatro, restorasyon bitene kadar geçici olarak ziyarete kapalı.", kaynak: "muze.gov.tr", adres: "https://muze.gov.tr/muze-detay?SectionId=PRG01&DistId=PRG", kontrol: "25 Kasım 2026" },
    harita: { enlem: 36.96139, boylam: 30.85389 },
    geziSuresi: 90,
    konum: "Aksu, Antalya",
    kategori: "Antik kent",
    altKategori: "Antik kentler",
    oneCikan: true,
    fotograflar: [
      commonsFoto("Cardo (Perge).jpg"),
      commonsFoto("Perge Hellenistic Gate in 2012 6966.jpg"),
      commonsFoto("Perge theatre in 2022.jpg"),
      commonsFoto("Perge Stadium in 2012 7306.jpg"),
      commonsFoto("Perge theatre march 2018 6024.jpg"),
      commonsFoto("Nympheaum of Hadrian (Perge) 01.jpg"),
      commonsFoto("Agora (Perge) 01.jpg"),
      commonsFoto("Southern Baths, Perge 02.jpg"),
      commonsFoto("Colonnade, Perge 01.jpg"),
      commonsFoto("Roman Gate (Perge) 02.jpg"),
      commonsFoto("Perge nymphaeum.jpg")
    ]
  },
  {
    ad: "Karain Mağarası",
    oneCikan: true,
    gecmis: GECMIS_KARAIN,
    // Kaynak numaraları [n] → bu yerin kaynaklar listesi (9 Aralık 2026'da bakıldı)
    kaynaklar: [
      { kunye: "T.C. Kültür ve Turizm Bakanlığı. Karain Mağarası (muze.gov.tr).", adres: "https://muze.gov.tr/muze-detay?sectionId=KRM01&distId=MRK" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı, Kültür Portalı. Karain Mağarası (kaynağı: Antalya Mağaraları, Antalya İl Kültür ve Turizm Müdürlüğü, 2015).", adres: "https://www.kulturportali.gov.tr/turkiye/antalya/gezilecekyer/karain-magarasi" },
      { kunye: "UNESCO Dünya Mirası Merkezi. Karain Cave (Geçici Liste, 1994).", adres: "https://whc.unesco.org/en/tentativelists/666/" },
      { kunye: "Yalçınkaya, I. Karain Mağarasının Anadolu İskân Tarihindeki Yeri ve Önemi. Erdem (Atatürk Kültür Merkezi).", adres: "https://erdem.gov.tr/tam-metin-pdf/887/tur" },
      { kunye: "Aykurt, A. ve Ayengin, N. (2022). Karain Mağarası Orta Kalkolitik Dönem Seramiği. Belleten, 86(305), 1–37.", adres: "https://belleten.gov.tr/tam-metin/3680/tur" },
      { kunye: "Aydın, Y. (2017). Pleistosen Dönem'den Bir Alt Paleolitik Kesit: Karain. Türkiye Jeoloji Bülteni, 60(4), 529–556.", adres: "https://dergipark.org.tr/tr/pub/tjb/article/360607" },
      { kunye: "Yaman, İ. D. Karain Mağarası B Gözü'nde Tespit Edilen Arkeolojik Hiatüsler (DergiPark).", adres: "https://dergipark.org.tr/en/download/article-file/2153425" }
    ],
    bilgi: { mimar: "Doğal bir mağara; gri kireçtaşında oluştu [4]", tarih: "Yaklaşık 500.000 yıl önceden beri kullanıldı [1]; 1946'da Kılıç Kökten belirledi [7]", unesco: "Dünya Mirası Geçici Listesi'nde, 1994'ten beri [3]" },
    tarihce: {
      metin: "Karain, Türkiye'nin en büyük doğal mağaralarından biridir [1]. Antalya'nın yaklaşık 30 km kuzeybatısında, Yağca köyü sınırlarında, Katran Dağı'nın doğu yamacındadır [2] [3]. Önündeki traverten ovasından 150 metre, denizden 430–450 metre yüksektedir [2].",
      devami: [
        { baslik: "500.000 yıllık bir barınak", metin: "Mağarada, yaklaşık 500.000 yıl önce basit el aletleri yapan avcı-toplayıcılar yaşadı [1]. Alt, Orta ve Üst Paleolitik (Yontma Taş Çağı) dönemlerin kesintisiz kaydı buradadır [1]. Mağara Alt Paleolitik'ten Roma dönemine kadar kullanıldı ve böylece yaklaşık 11 metre kalınlığında bir kültür dolgusu oluştu [1] [2]." },
        { baslik: "Bir mağara değil, mağaralar", metin: "Karain tek bir mağara değil, birçok gözden oluşan bir mağara topluluğudur: gözler kalsit duvarlar ve dar, kıvrımlı geçitlerle ayrılır; içini sarkıt ve dikitler süsler [3]. Mağara yukarıdan aşağıya sıralanan üç büyük boşluktan oluşur; en üstteki boşlukta A'dan E'ye beş göz vardır [4]. Mağaranın derinliği yaklaşık 50 metredir; B gözü ana mağaranın batısındaki geniş bir yan mağaradır [5]. Ağzı güney-güneydoğuya bakar [4]." },
        { baslik: "Katman katman geçmiş", metin: "En kalın dolgu E gözündedir [4]: buradaki arkeolojik dolgu yaklaşık 11 m kalınlığındadır; bunun en alttaki yaklaşık 4 metresi Alt Paleolitik dönemdir ve 7 ayrı jeolojik birime ayrılır [6]. B gözünde ise çok daha genç izler de vardır: buradaki katmanlarda Orta Kalkolitik Çağ'a ait, elde yapılmış çanak çömlek bulundu [5]." },
        { baslik: "Buzul Çağı'nın hayvanları", metin: "Kazılarda, bugün Anadolu'da yaşamayan gergedan, fil ve su aygırının kalıntıları bulundu [1]. Araştırmalar, mağaranın önündeki ovanın ortasında Buzul Çağı'nda bir göl olduğunu ve çevrede açık havada kurulmuş Paleolitik yerleşimler bulunduğunu gösterdi [3]. Mağara, Akdeniz'i İç Anadolu'ya ve Göller Bölgesi'ne bağlayan önemli bir geçit olan Çubuk Boğazı'nın yakınındadır [3]." },
        { baslik: "Taş aletler ve ilk sanat örnekleri", metin: "Kazılarda taş ve kemik aletler, boncuklar ve Anadolu'nun en eski sanat örnekleri ortaya çıktı [1]. Buluntular Antalya Müzesi'nde ve mağaranın hemen yanındaki Karain Müzesi'nde sergileniyor [1] [2]." },
        { baslik: "Kutsal bir mağara", metin: "Mağaranın dış duvarlarındaki Roma dönemi adak yazıtları, burada bir dağ tanrıçasına tapınıldığını düşündürüyor [1]. Mağara ağzının çevresinde nişler ve Grekçe yazıtlar vardır [2] [3]." },
        { baslik: "Kazılar ve bugün", metin: "İsmail Kılıç Kökten, 1946'da Kurma (Gurma) Mağarası'nı araştırırken Karain'i belirledi ve aynı yıl kazılara başladı; kazıları ölümünden yaklaşık bir yıl öncesine kadar sürdürdü. 1985'ten beri kazılar Işın Yalçınkaya başkanlığında sürüyor [7]. Mağara 1994'ten beri UNESCO Dünya Mirası Geçici Listesi'ndedir [2] [3]. Girişe ulaşmak için 470 basamaklı bir merdiven çıkılır [2]." }
      ]
    },
    yayinlar: {
      makaleler: [
        { ad: "Aykurt ve Ayengin (2022). Karain Mağarası Orta Kalkolitik Dönem Seramiği", adres: "https://belleten.gov.tr/tam-metin/3680/tur" },
        { ad: "Aydın (2017). Pleistosen Dönem'den Bir Alt Paleolitik Kesit: Karain", adres: "https://dergipark.org.tr/tr/pub/tjb/article/360607" },
        { ad: "Yalçınkaya. Karain Mağarasının Anadolu İskân Tarihindeki Yeri ve Önemi", adres: "https://erdem.gov.tr/tam-metin-pdf/887/tur" },
        { ad: "Yaman. Karain Mağarası B Gözü'nde Tespit Edilen Arkeolojik Hiatüsler", adres: "https://dergipark.org.tr/en/download/article-file/2153425" }
      ],
      dergiler: [
        { ad: "Belleten (Türk Tarih Kurumu)", adres: "https://belleten.gov.tr/" },
        { ad: "Türkiye Jeoloji Bülteni", adres: "https://dergipark.org.tr/tr/pub/tjb" }
      ]
    },
    ziyaret: { saat: "08.00–17.00", gise: "16.30", gunler: "Her gün açık", donem: "Kış dönemi", kaynak: "muze.gov.tr", adres: "https://muze.gov.tr/muze-detay?sectionId=KRM01&distId=MRK", kontrol: "25 Kasım 2026" },
    harita: { enlem: 37.07778, boylam: 30.57083 },
    modeller: [
      {
        kendi: true, tur: "olcu", yazar: "EŞİK projesi", lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/",
        kimlik: "karain-magara", dosya: "modeller/karain-magara.js",
        ad: "Karain Mağarası (kesit şeması)", kisaAd: "★ EŞİK modeli · Kesit şeması",
        olcuKaynak: { ad: "Aykurt ve Ayengin (2022), Belleten; Aydın (2017), Türkiye Jeoloji Bülteni", adres: "https://belleten.gov.tr/tam-metin/3680/tur" },
        kamera: "62deg 80deg 115m", hedef: "-6m -6m -14m",
        yontem: [
          "Bu bir kesit şemasıdır: dağı ortadan ikiye kesmiş gibi düşünüp mağaranın içini yandan gösterir. Mağaranın gerçek planı değildir; kaynaklardaki bilgileri bir arada görmeyi sağlar.",
          "Kaynaklı bilgiler: mağara yaklaşık 50 m derinliktedir ve dar geçitlerle birbirine bağlı, üst üste üç boşluktan oluşur; ışık alan en üstteki boşlukta A, B, C, D ve E gözleri ve en kalın dolgu bulunur (Aykurt ve Ayengin 2022; Yalçınkaya). Mağaranın ağzı güney-güneydoğuya açılır; dağ, 20–30 cm kalınlığında gri kireçtaşı tabakalarından oluşur (Yalçınkaya).",
          "E gözündeki katmanlar: arkeolojik dolgu yaklaşık 11 m kalınlığındadır; bunun en alttaki yaklaşık 4 m'si Alt Paleolitik dönemdir ve 7 ayrı jeolojik birime ayrılır (Aydın 2017). Modelde alttaki 7 kırmızımsı katman bu birimleri, üstteki kahverengi katmanlar daha genç Paleolitik dolguyu gösterir.",
          "Bu bilgileri bir bilgisayar programına yazdık; program dağ dilimini, boşlukları, geçitleri ve katmanları hesaplayıp modeli kurdu (3B-calisma/olcu_modelleri.py).",
          "Yüzeylerdeki tuğla, taş, kurşun ve toprak desenleri de programla çizildi (3B-calisma/doku.py). Bunlar fotoğraf değildir; malzemeyi tanıtmak için temsilîdir.",
          "Temsilî (yaklaşık seçilen) kısımlar: boşlukların biçimi, büyüklüğü ve yeri, geçitlerin yolu, dikit ve sarkıtlar, yamacın eğimi, üstteki genç dolgunun katman sayısı ve renkler. Katmanların yalnız E gözünde gösterilmesi şemadır; B gözü kesitin dışında kalır."
        ]
      }
    ],
    geziSuresi: 45,
    konum: "Döşemealtı, Antalya",
    kategori: "Tarihî mağara",
    altKategori: "Tarihî mağaralar",
    fotograflar: [
      commonsFoto("Karain Mağarası Dışardan Görünüm.jpg"),
      commonsFoto("Karain - Cave Chamber.jpg"),
      commonsFoto("Museum of Anatolian Civilizations Middle Paleolithic from Karain Cave finds in 2014 05.jpg")
    ]
  },
  {
    ad: "Yivli Minare",
    oneCikan: true,
    gecmis: GECMIS_YIVLI,
    // Kaynak numaraları [n] → bu yerin kaynaklar listesi (9 Aralık 2026'da bakıldı)
    kaynaklar: [
      { kunye: "UNESCO Dünya Mirası Merkezi. Yivli Minaret Mosque (Geçici Liste, 2016).", adres: "https://whc.unesco.org/en/tentativelists/6119/" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı. Antalya (ktb.gov.tr).", adres: "https://www.ktb.gov.tr/EN-99259/antalya.html" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı, GoTürkiye. Antalya: Görülecek Yerler (Kaleiçi, Yivli Minare Külliyesi).", adres: "https://antalya.goturkiye.com/see" },
      { kunye: "Antalya Büyükşehir Belediyesi. Archeological Sites of Antalya (Antalya Müzesi bölümü).", adres: "https://antalya.bel.tr/Content/UserFiles/Files/ARCHEOLOGICAL%20SITES%20OF%20ANTALYA.pdf" }
    ],
    bilgi: { mimar: "Bilinmiyor; minareyi Sultan I. Alaeddin Keykubad yaptırdı [1]", tarih: "Cami 1230; bugünkü yapı 1373 [1]", unesco: "Dünya Mirası Geçici Listesi'nde, 2016'dan beri [1]" },
    tarihce: {
      metin: "Yivli Minare, Antalya'nın tarihî merkezi Kaleiçi'nde, Kalekapısı Meydanı'nın yanında yükselir [1]. Anadolu Selçuklu Sultanı I. Alaeddin Keykubad'ın (1220–1237) yaptırdığı 38 metrelik minare, kentin simgesidir [1] [2].",
      devami: [
        { baslik: "Kiliseden camiye", metin: "Anadolu Selçukluları Antalya'yı 1226'da aldı. 1230'da, aynı yerdeki yıkık bir kilisenin duvarlarından yararlanılarak burada bir cami yapıldı [1] [2]." },
        { baslik: "Neden “yivli”?", metin: "Minarenin tuğla gövdesi sekiz yarım silindir dilimden oluşur; adını bu yivlerden alır. Yivler, çok kalın olan gövdeye zarif bir görünüm kazandırır [2]. Minare 6,5 m yüksekliğinde ve 5,5 m genişliğinde kare bir taş kaide üzerinde durur. Kırmızı tuğla gövde bir zamanlar lacivert ve turkuaz çinilerle süslüydü [1]." },
        { baslik: "1373'teki yeni cami", metin: "Giriş kapısındaki yazıt, bugünkü yapının 1373'te Hamitoğullarından Yunus Bey'in torunu Mehmet Bey tarafından yaptırıldığını söyler. İlk cami yıkılmış, ibadet alanı altı kubbeyle yeniden kurulmuştu [1]. Çatıyı, antik sütun başlıkları taşıyan 12 sütun tutar; dış duvarlar kesme taştandır [1]." },
        { baslik: "Onarımlar", metin: "Minare 1953'te ve 1961'de Kültür Varlıkları ve Müzeler Genel Müdürlüğü tarafından onarıldı; külahı 1973'te Vakıflar Genel Müdürlüğü yeniledi [1]. İbadet alanı 2007–2010 arasında onarıldı. Bu sırada caminin altında antik su kanalları bulundu; bugün cam bir zeminden görülebiliyorlar [1]." },
        { baslik: "Bir dönem müze", metin: "Yapı bir dönem Antalya Müzesi olarak kullanıldı; bugün yeniden camidir [1]. Antalya Müzesi 1922'de Süleyman Fikri Erten'in çabalarıyla kurulmuştu [4]." },
        { baslik: "Çevresindeki yapılar", metin: "Yivli Minare, Selçuklu döneminden kalan bir yapı topluluğunun (külliye) parçasıdır. Toplulukta Yivli Cami'nin yanı sıra Gıyaseddin Keyhüsrev Medresesi, Selçuklu Medresesi, Mevlevihane, Zincirkıran Türbesi ve Nigar Hatun Türbesi bulunur [3]." },
        { baslik: "Koruma altında", metin: "Yapı 1979'da kültür varlığı olarak tescil edildi ve 2016'da UNESCO Dünya Mirası Geçici Listesi'ne alındı [1]." }
      ]
    },
    yayinlar: {
      kitaplar: [
        { ad: "Lanckoroński (1890). Städte Pamphyliens und Pisidiens, Cilt 1 (Adalia bölümü ve minare çizimi)", adres: "https://archive.org/details/stdtepamphylie01lancuoft" }
      ]
    },
    ziyaret: { not: "İbadete açık bir camidir; ziyaret saati bilgisi henüz eklenmedi." },
    haritaAdi: "Yivli Minare, Antalya",
    harita: { enlem: 36.88639, boylam: 30.70444 },
    geziSuresi: 20,
    konum: "Muratpaşa, Antalya",
    kategori: "Dinî yapı",
    altKategori: "Camiler ve mescitler",
    fotograflar: [
      commonsFoto("Yivli Minaret Mosque Antalya.jpg"),
      commonsFoto("Yivli Minare Mosque 01.jpg"),
      commonsFoto("Yivli Minare Mosque 04.jpg")
    ],
    modeller: [
      {
        kendi: true, tur: "olcu", yazar: "EŞİK projesi", lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/",
        kimlik: "yivli-minare", dosya: "modeller/yivli-minare.js",
        ad: "Yivli Minare ve camisi (ölçü modeli)", kisaAd: "★ EŞİK modeli · Minare ve cami",
        olcuKaynak: { ad: "UNESCO Geçici Liste 6119", adres: "https://whc.unesco.org/en/tentativelists/6119/" },
        kamera: "-35deg 68deg 95m", hedef: "-10m 12m 0m",
        yontem: [
          "Ölçüleri UNESCO dosyasından aldık: minare 38 m yüksekliğinde; 6,5 m yüksek ve 5,5 m geniş kare bir taş kaide üzerinde duruyor; gövdesi sekiz yarım daire yivli, kırmızı tuğladan.",
          "Yapının sırasını yayımlanmış tarife göre kurduk: kare kaide köşelerden pahlanarak sekizgen bir kasnağa döner; kasnak nişli panolara bölünür; üstünde taştan dar bir silindir kasnak vardır; sekiz yivli gövde onun üstünden şerefeye kadar uzanır.",
          "Bu ölçüleri bir bilgisayar programına yazdık; program kaideyi, pahlı geçişi, nişli sekizgen kasnağı, sekiz yivi, şerefeyi ve külahı hesaplayıp modeli kurdu (3B-calisma/olcu_modelleri.py).",
          "Yüzeylerdeki tuğla, taş, kurşun ve toprak desenleri de programla çizildi (3B-calisma/doku.py). Bunlar fotoğraf değildir; malzemeyi tanıtmak için temsilîdir.",
          "Temsilî (yaklaşık seçilen) kısımlar: kasnakların ve şerefenin yüksekliği, nişlerin biçimi, gövdenin kalınlığı, şerefe altındaki dişli sıralar ve korkuluk, şerefe üstündeki kapı ve pencereler, çini kuşaklarının yeri, külahın ve alemin biçimi (külah 1973'te yenilenmiştir).",
          "Cami (v29): UNESCO dosyasına göre bugünkü cami 1373'te yapıldı; ibadet alanı altı kubbeyle örtülü, çatıyı antik sütun başlıkları taşıyan 12 sütun tutuyor, dış duvarlar kesme taştan. Modelde altı kubbe 3 × 2 dizildi ve 12 sütun içeride bu kubbelerin köşelerine yerleştirildi (kapıdan bakınca görülür).",
          "Caminin temsilî kısımları: kaynakta ölçüsü olmadığı için caminin boyu, eni ve yüksekliği, kubbelerin büyüklüğü, pencere ve kapının yeri ve biçimi, sütunların dizilişi ve caminin minareye göre yeri yaklaşık seçildi."
        ]
      }
    ]
  },
  {
    ad: "Termessos Antik Kenti",
    gecmis: GECMIS_TERMESSOS,
    // Kaynak numaraları [n] → bu yerin kaynaklar listesi (9 Aralık 2026'da bakıldı)
    kaynaklar: [
      { kunye: "T.C. Kültür ve Turizm Bakanlığı. Antalya Termessos Örenyeri (turkishmuseums.com).", adres: "https://www.turkishmuseums.com/museum/detail/1974-antalya-termessos-archeological-site/1974/1" },
      { kunye: "UNESCO Dünya Mirası Merkezi. Güllük Dagi-Termessos National Park (Geçici Liste, 2000).", adres: "https://whc.unesco.org/en/tentativelists/1412/" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı. Güllük Dağı (Termessos) Milli Parkı (ktb.gov.tr).", adres: "https://www.ktb.gov.tr/EN-99776/antalya---gulluk-mountain-termessos-national-park.html" },
      { kunye: "Stillwell, R. vd. (ed.) (1976). The Princeton Encyclopedia of Classical Sites, “Termessos” maddesi (ToposText'te).", adres: "https://topostext.org/place/370305PTer" },
      { kunye: "Ancient Theatre Archive. Termessus (Sear, 2006'ya dayanarak).", adres: "https://ancienttheatrearchive.com/theatre/termessus-modern-gulluk" },
      { kunye: "Homeros. İlyada, 6. kitap (Bellerophontes'in öyküsü). Perseus Dijital Kitaplığı.", adres: "https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0134:book=6" }
    ],
    bilgi: { mimar: "Tek bir mimarı yok; kenti Solymler kurdu [1]", tarih: "MÖ 333'te İskender'e direndi [1]; en parlak dönemi Roma çağı [3]", unesco: "Dünya Mirası Geçici Listesi'nde, 2000'den beri (kültürel ve doğal) [2]" },
    tarihce: {
      metin: "Termessos, Güllük Dağı'nın (antik adıyla Solymos) dorukları arasındaki bir vadide kurulmuş bir Pisidya kentidir [1]. Surlarla çevrili kent deniz seviyesinden yaklaşık 1.050 metre yükseklikte durur [2] ve bugün Güllük Dağı-Termessos Milli Parkı'nın içinde, ormanla çevrili olarak korunur [1].",
      devami: [
        { baslik: "Kendilerine Solym diyenler", metin: "Kenti, Luvilerin soyundan geldiği kabul edilen Solymler kurdu [1]. Termessoslular şiir biçimindeki yazıtlarında kendilerinden “Solymler” diye söz ederler [4]." },
        { baslik: "İskender'e direnen kent", metin: "MÖ 333'te Büyük İskender kenti kuşattı, ama Termessoslular teslim olmadı [1]. Antik yazar Arrianos'a dayanan bir ansiklopedi maddesine göre İskender, kente saldırmayı düşündükten sonra doğrudan Sagalassos'a yürümeyi seçti [4]. MÖ 319'da Antigonos'a yenilen Makedon komutan Alketas Termessos'a sığındı [4]; kentteki MÖ 319 dolaylarına tarihlenen anıtsal mezar onun adıyla anılır [1]." },
        { baslik: "Bergama ve Roma ile", metin: "Agoranın Dor düzenindeki batı stoası, Bergama Kralı II. Attalos'un (MÖ 159–138) döneminde yapıldı [1]. Termessos komşusu Adada ile bir ittifak yaptı; Roma İmparatorluğu döneminde basılan Termessos sikkelerinde kentin “özerk” olduğu yazar [4]. Kentin en parlak yılları Roma İmparatorluğu dönemindeydi [3]." },
        { baslik: "Dağdaki yapılar", metin: "Aşağı kentte bir gymnasium ve dükkânlarla çevrili sütunlu bir cadde vardır [1]. Agoranın doğusunda birbirine bağlı beş sarnıç, tiyatronun yaklaşık 100 m güneybatısında meclis binası bulunur [1]. İmparator Hadrianus dönemine ait, anıtsal girişli bir İon tapınağı ve Dor cepheli, Roma tipi bir konut (“Kurucunun Evi”) da kentin yapılarındandır [1]. Kent surları, Kral Yolu, Hadrianus Kapısı ve odeon da ayaktadır [3]." },
        { baslik: "Tiyatro", metin: "Yamaca oturan tiyatro Antalya Körfezi'ne bakar [1]. Oturma yeri yaklaşık 66 m genişliğinde ve yarım daireden büyüktür: altta 19, üstte 8 sıra vardır. Sahne 29 m uzunluğunda ve 5,4 m genişliğindedir; sahne binası iki katlı ve beş kapılıdır [5]." },
        { baslik: "Köpek Lahdi", metin: "Kentin mezarlarında kalkan kabartmalı pek çok lahit vardır [1]. Antalya Müzesi'nde sergilenen ünlü “Köpek Lahdi”, Rhodope adlı bir kadının Stefanos adlı köpeği için yaptırılmıştır [1]." },
        { baslik: "Doğası", metin: "Milli park, Güllük Dağı'nın sarp kayalıklarını ve duvarları 600 metreyi bulan Mecine Kanyonu'nu içine alır [2] [3]. Akdeniz bitki örtüsü, dağ keçisi, geyik ve kartal gibi nesli tehlikedeki hayvanlara yuva olur [2]. Alan, kültürel ve doğal değerleriyle birlikte 2000'den beri UNESCO Dünya Mirası Geçici Listesi'ndedir [2]." }
      ]
    },
    efsaneler: {
      metin: "Homeros'un İlyada destanında kahraman Bellerophontes'in, savaşçılarıyla ünlü Solymlerle çarpıştığı anlatılır [6] [4]. Termessos'u kuranların Solymler olduğu bilinir [1]; ama destandaki bu savaş tarihsel bir belge değil, bir efsanedir."
    },
    yayinlar: {
      kitaplar: [
        { ad: "Lanckoroński (1892). Städte Pamphyliens und Pisidiens, Cilt 2: Pisidien (Termessos bölümü)", adres: "https://archive.org/details/stdtepamphylie02lancuoft" },
        { ad: "Stillwell vd. (1976). The Princeton Encyclopedia of Classical Sites, “Termessos”", adres: "https://topostext.org/place/370305PTer" },
        { ad: "Sear (2006). Roman Theatres: An Architectural Study (Termessos tiyatrosu)", adres: "https://ancienttheatrearchive.com/theatre/termessus-modern-gulluk" },
        { ad: "Homeros. İlyada, 6. kitap (Bellerophontes ve Solymler)", adres: "https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0134:book=6" }
      ]
    },
    ziyaret: { saat: "08.00–17.00", gise: "15.30", gunler: "Her gün açık", donem: "Kış dönemi", kaynak: "turkishmuseums.com", adres: "https://www.turkishmuseums.com/museum/detail/1974-antalya-termessos-archeological-site/1974/1", kontrol: "25 Kasım 2026" },
    harita: { enlem: 36.98250, boylam: 30.46472 },
    geziSuresi: 120,
    konum: "Döşemealtı, Antalya",
    kategori: "Antik kent",
    altKategori: "Antik kentler",
    oneCikan: true,
    fotograflar: [
      commonsFoto("Termessos - Theater.jpg"),
      commonsFoto("Termessos Colonnaded street 3364.jpg"),
      commonsFoto("Termessos Theatre at or from south side 3668.jpg")
    ],
    modeller: [
      {
        kendi: true, tur: "olcu", yazar: "EŞİK projesi", lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/",
        kimlik: "termessos-tiyatro", dosya: "modeller/termessos-tiyatro.js",
        ad: "Termessos Tiyatrosu (ölçü modeli)", kisaAd: "★ EŞİK modeli · Tiyatro",
        olcuKaynak: { ad: "Ancient Theatre Archive (Sear, 2006)", adres: "https://ancienttheatrearchive.com/theatre/termessus-modern-gulluk" },
        kamera: "180deg 58deg 115m", hedef: "0m 6m 8m",
        yontem: [
          "Ölçüleri tiyatro arşivinden aldık (Sear, 2006'ya dayanarak): oturma yeri yaklaşık 66 m genişliğinde ve yarım daireden büyük; alt bölümde 5 dilim hâlinde 19 sıra, üst bölümde 10 dilim hâlinde 8 sıra var; ikisinin arasında 1,8 m yüksekliğinde bir duvar ve geçit bulunuyor.",
          "Sahne 29 m uzunluğunda ve 5,4 m genişliğinde; sahne binası iki katlı ve beş kapılı, en büyük kapı ortada. Tiyatro Güllük Dağı'nın (Solymos) yamacına oturur.",
          "Kaynakta orkestranın çapı için iki ayrı sayı geçiyor (26 m ve 30 m); modelde ölçüler bölümündeki 26 m'yi kullandık.",
          "Bu ölçüleri bir bilgisayar programına yazdık; program sıraları, merdivenleri ve sahneyi hesaplayıp modeli kurdu (3B-calisma/olcu_modelleri.py).",
          "Yüzeylerdeki tuğla, taş, kurşun ve toprak desenleri de programla çizildi (3B-calisma/doku.py). Bunlar fotoğraf değildir; malzemeyi tanıtmak için temsilîdir.",
          "Temsilî (yaklaşık seçilen) kısımlar: basamak yüksekliği, yarım daireyi ne kadar aştığı, sahnenin yüksekliği, sahne binasının bugünkü yıkık hâlinin biçimi, yamacın şekli."
        ]
      }
    ]
  },
  {
    ad: "Alanya Kalesi",
    oneCikan: true,
    gecmis: GECMIS_ALANYA,
    // Kaynak numaraları [n] → bu yerin kaynaklar listesi (9 Aralık 2026'da bakıldı)
    kaynaklar: [
      { kunye: "T.C. Kültür ve Turizm Bakanlığı. Alanya Kalesi (muze.gov.tr).", adres: "https://muze.gov.tr/muze-detay?SectionId=ALN01&DistId=ALN" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı, Kültür Portalı. Alanya Kalesi (kaynağı: Dünden Bugüne Antalya I. Cilt, Antalya İl Kültür ve Turizm Müdürlüğü, 2012).", adres: "https://www.kulturportali.gov.tr/turkiye/antalya/gezilecekyer/alanya-kalesi" },
      { kunye: "Alanya Belediyesi. Kızıl Kule (Red Tower).", adres: "https://www.alanya.bel.tr/S/811/Red-Tower" },
      { kunye: "UNESCO Dünya Mirası Merkezi. Alanya (Geçici Liste, 2000).", adres: "https://whc.unesco.org/en/tentativelists/1405/" }
    ],
    bilgi: { mimar: "Kızıl Kule'nin ustası: Halepli Ebu Ali Reha el-Kettani [3]", tarih: "Selçuklu dönemi, 1221'den sonra; Kızıl Kule 1226 [1] [3]", unesco: "Dünya Mirası Geçici Listesi'nde, 2000'den beri [4]" },
    tarihce: {
      metin: "Alanya Kalesi, denizden ve karadan zor ulaşılan, doğal olarak korunaklı bir yarımadanın üstündedir; bu yüzden tarih boyunca kesintisiz yerleşim gördü [2]. Bugün ayakta kalan, en iyi korunmuş Orta Çağ kalelerinden biridir [2].",
      devami: [
        { baslik: "Korsanlar ve Kalonoros", metin: "Kalenin ilk yerleşimi Helenistik döneme kadar iner [2]. Sarp kayalığı ve korunaklı limanı nedeniyle MÖ 2. yüzyıldan itibaren korsanların merkezi oldu; Bizans döneminde Kalonoros adıyla anıldı [1]." },
        { baslik: "Selçuklu kenti Alaiye", metin: "Selçuklu Sultanı I. Alaeddin Keykubad 1221'de kenti aldı ve adını Alaiye yaptı. Surlar güçlendirildi; tersane, Kızılkule, Tophane ve İçkale'deki saray bu dönemde yapıldı [1]. Kale, gerçek anlamda anıtsal biçimini Selçuklu döneminde aldı [2]." },
        { baslik: "6,5 km'lik surlar", metin: "Surların uzunluğu 6,5 km'yi, burçların sayısı 140'ı bulur; kalede 400'e yakın sarnıç ve yazıtlı, bezemeli kapılar vardır [2]. Surlar Kızılkule'den başlar; Ehmedek, İçkale, Adam Atacağı, Cilvarda Burnu, Arap Evliyası Burcu ve Esat Burcu'ndan geçip tophane ve tersaneyi dolanarak yine Kızılkule'de biter [2]." },
        { baslik: "İçkale", metin: "Yarımadanın batı ucundaki en yüksek yerde kurulan İçkale'nin denizden yüksekliği 250 metreyi bulur; yönetimin ve ordunun merkezi olduğu için dört yandan surlarla çevrilidir [2]. Ortasında yonca planlı bir şapel vardır; mimarisine göre 12. yüzyıla tarihlenir [2]. UNESCO dosyası kale içinde bir Bizans kilisesi, bir Selçuklu sarnıcı, Keykubat Sultan Sarayı ve bir Selçuklu hamamının kalıntılarını sayar [4]." },
        { baslik: "Kızıl Kule", metin: "Kızıl Kule'yi I. Alaeddin Keykubad yaptırdı. Kuzey duvarında, yerden yaklaşık 10 m yükseklikteki dört satırlık yazıta göre yapımına Nisan 1226'da başlandı; ustası Halepli Ebu Ali Reha el-Kettani'dir [3]. Sekizgen planlı kule doğu yüzünde 33 m, batıda 3 m daha kısadır; beş katlıdır. Alt bölümleri kesme kireçtaşı, üst bölümleri kırmızı tuğladır [3]. Kulede 56 mazgal penceresi, kızgın zift ve su dökmek için 22 açıklık ve 6 çörten vardır; ortadaki büyük sarnıç hâlâ kullanılabilir durumdadır [3]." },
        { baslik: "Tersane ve Tophane", metin: "Selçukluların Akdeniz'le tanışmasının simgesi olan tersane 1227'de yapıldı. Tersaneyi korumak için yapıldığı düşünülen tophane 12 × 14 metre ölçülerinde, iki katlı bir yapıdır [2]. UNESCO dosyası, kalenin denize kadar indiğini ve içine aldığı Orta Çağ tersanesini 33 metrelik kızıl kulenin koruduğunu yazar [4]." },
        { baslik: "Bugün", metin: "Kalede yerleşim bugün de sürüyor; tarihî kalıntılar geleneksel kent dokusuyla iç içedir [2]. Alanya 2000'den beri UNESCO Dünya Mirası Geçici Listesi'ndedir [2] [4]." }
      ]
    },
    yayinlar: {
      kitaplar: [
        { ad: "Beaufort (1817). Karamania, or a Brief Description of the South Coast of Asia-Minor (Alaya gravürü)", adres: "https://commons.wikimedia.org/wiki/File:Alaya,_the_antient_Coracesium_-_Beaufort_Francis_F_-_1817.jpg" }
      ]
    },
    ziyaret: { saat: "08.00–17.00", gise: "16.30", gunler: "Her gün açık", donem: "Kış dönemi", kaynak: "muze.gov.tr", adres: "https://muze.gov.tr/muze-detay?SectionId=ALN01&DistId=ALN", kontrol: "25 Kasım 2026" },
    harita: { enlem: 36.53321, boylam: 31.99076 },
    geziSuresi: 90,
    konum: "Alanya, Antalya",
    kategori: "Kale",
    altKategori: "Kaleler ve hisarlar",
    fotograflar: [
      commonsFoto("Red Tower (Foreground), Alanya Castle (Background), Alanya, Türkiye.jpg"),
      commonsFoto("Alanya Befestigungsanlagen 39.jpg")
    ],
    modeller: [
      {
        kendi: true, tur: "olcu", yazar: "EŞİK projesi", lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/",
        kimlik: "kizil-kule", dosya: "modeller/kizil-kule.js",
        ad: "Kızıl Kule (ölçü modeli)", kisaAd: "★ EŞİK modeli · Kızıl Kule",
        olcuKaynak: { ad: "Alanya Belediyesi, muze.gov.tr", adres: "https://www.alanya.bel.tr/S/811/Red-Tower" },
        kamera: "40deg 72deg 100m", hedef: "0m 14m 0m",
        yontem: [
          "Ölçüleri resmî kaynaklardan aldık: sekizgen planlı kule 33 m yüksekliğinde (muze.gov.tr), çapı 29 m (antalya.com.tr); Alanya Belediyesi'ne göre doğu yüzü 33 m, batı yüzü 3 m daha kısa, bu yüzden modelde zemin batıya doğru yükselir.",
          "Belediyenin anlattıklarını modele işledik: beş kat; alt bölümler kesme kireçtaşı, üst bölümler kırmızı tuğla; 56 mazgal penceresi, kızgın zift ve su dökmek için 22 açıklık, 6 çörten; üst terasta sarnıcın çevresinde iki sıra hâlinde 16 hava bacası; kuzey duvarında yaklaşık 10 m yükseklikte kitabe.",
          "Bu bilgileri bir bilgisayar programına yazdık; program kuleyi ve ayrıntıları hesaplayıp modeli kurdu (3B-calisma/olcu_modelleri.py).",
          "Yüzeylerdeki tuğla, taş, kurşun ve toprak desenleri de programla çizildi (3B-calisma/doku.py). Bunlar fotoğraf değildir; malzemeyi tanıtmak için temsilîdir.",
          "Temsilî (yaklaşık seçilen) kısımlar: taş ve tuğla bölümlerin oranı, ortadaki üst kulenin genişliği, mazgal ve açıklıkların tam yerleri, kapının yeri, kuleye bağlanan sur parçası ve liman kıyısı."
        ]
      },
      {
        kendi: true, tur: "olcu", yazar: "EŞİK projesi", lisans: "CC BY 4.0", lisansAdresi: "https://creativecommons.org/licenses/by/4.0/",
        kimlik: "alanya-tersane", dosya: "modeller/alanya-tersane.js",
        ad: "Alanya Tersanesi (ölçü modeli)", kisaAd: "★ EŞİK modeli · Tersane",
        olcuKaynak: { ad: "Alanya Belediyesi, Tersane", adres: "https://www.alanya.bel.tr/S/427/Tersane" },
        kamera: "-35deg 62deg 120m", hedef: "0m 4m 18m",
        yontem: [
          "Ölçüleri Alanya Belediyesi'nin Tersane sayfasından aldık: yapı 57 m uzunluğunda ve 40 m derinliğinde; her biri 7,70 m genişliğinde 5 tonozlu gözden oluşuyor; en uzun göz 43 m, en kısası 32 m; gözleri sivri kemerli duvarlar ayırıyor. Duvarlar kesme taş, kemer ve tonozlar tuğla; tonozlardaki menfezler ışık alır ve dumanı dışarı verir.",
          "Belediyenin anlattığı öteki ayrıntılar da modelde: kuzeybatıdaki eski limandan girilen dar, yuvarlak kemerli kapı ve 4 m üstündeki 5 satırlık kitabe; kapının bir yanında çıkıntılı mescit, öbür yanında 5 pencereli yazıhane; üçüncü gözün kara tarafındaki tatlı su kuyusu; deniz gözlerin içine kadar girer, kara tarafı çakıl ve kayadır. Tersane 1227'de yapıldı (Kültür Portalı).",
          "Bu bilgileri bir bilgisayar programına yazdık; program gözleri, tonozları ve kemerli duvarları hesaplayıp modeli kurdu (3B-calisma/olcu_modelleri.py).",
          "Yüzeylerdeki tuğla, taş, ahşap ve deniz desenleri de programla çizildi (3B-calisma/doku.py). Bunlar fotoğraf değildir; malzemeyi tanıtmak için temsilîdir.",
          "Temsilî (yaklaşık seçilen) kısımlar: tonozların ve duvarların yüksekliği; aradaki üç gözün uzunluğu (43 ile 32 m arasında eşit aralıkla); duvar kalınlığı (toplam 57 m'ye tamamlanacak biçimde); ara duvarlardaki kemer sayısı; menfezlerin sayısı ve yeri; mescit ile yazıhanenin büyüklüğü; kaya ve kıyının biçimi; modelin pusula yönü; iskele. Tersane ile Kızıl Kule arasındaki sur bu modelde yok."
        ]
      }
    ]
  }
];

// Pencere kaynakları yerin kaynak listesinin devamıdır (ekKaynaklar):
// Tarihsel Geçmiş'teki [n] ile Pencere'deki [n] aynı listeyi gösterir.
yerler.forEach(function (yer) {
  const g = yer.gecmis;
  if (g && !g.kaynaklar && g.ekKaynaklar) g.kaynaklar = (yer.kaynaklar || []).concat(g.ekKaynaklar);
});

// ---------------------------------------------------------------------
// ZAMANIMA GÖRE ROTA
// ---------------------------------------------------------------------

// Formdaki "Neleri gezmek istersin?" seçenekleri hangi alt kategorilere denk gelir
const rotaTurleri = {
  antik: ["Antik kentler", "Antik tiyatrolar"],
  cami: ["Camiler ve mescitler"],
  manastir: ["Manastırlar"],
  kale: ["Kaleler ve hisarlar"],
  magara: ["Tarihî mağaralar"]
};

// Hazır başlangıç noktaları (yaklaşık merkez konumları)
const baslangicNoktalari = [
  { ad: "Kaleiçi, Antalya", enlem: 36.8841, boylam: 30.7056 },
  { ad: "Antalya Havalimanı", enlem: 36.8987, boylam: 30.8005 },
  { ad: "Serik, Antalya", enlem: 36.9172, boylam: 31.1003 },
  { ad: "Manavgat, Antalya", enlem: 36.7867, boylam: 31.4433 },
  { ad: "Alanya, Antalya", enlem: 36.5437, boylam: 31.9998 }
];

// Yol süresi tahmini için varsayımlar.
// Kuş uçuşu mesafe, yollar dolambaçlı olduğu için "yolKatsayisi" ile büyütülür.
const rotaAyarlari = {
  arabayla: { hiz: 60, yolKatsayisi: 1.35, ekSure: 5 },   // km/sa, katsayı, park vb. (dk)
  yuruyerek: { hiz: 4.5, yolKatsayisi: 1.25, ekSure: 0 }
};

// ---------------------------------------------------------------------
// SİTE GENELİ KAYNAKLAR (sayfanın altındaki Kaynakça bölümünde listelenir)
// ---------------------------------------------------------------------

// tur: bilgi (tarihsel bilgi), gorsel, model (3B), kitap, makale, diger (harita, saat vb.)
const SITE_KAYNAKLARI = [
  {
    baslik: "Konum bilgileri",
    tur: "diger",
    kaynaklar: [
      { kunye: "Aspendos. Vikipedi (İngilizce), koordinatlar.", adres: "https://en.wikipedia.org/wiki/Aspendos" },
      { kunye: "Perge. Vikipedi (Türkçe), koordinatlar.", adres: "https://tr.wikipedia.org/wiki/Perge" },
      { kunye: "Karain Cave. Vikipedi (İngilizce), koordinatlar.", adres: "https://en.wikipedia.org/wiki/Karain_Cave" },
      { kunye: "Termessos. Vikipedi (İngilizce), koordinatlar.", adres: "https://en.wikipedia.org/wiki/Termessos" },
      { kunye: "Yivli Minaret Mosque. Vikipedi (İngilizce), koordinatlar.", adres: "https://en.wikipedia.org/wiki/Yivli_Minaret_Mosque" },
      { kunye: "Alanya Castle. Vikipedi (İngilizce), koordinatlar.", adres: "https://en.wikipedia.org/wiki/Alanya_Castle" }
    ]
  },
  {
    baslik: "Harita ve yol süreleri",
    tur: "diger",
    kaynaklar: [
      { kunye: "OpenStreetMap katkıcıları. OpenStreetMap harita verisi (ODbL lisansı).", adres: "https://www.openstreetmap.org/copyright" },
      { kunye: "OSRM (Open Source Routing Machine). Yol ağı üzerinden süre ve mesafe hesabı, herkese açık deneme sunucusu.", adres: "https://project-osrm.org/" },
      { kunye: "Leaflet. Açık kaynaklı etkileşimli harita kütüphanesi (sürüm 1.9.4).", adres: "https://leafletjs.com/" },
      { kunye: "Google Haritalar. Yer sayfalarındaki konum önizlemesi ve yol tarifi bağlantıları.", adres: "https://www.google.com/maps" }
    ]
  },
  {
    baslik: "Ziyaret saatleri",
    tur: "diger",
    kaynaklar: [
      { kunye: "T.C. Kültür ve Turizm Bakanlığı. Aspendos Örenyeri, ziyaret bilgileri (muze.gov.tr), 25 Kasım 2026'da bakıldı.", adres: "https://muze.gov.tr/muze-detay?SectionId=ASP01&DistId=ASP" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı. Perge Örenyeri, ziyaret bilgileri (muze.gov.tr), 25 Kasım 2026'da bakıldı.", adres: "https://muze.gov.tr/muze-detay?SectionId=PRG01&DistId=PRG" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı. Karain Mağarası, ziyaret bilgileri (muze.gov.tr), 25 Kasım 2026'da bakıldı.", adres: "https://muze.gov.tr/muze-detay?sectionId=KRM01&distId=MRK" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı. Antalya Termessos Örenyeri, ziyaret saatleri (turkishmuseums.com), 25 Kasım 2026'da bakıldı.", adres: "https://www.turkishmuseums.com/museum/detail/1974-antalya-termessos-archeological-site/1974/1" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı. Alanya Kalesi, ziyaret bilgileri (muze.gov.tr), 25 Kasım 2026'da bakıldı.", adres: "https://muze.gov.tr/muze-detay?SectionId=ALN01&DistId=ALN" }
    ]
  },
  {
    baslik: "Tarihçe metinleri",
    tur: "bilgi",
    kaynaklar: [
      { kunye: "T.C. Kültür ve Turizm Bakanlığı, Aspendos Örenyeri (muze.gov.tr), 25 Kasım 2026'da bakıldı.", adres: "https://muze.gov.tr/muze-detay?SectionId=ASP01&DistId=ASP" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı, Perge Örenyeri (muze.gov.tr), 25 Kasım 2026'da bakıldı.", adres: "https://muze.gov.tr/muze-detay?SectionId=PRG01&DistId=PRG" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı, Karain Mağarası (muze.gov.tr), 25 Kasım 2026'da bakıldı.", adres: "https://muze.gov.tr/muze-detay?sectionId=KRM01&distId=MRK" },
      { kunye: "UNESCO Dünya Mirası Merkezi, Yivli Minaret Mosque (Geçici Liste, 2016), 25 Kasım 2026'da bakıldı.", adres: "https://whc.unesco.org/en/tentativelists/6119" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı, Antalya Termessos Örenyeri (turkishmuseums.com), 25 Kasım 2026'da bakıldı.", adres: "https://www.turkishmuseums.com/museum/detail/1974-antalya-termessos-archeological-site/1974/1" },
      { kunye: "T.C. Kültür ve Turizm Bakanlığı, Alanya Kalesi (muze.gov.tr), 25 Kasım 2026'da bakıldı.", adres: "https://muze.gov.tr/muze-detay?SectionId=ALN01&DistId=ALN" }
    ]
  },
  {
    baslik: "3B modeller",
    tur: "model",
    kaynaklar: [
      { kunye: "EŞİK projesi (2026). Aspendos Tiyatrosu ölçü modeli: bugün ve Roma dönemi canlandırması [3B model]. Ölçüler: UNESCO (2015), Sear (2006). Lisans: CC BY 4.0.", adres: "https://whc.unesco.org/en/tentativelists/6036/" },
      { kunye: "EŞİK projesi (2026). Yivli Minare ve camisi ölçü modeli [3B model]. Ölçüler: UNESCO Geçici Liste 6119. Lisans: CC BY 4.0.", adres: "https://whc.unesco.org/en/tentativelists/6119/" },
      { kunye: "EŞİK projesi (2026). Aspendos kenti ve su kemerleri yerleşim şeması [3B model]. Bilgiler: UNESCO (2015); Antalya İl Kültür ve Turizm Müdürlüğü. Lisans: CC BY 4.0.", adres: "https://whc.unesco.org/en/tentativelists/6036/" },
      { kunye: "EŞİK projesi (2026). Termessos Tiyatrosu ölçü modeli [3B model]. Ölçüler: Ancient Theatre Archive (Sear, 2006). Lisans: CC BY 4.0.", adres: "https://ancienttheatrearchive.com/theatre/termessus-modern-gulluk" },
      { kunye: "EŞİK projesi (2026). Perge Stadyumu ölçü modeli [3B model]. Ölçüler: Erdoğan, Ş., Atalay, M. ve Yoruç Çotuk, M. (2004). Sport Sites in Ancient Anatolia: Stadiums. Journal of Olympic History, 12(3). Lisans: CC BY 4.0.", adres: "https://openaccess.marmara.edu.tr/bitstreams/f17e35c4-072b-4d0d-b526-ca8d05e457a8/download" },
      { kunye: "EŞİK projesi (2026). Karain Mağarası kesit şeması [3B model]. Bilgiler: Aykurt, A. ve Ayengin, N. (2022). Karain Mağarası Orta Kalkolitik Dönem Seramiği. Belleten, 86(305); Aydın, Y. (2017). Pleistosen Dönem'den Bir Alt Paleolitik Kesit: Karain. Türkiye Jeoloji Bülteni, 60(4), 529–556; Yalçınkaya, I. Karain Mağarasının Anadolu İskân Tarihindeki Yeri ve Önemi. Erdem. Lisans: CC BY 4.0.", adres: "https://belleten.gov.tr/tam-metin/3680/tur" },
      { kunye: "Aydın, Y. (2017). Pleistosen Dönem'den Bir Alt Paleolitik Kesit: Karain. Türkiye Jeoloji Bülteni, 60(4), 529–556.", adres: "https://dergipark.org.tr/tr/pub/tjb/article/360607" },
      { kunye: "Yalçınkaya, I. Karain Mağarasının Anadolu İskân Tarihindeki Yeri ve Önemi. Erdem (Atatürk Kültür Merkezi).", adres: "https://erdem.gov.tr/tam-metin-pdf/887/tur" },
      { kunye: "EŞİK projesi (2026). Kızıl Kule ölçü modeli [3B model]. Bilgiler: Alanya Belediyesi; T.C. Kültür ve Turizm Bakanlığı (muze.gov.tr). Lisans: CC BY 4.0.", adres: "https://www.alanya.bel.tr/S/811/Red-Tower" },
      { kunye: "EŞİK projesi (2026). Perge Hellenistik kapı kuleleri ölçü modeli [3B model]. Ölçüler: Lanckoroński (1890); muze.gov.tr. Lisans: CC BY 4.0.", adres: "https://archive.org/details/stdtepamphylie01lancuoft" },
      { kunye: "EŞİK projesi (2026). Perge kuleleri, tamamlanmış hâli [3B canlandırma]. Dayanak: Lanckoroński (1890), Şekil 48. Lisans: CC BY 4.0.", adres: "https://archive.org/details/stdtepamphylie01lancuoft" },
      { kunye: "EŞİK projesi (2026). Alanya Tersanesi ölçü modeli [3B model]. Ölçüler: Alanya Belediyesi, Tersane. Lisans: CC BY 4.0.", adres: "https://www.alanya.bel.tr/S/427/Tersane" },
      { kunye: "Arqueomodel3D. Roman Theatre of Aspendos | TURKEY [3B model]. Sketchfab. Lisans: CC BY 4.0.", adres: "https://sketchfab.com/3d-models/roman-theatre-of-aspendos-turkey-4603ed81b7844eb383c0a77f3b491958" },
      { kunye: "aysenur. Ancient Aspendos Theater [3B model]. Sketchfab. Lisans: CC BY 4.0.", adres: "https://sketchfab.com/3d-models/ancient-aspendos-theater-d126e0606ce044268220c4f3df5f612a" },
      { kunye: "Arqueomodel3D. Perge city | TURKEY [3B model]. Sketchfab. Lisans: CC BY 4.0.", adres: "https://sketchfab.com/3d-models/perge-city-turkey-4bd1329b23714dcdb3e2885192719739" },
      { kunye: "Arqueomodel3D. Perge Stadium | TURKEY [3B model]. Sketchfab. Lisans: CC BY 4.0.", adres: "https://sketchfab.com/3d-models/perge-stadium-turkey-2fe8951f44b3453abe45705f3cf7d52f" }
    ]
  },
  {
    baslik: "Sayfadaki alıntı",
    tur: "bilgi",
    kaynaklar: [
      { kunye: "Atatürk'ün tarih yazımı üzerine sözü (1931). T.C. Kültür ve Turizm Bakanlığı.", adres: "https://www.ktb.gov.tr/TR-96470/tarih.html" }
    ]
  },
  {
    baslik: "Tahminî canlandırmalar (yapay zekâ)",
    tur: "gorsel",
    kaynaklar: [
      { kunye: "Aspendos Antik Tiyatrosu, MS 2. yüzyıl: tahminî canlandırma. EŞİK'teki kaynaklı bilgilerden yazılan tarifle yapay zekâ (Canva) ile üretildi, 10 Aralık 2026. Fotoğraf ya da belge değildir.", adres: "gorseller/tahmini/aspendos.jpg" },
      { kunye: "Perge Antik Kenti, MS 2. yüzyıl: tahminî canlandırma. EŞİK'teki kaynaklı bilgilerden yazılan tarifle yapay zekâ (Canva) ile üretildi, 10 Aralık 2026. Fotoğraf ya da belge değildir.", adres: "gorseller/tahmini/perge.jpg" },
      { kunye: "Karain Mağarası, Buzul Çağı: tahminî canlandırma. EŞİK'teki kaynaklı bilgilerden yazılan tarifle yapay zekâ (Canva) ile üretildi, 10 Aralık 2026. Fotoğraf ya da belge değildir.", adres: "gorseller/tahmini/karain.jpg" },
      { kunye: "Yivli Minare, 14. yüzyıl sonu: tahminî canlandırma. EŞİK'teki kaynaklı bilgilerden yazılan tarifle yapay zekâ (Canva) ile üretildi, 10 Aralık 2026. Fotoğraf ya da belge değildir.", adres: "gorseller/tahmini/yivli-minare.jpg" },
      { kunye: "Termessos Antik Kenti, MS 2. yüzyıl: tahminî canlandırma. EŞİK'teki kaynaklı bilgilerden yazılan tarifle yapay zekâ (Canva) ile üretildi, 10 Aralık 2026. Fotoğraf ya da belge değildir.", adres: "gorseller/tahmini/termessos.jpg" },
      { kunye: "Alanya Kalesi, 1230'lar: tahminî canlandırma. EŞİK'teki kaynaklı bilgilerden yazılan tarifle yapay zekâ (Canva) ile üretildi, 10 Aralık 2026. Fotoğraf ya da belge değildir.", adres: "gorseller/tahmini/alanya.jpg" }
    ]
  },
  {
    baslik: "Fotoğraflar",
    tur: "gorsel",
    kaynaklar: [
      { kunye: "Aspendos Antik Tiyatrosu: \"Aspendos Amphitheatre\". Fotoğraf: Saffron Blaze. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Aspendos_Amphitheatre.jpg" },
      { kunye: "Aspendos Antik Tiyatrosu: \"Aspendosgenis\". Fotoğraf: Brncakir., 2023. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Aspendosgenis.jpg" },
      { kunye: "Aspendos Antik Tiyatrosu: \"Antalya'daki Aspendos Antik Tiyatrosu'nun içten fotoğrafı.\". Fotoğraf: YusseleE, 2025. Wikimedia Commons, CC0.", adres: "https://commons.wikimedia.org/wiki/File:Antalya%27daki_Aspendos_Antik_Tiyatrosu%27nun_i%C3%A7ten_foto%C4%9Fraf%C4%B1..jpg" },
      { kunye: "Aspendos Antik Tiyatrosu: \"Aspendos 08 02 2013 Theater 2\". Fotoğraf: Volker Höhfeld, 2013. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Aspendos_08_02_2013_Theater_2.jpg" },
      { kunye: "Aspendos Antik Tiyatrosu: \"Aspendos Theatre Scaenae frons whole breadth 4777\". Fotoğraf: Dick Osseman (Dosseman), 2011. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Aspendos_Theatre_Scaenae_frons_whole_breadth_4777.jpg" },
      { kunye: "Aspendos su kemerleri: \"Aqueduct of Aspendos 02\". Fotoğraf: Bernard Gagnon, 2014. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Aqueduct_of_Aspendos_02.jpg" },
      { kunye: "Aspendos su kemerleri: \"Aspendos Aqueduct 3263 panorama\". Fotoğraf: Dick Osseman (Dosseman), 2013. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Aspendos_Aqueduct_3263_panorama.jpg" },
      { kunye: "Aspendos bazilikası: \"Aspendos Basilica Antalya Turkey\". Fotoğraf: Saffron Blaze. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Aspendos_Basilica_Antalya_Turkey.jpg" },
      { kunye: "Aspendos (Eurymedon) Köprüsü: \"Eurymedon Bridge (Aspendos) 2018-09-20\". Fotoğraf: Miguel Discart, 2018. Wikimedia Commons, CC BY-SA 2.0.", adres: "https://commons.wikimedia.org/wiki/File:Eurymedon_Bridge_%28Aspendos%29_2018-09-20_12-45-42_ILCE-6500_DSC08766_DxO_%2832183834808%29.jpg" },
      { kunye: "Perge Antik Kenti: \"Cardo (Perge)\". Fotoğraf: Bernard Gagnon, 2014. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Cardo_%28Perge%29.jpg" },
      { kunye: "Perge, Hellenistik kapının avlusu (heykel nişleri): \"Perge Hellenistic Gate in 2012 6966\". Fotoğraf: Dick Osseman, 2012. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Perge_Hellenistic_Gate_in_2012_6966.jpg" },
      { kunye: "Perge Tiyatrosu: \"Perge theatre in 2022\". Fotoğraf: The7bab, 2022. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Perge_theatre_in_2022.jpg" },
      { kunye: "Perge Stadyumu: \"Perge Stadium in 2012 7306\". Fotoğraf: Dick Osseman, 2012. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Perge_Stadium_in_2012_7306.jpg" },
      { kunye: "Perge Tiyatrosu, sahne binasının kabartmaları: \"Perge theatre march 2018 6024\". Fotoğraf: Dick Osseman, 2018. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Perge_theatre_march_2018_6024.jpg" },
      { kunye: "Perge, Hadrianus Çeşmesi (nymphaeum): \"Nympheaum of Hadrian (Perge) 01\". Fotoğraf: Bernard Gagnon, 2014. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Nympheaum_of_Hadrian_%28Perge%29_01.jpg" },
      { kunye: "Perge, sütunlu cadde ve agora: \"Agora (Perge) 01\". Fotoğraf: Bernard Gagnon, 2014. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Agora_%28Perge%29_01.jpg" },
      { kunye: "Perge, Güney Hamamı: \"Southern Baths, Perge 02\". Fotoğraf: Bernard Gagnon, 2014. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Southern_Baths,_Perge_02.jpg" },
      { kunye: "Perge, sütunlu cadde: \"Colonnade, Perge 01\". Fotoğraf: Bernard Gagnon, 2014. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Colonnade,_Perge_01.jpg" },
      { kunye: "Perge Antik Kenti: \"Roman Gate (Perge) 02\". Fotoğraf: Bernard Gagnon, 2014. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Roman_Gate_%28Perge%29_02.jpg" },
      { kunye: "Perge Antik Kenti: \"Perge nymphaeum\". Fotoğraf: Saffron Blaze. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Perge_nymphaeum.jpg" },
      { kunye: "Karain Mağarası: \"Karain Mağarası Dışardan Görünüm\". Fotoğraf: Qozden, 2023. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Karain_Ma%C4%9Faras%C4%B1_D%C4%B1%C5%9Fardan_G%C3%B6r%C3%BCn%C3%BCm.jpg" },
      { kunye: "Karain Mağarası: \"Karain - Cave Chamber\". Fotoğraf: Ingo Mehling, 2012. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Karain_-_Cave_Chamber.jpg" },
      { kunye: "Karain Mağarası: \"Museum of Anatolian Civilizations Middle Paleolithic from Karain Cave finds in 2014 05\". Fotoğraf: Dick Osseman (Dosseman), 2014. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Museum_of_Anatolian_Civilizations_Middle_Paleolithic_from_Karain_Cave_finds_in_2014_05.jpg" },
      { kunye: "Yivli Minare: \"Yivli Minaret Mosque Antalya\". Fotoğraf: Saffron Blaze. Wikimedia Commons, CC BY 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Yivli_Minaret_Mosque_Antalya.jpg" },
      { kunye: "Yivli Minare: \"Yivli Minare Mosque 01\". Fotoğraf: Bernard Gagnon, 2014. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Yivli_Minare_Mosque_01.jpg" },
      { kunye: "Yivli Minare: \"Yivli Minare Mosque 04\". Fotoğraf: Bernard Gagnon, 2014. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Yivli_Minare_Mosque_04.jpg" },
      { kunye: "Termessos Antik Kenti: \"Termessos - Theater\". Fotoğraf: Ingo Mehling, 2012. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Termessos_-_Theater.jpg" },
      { kunye: "Termessos Antik Kenti: \"Termessos Colonnaded street 3364\". Fotoğraf: Dick Osseman (Dosseman), 2013. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Termessos_Colonnaded_street_3364.jpg" },
      { kunye: "Termessos Antik Kenti: \"Termessos Theatre at or from south side 3668\". Fotoğraf: Dick Osseman (Dosseman), 2011. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Termessos_Theatre_at_or_from_south_side_3668.jpg" },
      { kunye: "Alanya Kalesi: \"Red Tower (Foreground), Alanya Castle (Background), Alanya, Türkiye\". Fotoğraf: Julian Lupyan, 2024. Wikimedia Commons, CC0.", adres: "https://commons.wikimedia.org/wiki/File:Red_Tower_%28Foreground%29%2C_Alanya_Castle_%28Background%29%2C_Alanya%2C_T%C3%BCrkiye.jpg" },
      { kunye: "Alanya Kalesi: \"View to Alanya from Castle\". Fotoğraf: Bestalex, 2014. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:View_to_Alanya_from_Castle.jpg" },
      { kunye: "Alanya Kalesi: \"Alanya Befestigungsanlagen 39\". Fotoğraf: NobbiP, 2008. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Alanya_Befestigungsanlagen_39.jpg" },
      { kunye: "Geçmişe Açılan Pencere (Perge): \"Turkey-2372\". Fotoğraf: Dennis G. Jarvis, 2005. Wikimedia Commons, CC BY-SA 2.0.", adres: "https://commons.wikimedia.org/wiki/File:Turkey-2372_(2216260475).jpg" },
      { kunye: "Geçmişe Açılan Pencere (Yivli Minare): \"20180111 Atatürk@Antalya 5219\". Fotoğraf: Ray Swi-hymn, 2018. Wikimedia Commons, CC BY-SA 2.0.", adres: "https://commons.wikimedia.org/wiki/File:20180111_Atat%C3%BCrk@Antalya_5219_(40110733391).jpg" },
      { kunye: "Geçmişe Açılan Pencere (Termessos): \"Amphitheatre Termessos\". Fotoğraf: Saffron Blaze. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Amphitheatre_Termessos.jpg" },
      { kunye: "Geçmişe Açılan Pencere (Karain): \"Antalya Museum Diorama of Karain cave 6463\". Fotoğraf: Dick Osseman (Dosseman), 2015. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Antalya_Museum_Diorama_of_Karain_cave_6463.jpg" },
      { kunye: "Geçmişe Açılan Pencere (Karain): \"Museum of Anatolian Civilizations Upper Paleolithic period from Karain Cave in 2014 07\". Fotoğraf: Dick Osseman (Dosseman), 2014. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Museum_of_Anatolian_Civilizations_Upper_Paleolithic_period_from_Karain_Cave_in_2014_07.jpg" },
      { kunye: "Geçmişe Açılan Pencere (Karain): \"Karain cave antalya museum turkey paleolitik\". Fotoğraf: Bruno Giordano, 2007. Wikimedia Commons, CC BY-SA 3.0.", adres: "https://commons.wikimedia.org/wiki/File:Karain_cave_antalya_museum_turkey_paleolitik.JPG" },
      { kunye: "Geçmişe Açılan Pencere (Karain): \"Karain Mağarası Grekçe Kitabe\". Fotoğraf: Qozden, 2023. Wikimedia Commons, CC BY-SA 4.0.", adres: "https://commons.wikimedia.org/wiki/File:Karain_Ma%C4%9Faras%C4%B1_Grek%C3%A7e_Kitabe.jpg" },
      { kunye: "Geçmişe Açılan Pencere (Alanya): \"Alaya, the antient Coracesium\". Gravür: Francis Beaufort, 1817. Wikimedia Commons, kamu malı.", adres: "https://commons.wikimedia.org/wiki/File:Alaya,_the_antient_Coracesium_-_Beaufort_Francis_F_-_1817.jpg" }
    ]
  }
];


// ---------------------------------------------------------------------
// BİLGİ TESTİ SORULARI
// Her soru, adı geçen yerin kaynaklı "tarihce" ya da "efsaneler" metnine
// dayanır. kaynak: yerin numaralı kaynak listesindeki [n] (yerKaynaklari);
// Anket formundaki 16 Aspendos sorusu burada bilerek YOK (EŞİK grubu avantaj kazanmasın).
// oyunda "Kaynağı incele" bu kaynağı açar.
// Kaynağı olmayan soru eklenmez.
// ---------------------------------------------------------------------

const BILGI_SORULARI = [
  // ---- Aspendos (numaralar: GECMIS_ASPENDOS.kaynaklar)
  { yer: "Aspendos Antik Tiyatrosu", alan: "efsaneler", kaynak: [14], soru: "Bir Yunan efsanesine göre Aspendos'u kim kurdu?", secenekler: ["Mopsos ve Argoslu göçmenler", "Büyük İskender", "Sultan I. Alaeddin Keykubad", "Romalı komutan Pompeius"], dogru: 0, aciklama: "Bakanlığın sayfası, kentin Truva Savaşı'ndan sonra Mopsos ve Argoslu göçmenlerce kurulduğunu anlatan efsaneye yer verir. Bu bir efsanedir, belge değil." },
  { yer: "Aspendos Antik Tiyatrosu", alan: "tarihce", kaynak: [11], soru: "MÖ 5. yüzyıl sikkelerinde Aspendos'un adı nasıl geçer?", secenekler: ["Estvediys", "Sillyon", "Kalonoros", "Attaleia"], dogru: 0, aciklama: "Sikkelerde kentin adı “Estvediys” olarak geçer. Anadolu kökenli bu ad, burada çok eski zamanlardan beri yaşandığını gösterir." },
  { yer: "Aspendos Antik Tiyatrosu", alan: "tarihce", kaynak: [12], soru: "Aspendos'un en önemli ihraç ürünü neydi?", secenekler: ["Altın", "Tuz", "İpek", "Bakır"], dogru: 1, aciklama: "En önemli ihraç ürünü Kapria Gölü'nden çıkarılan tuzdu; şarap, zeytinyağı, tahıl ve atlar da satılırdı." },
  { yer: "Aspendos Antik Tiyatrosu", alan: "tarihce", kaynak: [3], soru: "Aspendos su yolundaki iki basınç kulesi arasında kaç metre vardır?", secenekler: ["92 m", "924 m", "9,2 km", "15 km"], dogru: 1, aciklama: "UNESCO dosyasına göre yaklaşık 30 metrelik iki kule arasında 924 metre vardır; su, ters sifon yöntemiyle vadiyi aşar." },
  { yer: "Aspendos Antik Tiyatrosu", alan: "tarihce", kaynak: [12], soru: "Doğru mu, yanlış mı? Atatürk 1930'da Aspendos'u ziyaret etti ve tiyatronun onarılmasını istedi.", secenekler: ["Doğru", "Yanlış"], dogru: 0, aciklama: "Doğru: Atatürk 1930'da tiyatronun onarılıp yeniden kullanılması talimatını verdi." },
  { yer: "Aspendos Antik Tiyatrosu", alan: "efsaneler", kaynak: [16], soru: "Efsanede kral, kızını tiyatronun mimarına neden verir?", secenekler: ["Tiyatro daha büyük olduğu için", "Sahneden gelen fısıltıyı arka sıralardan duyduğu için", "Mimar savaşı kazandığı için", "Su kemerleri yıkıldığı için"], dogru: 1, aciklama: "Kral, sahnedeki fısıltıyı arka sıralardan duyunca tiyatronun akustiğine hayran kalır. Bu bir efsanedir; belgeler su yolunu yaptıranı başka biri olarak anar." },

  // ---- Perge (numaralar: Perge'nin kaynaklar listesi)
  { yer: "Perge Antik Kenti", alan: "tarihce", kaynak: [2], soru: "Roma, Perge'yi hangi yıl Bergama Krallığı'nın mirasıyla aldı?", secenekler: ["MÖ 133", "MS 133", "MÖ 333", "MS 1221"], dogru: 0, aciklama: "UNESCO dosyasına göre Roma, Perge'yi MÖ 133'te Bergama Krallığı'nın mirasıyla aldı; kent MS 3. yüzyılın ortalarına kadar zenginleşti." },
  { yer: "Perge Antik Kenti", alan: "tarihce", kaynak: [3], soru: "Perge tiyatrosu kaç kişiliktir?", secenekler: ["1.500", "5.000", "15.000", "50.000"], dogru: 2, aciklama: "Kültür Portalı'na göre tiyatro 15.000 kişiliktir; buradan çıkan eserler Antalya Müzesi'ndeki Perge Tiyatrosu Salonu'nda sergileniyor." },
  { yer: "Perge Antik Kenti", alan: "tarihce", kaynak: [4], soru: "Perge stadyumunun doğu yanındaki 30 odanın kaçı dükkândı?", secenekler: ["5", "10", "20", "30"], dogru: 2, aciklama: "Stadyumun doğu yanındaki 30 odanın 20'si dükkân olarak kullanılıyordu." },
  { yer: "Perge Antik Kenti", alan: "tarihce", kaynak: [1], soru: "2012'den beri Perge kazılarını kim yürütüyor?", secenekler: ["Antalya Müzesi Müdürlüğü", "Lanckoroński heyeti", "UNESCO", "Bir yabancı üniversite"], dogru: 0, aciklama: "Bakanlığın müze sitesine göre 2012'den beri kazıları Antalya Müzesi Müdürlüğü yürütüyor." },
  { yer: "Perge Antik Kenti", alan: "tarihce", kaynak: [2, 3], soru: "Perge hangi yıldan beri yasayla korunan bir arkeolojik sittir?", secenekler: ["1923", "1960", "1981", "2015"], dogru: 2, aciklama: "Alan 1981'den beri yasayla korunan bir arkeolojik sittir." },
  { yer: "Perge Antik Kenti", alan: "tarihce", kaynak: [4], soru: "Perge stadyumunun arenası yaklaşık ne büyüklüktedir?", secenekler: ["34 m × 234 m", "10 m × 50 m", "100 m × 100 m", "60 m × 500 m"], dogru: 0, aciklama: "Arena 34 m genişliğinde ve 234 m uzunluğundadır; doğu yanındaki 30 odanın 20'si dükkândı." },

  // ---- Karain
  { yer: "Karain Mağarası", alan: "tarihce", kaynak: [1], soru: "Karain Mağarası'nda yaklaşık kaç yıl önce avcı-toplayıcılar yaşadı?", secenekler: ["5.000 yıl", "50.000 yıl", "500.000 yıl", "5 milyon yıl"], dogru: 2, aciklama: "Mağarada yaklaşık 500.000 yıl önce basit el aletleri yapan avcı-toplayıcılar yaşadı." },
  { yer: "Karain Mağarası", alan: "tarihce", kaynak: [1], soru: "Karain'in önemi nedir?", secenekler: ["Alt, Orta ve Üst Paleolitik dönemlerin kesintisiz kaydının burada olması", "Bizans sarayı olması", "Selçuklu tersanesi olması", "Roma tiyatrosu olması"], dogru: 0, aciklama: "Alt, Orta ve Üst Paleolitik (Yontma Taş Çağı) dönemlerin kesintisiz kaydı buradadır." },
  { yer: "Karain Mağarası", alan: "tarihce", kaynak: [1], soru: "Karain kazılarında bugün Anadolu'da yaşamayan hangi hayvanların kalıntıları bulundu?", secenekler: ["Gergedan, fil ve su aygırı", "Kanguru ve koala", "Penguen ve fok", "Zürafa ve zebra"], dogru: 0, aciklama: "Kazılarda gergedan, fil ve su aygırının kalıntıları bulundu." },
  { yer: "Karain Mağarası", alan: "tarihce", kaynak: [1, 2], soru: "Karain'deki kültür dolgusu yaklaşık ne kalınlıktadır?", secenekler: ["1 metre", "11 metre", "110 metre", "1 kilometre"], dogru: 1, aciklama: "Mağara Alt Paleolitik'ten Roma dönemine kadar kullanıldığı için yaklaşık 11 metrelik bir dolgu oluştu." },
  { yer: "Karain Mağarası", alan: "tarihce", kaynak: [7], soru: "Karain'de kazıları ilk başlatan bilim insanı kimdir?", secenekler: ["İsmail Kılıç Kökten", "Karl Lanckoroński", "Süleyman Fikri Erten", "Francis Beaufort"], dogru: 0, aciklama: "İsmail Kılıç Kökten 1946'da Karain'i belirledi ve aynı yıl kazılara başladı. 1985'ten beri kazılar Işın Yalçınkaya başkanlığında sürüyor." },
  { yer: "Karain Mağarası", alan: "tarihce", kaynak: [7], soru: "Doğru mu, yanlış mı? Karain Mağarası'ndaki kazılar 2010 yılında başladı.", secenekler: ["Doğru", "Yanlış"], dogru: 1, aciklama: "Yanlış: Kazılar 1946'da başladı." },

  // ---- Yivli Minare
  { yer: "Yivli Minare", alan: "tarihce", kaynak: [1, 2], soru: "Yivli Minare'yi hangi sultan yaptırdı?", secenekler: ["Hamitoğlu Mehmet Bey", "Sultan I. Alaeddin Keykubad", "İmparator Hadrianus", "Fatih Sultan Mehmet"], dogru: 1, aciklama: "Minareyi Anadolu Selçuklu Sultanı I. Alaeddin Keykubad yaptırdı. Mehmet Bey ise 1373'te camiyi yeniden yaptırdı." },
  { yer: "Yivli Minare", alan: "tarihce", kaynak: [1], soru: "Yivli Minare'nin yüksekliği ne kadardır?", secenekler: ["12 metre", "25 metre", "38 metre", "65 metre"], dogru: 2, aciklama: "Minare 38 metre yüksekliğindedir." },
  { yer: "Yivli Minare", alan: "tarihce", kaynak: [2], soru: "Minarenin tuğla gövdesi kaç yarım silindir dilimden (yivden) oluşur?", secenekler: ["4", "6", "8", "12"], dogru: 2, aciklama: "Gövde sekiz yarım silindir dilimden oluşur; minare adını bu yivlerden alır." },
  { yer: "Yivli Minare", alan: "tarihce", kaynak: [1], soru: "1373'te yeniden yapılan caminin ibadet alanı kaç kubbeyle örtülüdür?", secenekler: ["Bir", "Üç", "Altı", "On iki"], dogru: 2, aciklama: "İbadet alanı altı kubbeyle örtülüdür; çatıyı antik sütun başlıkları taşıyan 12 sütun tutar." },
  { yer: "Yivli Minare", alan: "tarihce", kaynak: [1], soru: "2007–2010 onarımında caminin altında ne bulundu?", secenekler: ["Antik su kanalları", "Bir gemi enkazı", "Altın sikkeler", "Bir mağara"], dogru: 0, aciklama: "Caminin altında antik su kanalları bulundu; bugün cam bir zeminden görülebiliyorlar." },
  { yer: "Yivli Minare", alan: "tarihce", kaynak: [1], soru: "Doğru mu, yanlış mı? Yivli Minare, UNESCO Dünya Mirası Geçici Listesi'ndedir.", secenekler: ["Doğru", "Yanlış"], dogru: 0, aciklama: "Doğru: Yapı 2016'da Geçici Liste'ye alındı." },

  // ---- Termessos
  { yer: "Termessos Antik Kenti", alan: "tarihce", kaynak: [1], soru: "MÖ 333'te Termessos'u kuşatan ama kentin teslim olmadığı komutan kimdir?", secenekler: ["Pompeius", "Büyük İskender", "Alketas", "Mopsos"], dogru: 1, aciklama: "MÖ 333'te Büyük İskender kenti kuşattı, ama Termessoslular teslim olmadı." },
  { yer: "Termessos Antik Kenti", alan: "tarihce", kaynak: [1], soru: "Termessos hangi dağın dorukları arasında kuruludur?", secenekler: ["Güllük Dağı (Solymos)", "Erciyes Dağı", "Nemrut Dağı", "Uludağ"], dogru: 0, aciklama: "Termessos, antik adı Solymos olan Güllük Dağı'nın dorukları arasındaki bir vadide kuruludur." },
  { yer: "Termessos Antik Kenti", alan: "tarihce", kaynak: [2], soru: "Termessos deniz seviyesinden yaklaşık ne yüksekliktedir?", secenekler: ["50 m", "1.050 m", "3.000 m", "5.000 m"], dogru: 1, aciklama: "Surlarla çevrili kent yaklaşık 1.050 metre yüksekliktedir." },
  { yer: "Termessos Antik Kenti", alan: "tarihce", kaynak: [1], soru: "Antalya Müzesi'ndeki ünlü “Köpek Lahdi”ni Rhodope kimin için yaptırdı?", secenekler: ["Kocası için", "Stefanos adlı köpeği için", "Kral için", "Bir gladyatör için"], dogru: 1, aciklama: "Lahit, Rhodope adlı bir kadının Stefanos adlı köpeği için yaptırılmıştır." },
  { yer: "Termessos Antik Kenti", alan: "efsaneler", kaynak: [6, 4], soru: "İlyada'da Solymlerle çarpışan kahraman kimdir?", secenekler: ["Bellerophontes", "Herakles", "Odysseus", "Mopsos"], dogru: 0, aciklama: "Homeros'un İlyada destanında Bellerophontes, savaşçılarıyla ünlü Solymlerle çarpışır. Bu bir efsanedir, tarihsel belge değil." },

  // ---- Alanya Kalesi
  { yer: "Alanya Kalesi", alan: "tarihce", kaynak: [1], soru: "1221'de Alanya'yı alan Selçuklu sultanı kente hangi adı verdi?", secenekler: ["Kalonoros", "Alaiye", "Attaleia", "Sillyon"], dogru: 1, aciklama: "I. Alaeddin Keykubad kentin adını Alaiye yaptı. Kalonoros, Bizans dönemindeki adıdır." },
  { yer: "Alanya Kalesi", alan: "tarihce", kaynak: [3], soru: "Alanya'daki sekizgen planlı ünlü kulenin adı nedir?", secenekler: ["Kız Kulesi", "Galata Kulesi", "Kızıl Kule", "Saat Kulesi"], dogru: 2, aciklama: "Kızıl Kule sekizgen planlıdır; yapımına Nisan 1226'da başlandı." },
  { yer: "Alanya Kalesi", alan: "tarihce", kaynak: [2], soru: "Doğru mu, yanlış mı? Alanya Kalesi'nin surları yaklaşık 6,5 km uzunluğundadır ve 140 burcu vardır.", secenekler: ["Doğru", "Yanlış"], dogru: 0, aciklama: "Doğru: Surlar 6,5 km'yi, burçlar 140'ı bulur." },
  { yer: "Alanya Kalesi", alan: "tarihce", kaynak: [2], soru: "Selçuklu tersanesi hangi yıl yapıldı?", secenekler: ["1071", "1227", "1453", "1923"], dogru: 1, aciklama: "Tersane 1227'de yapıldı; Selçukluların Akdeniz'le tanışmasının simgesidir." },
  { yer: "Alanya Kalesi", alan: "tarihce", kaynak: [3], soru: "Kızıl Kule'nin ustası kimdir?", secenekler: ["Mimar Sinan", "Halepli Ebu Ali Reha el-Kettani", "Zenon", "George Niemann"], dogru: 1, aciklama: "Kuzey duvarındaki yazıta göre ustası Halepli Ebu Ali Reha el-Kettani'dir." },
  { yer: "Alanya Kalesi", alan: "tarihce", kaynak: [1], soru: "Alanya Kalesi, MÖ 2. yüzyıldan itibaren kimlerin merkezi oldu?", secenekler: ["Korsanların", "Hititlerin", "Vikinglerin", "Haçlıların"], dogru: 0, aciklama: "Sarp kayalığı ve korunaklı limanı nedeniyle MÖ 2. yüzyıldan itibaren korsanların merkezi oldu." }
];

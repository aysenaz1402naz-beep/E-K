# EŞİK

Türkiye'nin kültürel mirasını etkileşimli haritalar, geçmişe açılan tahminî canlandırmalar,
3B modeller ve eğitici oyunlarla keşfetmeyi sağlayan ve bu dijital deneyimin öğrenme etkisini
araştıran bir web ve mobil uygulama projesi. İlk örnek olarak Antalya'dan altı tarihî yer
eklendi. TÜBİTAK 2204-A Lise Öğrencileri Araştırma Projeleri için hazırlanıyor.

## Öne çıkanlar

- **Geçmişe Açılan Pencere (6 yerin hepsinde):** Pencere her yerde önce bir **tahminî
  canlandırma** ile açılır: kaynaklardaki bilgilerden yazılan tarifle yapay zekâya (Canva)
  çizdirilmiş, üzerinde "Yapay zekâ ile tahminî" yazan bir resim. Ardından bir yerin güncel fotoğrafı, aynı açıdan
  çizilmiş eski görselleriyle üst üste konur; çizgiyi kaydırarak dün ile bugün karşılaştırılır
  (Aspendos, Perge, Yivli Minare). Aynı açıdan eski görseli bulunmayan yerlerde (Termessos,
  Alanya Kalesi, Karain) dönemin belgeleri gösterilir; bu açıkça yazılır.
  Kesin, muhtemel ve tahminî bilgiler renkle ayrılır; her bilginin kaynağı gösterilir.
- **Zamanıma Göre Rota:** Seçilen başlangıç noktasından, verilen sürede gezilebilecek
  en yakın yerler.
  Sonuç, numaralı duraklarla haritada gösterilir ve kaydedilebilir.
- **Tarihsel Geçmiş ve efsaneler:** Kültür ve Turizm Bakanlığı ve UNESCO sayfalarından,
  kendi cümlelerimizle özetlenmiş, kaynaklı metinler; "Tanıtımı dinle" ile sesli okuma.
- **3B modeller:** Her yerde, kaynaklardaki ölçülerden programla kurulan "EŞİK modeli"
  (Aspendos tiyatrosu bugün ve Roma dönemi, Aspendos kenti ve su kemerleri, Perge Stadyumu,
  Karain kesit şeması, Yivli Minare ve camisi, Termessos Tiyatrosu, Kızıl Kule). Kaynakta
  ölçüsü olmayan kısımlar her modelin "Bu modeli nasıl yaptık?" bölümünde "temsilî" diye
  yazılıdır. Model programları (`*.py`) `3B-calisma/` klasöründedir. Ayrıca açık lisanslı (CC BY 4.0)
  Sketchfab modelleri, model sahibinin adıyla.
- **EŞİK Rehber (mini asistan):** Her yer sayfasında fotoğrafın köşesindeki düğmeyle açılır.
  İnternete bağlı bir sohbet robotu değildir; yalnız uygulamadaki kaynaklı cümlelerden cevap
  verir, bulamazsa "bulamadım" der. Her cevapta "Dinle" ve "Kaynaklar" vardır.
- **Mini oyunlar:** Yapboz, Eşleştirme ve kaynaklı sorulardan oluşan Bilgi Testi
  (37 soru; her sorunun altında "Kaynağı incele" bağlantısı).
- **Hesaplar (Firebase kurulunca açılır):** Kurulum yapılmadan önce favoriler, gezilen yerler
  ve rozetler yalnız kullanıcının kendi cihazında saklanır; üyelik ve yorum ekranı gösterilmez.
  Kurulumdan sonra: e-posta ya da Google ile üyelik. Favoriler, gezilen ve gitmek istenen yerler,
  rotalar, oyun ilerlemesi ve rozetler hesapta saklanır; yalnızca gerekli bilgiler istenir
  (görünen ad, e-posta). Verilerimi indir, hesabımı sil, Aydınlatma Metni (KVKK).
- **Yorumlar:** Her yer için 1–5 yıldız ve yorum. Yazmak için doğrulanmış e-posta gerekir;
  küfür, bağlantı ve telefon numarası engellenir; uygunsuz yorumlar "Bildir" ile iletilir.
- Arama, kategoriler, ziyaret saatleri, paylaşma ve aranabilir kaynakça.

## Çalıştırma

`index.html` dosyasını tarayıcıda açmak yeterli. Üyelik ve yorumlar için bir kez Firebase
kurulumu gerekir: **FIREBASE-KURULUM.md** dosyasına bakın. Güvenlik kuralları `firestore.rules`
dosyasındadır.

## Kaynaklar ve görseller

Bilgilerin ve görsellerin kaynakları uygulamadaki **Kaynakça** sayfasında listelenir.
Eski çizimler Lanckoroński (1890–1892), *Städte Pamphyliens und Pisidiens* kitabından
ve Beaufort'un *Karamania* (1817) kitabındandır (telif süresi dolmuş; Internet Archive,
Wikimedia Commons). Görsellerin kullanım koşulları kendi kaynaklarına aittir.

## Yapay zekâ kullanımı

Bu projede yapay zekâ (Claude, Anthropic) kullanıldı; Pencere'deki tahminî canlandırma
resimleri Canva'nın yapay zekâsıyla üretildi ve uygulamada bu açıkça yazılır. Uygulamanın kodu, 3B model programları,
doku desenleri ve eski çizimlerin fotoğraflarla hizalanması yapay zekâ ile yapıldı; öğrenci
yönlendirdi, içerik kurallarını koydu ve sonuçları denetledi. Kaynak araştırmasında da yapay zekâdan yararlanıldı; her bilginin kaynağı uygulamada gösterilir. Ayrıntı proje raporundaki beyandadır.

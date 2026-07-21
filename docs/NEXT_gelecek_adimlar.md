# Gelecek Adımlar

## Birleşik "Parça Durumu" sorgusu — TAMAMLANDI

Tam-eşleşme (`Parça No = "X"`) için proje+aşama kırılımlı birleşik durum sorgusu
kuruldu: `parca_nerede` aracı artık sadece BOM (güncel Durum — tek gerçek kaynak)
+ Depo'yu okuyor, deterministik saf fonksiyon (`src/lib/parca-durumu.js`) proje
bazında gruplayıp Miktar topluyor. Model tarafı sadece niyet tanıma + Parça No
çıkarımı yapıyor, sayma/gruplama modelde değil kodda.

Kalan/aşağıdaki maddeler bu işin kapsamı DIŞINDA bırakıldı, kaybolmasın diye:

## AÇIK DOĞRULAMA — Depo gruplaması varsayımı (merge öncesi görünür kalsın)

Depo gruplaması şu an "Ayrılan Proje ayrımı satır bazlı" varsayımıyla çalışıyor
(bir Depo satırı ya bütünüyle bir projeye ayrılmış ya bütünüyle serbest; kısmi
ayrım varsa ayrı satır olarak tutulur). Bu varsayım GERÇEK VERİYLE
DOĞRULANMADI çünkü Depo tablosu şu an boş — henüz hiçbir parça yaşam
döngüsünü tamamlayıp stoka inmedi. Depo'da gerçek stok oluşmaya başlayınca
teyit et: aynı parçanın kısmi ayrımı tek satırda mı tutuluyor (o zaman
gruplama yanlış toplar, düzeltilecek) yoksa ayrı satırlarda mı (kod zaten
doğru).

## Önek/parçalı kod arama ("T-124 içeren tüm parçalar") — TAMAMLANDI

`parca_nerede` aracı artık tam kodu da kısmi/önek kodu da kabul ediyor. Model
sadece ham kodu çıkarır (ör. "T-124"); tool-executor Airtable'dan bu kodu
İÇEREN (substring, `FIND(...)>0`) tüm BOM+Depo kayıtlarını çeker, eşleşen
Parça No'ların tam mı kısmi mi olduğuna ve hangi parça no'ların eşleştiğine
tamamen deterministik saf katman (`parcaDurumuAra`, `src/lib/parca-durumu.js`)
karar verir — `parcaDurumuGrupla` değişmedi, üstüne "çok parçaya yay" katmanı
eklendi. Tek parça no tam eşleşiyorsa eski tek-kırılım çıktısı korunuyor
(geriye dönük uyumlu); birden çok parça no eşleşiyorsa her biri için ayrı
kırılım, "'X' içeren N parça bulundu:" başlığıyla listeleniyor.

## Unit boşlukları (bilinen, `it.fails` ile cetvelde)

- "bu görevi Ahmet'e ata" → işlem tanınmıyor.
- "güncelleme yap" → `-ma/-me` isim-fiil tuzağı.

## Kelime/substring iskelesi taraması

`src/lib/intent.js`'teki niyet tespiti hâlâ kelime listelerine dayanıyor
("iskele erisin" anayasa maddesi) — ayrı bir değerlendirme/adım gerektiriyor.

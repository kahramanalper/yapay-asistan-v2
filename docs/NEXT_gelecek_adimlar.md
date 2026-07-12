# Gelecek Adımlar

## Birleşik "Parça Durumu" sorgusu — TAMAMLANDI

Tam-eşleşme (`Parça No = "X"`) için proje+aşama kırılımlı birleşik durum sorgusu
kuruldu: `parca_nerede` aracı artık sadece BOM (güncel Durum — tek gerçek kaynak)
+ Depo'yu okuyor, deterministik saf fonksiyon (`src/lib/parca-durumu.js`) proje
bazında gruplayıp Miktar topluyor. Model tarafı sadece niyet tanıma + Parça No
çıkarımı yapıyor, sayma/gruplama modelde değil kodda.

Kalan/aşağıdaki maddeler bu işin kapsamı DIŞINDA bırakıldı, kaybolmasın diye:

## Önek/parçalı arama ("T-124 içeren tüm parçalar")

Parça durumunun küçük kardeşi — tam eşleşme değil, parçalı/önek arama. Bu bir
"parça durumu" değil bir "arama"; farklı davranış, ayrı tasarım+cetvel ister.
Şimdilik `kayit_listele` + filtre ile karşılanıyor (bkz. system-prompt.js
"PARÇA DURUMU SORGUSU" bölümü).

## Unit boşlukları (bilinen, `it.fails` ile cetvelde)

- "bu görevi Ahmet'e ata" → işlem tanınmıyor.
- "güncelleme yap" → `-ma/-me` isim-fiil tuzağı.

## Kelime/substring iskelesi taraması

`src/lib/intent.js`'teki niyet tespiti hâlâ kelime listelerine dayanıyor
("iskele erisin" anayasa maddesi) — ayrı bir değerlendirme/adım gerektiriyor.

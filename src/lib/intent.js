// İşlem/sorgu niyeti tespiti — bu kelimeler varsa araç çağrısı ZORUNLU
export const ISLEM_KELIMELERI = [
  "ekle", "kaydet", "oluştur", "olustur", "güncelle", "guncelle",
  "değiştir", "degistir", "sil", "işleme al", "isleme al", "imalata al",
  "not al", "görev ata", "gorev ata", "teslim alındı", "teslim alindi",
  "tamamlandı", "tamamlandi", "onayla", "bitti", "geldi", "gönder", "gonder",
];
export const SORGU_KELIMELERI = [
  "neler var", "neler", "var mı", "var mi", "listele", "göster", "goster",
  "kaç", "kac", "hangi", "kimler", "kim ", "nedir", "ne durumda", "nerede",
  "durumu", "listesi", "merak ediyorum", "öğren", "ogren", "anlat", "?",
];

// Başarı iddiası tespiti — Claude bu kalıpları kullanıyorsa bir işlem yaptığını iddia ediyor
export const BASARI_KALIPLARI = [
  "✅", "eklendi", "kaydedildi", "güncellendi", "guncellendi",
  "oluşturuldu", "olusturuldu", "silindi", "tamamlandı olarak",
  "değiştirildi", "degistirildi", "alındı olarak",
];

// Sahte tool call tespiti — Claude araç çağrısı yerine XML/JSON metin yazıyorsa
export const SAHTE_ARAC_KALIPLARI = [
  "<call>", "</call>", "<tool>", "<function>", "</tool_use>",
  "sorgu yapıyorum", "sorguluyorum", "çekiyorum...", "cekiyorum...",
  "araç çağrısı yapıyorum", "arac cagrisi yapiyorum",
];

export function niyetVar(metin, kelimeler) {
  const kucuk = metin.toLowerCase();
  return kelimeler.some((k) => {
    let idx = kucuk.indexOf(k);
    while (idx !== -1) {
      const sonra = kucuk.slice(idx + k.length);
      if (!/^m[ae]\b/.test(sonra)) return true; // olumsuz-emir değil → gerçek eşleşme
      idx = kucuk.indexOf(k, idx + 1);
    }
    return false;
  });
}

// Hallüsinasyon koruması: araç çağrılmadan işlem/sorgu tamamlanmış "gibi" mi görünüyor?
// Saf karar fonksiyonu — hiçbir yan etkisi yok, hiçbir API çağırmaz.
export function zorlamaGerekliMi({ islemIstendi, sorguIstendi, aracCagrildi, basariIddiasi, sahteAracCagrisi }) {
  return (
    !aracCagrildi &&
    ((islemIstendi && basariIddiasi) || sorguIstendi || sahteAracCagrisi)
  );
}

// Zorlama tetiklendiğinde HANGİ aracın zorlanacağını seçer. Saf, yan etkisiz.
// Adım 3b: tablo TAHMİNİ artık burada yapılmıyor — hangi tabloya bakılacağı
// modele bırakılıyor (kayit_listele'nin "tablo" enum'u + açıklamaları üzerinden,
// bkz. src/lib/tools.js). Bu fonksiyon sadece ARACI sabitliyor (okuma güvenliği:
// zorlama sırasında yanlışlıkla bir yazma aracı çağrılmasın), tabloyu değil.
// "nerede"/" durum" kelimelerine göre parca_nerede'ye otomatik zorlama kaldırıldı —
// parca_nerede aracı hâlâ mevcut, model isterse kendi kararıyla çağırabilir.
export function zorlananAraciSec(msgLower, { sorguIstendi, sahteAracCagrisi }) {
  let zorlanacakArac = null; // null = "any"
  let aracYonlendirme = "";

  if (sorguIstendi || sahteAracCagrisi) {
    zorlanacakArac = "kayit_listele";
    aracYonlendirme =
      "kayit_listele aracını ÇAĞIR. Hangi tabloya bakman gerektiğine sen karar ver — " +
      "tablo parametresinin enum açıklamalarına bakarak kullanıcının sorduğu konuya en uygun tabloyu seç.";
  } else {
    zorlanacakArac = "any";
    aracYonlendirme = "İlgili yazma aracını (kayit_olustur, durum_degistir vb.) ÇAĞIR.";
  }

  return { zorlanacakArac, aracYonlendirme };
}

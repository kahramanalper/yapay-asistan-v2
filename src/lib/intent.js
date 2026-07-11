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

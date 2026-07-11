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

// Zorlama sırasında mesaj içeriğine göre tablo tahmini için ipucu listesi
export const tabloIpuclari = [
  { kelimeler: ["proje"], tablo: "Projeler" },
  { kelimeler: ["bom", "malzeme listesi", "parça listesi"], tablo: "BOM" },
  { kelimeler: ["satın al", "satin al", "sa "], tablo: "Satın Alma" },
  { kelimeler: ["imalat", "üretim"], tablo: "İmalat" },
  { kelimeler: ["kalite", "kk "], tablo: "Kalite Kontrol" },
  { kelimeler: ["depo", "stok"], tablo: "Depo" },
  { kelimeler: ["teklif"], tablo: "Teklifler" },
  { kelimeler: ["tedarikçi", "tedarikci"], tablo: "Tedarikçiler" },
  { kelimeler: ["görev", "gorev"], tablo: "Görevler" },
  { kelimeler: ["not "], tablo: "Notlar" },
  { kelimeler: ["bildirim"], tablo: "Bildirimler" },
  { kelimeler: ["doküman", "dokuman"], tablo: "Dökümanlar" },
  { kelimeler: ["test"], tablo: "Test" },
  { kelimeler: ["müşteri", "musteri"], tablo: "Müşteriler" },
];

// Zorlama tetiklendiğinde HANGİ aracın zorlanacağını seçer. Saf, yan etkisiz.
// Bugünkü davranışın aynısı — kırılgan kelime mantığı dahil (Faz 2'de modele devredilecek).
export function zorlananAraciSec(msgLower, { sorguIstendi, sahteAracCagrisi }) {
  let zorlanacakArac = null; // null = "any"
  let aracYonlendirme = "";

  if (msgLower.includes("nerede") || msgLower.includes(" durum")) {
    zorlanacakArac = "parca_nerede";
    aracYonlendirme = "parca_nerede aracını çağır (parcaNo parametresi ver).";
  } else if (sorguIstendi || sahteAracCagrisi) {
    zorlanacakArac = "kayit_listele";
    const eslesme = tabloIpuclari.find((t) => t.kelimeler.some((k) => msgLower.includes(k)));
    if (eslesme) {
      aracYonlendirme = `kayit_listele aracını ÇAĞIR. tablo parametresi: "${eslesme.tablo}".`;
    } else {
      aracYonlendirme = "kayit_listele aracını ÇAĞIR ve uygun tablo adını ver.";
    }
  } else {
    zorlanacakArac = "any";
    aracYonlendirme = "İlgili yazma aracını (kayit_olustur, durum_degistir vb.) ÇAĞIR.";
  }

  return { zorlanacakArac, aracYonlendirme };
}

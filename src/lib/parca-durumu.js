// Parça Durumu — BOM + Depo satırlarından proje+aşama kırılımlı birleşik durum.
// Saf fonksiyonlar: API çağırmaz, yan etkisi yok. Sayma/gruplama/toplama burada
// deterministik olarak yapılır — model sayı SAYMAZ (bkz. proje anayasası).
//
// Depo şeması tek bir Miktar alanı taşır (ayrılan/serbest için ayrı bir alan yok),
// bu yüzden bir Depo satırı ya bütünüyle bir projeye ayrılmıştır (Ayrılan Proje dolu)
// ya da bütünüyle serbesttir (Ayrılan Proje boş) — kısmi ayrım şemada mümkün değil.

const STOK_KAYNAK = "Stok";
const DEPO_DURUM = "Depoda";

export function parcaDurumuGrupla(parcaNo, bomKayitlari = [], depoKayitlari = []) {
  const gruplar = new Map(); // kaynak (Proje Adı | "Stok") -> Map(durum -> miktar toplamı)
  const sira = []; // kaynak sırası (ilk görülme)
  let tanim = "";
  let stokSerbestVar = false;

  function ekle(kaynak, durum, miktar) {
    if (!gruplar.has(kaynak)) {
      gruplar.set(kaynak, new Map());
      sira.push(kaynak);
    }
    const durumMap = gruplar.get(kaynak);
    durumMap.set(durum, (durumMap.get(durum) || 0) + miktar);
  }

  for (const rec of bomKayitlari) {
    const proje = rec["Proje Adı"] || "Proje Adı Yok";
    const durum = rec["Durum"] || "Durum Yok";
    const miktar = Number(rec["Miktar"]) || 0;
    ekle(proje, durum, miktar);
    if (!tanim && rec["Tanım"]) tanim = rec["Tanım"];
  }

  for (const rec of depoKayitlari) {
    const ayrilanProje = rec["Ayrılan Proje"];
    const miktar = Number(rec["Miktar"]) || 0;
    const kaynak = ayrilanProje || STOK_KAYNAK;
    ekle(kaynak, DEPO_DURUM, miktar);
    if (!ayrilanProje) stokSerbestVar = true;
    if (!tanim && rec["Tanım"]) tanim = rec["Tanım"];
  }

  const gruplarDizisi = sira.map((kaynak) => {
    const durumMap = gruplar.get(kaynak);
    const durumlar = [...durumMap.entries()].map(([durum, miktar]) => ({ durum, miktar }));
    const toplam = durumlar.reduce((t, d) => t + d.miktar, 0);
    return {
      kaynak,
      durumlar,
      toplam,
      serbest: kaynak === STOK_KAYNAK && stokSerbestVar,
    };
  });

  return { parcaNo, tanim, gruplar: gruplarDizisi };
}

export function parcaDurumuFormatla({ parcaNo, tanim, gruplar }) {
  const baslik = tanim ? `${parcaNo} — ${tanim}` : parcaNo;
  if (!gruplar || gruplar.length === 0) {
    return `${baslik}\nBulunamadı.`;
  }
  const satirlar = gruplar.map((g) => {
    const durumMetni = g.durumlar.map((d) => `${d.durum} ${d.miktar}`).join(", ");
    const ek = g.serbest ? " (serbest)" : "";
    return `${g.kaynak} → ${durumMetni}${ek}`;
  });
  return [baslik, ...satirlar].join("\n");
}

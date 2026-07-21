import { describe, it, expect } from "vitest";
import { parcaDurumuGrupla, parcaDurumuFormatla, parcaDurumuAra, parcaDurumuAraFormatla } from "@/lib/parca-durumu";

describe("parcaDurumuGrupla — saf gruplama (BOM + Depo → proje+aşama kırılımı)", () => {
  it("tek proje tek aşama → doğru satır", () => {
    const bom = [{ "Parça No": "T-104", "Proje Adı": "SK-2601", Durum: "İmalatta", Miktar: 3 }];
    const sonuc = parcaDurumuGrupla("T-104", bom, []);
    expect(sonuc.gruplar).toEqual([
      { kaynak: "SK-2601", durumlar: [{ durum: "İmalatta", miktar: 3 }], toplam: 3, serbest: false },
    ]);
  });

  it("tek proje birden çok aşama → doğru kırılım (BOM'daki durum + Depo'daki 'Depoda' aynı kaynakta birleşir)", () => {
    const bom = [{ "Parça No": "T-104", "Proje Adı": "SK-2602", Durum: "Kalite Kontrolde", Miktar: 1 }];
    const depo = [{ "Parça No": "T-104", "Ayrılan Proje": "SK-2602", Miktar: 2 }];
    const sonuc = parcaDurumuGrupla("T-104", bom, depo);
    expect(sonuc.gruplar).toEqual([
      {
        kaynak: "SK-2602",
        durumlar: [
          { durum: "Kalite Kontrolde", miktar: 1 },
          { durum: "Depoda", miktar: 2 },
        ],
        toplam: 3,
        serbest: false,
      },
    ]);
  });

  it("çok proje → her proje ayrı satır", () => {
    const bom = [
      { "Parça No": "T-104", "Proje Adı": "SK-2601", Durum: "İmalatta", Miktar: 3 },
      { "Parça No": "T-104", "Proje Adı": "SK-2602", Durum: "Kalite Kontrolde", Miktar: 1 },
    ];
    const sonuc = parcaDurumuGrupla("T-104", bom, []);
    expect(sonuc.gruplar.map((g) => g.kaynak)).toEqual(["SK-2601", "SK-2602"]);
  });

  // AÇIK DOĞRULAMA (bkz. docs/NEXT_gelecek_adimlar.md): aşağıdaki iki test,
  // "bir Depo satırı ya bütünüyle bir projeye ayrılmış ya bütünüyle serbesttir"
  // varsayımına dayanıyor (kısmi ayrım varsa ayrı satır olarak tutulur). Depo
  // tablosu henüz boş olduğu için bu gerçek veriyle doğrulanmadı — Depo'da
  // stok oluşmaya başlayınca teyit edilmeli.
  it("Depo serbest (Ayrılan Proje boş) → 'Stok' kovasına, serbest:true", () => {
    const depo = [{ "Parça No": "T-104", Miktar: 4 }];
    const sonuc = parcaDurumuGrupla("T-104", [], depo);
    expect(sonuc.gruplar).toEqual([
      { kaynak: "Stok", durumlar: [{ durum: "Depoda", miktar: 4 }], toplam: 4, serbest: true },
    ]);
  });

  it("Depo ayrılmış (Ayrılan Proje dolu) → ilgili projeye, 'Stok' değil", () => {
    const depo = [{ "Parça No": "T-104", "Ayrılan Proje": "SK-2602", Miktar: 2 }];
    const sonuc = parcaDurumuGrupla("T-104", [], depo);
    expect(sonuc.gruplar).toEqual([
      { kaynak: "SK-2602", durumlar: [{ durum: "Depoda", miktar: 2 }], toplam: 2, serbest: false },
    ]);
  });

  it("Tanım boş → formatlanmış başlıkta sadece kod", () => {
    const bom = [{ "Parça No": "T-104", "Proje Adı": "SK-2601", Durum: "İmalatta", Miktar: 3 }];
    const sonuc = parcaDurumuGrupla("T-104", bom, []);
    expect(sonuc.tanim).toBe("");
    expect(parcaDurumuFormatla(sonuc).split("\n")[0]).toBe("T-104");
  });

  it("Tanım dolu → formatlanmış başlıkta 'kod — tanım'", () => {
    const bom = [{ "Parça No": "T-104", "Proje Adı": "SK-2601", Durum: "İmalatta", Miktar: 3, "Tanım": "Piston Kovanı" }];
    const sonuc = parcaDurumuGrupla("T-104", bom, []);
    expect(sonuc.tanim).toBe("Piston Kovanı");
    expect(parcaDurumuFormatla(sonuc).split("\n")[0]).toBe("T-104 — Piston Kovanı");
  });

  it("Miktar toplamı doğru (aynı kaynakta birden çok BOM/Depo satırı)", () => {
    const bom = [
      { "Parça No": "T-104", "Proje Adı": "SK-2601", Durum: "İmalatta", Miktar: 3 },
      { "Parça No": "T-104", "Proje Adı": "SK-2601", Durum: "İmalatta", Miktar: 2 },
    ];
    const sonuc = parcaDurumuGrupla("T-104", bom, []);
    expect(sonuc.gruplar[0].toplam).toBe(5);
  });

  it("hiç kayıt yok → boş gruplar, formatla 'Bulunamadı.' döner", () => {
    const sonuc = parcaDurumuGrupla("T-999", [], []);
    expect(sonuc.gruplar).toEqual([]);
    expect(parcaDurumuFormatla(sonuc)).toBe("T-999\nBulunamadı.");
  });

  it("tasarım notundaki tam senaryo: SK-2601 İmalatta 3, SK-2602 KK 1 + Depoda 2, Stok Depoda 4 (serbest)", () => {
    const bom = [
      { "Parça No": "T-104", "Proje Adı": "SK-2601", Durum: "İmalatta", Miktar: 3, "Tanım": "Piston Kovanı" },
      { "Parça No": "T-104", "Proje Adı": "SK-2602", Durum: "Kalite Kontrolde", Miktar: 1 },
    ];
    const depo = [
      { "Parça No": "T-104", "Ayrılan Proje": "SK-2602", Miktar: 2 },
      { "Parça No": "T-104", Miktar: 4 },
    ];
    const sonuc = parcaDurumuGrupla("T-104", bom, depo);
    const metin = parcaDurumuFormatla(sonuc);
    expect(metin).toBe(
      "T-104 — Piston Kovanı\n" +
      "SK-2601 → İmalatta 3\n" +
      "SK-2602 → Kalite Kontrolde 1, Depoda 2\n" +
      "Stok → Depoda 4 (serbest)"
    );
  });
});

// Eşleştirme (tam mı kısmi mi, hangi parça no'lar eşleşiyor) tamamen KOD tarafında —
// model sadece ham kodu çıkarır, hangi parça no'ların eşleştiğine kod karar verir.
// Girdi (bomKayitlari/depoKayitlari) burada zaten kodu İÇEREN kayıtlar olarak varsayılır
// (substring eşleşmesi Airtable formülü tarafında yapılır, bkz. tool-executor.js) —
// bu katman sadece o kayıtları eşleşen Parça No'lara göre gruplar.
describe("parcaDurumuAra — çok parçaya yayma katmanı (parcaDurumuGrupla saf kalır)", () => {
  it("tam kod, tek eşleşme → tamEslesme:true, tek sonuç, eski davranışla birebir aynı kırılım", () => {
    const bom = [{ "Parça No": "T-104", "Proje Adı": "SK-2601", Durum: "İmalatta", Miktar: 3 }];
    const sonuc = parcaDurumuAra("T-104", bom, []);
    expect(sonuc.tamEslesme).toBe(true);
    expect(sonuc.sonuclar).toEqual([parcaDurumuGrupla("T-104", bom, [])]);
  });

  it("kısmi kod, birden çok parça no eşleşiyor → her biri için ayrı kırılım, tamEslesme:false", () => {
    const bom = [
      { "Parça No": "T-124-SK-2601", "Proje Adı": "SK-2601", Durum: "İmalatta", Miktar: 2 },
      { "Parça No": "T-124-SK-2602", "Proje Adı": "SK-2602", Durum: "Satın Almada", Miktar: 5 },
    ];
    const sonuc = parcaDurumuAra("T-124", bom, []);
    expect(sonuc.tamEslesme).toBe(false);
    expect(sonuc.sonuclar.map((s) => s.parcaNo)).toEqual(["T-124-SK-2601", "T-124-SK-2602"]);
    expect(sonuc.sonuclar[0]).toEqual(
      parcaDurumuGrupla("T-124-SK-2601", [bom[0]], [])
    );
    expect(sonuc.sonuclar[1]).toEqual(
      parcaDurumuGrupla("T-124-SK-2602", [bom[1]], [])
    );
  });

  it("eşleşen parça no'lar alfabetik sırayla döner (girdi sırasından bağımsız)", () => {
    const bom = [
      { "Parça No": "T-124-SK-2602", "Proje Adı": "SK-2602", Durum: "İmalatta", Miktar: 1 },
      { "Parça No": "T-124-SK-2601", "Proje Adı": "SK-2601", Durum: "İmalatta", Miktar: 1 },
    ];
    const sonuc = parcaDurumuAra("T-124", bom, []);
    expect(sonuc.sonuclar.map((s) => s.parcaNo)).toEqual(["T-124-SK-2601", "T-124-SK-2602"]);
  });

  it("kısmi kod, BOM+Depo birleştirilmiş eşleşme kümesi (BOM'da yok, Depo'da var)", () => {
    const depo = [{ "Parça No": "T-124-SK-2601", Miktar: 4 }];
    const sonuc = parcaDurumuAra("T-124", [], depo);
    expect(sonuc.tamEslesme).toBe(false);
    expect(sonuc.sonuclar).toEqual([parcaDurumuGrupla("T-124-SK-2601", [], depo)]);
  });

  it("kısmi kod, sadece TEK parça no eşleşiyor ama kod tam değil → tamEslesme:false (kısmi arama olarak işaretli kalır)", () => {
    const bom = [{ "Parça No": "T-124-SK-2601", "Proje Adı": "SK-2601", Durum: "İmalatta", Miktar: 2 }];
    const sonuc = parcaDurumuAra("T-124", bom, []);
    expect(sonuc.tamEslesme).toBe(false);
    expect(sonuc.sonuclar.length).toBe(1);
  });

  it("hiç eşleşme yok → boş sonuçlar, tamEslesme:false", () => {
    const sonuc = parcaDurumuAra("T-999", [], []);
    expect(sonuc.sonuclar).toEqual([]);
    expect(sonuc.tamEslesme).toBe(false);
  });
});

describe("parcaDurumuAraFormatla — kullanıcıya gösterilecek metin", () => {
  it("tam eşleşme → eski tek-parça formatıyla BİREBİR aynı (geriye dönük uyumluluk)", () => {
    const bom = [{ "Parça No": "T-104", "Proje Adı": "SK-2601", Durum: "İmalatta", Miktar: 3, "Tanım": "Piston Kovanı" }];
    const sonuc = parcaDurumuAra("T-104", bom, []);
    expect(parcaDurumuAraFormatla(sonuc)).toBe(parcaDurumuFormatla(parcaDurumuGrupla("T-104", bom, [])));
  });

  it("kısmi eşleşme, birden çok parça → başlıkta kaç parça bulunduğu + her biri ayrı blok", () => {
    const bom = [
      { "Parça No": "T-124-SK-2601", "Proje Adı": "SK-2601", Durum: "İmalatta", Miktar: 2, "Tanım": "Mil" },
      { "Parça No": "T-124-SK-2602", "Proje Adı": "SK-2602", Durum: "Satın Almada", Miktar: 5 },
    ];
    const sonuc = parcaDurumuAra("T-124", bom, []);
    const metin = parcaDurumuAraFormatla(sonuc);
    expect(metin).toBe(
      '"T-124" içeren 2 parça bulundu:\n\n' +
      "T-124-SK-2601 — Mil\n" +
      "SK-2601 → İmalatta 2\n\n" +
      "T-124-SK-2602\n" +
      "SK-2602 → Satın Almada 5"
    );
  });

  it("hiç eşleşme yok → 'Bulunamadı.'", () => {
    const sonuc = parcaDurumuAra("T-999", [], []);
    expect(parcaDurumuAraFormatla(sonuc)).toBe("T-999\nBulunamadı.");
  });
});

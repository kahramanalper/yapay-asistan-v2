import { describe, it, expect } from "vitest";
import { parcaDurumuGrupla, parcaDurumuFormatla } from "@/lib/parca-durumu";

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

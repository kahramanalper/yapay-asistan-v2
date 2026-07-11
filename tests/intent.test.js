import { describe, it, expect } from "vitest";
import { niyetVar, SORGU_KELIMELERI, ISLEM_KELIMELERI } from "@/lib/intent";

describe("DEĞİŞMEZLER — hep yeşil kalmalı", () => {
  it("'T-104 imalata al' → işlem niyeti true", () => {
    expect(niyetVar("T-104 imalata al", ISLEM_KELIMELERI)).toBe(true);
  });

  it("'yeni parça ekle T-220' → işlem niyeti true", () => {
    expect(niyetVar("yeni parça ekle T-220", ISLEM_KELIMELERI)).toBe(true);
  });

  it("'HM-T-104 teslim alındı' → işlem niyeti true", () => {
    expect(niyetVar("HM-T-104 teslim alındı", ISLEM_KELIMELERI)).toBe(true);
  });

  it("'satın almada neler var' → sorgu niyeti true", () => {
    expect(niyetVar("satın almada neler var", SORGU_KELIMELERI)).toBe(true);
  });

  it("'T-104 nerede' → sorgu niyeti true", () => {
    expect(niyetVar("T-104 nerede", SORGU_KELIMELERI)).toBe(true);
  });

  it("'hangi parçalar bekliyor' → sorgu niyeti true", () => {
    expect(niyetVar("hangi parçalar bekliyor", SORGU_KELIMELERI)).toBe(true);
  });

  it("'kimler teklif verdi' → sorgu niyeti true", () => {
    expect(niyetVar("kimler teklif verdi", SORGU_KELIMELERI)).toBe(true);
  });

  it("\"imalata al ve durumunu göster\" → işlemIstendi true VE sorguIstendi true (bileşik komut; ikisinin de algılanması doğru)", () => {
    expect(niyetVar("imalata al ve durumunu göster", ISLEM_KELIMELERI)).toBe(true);
    expect(niyetVar("imalata al ve durumunu göster", SORGU_KELIMELERI)).toBe(true);
  });
  // FAZ 3: entegrasyon — gerçek mesaj → yaz-sonra-raporla zinciri burada doğrulanacak.
});

describe("HEDEFLER — Faz 2'de düzeltilecek", () => {
  it.fails("\"bu görevi Ahmet'e ata\" işlem olarak tanınmalı (it.fails — yeşile dönerse hedef tuttu, işareti kaldır)", () => {
    expect(niyetVar("bu görevi Ahmet'e ata", ISLEM_KELIMELERI)).toBe(true);
  });

  it.fails("\"bu parçayı silme\" işlem olmamalı (it.fails — yeşile dönerse hedef tuttu, işareti kaldır)", () => {
    expect(niyetVar("bu parçayı silme", ISLEM_KELIMELERI)).toBe(false);
  });

  it.fails("\"bunu bana anlatma\" sorgu olarak yakalanmamalı (it.fails — yeşile dönerse hedef tuttu, işareti kaldır)", () => {
    expect(niyetVar("bunu bana anlatma", SORGU_KELIMELERI)).toBe(false);
  });
});

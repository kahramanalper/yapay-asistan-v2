import { describe, it, expect } from "vitest";
import { niyetVar, SORGU_KELIMELERI, ISLEM_KELIMELERI } from "@/lib/intent";

describe("işlem niyeti doğru tanınıyor mu", () => {
  it("'T-104 imalata al' → işlem niyeti true", () => {
    expect(niyetVar("T-104 imalata al", ISLEM_KELIMELERI)).toBe(true);
  });

  it("'yeni parça ekle T-220' → işlem niyeti true", () => {
    expect(niyetVar("yeni parça ekle T-220", ISLEM_KELIMELERI)).toBe(true);
  });

  it("'HM-T-104 teslim alındı' → işlem niyeti true", () => {
    expect(niyetVar("HM-T-104 teslim alındı", ISLEM_KELIMELERI)).toBe(true);
  });

  it("\"bu görevi Ahmet'e ata\" → gerçek sonuç false ('görev ata' kalıbı 'görevi ... ata' cümlesinde yakalanmıyor)", () => {
    expect(niyetVar("bu görevi Ahmet'e ata", ISLEM_KELIMELERI)).toBe(false);
  });
});

describe("sorgu niyeti doğru tanınıyor mu", () => {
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
});

describe("BİLİNEN ZAAFLAR — Faz 2'de düzeltilecek", () => {
  it("'bu parçayı silme' → şu an true dönüyor (çünkü 'silme' içinde 'sil' geçiyor). İdeal: false — 'silme' olumsuz emir, işlem niyeti olmamalı.", () => {
    expect(niyetVar("bu parçayı silme", ISLEM_KELIMELERI)).toBe(true);
  });

  it("'bunu bana anlatma' → şu an true dönüyor (çünkü 'anlatma' içinde 'anlat' geçiyor). İdeal: false.", () => {
    expect(niyetVar("bunu bana anlatma", SORGU_KELIMELERI)).toBe(true);
  });

  it("'T-104 imalata al ve durumunu göster' → hem işlem hem sorgu true dönüyor. İdeal: sistem öncelikli niyeti ayırt edebilmeli.", () => {
    expect(niyetVar("T-104 imalata al ve durumunu göster", ISLEM_KELIMELERI)).toBe(true);
    expect(niyetVar("T-104 imalata al ve durumunu göster", SORGU_KELIMELERI)).toBe(true);
  });
});

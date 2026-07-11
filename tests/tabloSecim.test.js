import { describe, it, expect } from "vitest";
import { zorlananAraciSec } from "@/lib/intent";

describe("DEĞİŞMEZLER — hep yeşil kalmalı", () => {
  it("'parça nerede' + sorguIstendi → parca_nerede", () => {
    const r = zorlananAraciSec("parça nerede", { sorguIstendi: true, sahteAracCagrisi: false });
    expect(r.zorlanacakArac).toBe("parca_nerede");
  });

  it("'bom listesini göster' + sorguIstendi → kayit_listele, yönlendirmede BOM", () => {
    const r = zorlananAraciSec("bom listesini göster", { sorguIstendi: true, sahteAracCagrisi: false });
    expect(r.zorlanacakArac).toBe("kayit_listele");
    expect(r.aracYonlendirme).toContain("BOM");
  });

  // "depo durumu" hem "depo" hem " durum" içeriyor; " durum" kontrolü tabloIpuclari'ndan
  // önce çalıştığı için parca_nerede dalı kazanıyor — bugünkü gerçek çıktı bu.
  it("'depo durumu' + sorguIstendi → parca_nerede (\" durum\" dalı tabloIpuclari'ndan önce kazanıyor)", () => {
    const r = zorlananAraciSec("depo durumu", { sorguIstendi: true, sahteAracCagrisi: false });
    expect(r.zorlanacakArac).toBe("parca_nerede");
  });

  it("'teklifleri listele' + sorguIstendi → kayit_listele, yönlendirmede Teklifler", () => {
    const r = zorlananAraciSec("teklifleri listele", { sorguIstendi: true, sahteAracCagrisi: false });
    expect(r.zorlanacakArac).toBe("kayit_listele");
    expect(r.aracYonlendirme).toContain("Teklifler");
  });

  it("'parçayı ekle' (işlem dalı, sorgu/sahte yok) → any", () => {
    const r = zorlananAraciSec("parçayı ekle", { sorguIstendi: false, sahteAracCagrisi: false });
    expect(r.zorlanacakArac).toBe("any");
  });
});

// DÜRÜSTLÜK NOTU (Adım 3a): Bu 3 vakanın anlamsal ölçüsü — "doğru tablo/araç seçildi mi" —
// artık saf fonksiyon testiyle ölçülemiyor, çünkü çözüm modele (gerçek Claude çağrısına) devredilecek.
// Ölçüt 3b'de tests/tabloSecim.integration.test.js'e taşınıyor (gerçek model + tool_choice ile).
// Devir tamamlanınca (3b), buradaki 3 it.fails HEDEF silinecek; saklanmıyor, hedef olarak duruyor.
describe("HEDEFLER — modele devredilince düzelecek", () => {
  // Bugünkü gerçek çıktı: "nerede" içerdiği için parca_nerede'ye düşüyor ama
  // aracYonlendirme "kaynak" parçasının İmalat tablosunda olduğuna dair hiçbir ipucu taşımıyor
  // (sabit metin: "parca_nerede aracını çağır (parcaNo parametresi ver)."). İdeal: yönlendirme
  // İmalat tablosuna işaret etmeli.
  it.fails("'kaynak parçası nerede' → yönlendirme İmalat tablosuna işaret etmeli (model fazında düzelecek)", () => {
    const r = zorlananAraciSec("kaynak parçası nerede", { sorguIstendi: true, sahteAracCagrisi: false });
    expect(r.zorlanacakArac).toBe("parca_nerede");
    expect(r.aracYonlendirme).toContain("İmalat");
  });

  // Bugünkü gerçek çıktı: " durum" eşleştiği için parca_nerede'ye düşüyor (zorlanacakArac: "parca_nerede").
  // İdeal: "sac levha" bir hammadde/stok sorgusu olduğundan Depo tablosuna yönlendirilmeli.
  it.fails("'sac levha durumu' → Depo tablosuna yönlendirilmeli (model fazında düzelecek)", () => {
    const r = zorlananAraciSec("sac levha durumu", { sorguIstendi: true, sahteAracCagrisi: false });
    expect(r.zorlanacakArac).toBe("kayit_listele");
    expect(r.aracYonlendirme).toContain("Depo");
  });

  // Bugünkü gerçek çıktı: tabloIpuclari.find ilk eşleşeni döndürüyor; "İmalat" girdisi listede
  // "Test" girdisinden önce olduğu için "imalat" kelimesi kazanıyor ve yönlendirme "İmalat" tablosunu
  // gösteriyor. İdeal: kullanıcı "test parçaları" dediği için Test tablosuna gitmeli.
  it.fails("'imalattaki test parçaları' → Test tablosuna yönlendirilmeli (model fazında düzelecek)", () => {
    const r = zorlananAraciSec("imalattaki test parçaları", { sorguIstendi: true, sahteAracCagrisi: false });
    expect(r.aracYonlendirme).toContain("Test");
  });
});

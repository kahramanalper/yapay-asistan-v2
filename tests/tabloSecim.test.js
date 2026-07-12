import { describe, it, expect } from "vitest";
import { zorlananAraciSec } from "@/lib/intent";

// ADIM 3b — DEĞİŞİKLİK NOTU:
// Bu dosyadaki eski "DEĞİŞMEZLER" testleri, zorlananAraciSec'in kendi içinde
// substring ile tablo TAHMİNİ yaptığı (tabloIpuclari + "nerede"/" durum" dalları)
// döneme aitti. 3b'de bu tahmin tamamen kaldırıldı: zorlananAraciSec artık sadece
// ARACI sabitliyor (kayit_listele / any), HANGİ TABLOya bakılacağına model karar
// veriyor (kayit_listele'nin tablo enum'u + açıklamaları üzerinden, bkz. tools.js).
// Bu yüzden "belirli bir tabloyu içeriyor mu" ya da "parca_nerede'ye mi düştü"
// gibi eski beklentiler saf fonksiyon seviyesinde artık ANLAMSIZ — bunlar gerçek
// model çağrısı gerektirir ve tests/tabloSecim.integration.test.js'e taşındı
// (CI'da ANTHROPIC_API_KEY ile koşuyor). Silinmedi, davranışı yeni sözleşmeye
// göre güncellendi: her sorgu/sahte-araç niyeti kayit_listele'ye sabitlenir,
// yönlendirme metni tablo adı SÖYLEMEZ, modele "sen seç" der.
describe("DEĞİŞMEZLER — hep yeşil kalmalı", () => {
  it("'parça nerede' + sorguIstendi → kayit_listele'ye sabitlenir (tablo seçimi modele bırakılır)", () => {
    const r = zorlananAraciSec("parça nerede", { sorguIstendi: true, sahteAracCagrisi: false });
    expect(r.zorlanacakArac).toBe("kayit_listele");
  });

  it("'bom listesini göster' + sorguIstendi → kayit_listele, yönlendirme tablo adı DAYATMAZ", () => {
    const r = zorlananAraciSec("bom listesini göster", { sorguIstendi: true, sahteAracCagrisi: false });
    expect(r.zorlanacakArac).toBe("kayit_listele");
    expect(r.aracYonlendirme).not.toContain("BOM");
    expect(r.aracYonlendirme.toLowerCase()).toContain("tablo");
  });

  it("'depo durumu' + sorguIstendi → kayit_listele (eski \" durum\" → parca_nerede dalı kaldırıldı)", () => {
    const r = zorlananAraciSec("depo durumu", { sorguIstendi: true, sahteAracCagrisi: false });
    expect(r.zorlanacakArac).toBe("kayit_listele");
  });

  it("'teklifleri listele' + sorguIstendi → kayit_listele, yönlendirme tablo adı DAYATMAZ", () => {
    const r = zorlananAraciSec("teklifleri listele", { sorguIstendi: true, sahteAracCagrisi: false });
    expect(r.zorlanacakArac).toBe("kayit_listele");
    expect(r.aracYonlendirme).not.toContain("Teklifler");
  });

  it("'parçayı ekle' (işlem dalı, sorgu/sahte yok) → any", () => {
    const r = zorlananAraciSec("parçayı ekle", { sorguIstendi: false, sahteAracCagrisi: false });
    expect(r.zorlanacakArac).toBe("any");
  });
});

// ESKİ "HEDEFLER" BLOĞU (3a'da yazılmıştı) KALDIRILDI — NEDEN:
// O blok, zorlananAraciSec'in saf fonksiyon seviyesinde "doğru tabloyu" üretmesini
// bekliyordu (ör. "kaynak parçası nerede" → yönlendirme "İmalat" içermeli). 3b'de
// tablo seçimi saf fonksiyondan tamamen çıkarıldığı için bu ölçüt burada artık
// üretilemez/anlamsız (yönlendirme metni artık HİÇBİR tablo adı içermiyor, hangi
// senaryo olursa olsun). Aynı senaryoların GERÇEK ölçütü zaten 3a'da
// tests/tabloSecim.integration.test.js'e taşınmıştı (gerçek model + tool_choice
// ile, tablo adı model çıktısından okunuyor) — o dosyadaki "HEDEFLER" bloğu bu
// devrin asıl cetveli ve CI'da koşacak.

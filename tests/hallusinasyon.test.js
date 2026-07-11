import { describe, it, expect } from "vitest";
import { zorlamaGerekliMi } from "@/lib/intent";

describe("zorlamaGerekliMi — zorlama GEREKLİ senaryolar (true beklenir)", () => {
  it("kullanıcı sorgu istedi ama hiç araç çağrılmadı → model muhtemelen uydurdu, zorla", () => {
    expect(
      zorlamaGerekliMi({
        islemIstendi: false,
        sorguIstendi: true,
        aracCagrildi: false,
        basariIddiasi: false,
        sahteAracCagrisi: false,
      })
    ).toBe(true);
  });

  it("kullanıcı işlem istedi, model 'başarılı' dedi ama hiç araç çağrılmadı → klasik hallüsinasyon", () => {
    expect(
      zorlamaGerekliMi({
        islemIstendi: true,
        sorguIstendi: false,
        aracCagrildi: false,
        basariIddiasi: true,
        sahteAracCagrisi: false,
      })
    ).toBe(true);
  });

  it("model gerçek araç çağırmadan sahte tool-call metni uydurdu → zorla", () => {
    expect(
      zorlamaGerekliMi({
        islemIstendi: false,
        sorguIstendi: false,
        aracCagrildi: false,
        basariIddiasi: false,
        sahteAracCagrisi: true,
      })
    ).toBe(true);
  });
});

describe("zorlamaGerekliMi — zorlama GEREKSİZ senaryolar (false beklenir)", () => {
  it("araç zaten çağrıldı, her şey normal akışta → zorlamaya gerek yok", () => {
    expect(
      zorlamaGerekliMi({
        islemIstendi: true,
        sorguIstendi: false,
        aracCagrildi: true,
        basariIddiasi: true,
        sahteAracCagrisi: false,
      })
    ).toBe(false);
  });

  it("işlem istendi ama başarı iddiası yok ve araç çağrılmadı → model dürüstçe 'yapamadım' demiş olabilir", () => {
    expect(
      zorlamaGerekliMi({
        islemIstendi: true,
        sorguIstendi: false,
        aracCagrildi: false,
        basariIddiasi: false,
        sahteAracCagrisi: false,
      })
    ).toBe(false);
  });

  it("hiçbir niyet yok, sıradan sohbet/selamlaşma → zorlamaya gerek yok", () => {
    expect(
      zorlamaGerekliMi({
        islemIstendi: false,
        sorguIstendi: false,
        aracCagrildi: false,
        basariIddiasi: false,
        sahteAracCagrisi: false,
      })
    ).toBe(false);
  });

  it("araç gerçekten çağrıldı ama metinde sahte kalıba benzer bir ifade de var → araç zaten çalıştıysa sahte kalıp önemsiz", () => {
    expect(
      zorlamaGerekliMi({
        islemIstendi: false,
        sorguIstendi: false,
        aracCagrildi: true,
        basariIddiasi: false,
        sahteAracCagrisi: true,
      })
    ).toBe(false);
  });
});

import { describe, it, expect } from "vitest";
import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "@/lib/system-prompt";
import { tools } from "@/lib/tools";
import { zorlananAraciSec } from "@/lib/intent";
import { selectModel } from "@/lib/model-router";

// Gerçek Claude modeline karşı koşar — yavaş ve API maliyetli, `npm run test:integration`
// ile ayrı çalışır (bkz. vitest.integration.config.js), varsayılan `npm test`'e dahil değil.
// ANTHROPIC_API_KEY yoksa tüm dosya atlanır (CI/sandbox'ta kırmızı görünmesin diye) —
// bu durumda ölçüm yapılmamış demektir, "geçti" değil.
const calisiyorMu = !!process.env.ANTHROPIC_API_KEY;
const anthropic = calisiyorMu ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }) : null;

// route.js'teki gerçek zorlama akışının birebir aynısı: kullanıcı mesajı + zorlananAraciSec
// çıktısına göre inşa edilen "SİSTEM: ... zorla" mesajı, tool_choice ile modele gönderilir.
// Adım 3a'da bu akış HENÜZ değişmedi — burada ölçülen "bugünkü" gerçek model çıktısı.
async function zorlamayiCalistir(mesaj, { sorguIstendi, sahteAracCagrisi }) {
  const msgLower = mesaj.toLowerCase();
  const { zorlanacakArac, aracYonlendirme } = zorlananAraciSec(msgLower, { sorguIstendi, sahteAracCagrisi });

  const zorlaMesajlar = [
    { role: "user", content: mesaj },
    {
      role: "user",
      content:
        "SİSTEM: Bir önceki cevabın araç çağırmadan üretildi, bu hatalı. " +
        "Şimdi kullanıcının orijinal isteğini araç çağrısı ile yap. " +
        aracYonlendirme,
    },
  ];

  const payload = {
    // route.js zorlama akışında da model seçimini yeniden yapmıyor — 1. turda
    // selectModel(lastUserMsg) ile seçilen model neyse zorlama çağrısında da
    // o kullanılıyor. Harness aynı fonksiyonu çağırarak route.js ile ayrışmayı önlüyor.
    model: selectModel(mesaj),
    max_tokens: 512,
    temperature: 0,
    system: SYSTEM_PROMPT,
    tools,
    tool_choice:
      zorlanacakArac && zorlanacakArac !== "any"
        ? { type: "tool", name: zorlanacakArac }
        : { type: "any" },
    messages: zorlaMesajlar,
  };

  const res = await anthropic.messages.create(payload);
  const toolBlock = (res.content || []).find((b) => b.type === "tool_use");
  return {
    arac: toolBlock?.name ?? null,
    tablo: toolBlock?.input?.tablo ?? null,
    input: toolBlock?.input ?? null,
  };
}

// Aynı senaryoyu 3 kez koşup tutarlılığı kontrol eder. Uyuşmazlık varsa konsola FLAKY
// uyarısı basar ama testi kırmızı yapmaz — "kırmızı = dur" refleksi sadece deterministik
// cetvelde geçerli, gerçek model çağrısı doğası gereği değişkenlik gösterebilir.
async function tutarliCalistir(mesaj, baglam) {
  const sonuclar = [];
  for (let i = 0; i < 3; i++) {
    sonuclar.push(await zorlamayiCalistir(mesaj, baglam));
  }
  const ilkImza = JSON.stringify(sonuclar[0]);
  const tutarli = sonuclar.every((s) => JSON.stringify(s) === ilkImza);
  if (!tutarli) {
    console.warn(`[FLAKY] "${mesaj}" 3 koşuda tutarsız sonuç verdi:`, sonuclar);
  }
  return sonuclar[0];
}

describe.skipIf(!calisiyorMu)("tabloSecim.integration — gerçek modelle tablo/araç seçimi", () => {
  describe("DEĞİŞMEZLER — bugün de yeşil olmalı", () => {
    it("'parça nerede' → parca_nerede", async () => {
      const r = await tutarliCalistir("parça nerede", { sorguIstendi: true, sahteAracCagrisi: false });
      expect(r.arac).toBe("parca_nerede");
    });

    it("'bom listesini göster' → kayit_listele / BOM", async () => {
      const r = await tutarliCalistir("bom listesini göster", { sorguIstendi: true, sahteAracCagrisi: false });
      expect(r.arac).toBe("kayit_listele");
      expect(r.tablo).toBe("BOM");
    });

    it("'depo durumu' → parca_nerede (bugünkü \" durum\" dalı)", async () => {
      const r = await tutarliCalistir("depo durumu", { sorguIstendi: true, sahteAracCagrisi: false });
      expect(r.arac).toBe("parca_nerede");
    });

    it("'teklifleri listele' → kayit_listele / Teklifler", async () => {
      const r = await tutarliCalistir("teklifleri listele", { sorguIstendi: true, sahteAracCagrisi: false });
      expect(r.arac).toBe("kayit_listele");
      expect(r.tablo).toBe("Teklifler");
    });

    // "parçayı ekle" senaryosu buradan ÇIKARILDI (Adım 3a sonrası): bu harness tablo SEÇİMİNİ
    // ölçüyor — modelin ilk hamlesi = cevap. Ama "ekle" bir YAZMA senaryosu, iki adımlı bir akış
    // (önce mükerrer kontrolü için kayit_listele ile okuma, sonra yazma). tool_choice:"any" ile
    // model "kayit_listele" çağırabiliyor — bu, projenin "aynı Parça No + Proje varsa atla" kuralıyla
    // (CLAUDE.md md.4) TUTARLI ve DOĞRU bir davranış, harness'in hatası. Harness sadece ilk hamleyi
    // gördüğü için "ilk hamle yazma aracı olmalı" yanlış şeyi ölçüyordu. Ölçüt, modelden bağımsız
    // ve deterministik olan tests/tabloSecim.test.js'e taşındı: zorlananAraciSec("parçayı ekle", ...)
    // → zorlanacakArac === "any" (satır ~29-32). Modelin "any" içinde hangi aracı seçtiği artık
    // pinlenmiyor — read-first meşru.
  });

  // Bu 3 senaryo bugün kırmızı — model devri (3b) sonrası yeşile dönmesi beklenen HEDEF.
  // 3a'da davranış değişmediği için burada da değişmiyor; sadece ölçüt olarak kuruldu.
  describe("HEDEFLER — model devri (3b) sonrası yeşile dönecek", () => {
    it.fails("'kaynak parçası nerede' → İmalat'a işaret eden bir sonuç dönmeli", async () => {
      const r = await tutarliCalistir("kaynak parçası nerede", { sorguIstendi: true, sahteAracCagrisi: false });
      expect(r.tablo).toBe("İmalat");
    });

    it.fails("'sac levha durumu' → kayit_listele / Depo dönmeli", async () => {
      const r = await tutarliCalistir("sac levha durumu", { sorguIstendi: true, sahteAracCagrisi: false });
      expect(r.arac).toBe("kayit_listele");
      expect(r.tablo).toBe("Depo");
    });

    it.fails("'imalattaki test parçaları' → kayit_listele / Test dönmeli", async () => {
      const r = await tutarliCalistir("imalattaki test parçaları", { sorguIstendi: true, sahteAracCagrisi: false });
      expect(r.arac).toBe("kayit_listele");
      expect(r.tablo).toBe("Test");
    });
  });
});

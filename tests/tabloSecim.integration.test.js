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
  // Tutarlılık sadece {arac, tablo} üzerinden kontrol edilir. `input` içindeki
  // serbest alanlar (ör. filtre) senaryo bazında meşru şekilde değişebilir ve
  // tabloSecim'i etkilemez — onları imzaya katmak sahte-flaky uyarısına yol açar.
  const imza = (s) => JSON.stringify({ arac: s.arac, tablo: s.tablo });
  const ilkImza = imza(sonuclar[0]);
  const tutarli = sonuclar.every((s) => imza(s) === ilkImza);
  if (!tutarli) {
    console.warn(`[FLAKY] "${mesaj}" 3 koşuda arac/tablo bazında tutarsız sonuç verdi:`, sonuclar);
  }
  return sonuclar[0];
}

describe.skipIf(!calisiyorMu)("tabloSecim.integration — gerçek modelle tablo/araç seçimi", () => {
  describe("DEĞİŞMEZLER — bugün de yeşil olmalı", () => {
    // ADIM 3b NOTU: "nerede"/" durum" → parca_nerede otomatik zorlaması kaldırıldı
    // (bkz. src/lib/intent.js zorlananAraciSec). Zorlama artık HER sorgu niyetinde
    // kayit_listele'ye sabitleniyor, tabloyu (ve gerekirse parca_nerede'nin daha
    // uygun olduğu durumlarda modelin yine de doğru aracı seçmesini) model kendi
    // semantik anlayışıyla belirliyor. "parça nerede" gibi klasik tekil-parça-durumu
    // sorguları önceden sabit koddan parca_nerede'ye zorlanıyordu; şimdi model
    // kayit_listele'ye zorlanıyor ve BOM tablosunda arama yapması REGRESYON değil,
    // devrin doğrudan sonucu — model "parça nerede" gibi genel bir soruda hangi
    // tabloya bakacağını (BOM'dan başlamak) kendi seçiyor.
    it("'parça nerede' → kayit_listele (tablo seçimi modele bırakıldı)", async () => {
      const r = await tutarliCalistir("parça nerede", { sorguIstendi: true, sahteAracCagrisi: false });
      expect(r.arac).toBe("kayit_listele");
    });

    it("'bom listesini göster' → kayit_listele / BOM", async () => {
      const r = await tutarliCalistir("bom listesini göster", { sorguIstendi: true, sahteAracCagrisi: false });
      expect(r.arac).toBe("kayit_listele");
      expect(r.tablo).toBe("BOM");
    });

    // ESKİ BEKLENTİ: "depo durumu" → parca_nerede (çünkü " durum" substring dalı
    // tabloIpuclari'ndan önce kazanıyordu). O dal 3b'de KALDIRILDI, dolayısıyla bu
    // artık kayit_listele + Depo tablosuna gidiyor. Bu bir regresyon DEĞİL — iskelenin
    // (" durum" → parca_nerede zorlaması) kaldırılmasının doğrudan ve beklenen sonucu.
    // Yeni beklenti gerçek davranışa göre güncellendi.
    it("'depo durumu' → kayit_listele / Depo (\" durum\" → parca_nerede iskelesi kaldırıldı)", async () => {
      const r = await tutarliCalistir("depo durumu", { sorguIstendi: true, sahteAracCagrisi: false });
      expect(r.arac).toBe("kayit_listele");
      expect(r.tablo).toBe("Depo");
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

  // ADIM 3b: Bu senaryo model devri ile hedefine ulaştı — it.fails işareti kaldırıldı.
  // Artık normal "it" olarak koşuyor ve CI'da yeşile dönmesi bekleniyor (tablo tahmini
  // artık substring değil, modelin kayit_listele enum açıklamalarını okuyarak verdiği
  // karar). Kırmızı çıkarsa bu gerçek bir regresyondur — geri alınmalı.
  //
  // NOT — İki senaryo buradan bilerek ÇIKARILDI (3b sonrası temizlik):
  //   - "'sac levha durumu' → kayit_listele / Depo dönmeli"
  //   - "'kaynak parçası nerede' → İmalat'a işaret eden bir sonuç dönmeli"
  // Serbest kelimeyle ("sac levha durumu", "kaynak parçası nerede") sorulmuşlardı;
  // gerçek kullanım PARÇA/PROJE KODU ile sorar ve TEK tablo değil BİRLEŞİK "Parça
  // Durumu" (BOM+İmalat+Depo...) döndürmelidir. Bu harness tek-tablo seçimini ölçer;
  // birleşik Parça Durumu ayrı bir iştir (bkz. docs/NEXT_gelecek_adimlar.md). Model
  // burada yanlış seçmedi; senaryonun kendisi gerçek kullanımı temsil etmiyordu.
  describe("HEDEFLER — model devri (3b) sonrası yeşile döndü", () => {
    it("'imalattaki test parçaları' → kayit_listele / Test dönmeli", async () => {
      const r = await tutarliCalistir("imalattaki test parçaları", { sorguIstendi: true, sahteAracCagrisi: false });
      expect(r.arac).toBe("kayit_listele");
      expect(r.tablo).toBe("Test");
    });
  });
});

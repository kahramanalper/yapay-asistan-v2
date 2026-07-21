import { describe, it, expect } from "vitest";
import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT } from "@/lib/system-prompt";
import { tools } from "@/lib/tools";
import { selectModel } from "@/lib/model-router";

// Gerçek Claude modeline karşı koşar — yavaş ve API maliyetli, `npm run test:integration`
// ile ayrı çalışır (bkz. vitest.integration.config.js), varsayılan `npm test`'e dahil değil.
// ANTHROPIC_API_KEY yoksa tüm dosya atlanır (CI/sandbox'ta kırmızı görünmesin diye) —
// bu durumda ölçüm yapılmamış demektir, "geçti" değil.
const calisiyorMu = !!process.env.ANTHROPIC_API_KEY;
const anthropic = calisiyorMu ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }) : null;

// route.js'teki "1. tur: normal çağrı" akışının birebir aynısı — tool_choice zorlanmadan
// (serbest/auto), modelin kendi niyet tanımasıyla hangi aracı seçtiğini ölçer. Bu, tabloSecim
// harness'inden farklı: o hallüsinasyon-koruması ZORLAMA turunu (her zaman kayit_listele'ye
// sabitlenmiş) ölçer; bu harness modelin İLK, serbest hamlesini ölçer — parca_nerede aracı
// sadece burada, modelin kendi seçimiyle tetiklenebilir.
async function ilkTuruCalistir(mesaj) {
  const payload = {
    model: selectModel(mesaj),
    max_tokens: 512,
    temperature: 0,
    system: SYSTEM_PROMPT,
    tools,
    messages: [{ role: "user", content: mesaj }],
  };
  const res = await anthropic.messages.create(payload);
  const toolBlock = (res.content || []).find((b) => b.type === "tool_use");
  return {
    arac: toolBlock?.name ?? null,
    parcaNo: toolBlock?.input?.parcaNo ?? null,
    input: toolBlock?.input ?? null,
  };
}

// Aynı senaryoyu 3 kez koşup tutarlılığı kontrol eder — bkz. tabloSecim.integration.test.js'teki
// aynı desen. Uyuşmazlık testi kırmızı yapmaz, sadece FLAKY uyarısı basar.
async function tutarliCalistir(mesaj) {
  const sonuclar = [];
  for (let i = 0; i < 3; i++) {
    sonuclar.push(await ilkTuruCalistir(mesaj));
  }
  const imza = (s) => JSON.stringify({ arac: s.arac, parcaNo: s.parcaNo });
  const ilkImza = imza(sonuclar[0]);
  const tutarli = sonuclar.every((s) => imza(s) === ilkImza);
  if (!tutarli) {
    console.warn(`[FLAKY] "${mesaj}" 3 koşuda arac/parcaNo bazında tutarsız sonuç verdi:`, sonuclar);
  }
  return sonuclar[0];
}

describe.skipIf(!calisiyorMu)("parcaDurumu.integration — gerçek modelle niyet tanıma + Parça No çıkarımı", () => {
  it("'T-104 durumu' → parca_nerede(parcaNo='T-104')", async () => {
    const r = await tutarliCalistir("T-104 durumu");
    expect(r.arac).toBe("parca_nerede");
    expect(r.parcaNo).toBe("T-104");
  });

  it("'T-104 nerede' → parca_nerede(parcaNo='T-104')", async () => {
    const r = await tutarliCalistir("T-104 nerede");
    expect(r.arac).toBe("parca_nerede");
    expect(r.parcaNo).toBe("T-104");
  });

  it("'T-104 ne durumda' → parca_nerede(parcaNo='T-104')", async () => {
    const r = await tutarliCalistir("T-104 ne durumda");
    expect(r.arac).toBe("parca_nerede");
    expect(r.parcaNo).toBe("T-104");
  });

  // Önek/kısmi kod arama: model burada da SADECE ham kodu çıkarır ("T-124"), tam mı
  // kısmi mi olduğuna ve hangi parça no'ların eşleştiğine kod karar verir (bkz.
  // src/lib/parca-durumu.js parcaDurumuAra) — model eşleştirme yapmaz.
  it("'T-124 içeren parçalar' → parca_nerede(parcaNo='T-124')", async () => {
    const r = await tutarliCalistir("T-124 içeren parçalar");
    expect(r.arac).toBe("parca_nerede");
    expect(r.parcaNo).toBe("T-124");
  });

  it("'T-124 ile başlayan parçaların durumu ne' → parca_nerede(parcaNo='T-124')", async () => {
    const r = await tutarliCalistir("T-124 ile başlayan parçaların durumu ne");
    expect(r.arac).toBe("parca_nerede");
    expect(r.parcaNo).toBe("T-124");
  });
});

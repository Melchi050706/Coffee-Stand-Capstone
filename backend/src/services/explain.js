const L = { sweet: 'manis', balanced: 'seimbang', bitter: 'pahit', sour: 'asam' };
const template = (m) => ({
  text: `Cocok kalau kamu cari rasa ${L[m.taste_profile] || 'seimbang'} dengan suhu ${m.temperature_type === 'both' ? 'panas maupun dingin' : m.temperature_type === 'iced' ? 'dingin' : 'panas'}. Kafeinnya ${['', 'rendah', 'sedang', 'tinggi'][m.caffeine_level]}, pas dengan pilihanmu.`,
  provider: 'template',
  model: '-'
});

const callGemini = async (model, prompt, apiKey) => {
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': apiKey
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 150
        }
      })
    }
  );

  if (!r.ok) {
    const detail = await r.text();
    throw new Error(`gemini ${r.status} (${model}): ${detail}`);
  }

  const j = await r.json();
  return {
    text: j.candidates[0].content.parts[0].text.trim(),
    provider: 'gemini',
    model
  };
};

const gemini = async (m, p) => {
  const primary = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
  const models = [...new Set([primary, 'gemini-3.5-flash-lite', 'gemini-flash-latest'])];
  const apiKey = process.env.GEMINI_API_KEY.trim();
  const prompt = `Kamu barista Coffee Stand. Jelaskan 1-2 kalimat santai (bahasa Indonesia, pakai "kamu") kenapa "${m.name}" cocok untuk preferensi rasa=${p.taste}, kafein=${p.caffeine}, suhu=${p.temperature}. Fakta menu: rasa ${m.taste_profile}, kafein ${m.caffeine_level}/3, suhu ${m.temperature_type}. Jangan mengarang bahan. Contoh gaya: "Cocok kalau kamu suka rasa manis yang lembut, tapi tidak mau terlalu melek."`;

  let lastErr;
  for (const model of models) {
    try {
      return await callGemini(model, prompt, apiKey);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
};

export async function explain(menu, prefs) {
  if (process.env.GEMINI_API_KEY) {
    try {
      return await gemini(menu, prefs);
    } catch (e) {
      console.warn('Penjelasan AI gagal, pakai template:', e.message);
    }
  }
  return template(menu);
}
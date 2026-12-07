// Smart naming for the order apps: fixes spelling and translates by meaning (ar / fr / en)
// using Gemini through Firebase AI Logic. Needs AI Logic turned on in the Firebase console.
const V = '13.4.0';
let modelP = null;
async function getModel() {
  if (!modelP) modelP = (async () => {
    const { initializeApp, getApps } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
    const { getAI, getGenerativeModel, GoogleAIBackend } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-ai.js`);
    const app = getApps().find(a => a.name === 'ai') || initializeApp(window.FIREBASE_CONFIG, 'ai');
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    return getGenerativeModel(ai, { model: 'gemini-3.5-flash-lite', generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } });
  })();
  try { return await modelP; } catch (e) { modelP = null; throw e; }
}
// kind: 'item' (a stock item name) or 'prep' (a short kitchen/bar task)
window.aiTranslate = async function (text, kind) {
  const model = await getModel();
  const what = kind === 'prep'
    ? 'a short preparation task written by restaurant kitchen or bar staff'
    : 'the name of a stock item in a restaurant kitchen or bar (an ingredient, drink or supply)';
  const prompt = `You help a restaurant in France run by Arabic speakers. The text below is ${what}. It may be in Arabic (often Levantine dialect), French or English, and may contain spelling mistakes.
1. Work out what it means and fix any spelling mistakes, keeping the original language.
2. Translate it by meaning, not word for word, into Arabic, French and English, using the words a restaurant would really use (for example طماطم -> tomates / tomatoes, بندورة -> tomates / tomatoes). Keep it short, like a line on a stock sheet. Keep numbers and quantities.
3. Pick its category, one of: veg (vegetables, fruit, herbs), meat (meat, chicken, fish), dairy (milk, yogurt, cheese, cream), spices (spices, salt, sauces, condiments), food (other food supplies: bread, rice, flour, sugar, oil, pickles, chocolate), cleaning (cleaning products), other.
Reply with JSON only: {"fixed":"...","ar":"...","fr":"...","en":"...","cat":"..."}
Text: ${JSON.stringify(String(text).slice(0, 200))}`;
  const res = await model.generateContent(prompt);
  const raw = res.response.text();
  const j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
  const clean = v => (typeof v === 'string' ? v.trim().slice(0, 120) : '');
  const out = { fixed: clean(j.fixed) || String(text).trim(), names: {} };
  for (const l of ['ar', 'fr', 'en']) { const v = clean(j[l]); if (v) out.names[l] = v; }
  if (['veg','meat','dairy','spices','food','cleaning','other'].includes(j.cat)) out.cat = j.cat;
  return out;
};

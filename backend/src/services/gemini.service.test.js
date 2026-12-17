const assert = require('node:assert/strict');
const { afterEach, test } = require('node:test');

const originalFetch = global.fetch;
const originalApiKey = process.env.GEMINI_API_KEY;
const originalModel = process.env.GEMINI_MODEL;
const originalWarn = console.warn;

const { generateGeminiReply } = require('./gemini.service');

afterEach(() => {
  global.fetch = originalFetch;
  console.warn = originalWarn;
  if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalApiKey;
  if (originalModel === undefined) delete process.env.GEMINI_MODEL;
  else process.env.GEMINI_MODEL = originalModel;
});

test('falls back to the next unique model and joins visible response parts', async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  process.env.GEMINI_MODEL = 'gemini-3.5-flash-lite';
  const requestedModels = [];
  const payloads = [];
  console.warn = () => {};
  global.fetch = async (url, options) => {
    requestedModels.push(new URL(url).pathname.match(/models\/([^:]+):/)?.[1]);
    payloads.push(JSON.parse(options.body));
    if (requestedModels.length === 1) {
      return { ok: false, status: 503, text: async () => 'temporarily unavailable' };
    }
    return {
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                { text: 'internal reasoning', thought: true },
                { text: '  Hola' },
                { text: ' HALO  ' },
              ],
            },
          },
        ],
      }),
    };
  };

  const reply = await generateGeminiReply('Ayuda');

  assert.equal(reply, 'Hola HALO');
  assert.deepEqual(requestedModels, ['gemini-3.5-flash-lite', 'gemini-3.5-flash']);
  assert.equal(payloads[0].generationConfig.maxOutputTokens, 800);
});

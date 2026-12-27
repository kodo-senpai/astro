// Worker API client (chat + TTS). NVIDIA key stays on Cloudflare.
export function apiBase() {
  return (window.ASTRO_CONFIG?.apiBase || '').replace(/\/+$/, '');
}

function headers(extra = {}) {
  return {
    'Content-Type': 'application/json',
    'X-Astro-Client': window.ASTRO_CONFIG?.clientGuard || 'astro-pwa-v1',
    ...extra
  };
}

async function requestChat(payload, timeoutMs = 78000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(apiBase() + '/api/chat', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data?.reply) {
      const code = data?.error || 'http_' + resp.status;
      const messages = {
        rate_limited: 'थोड़ी देर रुकिए — अभी बहुत सारे सवाल आ रहे हैं। एक मिनट बाद फिर पूछें।',
        brain_timeout: 'जवाब आने में देरी हुई। कृपया एक बार फिर कोशिश करें।',
        brain_unavailable: 'अभी ज्ञान-सेवा उपलब्ध नहीं है। कृपया थोड़ी देर बाद फिर पूछें।',
        network: 'इंटरनेट कनेक्शन जाँचें और फिर कोशिश करें।'
      };
      const err = new Error(messages[code] || data?.message || 'जवाब नहीं मिल सका। कृपया फिर कोशिश करें।');
      err.code = code;
      throw err;
    }
    return data;
  } catch (e) {
    if (e.name === 'AbortError') {
      const err = new Error('जवाब आने में बहुत देर हो रही है। कृपया छोटा सवाल या दोबारा कोशिश करें।');
      err.code = 'timeout';
      throw err;
    }
    if (e instanceof TypeError) {
      const err = new Error('इंटरनेट कनेक्शन नहीं मिला। ऑनलाइन होकर फिर कोशिश करें।');
      err.code = 'network';
      throw err;
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

export async function callChat({ messages, context = '', mode = 'chat', focus = '', deep = false, lang = '' }) {
  return requestChat({ messages, context, mode, focus, deep, lang });
}

export async function generateReading({ mode, context, focus = '', lang = '' }) {
  const userPrompt = mode === 'chat'
    ? (focus || 'Give me a calm, clear reading from this context.')
    : 'Please give this reading now based on the computed context above. Follow the task mode, use exact values, and speak in my language (Hindi/Hinglish replies in Devanagari).';
  return requestChat({
    messages: [{ role: 'user', content: userPrompt }],
    context, mode, focus, deep: true, lang
  });
}

export async function fetchTTS(text) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 22000);
  try {
    const url = apiBase() + '/api/tts?text=' + encodeURIComponent(text);
    const resp = await fetch(url, {
      method: 'GET',
      headers: { 'X-Astro-Client': window.ASTRO_CONFIG?.clientGuard || 'astro-pwa-v1' },
      signal: ctrl.signal
    });
    if (!resp.ok) throw new Error('tts_http_' + resp.status);
    const blob = await resp.blob();
    if (!blob || blob.size < 400) throw new Error('tts_empty');
    return blob;
  } finally {
    clearTimeout(timer);
  }
}

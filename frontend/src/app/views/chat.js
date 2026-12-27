// AI chat view: streaming-style synced voice, full chart context, mic input (web + APK bridge).
import { esc, icon, mdToHtml, toast, confirmDialog } from '../ui.js';
import { callChat } from '../ai.js';
import { getChat, saveChat, clearChat, getSettings, updateSettings } from '../store.js';
import { buildReadingContext } from '../ephemeris.js';
import { speakSynced, stopSpeaking, unlockAudio, cleanForSpeech } from '../voice.js';
import { playSfx } from '../sfx.js';
import { getLang, T } from '../i18n.js';

const SUGGESTIONS = {
  en: [
    'How will today go for me?',
    'What is the right next step for my career?',
    'Which planet is strongest in my birth chart?',
    'What should I keep in mind in relationships?',
    'What does the current Dasha mean for me?',
    'What care should I take with money and savings?'
  ],
  hi: [
    'आज का दिन मेरे लिए कैसा रहेगा?',
    'करियर के लिए अगला सही कदम क्या हो?',
    'मेरी कुंडली का सबसे मजबूत ग्रह कौन सा है?',
    'रिश्तों में मुझे किस बात का ध्यान रखना चाहिए?',
    'अभी चल रही दशा का मेरे लिए क्या अर्थ है?',
    'धन और बचत को लेकर क्या सावधानी रखूँ?'
  ]
};

// Roman Hinglish / Hindi detection for the user's message. When the user writes Hindi or
// Hinglish, the reply language becomes Hindi even if the UI is in English.
const HINGLISH_RE = /(?:^|[^a-z])(kaise|kaisa|kaisi|kya|kyu|kyun|kab|kahan|kaun|kitna|kitni|acha|achha|hai|hain|hoon|nahi|nahin|mera|meri|mere|mujhe|aaj|abhi|batao|bata|karo|kare|hoga|hogi|rahega|rahegi|janm|tareekh|shadi|shaadi|vivah|pyaar|paisa|paise|rishta|rishte|upay|labh|nuksan|sade|sati|swasthya|padhai|naukri|vyapar|milaan|kundali|kundli|rashi|lagna|lagan|muhurat|krodh|zindagi|jeevan|sapna|sapne|dikkat|pareshan|namaste|namaskar|pranam)(?:[^a-z]|$)/i;
function looksLikeHindi(text) {
  const t = String(text || '');
  if (/[\u0900-\u097F]/.test(t)) return true;
  return HINGLISH_RE.test(t);
}

const AVATAR = '/app/assets/img/astro-avatar.webp';

function userBubbleHtml(m) {
  return `<div class="msg user"><div class="msg-body"><div class="bubble">${esc(m.content).replace(/\n/g, '<br>')}</div></div></div>`;
}
function astroBubbleHtml(m, idx) {
  if (m.role === 'user') return userBubbleHtml(m);
  return `<div class="msg astro ${m.error ? 'err' : ''}">
    <div class="msg-avatar"><img src="${AVATAR}" alt="MyDivineAstro" width="36" height="36" loading="lazy"></div>
    <div class="msg-body">
      <div class="ai-text bubble">${mdToHtml(m.content)}</div>
      ${m.error ? '' : `<div class="msg-tools"><button type="button" class="mini-btn" data-replay-msg="${idx}">${icon('volume')} सुनें</button><span class="msg-model">${esc(m.model || 'MyDivineAstro')}</span></div>`}
    </div>
  </div>`;
}
function introHtml(name) {
  return `<div class="chat-intro" id="chatIntro">
    <div class="intro-char"><span class="intro-glow"></span><img src="/app/assets/img/tarot-mage.webp" alt="MyDivineAstro — tarot mage" width="816" height="692"></div>
    <h2>${T('Hello', 'नमस्ते')}${name ? ', ' + esc(name) : ''}. ${T("I'm MyDivineAstro.", 'मैं MyDivineAstro हूँ.')}</h2>
    <p>${T('Your birth chart, panchang, transits and dasha — I have all of it. Ask me in English, Hindi or Hinglish. I will answer calmly and clearly, and read every reply aloud too.', 'आपकी जन्म कुंडली, पंचांग, गोचर और दशा — सब मेरे पास है। आप हिंदी, Hinglish या English में पूछें। मैं शांति से, सीधी बात कहूँगा और हर जवाब आवाज़ में भी सुनाऊँगा।')}</p>
    <div class="suggestions">
      ${SUGGESTIONS[getLang()].map((s) => `<button type="button" class="suggestion" data-prompt="${esc(s)}">${esc(s)}</button>`).join('')}
    </div>
  </div>`;
}

export async function render(ctx) {
  const d = await ctx.ensureData();
  const p = d.profile;
  const chat = getChat(p);
  const settings = getSettings();
  return `<div class="chat-shell">
    <div class="chat-top">
      <div class="chat-who">
        <div class="chat-avatar"><img src="${AVATAR}" alt="MyDivineAstro" width="48" height="48"></div>
        <div><strong>MyDivineAstro</strong><small><span class="online-dot"></span> शांत · वीर · भरोसेमंद · हिंदी / English</small></div>
      </div>
      <div class="chat-top-actions">
        <button type="button" class="voice-chip ${settings.voice ? 'on' : ''}" id="chatVoiceToggle" aria-pressed="${settings.voice}">${icon(settings.voice ? 'volume' : 'volumeOff')}<span>${settings.voice ? 'आवाज़ चालू' : 'आवाज़ बंद'}</span></button>
        <button type="button" class="icon-btn" id="chatStop" aria-label="आवाज़ रोकें" title="आवाज़ रोकें">${icon('stop')}</button>
        <button type="button" class="icon-btn" id="chatClear" aria-label="चैट साफ़ करें" title="चैट साफ़ करें">${icon('trash')}</button>
      </div>
    </div>
    <div class="chat-messages" id="chatMessages">
      ${chat.messages.length ? chat.messages.map((m, i) => astroBubbleHtml(m, i)).join('') : introHtml(p.name)}
    </div>
    <form class="chat-composer" id="chatForm" autocomplete="off">
      <button type="button" class="mic-btn" id="chatMic" aria-label="बोलकर पूछें" title="बोलकर पूछें">${icon('mic')}</button>
      <textarea id="chatInput" rows="1" maxlength="3000" placeholder="अपना सवाल लिखें… (हिंदी, Hinglish या English)" aria-label="अपना सवाल"></textarea>
      <button type="submit" class="send-btn" id="chatSend" aria-label="भेजें">${icon('send')}</button>
    </form>
    <div class="chat-foot">MyDivineAstro मार्गदर्शन देता है, भाग्य तय नहीं करता · स्वास्थ्य/कानूनी/धन के गंभीर मामलों में विशेषज्ञ से मिलें</div>
  </div>`;
}

export function mount(ctx, root) {
  const profile = ctx.getProfile();
  if (!profile) return;
  const chat = getChat(profile);
  const history = chat.messages.filter((m) => m && typeof m.content === 'string').map((m) => ({ role: m.role, content: m.content, error: !!m.error, model: m.model || '' }));
  const msgsEl = root.querySelector('#chatMessages');
  const form = root.querySelector('#chatForm');
  const input = root.querySelector('#chatInput');
  const sendBtn = root.querySelector('#chatSend');
  const micBtn = root.querySelector('#chatMic');
  let busy = false;
  let micOn = false;
  let recognition = null;
  let contextPromise = null;

  function scrollBottom() {
    if (!msgsEl) return;
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }
  scrollBottom();

  function hideIntro() { const intro = msgsEl.querySelector('#chatIntro'); if (intro) intro.remove(); }

  function autosize() {
    input.style.height = 'auto';
    input.style.height = Math.min(132, Math.max(44, input.scrollHeight)) + 'px';
  }
  input.addEventListener('input', autosize);

  function setBusy(v) {
    busy = v;
    sendBtn.disabled = v;
    input.disabled = v;
    root.querySelector('#chatForm')?.classList.toggle('busy', v);
  }

  async function getContext() {
    if (contextPromise) return contextPromise;
    contextPromise = (async () => {
      try {
        const d = ctx.lastData() || await ctx.ensureData();
        return buildReadingContext(d.chart, { panchang: d.panchang, transits: d.transits, dasha: d.dasha, lalkitab: d.lalkitab });
      } catch (_e) { return ''; }
    })();
    return contextPromise;
  }

  function appendUser(text) {
    hideIntro();
    const el = document.createElement('div');
    el.className = 'msg user';
    el.innerHTML = `<div class="msg-body"><div class="bubble">${esc(text).replace(/\n/g, '<br>')}</div></div>`;
    msgsEl.appendChild(el);
    scrollBottom();
  }

  function appendAstroThinking() {
    const el = document.createElement('div');
    el.className = 'msg astro thinking';
    el.innerHTML = `<div class="msg-avatar"><img src="${AVATAR}" alt="MyDivineAstro" width="36" height="36"></div>
      <div class="msg-body"><div class="ai-text bubble"><span class="thinking-label">${esc(T('Reading the planets…', 'ग्रह देख रहा हूँ'))}</span><span class="typing-dots"><i></i><i></i><i></i></span></div><div class="msg-tools" hidden><button type="button" class="mini-btn" data-replay>${icon('volume')} सुनें</button><span class="msg-model"></span></div></div>`;
    msgsEl.appendChild(el);
    scrollBottom();
    return el;
  }

  function wireReplay(el, reply, model) {
    const tools = el.querySelector('.msg-tools');
    if (!tools) return;
    tools.hidden = false;
    const modelEl = tools.querySelector('.msg-model');
    if (modelEl) modelEl.textContent = model || 'MyDivineAstro';
    const btn = tools.querySelector('[data-replay]');
    if (btn) btn.addEventListener('click', () => {
      stopSpeaking(); unlockAudio();
      const textEl = el.querySelector('.ai-text');
      speakSynced(reply, textEl, { render: mdToHtml, onChunk: scrollBottom });
    });
  }

  async function send(textRaw) {
    const text = String(textRaw || '').trim();
    if (!text || busy) return;
    unlockAudio();
    stopSpeaking();
    playSfx('tap');
    setBusy(true);
    input.value = ''; autosize();
    appendUser(text);
    const apiMessages = history.filter((m) => !m.error && m.content.trim()).slice(-16).map((m) => ({ role: m.role, content: m.content }));
    apiMessages.push({ role: 'user', content: text });
    history.push({ role: 'user', content: text });
    const thinkEl = appendAstroThinking();

    try {
      const context = await getContext();
      const replyLang = getLang() === 'hi' || looksLikeHindi(text) ? 'hi' : 'en';
      const res = await callChat({ messages: apiMessages, context, mode: 'chat', lang: replyLang });
      const reply = String(res.reply || '').trim();
      if (!reply) throw new Error(T('Got an empty reply. Please ask again.', 'खाली जवाब मिला। कृपया फिर पूछें।'));
      // Convert thinking bubble into the real answer bubble.
      thinkEl.classList.remove('thinking');
      const textEl = thinkEl.querySelector('.ai-text');
      const tools = thinkEl.querySelector('.msg-tools');
      tools.hidden = false;
      const modelEl = tools.querySelector('.msg-model');
      if (modelEl) modelEl.textContent = res.model || 'MyDivineAstro';
      tools.querySelector('[data-replay]')?.addEventListener('click', () => {
        stopSpeaking(); unlockAudio();
        speakSynced(reply, textEl, { render: mdToHtml, onChunk: scrollBottom });
      });
      history.push({ role: 'assistant', content: reply, model: res.model || 'MyDivineAstro' });
      saveChat(profile, { messages: history });
      setBusy(false);
      input.focus({ preventScroll: true });
      if (getSettings().voice) {
        // Reveal text sentence by sentence as each audio chunk starts.
        speakSynced(reply, textEl, { render: mdToHtml, onChunk: scrollBottom });
      } else {
        textEl.innerHTML = mdToHtml(reply);
        scrollBottom();
      }
    } catch (e) {
      thinkEl.classList.remove('thinking');
      thinkEl.classList.add('err');
      const textEl = thinkEl.querySelector('.ai-text');
      const errMsg = e.message || T('Could not get a reply. Please try again.', 'जवाब नहीं मिल सका। कृपया फिर कोशिश करें।');
      textEl.innerHTML = `<strong>${T('Sorry.', 'क्षमा करें.')}</strong> ${esc(errMsg)}`;
      thinkEl.querySelector('.msg-tools')?.remove();
      history.push({ role: 'assistant', content: errMsg, error: true });
      saveChat(profile, { messages: history });
      setBusy(false);
      scrollBottom();
      playSfx('soft');
    }
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      if (!coarse) { e.preventDefault(); send(input.value); }
    }
  });

  // Suggestion chips + replay buttons via delegation.
  msgsEl.addEventListener('click', (e) => {
    const sug = e.target.closest('[data-prompt]');
    if (sug) { send(sug.dataset.prompt); return; }
    const rep = e.target.closest('[data-replay-msg]');
    if (rep) {
      const idx = Number(rep.dataset.replayMsg);
      const msg = history[idx];
      const bubble = msgsEl.querySelectorAll('.msg.astro')[0] && [...msgsEl.querySelectorAll('.msg.astro')].find((el, n) => n === history.slice(0, idx + 1).filter((x) => x.role === 'assistant').length - 1);
      if (msg && msg.role === 'assistant' && bubble) {
        stopSpeaking(); unlockAudio();
        speakSynced(msg.content, bubble.querySelector('.ai-text'), { render: mdToHtml, onChunk: scrollBottom });
      }
    }
  });

  root.querySelector('#chatStop')?.addEventListener('click', () => { stopSpeaking(); toast(T('Voice stopped.', 'आवाज़ रोक दी।'), 'info', 1200); });

  const voiceBtn = root.querySelector('#chatVoiceToggle');
  voiceBtn?.addEventListener('click', () => {
    const s = updateSettings({ voice: !getSettings().voice });
    if (!s.voice) stopSpeaking();
    voiceBtn.classList.toggle('on', s.voice);
    voiceBtn.setAttribute('aria-pressed', String(s.voice));
    voiceBtn.innerHTML = `${icon(s.voice ? 'volume' : 'volumeOff')}<span>${s.voice ? T('Voice on', 'आवाज़ चालू') : T('Voice off', 'आवाज़ बंद')}</span>`;
    ctx.syncChrome?.();
    toast(s.voice ? T('Voice on — every reply will be read aloud.', 'आवाज़ चालू — हर जवाब सुनाया जाएगा।') : T('Voice off — replies will be text only.', 'आवाज़ बंद — जवाब केवल लिखकर आएगा।'), 'info', 1600);
  });

  root.querySelector('#chatClear')?.addEventListener('click', async () => {
    const ok = await confirmDialog(T('Clear the whole chat? This cannot be undone.', 'पूरी चैट साफ़ कर दें? यह वापस नहीं आएगी।'), { danger: true, okText: T('Clear', 'साफ़ करें') });
    if (!ok) return;
    stopSpeaking();
    clearChat(profile);
    ctx.rerender();
  });

  // ---------- Mic input ----------
  function setMicUi(on) {
    micOn = on;
    micBtn.classList.toggle('recording', on);
    micBtn.setAttribute('aria-label', on ? T('Listening…', 'सुन रहे हैं…') : T('Ask by voice', 'बोलकर पूछें'));
  }
  function nativeBridge() { return window.AndroidApp && typeof window.AndroidApp.startVoiceInput === 'function' ? window.AndroidApp : null; }

  window.onNativeVoice = (text) => {
    setMicUi(false);
    if (text) { input.value = text; autosize(); send(text); }
  };
  window.onNativeVoiceCancel = () => { setMicUi(false); toast(T('Voice not captured — please try again.', 'आवाज़ नहीं पकड़ी गई — फिर कोशिश करें।'), 'info', 1800); };
  window.onNativeVoiceError = (code) => {
    setMicUi(false);
    const msg = code === 'mic_denied' ? T('Allow microphone access, then ask by voice.', 'माइक की अनुमति दें, फिर बोलकर पूछें।') : code === 'no_speech_service' ? T('Speech service is not available on this phone.', 'इस फोन पर स्पीच सेवा उपलब्ध नहीं है।') : T('Voice not captured.', 'आवाज़ नहीं पकड़ी गई।');
    toast(msg, 'info', 2200);
  };

  micBtn.addEventListener('click', () => {
    stopSpeaking();
    const bridge = nativeBridge();
    if (bridge) {
      if (micOn) { toast(T('Listening…', 'सुन रहे हैं…'), 'info', 1000); return; }
      setMicUi(true);
      try { bridge.startVoiceInput(getLang() === 'hi' ? 'hi-IN' : 'en-IN'); } catch (_e) { setMicUi(false); toast(T('Could not start the microphone.', 'माइक शुरू नहीं हो सका।'), 'error'); }
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast(T('Use Chrome or the MyDivineAstro APK to ask by voice.', 'आवाज़ से पूछने के लिए Chrome या Astro APK इस्तेमाल करें।'), 'info', 2600); return; }
    if (micOn && recognition) { try { recognition.stop(); } catch (_e) {} setMicUi(false); return; }
    try {
      recognition = new SR();
      recognition.lang = getLang() === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;
      recognition.onstart = () => setMicUi(true);
      recognition.onresult = (ev) => {
        const t = ev.results?.[0]?.[0]?.transcript || '';
        setMicUi(false);
        if (t.trim()) { input.value = t.trim(); autosize(); send(t.trim()); }
      };
      recognition.onerror = (ev) => {
        setMicUi(false);
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') toast(T('Allow microphone access, then ask by voice.', 'माइक की अनुमति दें, फिर बोलकर पूछें।'), 'info', 2200);
        else if (ev.error !== 'aborted') toast(T('Voice not captured — please try again.', 'आवाज़ नहीं पकड़ी गई — फिर कोशिश करें।'), 'info', 2000);
      };
      recognition.onend = () => setMicUi(false);
      recognition.start();
    } catch (_e) { setMicUi(false); toast(T('Could not start the microphone.', 'माइक शुरू नहीं हो सका।'), 'info', 2000); }
  });

  // If user clicks a replay button on old messages, general handler above uses this via data attribute.
  // Focus input on desktop for fast typing.
  if (!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) setTimeout(() => input.focus({ preventScroll: true }), 120);
}

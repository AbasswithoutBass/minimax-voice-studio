const script = document.querySelector('#script');
const count = document.querySelector('#count');
const speed = document.querySelector('#speed');
const speedValue = document.querySelector('#speed-value');
const toast = document.querySelector('#toast');
const title = document.querySelector('#track-title');
const meta = document.querySelector('#track-meta');
const progress = document.querySelector('#progress');
const keyInput = document.querySelector('#api-key');
const apiPanel = document.querySelector('#api-panel');
const audio = document.querySelector('#audio');
const voiceSelect = document.querySelector('#voice');
const voiceId = document.querySelector('#voice-id');
const endpoint = 'https://api.minimaxi.com/v1/t2a_v2';

const getKey = () => sessionStorage.getItem('minimax_api_key') || '';
keyInput.value = getKey();
const updateCount = () => count.textContent = `${script.value.length.toLocaleString()} / 10,000`;
updateCount();
script.addEventListener('input', updateCount);
speed.addEventListener('input', () => speedValue.textContent = `${Number(speed.value).toFixed(1)}×`);
document.querySelectorAll('.mood').forEach(button => button.addEventListener('click', () => { document.querySelector('.mood.selected').classList.remove('selected'); button.classList.add('selected'); }));
document.querySelector('#insert-pause').addEventListener('click', () => { script.setRangeText('(breath)', script.selectionStart, script.selectionEnd, 'end'); script.focus(); updateCount(); });
document.querySelector('#clear-script').addEventListener('click', () => { script.value = ''; script.focus(); updateCount(); });
document.querySelector('#api-toggle').addEventListener('click', () => { apiPanel.hidden = false; keyInput.focus(); });
document.querySelector('#api-close').addEventListener('click', () => { apiPanel.hidden = true; });
document.querySelector('#save-key').addEventListener('click', () => { if (!keyInput.value.trim()) return notify('请粘贴 MiniMax API Key'); sessionStorage.setItem('minimax_api_key', keyInput.value.trim()); apiPanel.hidden = true; notify('已临时保存到本次浏览器会话'); });
document.querySelector('#clear-key').addEventListener('click', () => { sessionStorage.removeItem('minimax_api_key'); keyInput.value = ''; notify('已清除本次会话 API Key'); });
voiceSelect.addEventListener('change', () => { voiceId.textContent = voiceSelect.value; });
document.querySelector('#play-audio').addEventListener('click', () => { if (!audio.src) return notify('还没有可回放的音频'); audio.paused ? audio.play() : audio.pause(); });
document.querySelector('#download-audio').addEventListener('click', async () => {
  if (!audio.src) return notify('请先生成一段音频');
  try {
    const response = await fetch(audio.currentSrc || audio.src);
    if (!response.ok) throw new Error('下载链接不可用');
    const blob = await response.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `声场-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.mp3`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    notify('正在下载 MP3');
  } catch (error) { notify('无法下载该音频，请重新生成后再试'); }
});
audio.addEventListener('play', () => document.querySelector('#play-audio').textContent = '❚❚');
audio.addEventListener('pause', () => document.querySelector('#play-audio').textContent = '▶');
audio.addEventListener('timeupdate', () => { if (audio.duration) progress.style.width = `${(audio.currentTime / audio.duration) * 100}%`; });
audio.addEventListener('loadedmetadata', () => { const seconds = Math.ceil(audio.duration); document.querySelector('#duration').textContent = `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(seconds % 60).padStart(2,'0')}`; });

async function requestAudio(text) {
  const apiKey = getKey() || keyInput.value.trim();
  if (!apiKey) { apiPanel.hidden = false; keyInput.focus(); throw new Error('请先填写并临时保存 API Key'); }
  const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }, body: JSON.stringify({ model: document.querySelector('#model').value, text, stream: false, language_boost: 'Chinese', output_format: 'url', voice_setting: { voice_id: voiceSelect.value, speed: Number(speed.value), vol: 1, pitch: 0 }, audio_setting: { sample_rate: 32000, bitrate: 128000, format: 'mp3', channel: 1 } }) });
  const body = await response.json();
  if (!response.ok || body.base_resp?.status_code) throw new Error(body.base_resp?.status_msg || 'MiniMax 未能生成音频');
  const source = body.data?.audio;
  if (!source) throw new Error('MiniMax 没有返回音频');
  audio.src = source.startsWith('http') ? source : `data:audio/mpeg;base64,${source}`;
  await audio.play().catch(() => {});
}

document.querySelector('#generate').addEventListener('click', async () => {
  if (!script.value.trim()) return notify('请先写入要生成的文稿');
  const button = document.querySelector('#generate'); button.disabled = true; button.querySelector('span').textContent = '正在生成…'; progress.style.width = '12%';
  try { await requestAudio(script.value.trim()); const model = document.querySelector('#model').selectedOptions[0].text.split(' · ')[0]; title.textContent = script.value.trim().replace(/\(.*?\)/g, '').slice(0, 18) + (script.value.length > 18 ? '…' : ''); meta.textContent = `${model} · ${voiceSelect.selectedOptions[0].text} · 正在回放`; notify('真实音频已生成，可随时暂停或继续回放'); } catch (error) { progress.style.width = '0'; notify(error.message); } finally { button.disabled = false; button.querySelector('span').textContent = '生成试听'; }
});
document.querySelector('#preview-voice').addEventListener('click', async () => { try { notify('正在生成该音色的试听…'); await requestAudio('你好，欢迎来到声场。这是当前音色的试听。'); title.textContent = `${voiceSelect.selectedOptions[0].text} · 音色试听`; meta.textContent = `${voiceSelect.value} · 正在回放`; } catch (error) { notify(error.message); } });
function voiceRegion(voiceId) { const id = String(voiceId); if (id.includes('Cantonese')) return '粤语 / 中国香港'; if (id.includes('Chinese') || /male-|female-|audiobook_/.test(id)) return '普通话 / 中国大陆'; if (id.includes('English')) return '英语 / 全球'; if (id.includes('Japanese')) return '日语 / 日本'; if (id.includes('Korean')) return '韩语 / 韩国'; if (id.includes('Spanish')) return '西班牙语 / 拉丁美洲与西班牙'; if (id.includes('French')) return '法语 / 法国及法语区'; return '我的专属音色 / 其他'; }
function groupedVoiceOptions(voices) { const groups = new Map(); voices.forEach(v => { const label = voiceRegion(v.voice_id); if (!groups.has(label)) groups.set(label, []); groups.get(label).push(v); }); return [...groups].map(([label, items]) => `<optgroup label="${escapeHtml(label)}">${items.map(v => `<option value="${escapeHtml(v.voice_id)}">${escapeHtml(v.voice_name || v.voice_id)}</option>`).join('')}</optgroup>`).join(''); }
document.querySelector('#load-voices').addEventListener('click', async () => { const apiKey = getKey() || keyInput.value.trim(); if (!apiKey) { apiPanel.hidden = false; return notify('请先填写并临时保存 API Key'); } try { const response = await fetch('https://api.minimaxi.com/v1/get_voice', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }, body: JSON.stringify({ voice_type: 'all' }) }); const body = await response.json(); if (!response.ok || body.base_resp?.status_code) throw new Error(body.base_resp?.status_msg || '音色加载失败'); const voices = [...(body.system_voice || []), ...(body.voice_cloning || []), ...(body.voice_generation || [])]; if (!voices.length) throw new Error('当前账号没有可用音色'); voiceSelect.innerHTML = groupedVoiceOptions(voices); voiceId.textContent = voiceSelect.value; notify(`已按语言和地区加载 ${voices.length} 个音色`); } catch (error) { notify(error.message); } });
function escapeHtml(value) { return String(value).replace(/[&<>'\"]/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' })[char]); }
function notify(message) { toast.textContent = message; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 3300); }

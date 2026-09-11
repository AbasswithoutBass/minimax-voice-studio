const script = document.querySelector('#script');
const count = document.querySelector('#count');
const speed = document.querySelector('#speed');
const speedValue = document.querySelector('#speed-value');
const toast = document.querySelector('#toast');
const title = document.querySelector('#track-title');
const meta = document.querySelector('#track-meta');
const progress = document.querySelector('#progress');
const updateCount = () => count.textContent = `${script.value.length.toLocaleString()} / 10,000`;
updateCount();
script.addEventListener('input', updateCount);
speed.addEventListener('input', () => speedValue.textContent = `${Number(speed.value).toFixed(1)}×`);
document.querySelectorAll('.mood').forEach(button => button.addEventListener('click', () => { document.querySelector('.mood.selected').classList.remove('selected'); button.classList.add('selected'); }));
document.querySelector('#insert-pause').addEventListener('click', () => { script.setRangeText('(breath)', script.selectionStart, script.selectionEnd, 'end'); script.focus(); updateCount(); });
document.querySelector('#clear-script').addEventListener('click', () => { script.value = ''; script.focus(); updateCount(); });
document.querySelector('#new-project').addEventListener('click', () => { script.value = ''; updateCount(); script.focus(); });
document.querySelector('#generate').addEventListener('click', () => {
  if (!script.value.trim()) return notify('请先写入要生成的文稿');
  const voice = document.querySelector('#voice').value;
  const model = document.querySelector('#model').selectedOptions[0].text.split(' · ')[0];
  title.textContent = script.value.trim().replace(/\(.*?\)/g, '').slice(0, 18) + (script.value.length > 18 ? '…' : '');
  meta.textContent = `${model} · ${voice} · 已生成试听`;
  document.querySelector('#duration').textContent = `00:${String(Math.max(5, Math.ceil(script.value.length / 8))).padStart(2,'0')}`;
  progress.style.width = '0'; requestAnimationFrame(() => progress.style.width = '38%');
  notify('试听已生成。接入服务端后将由 MiniMax 返回真实音频。');
});
function notify(message){ toast.textContent = message; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 3300); }

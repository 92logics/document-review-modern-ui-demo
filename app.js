
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastT;
function toast(msg){ let t = $('#toast'); if(!t){ t = document.createElement('div'); t.id='toast'; t.className='toast'; t.setAttribute('role','status'); document.body.appendChild(t);} t.textContent = msg; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>{t.hidden=true;}, 3500); }
function initTabs(){
  const tabs = $$('[role=tab]');
  function show(tab, focus){
    tabs.forEach(t => { const on = t === tab; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; });
    if (focus) tab.focus();
    if (history.replaceState) history.replaceState(null, '', '#' + tab.getAttribute('aria-controls'));
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', e => {
      let j = null;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') j = 0;
      if (e.key === 'End') j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); show(tabs[j], true); }
    });
  });
  const h = location.hash.slice(1);
  const start = tabs.find(t => t.getAttribute('aria-controls') === h) || tabs[0];
  if (start) show(start);
}
document.addEventListener('DOMContentLoaded', initTabs);


const comments = [
  {id:1, who:'Reviewer A', text:'The heading looks too small compared with the cover.', x:30, y:10, replies:[{who:'Designer', text:'Increased to 32 pt in v3.'}], resolved:true},
  {id:2, who:'Reviewer B', text:'Please swap this image for the outdoor photo.', x:26, y:45, replies:[], resolved:false},
  {id:3, who:'Reviewer A', text:'Typo in the second paragraph: "recieve" should be "receive".', x:70, y:33, replies:[], resolved:false},
  {id:4, who:'Reviewer C', text:'Logo colour does not match the brand guide.', x:15, y:94, replies:[{who:'Designer', text:'Checking the brand guide now.'}], resolved:false},
];
let active = null;
function renderPins(){
  $$('.pin').forEach(p => p.remove());
  const proof = $('#proof');
  comments.forEach(c => { const b = document.createElement('button'); b.type='button'; b.className='pin'; b.style.left=c.x+'%'; b.style.top=c.y+'%'; b.dataset.pin=c.id; b.setAttribute('aria-label', 'Comment ' + c.id + ' by ' + c.who + ': ' + c.text); b.innerHTML='<span>' + c.id + '</span>'; if (active===c.id) b.style.background='#9a3412'; proof.appendChild(b); });
}
function renderThreads(){
  $('#threads').innerHTML = comments.map(c => '<article class="thread' + (c.resolved?' resolved':'') + '" id="th-' + c.id + '" style="' + (active===c.id?'border-color:#4f46e5;box-shadow:0 0 0 2px #c7d2fe':'') + '"><div class="row" style="justify-content:space-between"><span><button type="button" class="small" data-sel="' + c.id + '" aria-label="Highlight comment ' + c.id + '">#' + c.id + '</button> <span class="who">' + esc(c.who) + '</span></span>' + (c.resolved?'<span class="badge b-ok">Resolved</span>':'<span class="badge b-warn">Open</span>') + '</div><p style="margin:.35rem 0">' + esc(c.text) + '</p>' + c.replies.map(r => '<p class="reply small"><span class="who">' + esc(r.who) + ':</span> ' + esc(r.text) + '</p>').join('') + '<form class="row" data-reply="' + c.id + '" style="margin-top:.4rem"><label class="sr-only" for="rp-' + c.id + '">Reply to comment ' + c.id + '</label><input id="rp-' + c.id + '" type="text" placeholder="Reply…" style="flex:1 1 8rem;width:auto"><button type="submit" class="small">Reply</button>' + (c.resolved?'':'<button type="button" class="small" data-res="' + c.id + '">Resolve</button>') + '</form></article>').join('');
}
function render(){ renderPins(); renderThreads(); }
document.addEventListener('DOMContentLoaded', () => {
  render();
  const select = id => { active = id; render(); };
  $('#proof').addEventListener('click', e => { const p = e.target.closest('[data-pin]'); if (p) { select(+p.dataset.pin); const t = $('#th-' + p.dataset.pin); if (t) t.scrollIntoView({block:'nearest'}); } });
  $('#threads').addEventListener('click', e => { const s = e.target.closest('[data-sel]'); if (s) select(+s.dataset.sel); const r = e.target.closest('[data-res]'); if (r) { comments.find(c => c.id==+r.dataset.res).resolved = true; render(); toast('Comment resolved'); } });
  $('#threads').addEventListener('submit', e => { const f = e.target.closest('[data-reply]'); if (!f) return; e.preventDefault(); const inp = f.querySelector('input'); if (!inp.value.trim()) return; comments.find(c => c.id==+f.dataset.reply).replies.push({who:'You', text:inp.value.trim()}); const id = +f.dataset.reply; render(); $('#rp-' + id).focus(); });
  $('#cForm').addEventListener('submit', e => { e.preventDefault(); const v = $('#newC').value.trim(); if (!v) { $('#newC').focus(); return; } const id = comments.length + 1; comments.push({id, who:'You', text:v, x: 40 + (id*7)%45, y: 60 + (id*11)%30, replies:[], resolved:false}); $('#newC').value=''; active = id; render(); toast('Comment #' + id + ' added'); });
  $('#approveBtn').addEventListener('click', () => { const open = comments.filter(c => !c.resolved).length; $('#decision').innerHTML = '<span class="badge b-ok">Approved</span>' + (open ? ' <span class="small muted">' + open + ' comment(s) still open.</span>' : ''); });
  $('#rejectBtn').addEventListener('click', () => { $('#decision').innerHTML = '<span class="badge b-bad">Changes requested</span> <span class="small muted">Open comments will go back to the designer.</span>'; });
  $('#sumBtn').addEventListener('click', () => {
    const groups = {'Text and typos':/typo|text|paragraph|heading|font|larger|small/i, 'Images':/image|photo/i, 'Branding':/logo|brand|colour|color/i, 'Layout':/layout|align|spacing|margin/i};
    const open = comments.filter(c => !c.resolved);
    let html = '<p><strong>' + comments.length + ' comments</strong>, ' + open.length + ' still open.</p><ul>';
    for (const [g, re] of Object.entries(groups)) { const m = comments.filter(c => re.test(c.text)); if (m.length) html += '<li><strong>' + g + ':</strong> ' + m.map(c => '#' + c.id).join(', ') + ' — ' + esc(m[0].text) + '</li>'; }
    html += '</ul><p><strong>Open items for the next version:</strong></p><ol>' + (open.map(c => '<li>' + esc(c.text) + '</li>').join('') || '<li>None</li>') + '</ol>';
    $('#sumOut').innerHTML = html;
  });
});

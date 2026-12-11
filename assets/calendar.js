/* 12 个月照片年历 */
(function (G) {
  'use strict';
  const $ = id => document.getElementById(id);
  const QUOTES = [
    '新的一年的第一页，想先写下你的名字。愿这一年的风都温柔，日子都发光。',
    '春天还没来，但我想先把暖意寄给你。愿你被偏爱，被惦记，被好好收藏。',
    '花开得刚刚好，就像遇见你那天。愿你永远有少女的烂漫和说走就走的勇气。',
    '四月的风很轻，适合把心事说给云听。愿你眼里有光，心里有暖。',
    '五月的阳光有蜂蜜味。愿你所有的努力，都在悄悄开花。',
    '夏天来了，西瓜、晚风和你。愿你这个夏天，有橘子汽水般的清爽和甜。',
    '蝉鸣很吵，但青春正好。愿你一直待在热爱的世界里，闪闪发光。',
    '把星星装进口袋，把笑容留在八月。愿你遇见的都是好人，经历的都成故事。',
    '秋风起，落叶黄，日子慢下来也没关系。愿你被时光温柔以待。',
    '十月的桂花香，是思念的味道。愿你所求皆如愿，所行化坦途。',
    '天冷了，记得添衣。愿你有人问你粥可温，有人与你立黄昏。',
    '这一年辛苦啦。愿所有遗憾都是明年惊喜的铺垫。生日快乐，我最亲爱的你。'
  ];
  const SEASON = m => (m === 12 || m <= 2) ? 'winter' : (m <= 5) ? 'spring' : (m <= 8) ? 'summer' : 'autumn';
  const SEASON_COLOR = { winter:'#7E96BC', spring:'#8FB89A', summer:'#E8A45C', autumn:'#C9815E' };
  const SEASON_CN = { winter:'冬', spring:'春', summer:'夏', autumn:'秋' };
  const DECO = ['❄️','🧧','🌸','🍃','🌷','🍉','☀️','⭐','🍂','🎃','🧣','🎄'];
  const EN = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
  const WD = ['一','二','三','四','五','六','日'];
  const PW = 1654, PH = 2339; /* A4 @ 200dpi */

  document.addEventListener('DOMContentLoaded', () => G.media.ready.then(() => {
    let year = Number(G.LS.get('calYear', G.defaultYear()));
    let data = G.LS.get('calendar', {});
    let printMode = G.LS.get('printMode', 'month');
    let borderStyle = G.LS.get('borderStyle', 'round');
    let bgStyle = G.LS.get('bgStyle', 'cream');
    let customBg = G.LS.get('customBg', '');
    $('printMode').value = printMode;
    $('borderStyle').value = borderStyle;
    $('bgStyle').value = bgStyle;
    document.body.classList.toggle('print-year', printMode === 'year');
    const sel = $('yearSelect');
    sel.value = year;
    $('calName').textContent = G.cfg.name || '亲爱的你';

    function key(m) { return year + '-' + m; }
    function save() { return G.LS.set('calendar', data); }
    function dims(src) {
      return new Promise(res => { const im = new Image(); im.onload = () => res([im.width, im.height]); im.onerror = () => res([4, 3]); im.src = src; });
    }
    function ratioOf(frame, w, h) {
      if (frame === 'portrait') return 3 / 4;
      if (frame === 'square') return 1;
      if (frame === 'landscape' || !w || !h) return 4 / 3;
      const r = w / h;
      return r < 0.92 ? 3 / 4 : (r > 1.35 ? 4 / 3 : 1);
    }
    function cssRatio(r) {
      if (Math.abs(r - 4 / 3) < .001) return '4 / 3';
      if (Math.abs(r - 3 / 4) < .001) return '3 / 4';
      return '1 / 1';
    }
    function coverZoom(w, h, ratio) {
      const a = ratio / w, b = 1 / h;
      return Math.max(1, Math.min(4, Math.max(a, b) / Math.min(a, b)));
    }
    function transformCSS(d) {
      if (d.zoom == null) return '';
      return 'object-fit:contain;transform:translate(' + (d.x || 0) + '%,' + (d.y || 0) + '%) scale(' + (d.zoom || 1) + ')';
    }

    /* ---------- 底图：生成 PNG，网页与 PDF 都能用 ---------- */
    function makeBg(kind) {
      const c = document.createElement('canvas'); c.width = c.height = 200;
      const g = c.getContext('2d');
      if (kind === 'paper') {
        g.fillStyle = '#F6EBDA'; g.fillRect(0,0,200,200);
        g.strokeStyle = 'rgba(150,110,80,.07)';
        for (let y=0;y<200;y+=8) { g.beginPath(); g.moveTo(0,y); g.lineTo(200,y); g.stroke(); }
      } else if (kind === 'grid') {
        g.fillStyle = '#FFFCF5'; g.fillRect(0,0,200,200);
        g.strokeStyle = 'rgba(150,120,90,.13)';
        for (let i=0;i<=200;i+=25) { g.beginPath(); g.moveTo(i,0); g.lineTo(i,200); g.moveTo(0,i); g.lineTo(200,i); g.stroke(); }
      } else if (kind === 'blush') {
        const gr = g.createLinearGradient(0,0,200,200); gr.addColorStop(0,'#FFF3F0'); gr.addColorStop(1,'#FCE6E8');
        g.fillStyle = gr; g.fillRect(0,0,200,200);
      } else if (kind === 'night') {
        const gr = g.createLinearGradient(0,0,200,200); gr.addColorStop(0,'#F0EEFA'); gr.addColorStop(1,'#E4E8F5');
        g.fillStyle = gr; g.fillRect(0,0,200,200);
        g.fillStyle = 'rgba(120,120,180,.45)';
        for (let i=0;i<24;i++) { g.beginPath(); g.arc((i*67)%200,(i*41)%200,1.2,0,Math.PI*2); g.fill(); }
      }
      return c.toDataURL('image/png');
    }
    const presetBg = { paper: makeBg('paper'), grid: makeBg('grid'), blush: makeBg('blush'), night: makeBg('night') };
    function applyStyle() {
      document.body.classList.toggle('bg-custom', bgStyle !== 'cream');
      document.body.classList.toggle('border-square', borderStyle === 'square');
      const src = bgStyle === 'custom' ? G.media.url(customBg) : presetBg[bgStyle];
      document.body.style.setProperty('--custom-bg', src ? 'url(' + src + ')' : 'none');
      document.body.style.setProperty('--bg-size', (bgStyle === 'grid' || bgStyle === 'paper') ? '200px 200px' : 'cover');
    }
    applyStyle();

    /* ---------- 网页渲染 ---------- */
    function miniCal(m) {
      const first = new Date(year, m - 1, 1), lead = (first.getDay() + 6) % 7;
      const days = new Date(year, m, 0).getDate();
      const bday = G.cfg.birthday ? (G.cfg.birthday.split('-')[1] == m ? Number(G.cfg.birthday.split('-')[2]) : 0) : 0;
      let h = WD.map(w => '<div class="wd">' + w + '</div>').join('');
      for (let i = 0; i < lead; i++) h += '<div class="d blank">·</div>';
      for (let d = 1; d <= days; d++) {
        const we = (lead + d - 1) % 7 >= 5 ? ' we' : '';
        h += '<div class="d' + we + (d === bday ? ' bday' : '') + '">' + (d === bday ? '♥' : d) + '</div>';
      }
      return '<div class="mini-cal">' + h + '</div>';
    }
    function render() {
      const grid = $('monthGrid'); grid.innerHTML = '';
      $('calYearTitle').textContent = year;
      for (let m = 1; m <= 12; m++) {
        const k = key(m), d = data[k] || {}, season = SEASON(m);
        const ratio = ratioOf(d.frame, d.iw, d.ih);
        const boxStyle = d.frame ? ' style="--frame:' + cssRatio(ratio) + '"' : '';
        const card = document.createElement('article');
        card.className = 'month-card'; card.dataset.season = season;
        card.innerHTML =
          '<div class="mc-deco">' + DECO[m-1] + '</div>' +
          '<div class="mh"><b>' + m + ' 月</b><span>' + EN[m-1] + '</span></div>' +
          '<label class="photo-box"' + boxStyle + ' title="点击替换照片">' +
            (d.src ? '<img src="' + G.media.url(d.src) + '" alt="' + m + '月的照片" style="' + transformCSS(d) + '">' :
              '<div class="ph"><b>📷</b>点这里放上她的照片</div>') +
            '<span class="change">更换照片 ✎</span>' +
            (d.src ? '<span class="adjust" data-adjust="' + m + '">↔ 调整</span>' : '') +
            '<input type="file" accept="image/*" data-month="' + m + '">' +
          '</label>' +
          '<div class="quote" contenteditable="true" data-month="' + m + '" spellcheck="false">' + G.esc(d.quote || QUOTES[m-1]) + '</div>' +
          miniCal(m) +
          '<div class="foot"><span class="season-tag">' + SEASON_CN[season] + ' · ' + m + '月</span><span>点击语录可修改 ✎</span></div>';
        grid.appendChild(card);
      }
      updateLayoutStatus();
    }
    function updateLayoutStatus() {
      const el = $('layoutStatus'); if (!el) return;
      const map = {
        empty: '还没上传照片 · 现在可以开始挑同一个版式的照片啦',
        allPortrait: '当前：全部竖版 → 生成 PDF 时用杂志式满版照片排版',
        allLandscape: '当前：全部横版 → 生成 PDF 时用上图下日历排版',
        mixed: '当前：横竖混用 → 竖版月份会自动换成简洁排版'
      };
      el.textContent = map[detectLayout()] || '';
    }

    /* ---------- 照片调整编辑器 ---------- */
    const pe = $('pe'), peStage = $('peStage'), peImg = $('peImg');
    let edit = null, dragStart = null;
    function paintPreview() {
      if (!edit) return;
      const r = ratioOf(edit.frame, edit.iw, edit.ih);
      const maxH = Math.min(window.innerHeight * .5, 520), maxW = Math.min(window.innerWidth - 76, 520);
      let sh = maxH, sw = sh * r;
      if (sw > maxW) { sw = maxW; sh = sw / r; }
      peStage.style.width = Math.round(sw) + 'px';
      peStage.style.height = Math.round(sh) + 'px';
      peImg.style.transform = 'translate(' + edit.x + '%,' + edit.y + '%) scale(' + edit.zoom + ')';
      document.querySelectorAll('#peFrames button').forEach(b => b.classList.toggle('active', b.dataset.frame === edit.frame));
      $('peZoom').value = edit.zoom;
      $('peZoomVal').textContent = Math.round(edit.zoom * 100) + '%';
    }
    function autoFit() {
      if (!edit) return;
      const w = edit.iw || 4, h = edit.ih || 3;
      edit.frame = 'auto'; edit.zoom = coverZoom(w, h, ratioOf('auto', w, h)); edit.x = 0; edit.y = 0; paintPreview();
    }
    function openEditor(m) {
      const d = data[key(m)]; if (!d || !d.src) return;
      edit = { m, src: d.src, iw: d.iw || 0, ih: d.ih || 0, frame: d.frame || 'auto',
        zoom: d.zoom == null ? 1 : d.zoom, x: d.x || 0, y: d.y || 0 };
      peImg.src = G.media.url(d.src);
      dims(G.media.url(d.src)).then(wh => {
        if (!edit || edit.src !== d.src) return;
        edit.iw = wh[0]; edit.ih = wh[1];
        if (d.zoom == null) edit.zoom = coverZoom(wh[0], wh[1], ratioOf(edit.frame, wh[0], wh[1]));
        paintPreview();
      });
      paintPreview(); pe.classList.add('open');
    }
    function closeEditor() { pe.classList.remove('open'); edit = null; dragStart = null; }
    $('monthGrid').addEventListener('click', e => {
      const b = e.target.closest('[data-adjust]'); if (!b) return;
      e.preventDefault(); e.stopPropagation(); openEditor(Number(b.dataset.adjust));
    });
    $('peFrames').addEventListener('click', e => {
      const b = e.target.closest('[data-frame]'); if (!b || !edit) return;
      edit.frame = b.dataset.frame;
      const w = edit.iw || 4, h = edit.ih || 3;
      edit.zoom = coverZoom(w, h, ratioOf(edit.frame, w, h)); edit.x = 0; edit.y = 0; paintPreview();
    });
    $('peZoom').addEventListener('input', e => { if (!edit) return; edit.zoom = Number(e.target.value); paintPreview(); });
    peStage.addEventListener('pointerdown', e => {
      if (!edit) return;
      dragStart = { cx: e.clientX, cy: e.clientY, x: edit.x, y: edit.y };
      peStage.setPointerCapture(e.pointerId);
    });
    peStage.addEventListener('pointermove', e => {
      if (!edit || !dragStart) return;
      const r = peStage.getBoundingClientRect();
      edit.x = Math.max(-100, Math.min(100, dragStart.x + (e.clientX - dragStart.cx) / r.width * 100));
      edit.y = Math.max(-100, Math.min(100, dragStart.y + (e.clientY - dragStart.cy) / r.height * 100));
      paintPreview();
    });
    ['pointerup','pointercancel'].forEach(t => peStage.addEventListener(t, () => { dragStart = null; }));
    $('peSave').onclick = () => {
      if (!edit) return;
      const k = key(edit.m);
      data[k] = Object.assign({}, data[k], { src: edit.src, iw: edit.iw, ih: edit.ih,
        frame: edit.frame, zoom: edit.zoom, x: edit.x, y: edit.y });
      save(); closeEditor(); render(); G.toast('照片调好啦 ♡');
    };
    $('peFit').onclick = autoFit;
    $('peReset').onclick = () => { if (!edit) return; edit.zoom = 1; edit.x = 0; edit.y = 0; paintPreview(); };
    $('peRemove').onclick = () => {
      if (!edit) return;
      const k = key(edit.m), d = Object.assign({}, data[k]), ref = d.src;
      delete d.src; delete d.iw; delete d.ih; delete d.frame; delete d.zoom; delete d.x; delete d.y;
      data[k] = d; save(); closeEditor(); render();
      if (ref) G.media.del(ref);
      window.dispatchEvent(new Event('gift:storage'));
      G.toast('照片已移除');
    };
    $('peCancel').onclick = closeEditor;
    window.addEventListener('resize', () => { if (edit) paintPreview(); });
    pe.addEventListener('click', e => { if (e.target === pe) closeEditor(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && pe.classList.contains('open')) closeEditor(); });

    $('monthGrid').addEventListener('change', e => {
      if (!e.target.matches('input[type=file]')) return;
      const f = e.target.files[0], m = e.target.dataset.month; if (!f) return;
      G.readImage(f, 1000).then(async src => {
        const wh = await dims(src);
        const old = data[key(m)] || {};
        const ref = await G.media.save(src);
        if (old.src && old.src !== ref) await G.media.del(old.src);
        data[key(m)] = Object.assign({}, old, { src: ref, iw: wh[0], ih: wh[1], frame: 'auto',
          zoom: coverZoom(wh[0], wh[1], ratioOf('auto', wh[0], wh[1])), x: 0, y: 0 });
        if (!save()) return;
        window.dispatchEvent(new Event('gift:storage'));
        render(); G.toast(m + '月的照片换好啦，可以点「调整」换相框 ♡');
      }).catch(err => G.toast(err.message));
    });
    $('monthGrid').addEventListener('blur', e => {
      if (!e.target.classList.contains('quote')) return;
      const m = e.target.dataset.month, text = e.target.textContent.trim();
      data[key(m)] = Object.assign({}, data[key(m)], { quote: text || QUOTES[m-1] }); save();
    }, true);

    /* ---------- PDF 重绘 ---------- */
    function rr(c, x, y, w, h, r) {
      r = Math.min(r, w/2, h/2);
      c.beginPath(); c.moveTo(x+r,y); c.lineTo(x+w-r,y); c.quadraticCurveTo(x+w,y,x+w,y+r);
      c.lineTo(x+w,y+h-r); c.quadraticCurveTo(x+w,y+h,x+w-r,y+h); c.lineTo(x+r,y+h);
      c.quadraticCurveTo(x,y+h,x,y+h-r); c.lineTo(x,y+r); c.quadraticCurveTo(x,y,x+r,y); c.closePath();
    }
    function wrapLines(c, text, maxW) {
      const lines = []; let cur = '';
      for (const ch of String(text)) {
        if (ch === '\n') { lines.push(cur); cur = ''; continue; }
        if (c.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; }
        else cur += ch;
      }
      if (cur) lines.push(cur);
      return lines;
    }
    function loadSrc(ref) {
      const src = G.media.url(ref);
      if (!src) return Promise.resolve(null);
      return new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
    }
    function paintBg(g, W, H, im) {
      g.fillStyle = '#FFFDF9'; g.fillRect(0,0,W,H);
      if (!im) return;
      if (bgStyle === 'grid' || bgStyle === 'paper') {
        g.save(); g.fillStyle = g.createPattern(im,'repeat'); g.fillRect(0,0,W,H); g.restore();
      } else g.drawImage(im,0,0,W,H);
    }
    async function bgForPdf() {
      const src = bgStyle === 'custom' ? customBg : presetBg[bgStyle];
      return loadSrc(src);
    }
    async function drawPhotoBox(g, d, x, y, w, h) {
      const ratio = d.frame ? ratioOf(d.frame, d.iw, d.ih) : 4/3;
      const rad = borderStyle === 'square' ? 0 : Math.round(w * .035);
      let fw = w, fh = w / ratio;
      if (fh > h) { fh = h; fw = fh * ratio; }
      const fx = x + (w-fw)/2, fy = y + (h-fh)/2;
      g.save(); rr(g,fx,fy,fw,fh,rad); g.clip();
      g.fillStyle = '#EFE6DA'; g.fillRect(fx,fy,fw,fh);
      const im = await loadSrc(d.src);
      if (im) {
        const k = Math.min(fw/im.width, fh/im.height), dw = im.width*k, dh = im.height*k;
        const bx = fx+(fw-dw)/2, by = fy+(fh-dh)/2, z = d.zoom == null ? coverZoom(im.width,im.height,4/3) : d.zoom;
        const cx = fx+fw/2, cy = fy+fh/2;
        g.translate(cx,cy); g.translate((d.x||0)/100*fw,(d.y||0)/100*fh);
        g.scale(z,z); g.translate(-cx,-cy); g.drawImage(im,bx,by,dw,dh);
      }
      g.restore();
    }
    function drawQuote(g, text, x, y, w, font, maxLines) {
      g.fillStyle = '#6B584E'; g.font = font + 'px "Songti SC","Noto Serif SC",serif'; g.textAlign = 'left';
      const lines = wrapLines(g,'“' + text + '”',w).slice(0,maxLines||3);
      lines.forEach((ln,i) => g.fillText(ln,x,y+i*font*1.55));
      return lines.length * font * 1.55;
    }
    function drawCalendar(g, m, x, y, w, font, rowH) {
      const first = new Date(year,m-1,1), lead = (first.getDay()+6)%7, days = new Date(year,m,0).getDate();
      const bday = G.cfg.birthday ? (G.cfg.birthday.split('-')[1] == m ? Number(G.cfg.birthday.split('-')[2]) : 0) : 0;
      const cw = w/7, ff = '"PingFang SC","Helvetica Neue",Arial,sans-serif';
      g.font = font + 'px ' + ff; g.textAlign = 'center'; g.textBaseline = 'top';
      WD.forEach((d,i) => { g.fillStyle = '#9A8278'; g.fillText(d,x+cw*i+cw/2,y); });
      let idx = lead;
      for (let day = 1; day <= days; day++) {
        const col = idx%7, row = Math.floor(idx/7), cx = x+cw*col+cw/2, yy = y+font*1.5+row*rowH;
        const isB = day === bday, we = col >= 5;
        if (isB) {
          g.fillStyle = SEASON_COLOR[SEASON(m)];
          const rad = borderStyle === 'square' ? 0 : font*.5;
          rr(g,cx-font*.9,yy-font*.12,font*1.8,font*1.5,rad); g.fill(); g.fillStyle = '#fff';
        } else g.fillStyle = we ? SEASON_COLOR[SEASON(m)] : '#6B584E';
        g.fillText(isB ? '♥' : String(day),cx,yy); idx++;
      }
      g.textAlign = 'left';
      return font*1.5 + Math.ceil((lead+days)/7)*rowH;
    }
    function drawFooter(g, x, y, font) {
      g.fillStyle = '#9A8278'; g.font = font + 'px sans-serif'; g.textBaseline = 'alphabetic';
      g.fillText('给她的礼物 · ' + (G.cfg.name||'亲爱的你') + ' · ' + year, x, y);
    }
    /* 全竖版：左满版照片 + 右大号日历（杂志式） */
    async function drawMagazinePage(g, m, d, W, H) {
      const split = Math.round(W*.40), pad = Math.round(W*.05), color = SEASON_COLOR[SEASON(m)];
      const x = split+pad, w = W-split-2*pad;
      const ff = '"PingFang SC","Helvetica Neue",Arial,sans-serif';
      const bar = Math.round(H*.007);
      g.fillStyle = color; g.fillRect(0,0,W,bar); g.fillRect(0,H-bar,W,bar);
      const im = await loadSrc(d.src);
      g.save(); g.beginPath(); g.rect(0,bar,split,H-2*bar); g.clip();
      if (im) {
        const k = Math.max(split/im.width, (H-2*bar)/im.height), dw = im.width*k, dh = im.height*k;
        const dx = (split-dw)/2 + (d.x||0)/100*split, dy = (H-dh)/2 + (d.y||0)/100*H;
        g.drawImage(im,dx,dy,dw,dh);
      } else { g.fillStyle = '#EFE6DA'; g.fillRect(0,0,split,H); }
      const grd = g.createLinearGradient(0,0,0,Math.round(H*.34));
      grd.addColorStop(0,'rgba(18,16,22,.55)'); grd.addColorStop(1,'rgba(18,16,22,0)');
      g.fillStyle = grd; g.fillRect(0,0,split,Math.round(H*.34));
      g.textAlign = 'left'; g.textBaseline = 'top';
      g.fillStyle = 'rgba(255,255,255,.85)'; g.font = Math.round(W*.017)+'px '+ff;
      g.fillText('给她的礼物',pad,Math.round(H*.045));
      g.fillStyle = '#fff'; g.font = 'bold '+Math.round(W*.034)+'px "Songti SC","Noto Serif SC",serif';
      g.fillText(SEASON_CN[SEASON(m)] + ' · ' + m + '月',pad,Math.round(H*.072));
      g.fillStyle = 'rgba(255,255,255,.78)'; g.font = Math.round(W*.016)+'px "Songti SC",serif';
      wrapLines(g,d.quote||QUOTES[m-1],split-pad*2).slice(0,2).forEach((ln,i) =>
        g.fillText(ln,pad,Math.round(H*.115)+i*Math.round(W*.026)));
      g.restore();

      g.textBaseline = 'top'; g.textAlign = 'left';
      g.fillStyle = color; g.font = 'bold '+Math.round(W*.078)+'px '+ff;
      g.fillText(String(m).padStart(2,'0'),x,Math.round(H*.05));
      g.fillStyle = '#4A3A33'; g.font = 'bold '+Math.round(W*.022)+'px '+ff;
      g.fillText(EN[m-1],x+Math.round(W*.105),Math.round(H*.062));
      g.fillStyle = '#9A8278'; g.font = Math.round(W*.016)+'px '+ff;
      g.fillText(year+' · '+m+'月',x+Math.round(W*.105),Math.round(H*.062)+Math.round(W*.032));
      g.fillText(SEASON_CN[SEASON(m)] + ' · ' + (G.cfg.name||'亲爱的你'),x,Math.round(H*.155));

      const cw = w/7, cy = Math.round(H*.225), small = Math.round(W*.016), big = Math.round(W*.028);
      const rowH = Math.round(H*.072);
      g.textAlign = 'center';
      WD.forEach((t,i) => { g.fillStyle = '#9A8278'; g.font = small+'px '+ff; g.fillText(t,x+cw*i+cw/2,cy); });
      g.strokeStyle = '#E5DCD2'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x,cy+Math.round(H*.028)); g.lineTo(x+w,cy+Math.round(H*.028)); g.stroke();
      const first = new Date(year,m-1,1), lead = (first.getDay()+6)%7, days = new Date(year,m,0).getDate();
      const bday = G.cfg.birthday ? (G.cfg.birthday.split('-')[1] == m ? Number(G.cfg.birthday.split('-')[2]) : 0) : 0;
      let idx = lead;
      for (let day=1; day<=days; day++) {
        const col = idx%7, row = Math.floor(idx/7), cx = x+cw*col+cw/2, yy = cy+Math.round(H*.045)+row*rowH;
        const isB = day === bday, we = col >= 5;
        if (isB) {
          g.fillStyle = color;
          const rad = borderStyle === 'square' ? 0 : big*.5;
          rr(g,cx-big*.95,yy-big*.1,big*1.9,big*1.6,rad); g.fill(); g.fillStyle = '#fff';
        } else g.fillStyle = we ? '#E8836F' : '#3A3A3A';
        g.font = big+'px '+ff;
        g.fillText(isB ? '♥' : String(day),cx,yy); idx++;
      }

      const lineY = Math.round(H*.71);
      g.strokeStyle = '#E5DCD2'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x,lineY); g.lineTo(x+w,lineY); g.stroke();
      g.textAlign = 'left'; g.fillStyle = '#6B584E'; g.font = Math.round(W*.018)+'px "Songti SC",serif';
      g.fillText('本月记事',x,lineY+Math.round(H*.016));
      for (let i=0;i<3;i++) {
        const ly = lineY+Math.round(H*.055)+i*Math.round(H*.052);
        g.beginPath(); g.moveTo(x,ly); g.lineTo(x+w,ly); g.stroke();
      }
      g.fillStyle = '#8C756B'; g.font = Math.round(W*.017)+'px "Songti SC",serif';
      wrapLines(g,'“'+(d.quote||QUOTES[m-1])+'”',w).slice(0,2).forEach((ln,i) =>
        g.fillText(ln,x,Math.round(H*.895)+i*Math.round(W*.028)));
      g.textAlign = 'right'; g.fillStyle = '#B0A096'; g.font = Math.round(W*.014)+'px '+ff;
      g.fillText(year + '-' + String(m).padStart(2,'0'),x+w,H-Math.round(H*.035));
    }
    async function drawPortraitPage(g, m, d, W, H) {
      const M = Math.round(W*.07), color = SEASON_COLOR[SEASON(m)];
      const pw = Math.round(W*.40), rw = pw, rx = W-M-rw;
      const ff = '"PingFang SC","Helvetica Neue",Arial,sans-serif';
      g.textAlign = 'left'; g.textBaseline = 'top';
      const monthY = Math.round(H*.05);
      g.fillStyle = color; g.font = 'bold '+Math.round(W*.042)+'px "Songti SC","Noto Serif SC",serif';
      g.fillText(m + ' 月', M, monthY);
      g.fillStyle = '#9A8278'; g.font = Math.round(W*.016)+'px '+ff;
      g.fillText(EN[m-1], M, monthY+Math.round(W*.05));
      drawQuote(g, d.quote||QUOTES[m-1], M, monthY+Math.round(W*.085), W-2*M, Math.round(W*.021), 2);

      const py = Math.round(H*.19), ratio = d.frame ? ratioOf(d.frame,d.iw,d.ih) : 3/4;
      const ph = Math.round(pw/ratio);
      await drawPhotoBox(g,d,M,py,pw,ph);

      const cy = py, cw = rw/7;
      const small = Math.round(W*.014), big = Math.round(W*.028);
      const rowH = Math.max(90, Math.round((ph - small*2.6 - big)/5.2));
      g.textAlign = 'center';
      WD.forEach((t,i) => { g.fillStyle = '#9A8278'; g.font = small+'px '+ff; g.fillText(t,rx+cw*i+cw/2,cy); });
      g.strokeStyle = '#E5DCD2'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(rx,cy+small*1.9); g.lineTo(rx+rw,cy+small*1.9); g.stroke();
      const first = new Date(year,m-1,1), lead = (first.getDay()+6)%7, days = new Date(year,m,0).getDate();
      const bday = G.cfg.birthday ? (G.cfg.birthday.split('-')[1] == m ? Number(G.cfg.birthday.split('-')[2]) : 0) : 0;
      let idx = lead;
      for (let day=1; day<=days; day++) {
        const col = idx%7, row = Math.floor(idx/7), cx = rx+cw*col+cw/2, yy = cy+small*2.6+row*rowH;
        const isB = day === bday, we = col >= 5;
        if (isB) {
          g.fillStyle = color;
          const rad = borderStyle === 'square' ? 0 : big*.5;
          rr(g,cx-big*.95,yy-big*.1,big*1.9,big*1.6,rad); g.fill(); g.fillStyle = '#fff';
        } else g.fillStyle = we ? color : '#8C8880';
        g.font = big+'px '+ff;
        g.fillText(isB ? '♥' : String(day),cx,yy); idx++;
      }

      const lineY = py+ph+Math.round(H*.035);
      g.strokeStyle = '#E5DCD2'; g.lineWidth = 1.5;
      g.textAlign = 'left'; g.fillStyle = '#6B584E'; g.font = Math.round(W*.018)+'px "Songti SC",serif';
      g.fillText('本月记事', M, lineY);
      for (let i=0;i<3;i++) {
        const ly = lineY+Math.round(H*.042)+i*Math.round(H*.052);
        g.beginPath(); g.moveTo(M,ly); g.lineTo(W-M,ly); g.stroke();
      }
      g.textAlign = 'right'; g.fillStyle = '#B0A096'; g.font = Math.round(W*.014)+'px '+ff;
      g.fillText(year + '-' + String(m).padStart(2,'0'), W-M, H-Math.round(H*.035));
      g.textAlign = 'left'; g.fillStyle = '#9A8278'; g.font = Math.round(W*.013)+'px '+ff;
      g.fillText('给她的礼物 · ' + (G.cfg.name||'亲爱的你') + ' · ' + year, M, H-Math.round(H*.035));
    }
    function detectLayout() {
      let portrait = 0, landscape = 0;
      for (let m=1;m<=12;m++) {
        const d = data[key(m)] || {}; if (!d.src) continue;
        if (ratioOf(d.frame,d.iw,d.ih) < .95) portrait++; else landscape++;
      }
      if (!portrait && !landscape) return 'empty';
      if (portrait && !landscape) return 'allPortrait';
      if (landscape && !portrait) return 'allLandscape';
      return 'mixed';
    }
    async function drawMonthPage(m, d, W, H, bgIm, layout) {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'), M = Math.round(W*.058), color = SEASON_COLOR[SEASON(m)];
      paintBg(g,W,H,bgIm);
      g.textBaseline = 'top';
      const portrait = (d.frame ? ratioOf(d.frame,d.iw,d.ih) : 4/3) < .95;
      const titleFont = Math.round(W*.048), subFont = Math.round(W*.02);
      if (portrait && layout === 'allPortrait') {
        await drawMagazinePage(g,m,d,W,H);
      } else if (portrait) {
        await drawPortraitPage(g,m,d,W,H);
      } else {
        g.fillStyle = color; g.fillRect(0,0,W,Math.round(H*.012));
        g.fillStyle = color; g.font = 'bold ' + titleFont + 'px "Songti SC","Noto Serif SC",serif';
        g.fillText(m + ' 月',M,Math.round(H*.04));
        g.fillStyle = '#9A8278'; g.font = subFont + 'px sans-serif';
        g.fillText(EN[m-1],M,Math.round(H*.04)+titleFont*1.15);
        const pw = W-2*M, ph = Math.round(H*.36), px = M, py = Math.round(H*.13);
        await drawPhotoBox(g,d,px,py,pw,ph);
        let y = py+ph+Math.round(H*.035);
        y += drawQuote(g,d.quote||QUOTES[m-1],M,y,W-2*M,Math.round(W*.026),3);
        y += Math.round(H*.035);
        drawCalendar(g,m,M,y,W-2*M,Math.round(W*.021),Math.round(H*.055));
        drawFooter(g,M,H-Math.round(H*.045),Math.round(W*.015));
      }
      return c;
    }
    async function drawYearPage(bgIm) {
      const W = PW, H = PH, c = document.createElement('canvas'); c.width=W;c.height=H;
      const g = c.getContext('2d'), M = Math.round(W*.04), top = Math.round(H*.075), gap = Math.round(W*.012);
      paintBg(g,W,H,bgIm);
      g.fillStyle = '#E8836F'; g.fillRect(0,0,W,Math.round(H*.008));
      g.textBaseline='top'; g.fillStyle='#4A3A33'; g.font='bold '+Math.round(W*.028)+'px "Songti SC",serif';
      g.fillText((G.cfg.name||'亲爱的你')+' 的 '+year+' 年历',M,Math.round(H*.025));
      const cw = (W-2*M-gap*2)/3, ch = (H-top-Math.round(H*.035)-gap*3)/4;
      for (let m=1;m<=12;m++) {
        const i=m-1, col=i%3, row=Math.floor(i/3), x=M+col*(cw+gap), y=top+row*(ch+gap);
        const d=data[key(m)]||{}, color=SEASON_COLOR[SEASON(m)];
        g.fillStyle='#FFFDF9'; rr(g,x,y,cw,ch,borderStyle==='square'?0:Math.round(cw*.03)); g.fill();
        g.strokeStyle='#E5DCD2'; g.lineWidth=2; g.stroke();
        g.fillStyle=color; g.fillRect(x,y,cw,Math.round(ch*.015));
        g.fillStyle=color; g.font='bold '+Math.round(cw*.075)+'px "Songti SC",serif';
        g.fillText(m+' 月',x+Math.round(cw*.04),y+Math.round(ch*.03));
        const px=x+Math.round(cw*.04),py=y+Math.round(ch*.14),pw=cw-Math.round(cw*.08),ph=Math.round(ch*.42);
        await drawPhotoBox(g,d,px,py,pw,ph);
        g.font=Math.round(cw*.035)+'px "Songti SC",serif';
        const qy=py+ph+Math.round(ch*.025);
        g.fillStyle='#6B584E';
        wrapLines(g,'“'+(d.quote||QUOTES[m-1])+'”',pw).slice(0,2).forEach((ln,i)=>g.fillText(ln,px,qy+i*Math.round(cw*.05)));
        const cy=qy+Math.round(ch*.13);
        drawCalendar(g,m,px,cy,pw,Math.round(cw*.029),Math.round(ch*.045));
      }
      return c;
    }

    /* ---------- 手机交付 ---------- */
    const isWeChat = /MicroMessenger/i.test(navigator.userAgent);
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.maxTouchPoints > 1 && window.innerWidth < 900);
    function dataUrlToFile(dataUrl, name) {
      const parts = String(dataUrl).split(','), mime = /data:([^;]+)/.exec(parts[0]);
      const bin = atob(parts[1]), arr = new Uint8Array(bin.length);
      for (let i=0;i<bin.length;i++) arr[i] = bin.charCodeAt(i);
      return new File([arr], name, { type: mime ? mime[1] : 'image/jpeg' });
    }
    async function savePageImage(i) {
      const file = dataUrlToFile(currentPages[i], currentBaseName + '-第' + (i+1) + '页.jpg');
      G.toast('正在准备第 ' + (i+1) + ' 页…');
      if (navigator.canShare && navigator.canShare({ files:[file] })) {
        try {
          await navigator.share({ files:[file], title:file.name });
          G.toast('选择「存储到照片 / 存储到文件」即可 ♡'); return;
        } catch (e) { if (e.name === 'AbortError') return; }
      }
      const url = URL.createObjectURL(file), a = document.createElement('a');
      a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      G.toast(isWeChat ? '微信里若没下载，请点右上角「…」在浏览器中打开' : '已开始下载第 ' + (i+1) + ' 页');
    }
    let currentPages = [], currentBaseName = '';
    function openPdfView(blob, filename, pages) {
      const url = URL.createObjectURL(blob);
      currentPages = pages;
      currentBaseName = filename.replace(/\.pdf$/i,'');
      $('pdfPages').innerHTML = pages.map((src,i) =>
        '<div class="pdf-page"><img src="' + src + '" alt="第 ' + (i+1) + ' 页">' +
        '<button class="save-page" data-save="' + i + '">保存第 ' + (i+1) + ' 页为图片</button></div>').join('');
      $('pdfPages').querySelectorAll('[data-save]').forEach(b =>
        b.onclick = () => savePageImage(Number(b.dataset.save)));
      $('pdfLink').href = url;
      $('pdfLink').setAttribute('download', filename);
      $('pdfViewHint').innerHTML = isWeChat
        ? '预览图是页面内生成的内联图片，<b>微信里长按常常不弹出保存菜单</b>：请直接点每页下方的「保存为图片」，或点右上角「…」→「在浏览器中打开」后再长按。'
        : '每页下方都有「保存为图片」按钮；也可点「系统分享」→ 存储到文件，或「下载 PDF 文件」。';
      $('pdfShare').onclick = async () => {
        const file = new File([blob],filename,{ type:'application/pdf' });
        G.toast('正在调起系统分享…');
        if (!navigator.canShare || !navigator.canShare({ files:[file] }))
          return G.toast('这台设备不支持系统分享，请点每页的「保存为图片」');
        try { await navigator.share({ files:[file], title:filename }); G.toast('选择「存储到文件」即可 ♡'); }
        catch (e) { if (e.name !== 'AbortError') G.toast('分享失败，请点每页的「保存为图片」'); }
      };
      $('pdfLink').onclick = () => G.toast('若没有下载，请点每页的「保存为图片」');
      $('pdfViewClose').onclick = () => { $('pdfView').classList.remove('open'); $('pdfPages').innerHTML = ''; };
      $('pdfView').classList.add('open');
    }
    function deliverPDF(pdf, filename, pages) {
      const blob = pdf.output('blob');
      if (!isMobile) {
        const url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        G.toast('PDF 已下载 ♡'); return;
      }
      openPdfView(blob, filename, pages);
    }
    function exportPDF() {
      const btn = $('pdfBtn'); if (!btn) return;
      const old = btn.textContent; btn.disabled = true; btn.textContent = '生成中…';
      Promise.resolve().then(async () => {
        const jsPDF = window.jspdf && window.jspdf.jsPDF;
        if (!jsPDF) throw new Error('PDF 组件未加载');
        const bgIm = await bgForPdf(), pdfPages = [], layout = detectLayout();
        if (printMode === 'year') {
          pdfPages.push(await drawYearPage(bgIm));
        } else {
          for (let m=1;m<=12;m++) pdfPages.push(await drawMonthPage(m,data[key(m)]||{},PW,PH,bgIm,layout));
        }
        const pdf = new jsPDF({ orientation:'portrait', unit:'mm', format:'a4' });
        const previews = [];
        pdfPages.forEach((cv,i) => {
          if (i > 0) pdf.addPage();
          const dataUrl = cv.toDataURL('image/jpeg',0.94);
          previews.push(dataUrl);
          pdf.addImage(dataUrl,'JPEG',0,0,210,297,undefined,'FAST');
        });
        const suffix = printMode === 'year' ? '年历一页12月' : '月历一页1月';
        deliverPDF(pdf, (G.cfg.name||'她') + '的' + year + suffix + '.pdf', previews);
      }).catch(e => { console.error(e); G.toast('生成失败：' + e.message); })
        .then(() => { btn.disabled = false; btn.textContent = old; });
    }

    /* ---------- 设置 ---------- */
    function applyYear() {
      const v = Number(sel.value);
      if (!Number.isInteger(v) || v < 1900 || v > 2100) {
        sel.value = year; G.toast('请输入 1900–2100 之间的年份'); return;
      }
      year = v; sel.value = year; G.LS.set('calYear', year); render();
      G.toast('切到 ' + year + ' 年啦');
    }
    sel.addEventListener('change', applyYear);
    sel.addEventListener('keydown', e => { if (e.key === 'Enter') applyYear(); });
    $('printMode').addEventListener('change', e => {
      printMode = e.target.value; G.LS.set('printMode', printMode);
      document.body.classList.toggle('print-year', printMode === 'year');
      G.toast(printMode === 'year' ? '已选：一页 12 个月' : '已选：一页 1 个月');
    });
    $('borderStyle').addEventListener('change', e => {
      borderStyle = e.target.value; G.LS.set('borderStyle', borderStyle); applyStyle(); G.toast('边框已切换');
    });
    $('bgStyle').addEventListener('change', e => {
      bgStyle = e.target.value; G.LS.set('bgStyle', bgStyle);
      if (bgStyle === 'custom' && !customBg) return G.toast('点右边的「上传底图」选一张图片');
      applyStyle();
    });
    $('bgFile').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      G.readImage(f, 1100).then(async src => {
        const old = customBg;
        customBg = await G.media.save(src); bgStyle = 'custom';
        if (old && old !== customBg) await G.media.del(old);
        G.LS.set('customBg', customBg); G.LS.set('bgStyle', bgStyle);
        $('bgStyle').value = 'custom'; applyStyle(); G.toast('底图换好啦');
      }).catch(err => G.toast(err.message));
      e.target.value = '';
    });
    $('bgClear').addEventListener('click', () => {
      bgStyle = 'cream'; G.LS.set('bgStyle', bgStyle); $('bgStyle').value = 'cream'; applyStyle(); G.toast('已恢复默认底图');
    });
    $('pdfBtn').addEventListener('click', exportPDF);
    $('printBtn').addEventListener('click', () => window.print());
    render();
  }));
})(window.Gift);

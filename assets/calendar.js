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
  const SEASON_CN = { winter:'冬', spring:'春', summer:'夏', autumn:'秋' };
  const DECO = ['❄️','🧧','🌸','🍃','🌷','🍉','☀️','⭐','🍂','🎃','🧣','🎄'];
  const EN = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
  const WD = ['一','二','三','四','五','六','日'];

  document.addEventListener('DOMContentLoaded', () => {
    let year = Number(G.LS.get('calYear', 2027));
    let data = G.LS.get('calendar', {});
    let printMode = G.LS.get('printMode', 'month');
    let borderStyle = G.LS.get('borderStyle', 'round');
    let bgStyle = G.LS.get('bgStyle', 'cream');
    let customBg = G.LS.get('customBg', '');
    $('printMode').value = printMode;
    $('borderStyle').value = borderStyle;
    $('bgStyle').value = bgStyle;
    document.body.classList.toggle('print-year', printMode === 'year');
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
      const src = bgStyle === 'custom' ? customBg : presetBg[bgStyle];
      document.body.style.setProperty('--custom-bg', src ? 'url(' + src + ')' : 'none');
      document.body.style.setProperty('--bg-size', (bgStyle === 'grid' || bgStyle === 'paper') ? '200px 200px' : 'cover');
    }
    applyStyle();
    const sel = $('yearSelect');
    for (let y = year - 2; y <= year + 4; y++) {
      const o = document.createElement('option'); o.value = y; o.textContent = y + ' 年';
      if (y === year) o.selected = true; sel.appendChild(o);
    }
    $('calName').textContent = G.cfg.name || '亲爱的你';

    function key(m) { return year + '-' + m; }
    function save() { G.LS.set('calendar', data); }
    function dims(src) {
      return new Promise(res => { const im = new Image(); im.onload = () => res([im.width, im.height]); im.onerror = () => res([4, 3]); im.src = src; });
    }
    /* 相框比例：自动时按照片宽高比选择竖版 / 方形 / 横版 */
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
    /* 把「完整显示」放大到刚好铺满相框所需的倍数 */
    function coverZoom(w, h, ratio) {
      const a = ratio / w, b = 1 / h;
      return Math.max(1, Math.min(4, Math.max(a, b) / Math.min(a, b)));
    }
    function transformCSS(d) {
      if (d.zoom == null) return '';
      return 'object-fit:contain;transform:translate(' + (d.x || 0) + '%,' + (d.y || 0) + '%) scale(' + (d.zoom || 1) + ')';
    }

    /* ---------- 生成 PDF（手机可用，不依赖系统打印） ---------- */
    function roundRectPath(c, x, y, w, h, r) {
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
    function drawMonthPage(m, d, W, H) {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      const color = { winter:'#7E96BC', spring:'#8FB89A', summer:'#E8A45C', autumn:'#C9815E' }[SEASON(m)];
      g.fillStyle = '#FFFDF9'; g.fillRect(0,0,W,H);
      g.fillStyle = color; g.fillRect(0,0,W,24);
      g.textBaseline = 'top';
      g.fillStyle = color; g.font = 'bold 62px "Songti SC","Noto Serif SC",serif'; g.fillText(m + ' 月',72,64);
      g.fillStyle = '#9A8278'; g.font = '28px sans-serif'; g.fillText(EN[m-1],72,140);
      const px = 72, py = 205, pw = W-144, ph = 690;
      const ratio = d.frame ? ratioOf(d.frame, d.iw, d.ih) : 4/3;
      let fw = pw, fh = fw/ratio; if (fh > ph) { fh = ph; fw = fh*ratio; }
      const fx = px+(pw-fw)/2, fy = py+(ph-fh)/2;
      g.save(); roundRectPath(g,fx,fy,fw,fh,18); g.clip();
      g.fillStyle = '#EFE6DA'; g.fillRect(fx,fy,fw,fh);
      const finish = () => {
        g.fillStyle = color; g.font = '30px "Songti SC",serif'; g.fillText('“',72,py+ph+34);
        g.fillStyle = '#6B584E'; g.font = '34px "Songti SC","Noto Serif SC",serif';
        wrapLines(g, d.quote || QUOTES[m-1], pw-60).slice(0,3).forEach((ln,i) => g.fillText(ln,104,py+ph+40+i*56));
        const first = new Date(year,m-1,1), lead = (first.getDay()+6)%7, days = new Date(year,m,0).getDate();
        const bday = G.cfg.birthday ? (G.cfg.birthday.split('-')[1] == m ? Number(G.cfg.birthday.split('-')[2]) : 0) : 0;
        const cy = py+ph+230, cw = pw/7, ch = 58;
        g.font = '24px sans-serif'; g.textAlign = 'center';
        ['一','二','三','四','五','六','日'].forEach((w,i) => { g.fillStyle = '#9A8278'; g.fillText(w,px+cw*i+cw/2,cy); });
        let idx = lead;
        for (let day = 1; day <= days; day++) {
          const col = idx%7, row = Math.floor(idx/7), cx = px+cw*col+cw/2, y = cy+52+row*ch;
          const isB = day === bday, we = col >= 5;
          if (isB) { g.fillStyle = color; roundRectPath(g,cx-24,y-4,48,44,12); g.fill(); g.fillStyle = '#fff'; }
          else g.fillStyle = we ? color : '#6B584E';
          g.fillText(isB ? '♥' : String(day),cx,y); idx++;
        }
        g.textAlign = 'left'; g.fillStyle = '#9A8278'; g.font = '22px sans-serif';
        g.fillText('给她的礼物 · ' + (G.cfg.name||'亲爱的你') + ' · ' + year,72,H-70);
      };
      if (!d.src) { g.restore(); finish(); return Promise.resolve(c); }
      return new Promise(res => {
        const im = new Image();
        im.onload = () => {
          const k = Math.min(fw/im.width, fh/im.height), dw = im.width*k, dh = im.height*k;
          const bx = fx+(fw-dw)/2, by = fy+(fh-dh)/2;
          const z = d.zoom == null ? coverZoom(im.width,im.height,4/3) : d.zoom;
          const ccx = fx+fw/2, ccy = fy+fh/2;
          g.translate(ccx,ccy); g.translate((d.x||0)/100*fw,(d.y||0)/100*fh);
          g.scale(z,z); g.translate(-ccx,-ccy); g.drawImage(im,bx,by,dw,dh);
          g.restore(); finish(); res(c);
        };
        im.onerror = () => { g.restore(); finish(); res(c); };
        im.src = d.src;
      });
    }
    /* 一页 12 个月的紧凑年历 */
    async function drawYearPage() {
      const W = 1240, H = 1754, c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d'), left = 50, top = 118, gap = 16, cols = 3;
      const cw = (W-left*2-gap*(cols-1))/cols, ch = (H-top-50-gap*3)/4;
      g.fillStyle = '#FFFDF9'; g.fillRect(0,0,W,H);
      g.fillStyle = '#E8836F'; g.fillRect(0,0,W,18);
      g.textBaseline = 'top'; g.fillStyle = '#4A3A33'; g.font = 'bold 42px "Songti SC","Noto Serif SC",serif';
      g.fillText((G.cfg.name||'亲爱的你') + ' 的 ' + year + ' 年历',left,46);
      for (let m = 1; m <= 12; m++) {
        const i = m-1, col = i%3, row = Math.floor(i/3);
        const x = left+col*(cw+gap), y = top+row*(ch+gap), d = data[key(m)] || {};
        const color = { winter:'#7E96BC', spring:'#8FB89A', summer:'#E8A45C', autumn:'#C9815E' }[SEASON(m)];
        g.fillStyle = '#FFFDF9'; roundRectPath(g,x,y,cw,ch,10); g.fill();
        g.strokeStyle = '#E5DCD2'; g.lineWidth = 1; g.stroke();
        g.fillStyle = color; g.fillRect(x,y,cw,6);
        g.fillStyle = color; g.font = 'bold 28px "Songti SC",serif'; g.fillText(m + ' 月',x+14,y+14);
        const px = x+14, py = y+52, pw = cw-28, ph = Math.min(130, ch*.4);
        await new Promise(res => {
          g.save(); roundRectPath(g,px,py,pw,ph,7); g.clip();
          g.fillStyle = '#EFE6DA'; g.fillRect(px,py,pw,ph);
          if (!d.src) { g.restore(); res(); return; }
          const im = new Image();
          im.onload = () => {
            const k = Math.min(pw/im.width, ph/im.height), dw = im.width*k, dh = im.height*k;
            g.drawImage(im,px+(pw-dw)/2,py+(ph-dh)/2,dw,dh); g.restore(); res();
          };
          im.onerror = () => { g.restore(); res(); };
          im.src = d.src;
        });
        g.fillStyle = '#6B584E'; g.font = '18px "Songti SC",serif';
        wrapLines(g,d.quote||QUOTES[m-1],cw-28).slice(0,2).forEach((ln,i) => g.fillText(ln,x+14,py+ph+10+i*24));
        const first = new Date(year,m-1,1), lead = (first.getDay()+6)%7, days = new Date(year,m,0).getDate();
        const bday = G.cfg.birthday ? (G.cfg.birthday.split('-')[1] == m ? Number(G.cfg.birthday.split('-')[2]) : 0) : 0;
        const cy = py+ph+64, cwc = (cw-28)/7;
        g.font = '12px sans-serif'; g.textAlign = 'center';
        ['一','二','三','四','五','六','日'].forEach((w,i) => { g.fillStyle = '#9A8278'; g.fillText(w,x+14+cwc*i+cwc/2,cy); });
        let idx = lead;
        for (let day = 1; day <= days; day++) {
          const cc = idx%7, rr = Math.floor(idx/7), cx = x+14+cwc*cc+cwc/2, yy = cy+18+rr*17;
          if (yy+16 > y+ch) break;
          g.fillStyle = day === bday ? color : (cc >= 5 ? color : '#6B584E');
          g.fillText(day === bday ? '♥' : String(day),cx,yy); idx++;
        }
        g.textAlign = 'left';
      }
      return c;
    }

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.maxTouchPoints > 1 && window.innerWidth < 900);
    function openPdfView(blob, filename, pages) {
      const url = URL.createObjectURL(blob);
      $('pdfPages').innerHTML = pages.map((src,i) =>
        '<img src="' + src + '" alt="第 ' + (i+1) + ' 页">').join('');
      $('pdfLink').href = url;
      $('pdfLink').setAttribute('download', filename);
      $('pdfViewHint').textContent = '下面是 ' + pages.length + ' 页预览。点「系统分享」→ 存储到文件，或点「下载 PDF 文件」；也可以长按图片保存到相册。';
      $('pdfShare').onclick = async () => {
        const file = new File([blob],filename,{ type:'application/pdf' });
        if (!navigator.canShare || !navigator.canShare({ files:[file] }))
          return G.toast('这台设备不支持系统分享，请点「下载 PDF 文件」');
        try { await navigator.share({ files:[file], title:filename }); }
        catch (e) { if (e.name !== 'AbortError') G.toast('分享失败，请点「下载 PDF 文件」或长按图片'); }
      };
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
    async function capturePages() {
      if (!window.html2canvas) throw new Error('截图组件未加载');
      const boxes = Array.from(document.querySelectorAll('.photo-box'));
      const saved = boxes.map(el => [el.style.height, el.style.aspectRatio]);
      boxes.forEach(el => {
        const input = el.querySelector('input[type=file]');
        const d = data[key(Number(input.dataset.month))] || {};
        const ratio = ratioOf(d.frame, d.iw, d.ih);
        el.style.height = Math.round(el.clientWidth / ratio) + 'px';
        el.style.aspectRatio = 'auto';
      });
      document.body.classList.add('capturing');
      const out = [];
      try {
        const targets = printMode === 'year' ? [$('monthGrid')] : Array.from(document.querySelectorAll('.month-card'));
        for (const el of targets) {
          const cv = await window.html2canvas(el, { backgroundColor:'#FFFDF9', scale:2, useCORS:true, logging:false });
          out.push({ data: cv.toDataURL('image/jpeg',0.92), w: cv.width, h: cv.height });
        }
      } finally {
        document.body.classList.remove('capturing');
        boxes.forEach((el,i) => { el.style.height = saved[i][0]; el.style.aspectRatio = saved[i][1]; });
      }
      return out;
    }
    function exportPDF() {
      const btn = $('pdfBtn'); if (!btn) return;
      const old = btn.textContent; btn.disabled = true; btn.textContent = '生成中…';
      Promise.resolve().then(async () => {
        const jsPDF = window.jspdf && window.jspdf.jsPDF;
        if (!jsPDF) throw new Error('PDF 组件未加载');
        const pages = await capturePages();
        const pdf = new jsPDF({ orientation:'portrait', unit:'mm', format:'a4' });
        pages.forEach((p, i) => {
          if (i > 0) pdf.addPage();
          const r = p.w / p.h;
          let w = 210, h = 210 / r;
          if (h > 297) { h = 297; w = 297 * r; }
          pdf.addImage(p.data,'JPEG',(210-w)/2,(297-h)/2,w,h,undefined,'FAST');
        });
        const suffix = printMode === 'year' ? '年历一页12月' : '月历一页1月';
        deliverPDF(pdf, (G.cfg.name||'她') + '的' + year + suffix + '.pdf', pages.map(p => p.data));
      }).catch(e => { console.error(e); G.toast('生成失败：' + e.message); })
        .then(() => { btn.disabled = false; btn.textContent = old; });
    }

    function miniCal(m) {
      const first = new Date(year, m - 1, 1);
      const lead = (first.getDay() + 6) % 7;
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
      const grid = $('monthGrid');
      grid.innerHTML = '';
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
            (d.src ? '<img src="' + d.src + '" alt="' + m + '月的照片" style="' + transformCSS(d) + '">' :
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
    }

    /* ---------- 照片相框 / 位置 / 缩放编辑器 ---------- */
    const pe = $('pe'), peStage = $('peStage'), peImg = $('peImg');
    let edit = null, dragStart = null;
    function paintPreview() {
      if (!edit) return;
      const r = ratioOf(edit.frame, edit.iw, edit.ih);
      const maxH = Math.min(window.innerHeight * .5, 520);
      const maxW = Math.min(window.innerWidth - 76, 520);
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
      edit.frame = 'auto'; edit.zoom = coverZoom(w, h, ratioOf('auto', w, h));
      edit.x = 0; edit.y = 0; paintPreview();
    }
    function openEditor(m) {
      const d = data[key(m)]; if (!d || !d.src) return;
      edit = { m, src: d.src, iw: d.iw || 0, ih: d.ih || 0, frame: d.frame || 'auto',
        zoom: d.zoom == null ? 1 : d.zoom, x: d.x || 0, y: d.y || 0 };
      peImg.src = d.src;
      dims(d.src).then(wh => {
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
      edit.zoom = coverZoom(w, h, ratioOf(edit.frame, w, h));
      edit.x = 0; edit.y = 0; paintPreview();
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
      const k = key(edit.m), d = Object.assign({}, data[k]);
      delete d.src; delete d.iw; delete d.ih; delete d.frame; delete d.zoom; delete d.x; delete d.y;
      data[k] = d; save(); closeEditor(); render(); G.toast('照片已移除');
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
        data[key(m)] = Object.assign({}, data[key(m)], { src, iw: wh[0], ih: wh[1], frame: 'auto',
          zoom: coverZoom(wh[0], wh[1], ratioOf('auto', wh[0], wh[1])), x: 0, y: 0 });
        save(); render(); G.toast(m + '月的照片换好啦，可以点「调整」换相框 ♡');
      }).catch(err => G.toast(err.message));
    });
    $('monthGrid').addEventListener('blur', e => {
      if (!e.target.classList.contains('quote')) return;
      const m = e.target.dataset.month, text = e.target.textContent.trim();
      data[key(m)] = Object.assign({}, data[key(m)], { quote: text || QUOTES[m-1] }); save();
    }, true);
    sel.addEventListener('change', () => { year = Number(sel.value); G.LS.set('calYear', year); render(); });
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
      G.readImage(f, 1600).then(src => {
        customBg = src; bgStyle = 'custom';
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
  });
})(window.Gift);

/* 公共核心：存储、配置、提示、图片处理、导航 */
window.Gift = window.Gift || {};
(function (G) {
  'use strict';

  /* localStorage 封装：只存文字和小配置，大图交给 IndexedDB */
  G.LS = {
    get(k, d) { try { const v = localStorage.getItem('gift:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) {
      try { localStorage.setItem('gift:' + k, JSON.stringify(v)); return true; }
      catch (e) {
        const u = G.storage ? G.storage.usedMB() : 0;
        G.toast('本地空间不足（已用约 ' + u + ' MB），建议导出备份后清理部分照片');
        return false;
      }
    },
    del(k) { try { localStorage.removeItem('gift:' + k); } catch (e) {} }
  };
  G.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  G.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* 提示条 */
  let toastTimer;
  G.toast = function (msg) {
    const el = document.getElementById('toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  };

  /* 存储用量与备份 */
  G.storage = {
    usedBytes() {
      let n = 0;
      try { for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i); if (k) n += k.length + (localStorage.getItem(k) || '').length;
      } } catch (e) {}
      return n * 2;
    },
    usedMB() { return (this.usedBytes() / 1048576).toFixed(2); },
    async exportBackup() {
      const dump = { version: 1, exportedAt: new Date().toISOString(), ls: {}, media: [] };
      try { for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i); if (k) dump.ls[k] = localStorage.getItem(k);
      } } catch (e) {}
      try { dump.media = await G.IDB.all(); } catch (e) {}
      const blob = new Blob([JSON.stringify(dump)], { type:'application/json' });
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = '礼物备份-' + new Date().toISOString().slice(0,10) + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return dump;
    },
    async importBackup(file) {
      const text = await file.text(), dump = JSON.parse(text);
      if (!dump || !dump.ls) throw new Error('备份文件不对');
      try {
        for (const k of Object.keys(localStorage)) if (k.indexOf('gift:') === 0) localStorage.removeItem(k);
        Object.keys(dump.ls).forEach(k => localStorage.setItem(k, dump.ls[k]));
      } catch (e) { throw new Error('本地空间不足，装不下这份备份'); }
      if (Array.isArray(dump.media)) {
        try { for (const o of dump.media) { await G.IDB.put(o); G.media._map[o.id] = o.src; } } catch (e) {}
      }
      G.cfg = Object.assign({ name:'亲爱的你', title:'给她的礼物', birthday:'' }, G.LS.get('config', {}));
    }
  };

  /* 个人化配置 */
  const DEFAULT_CFG = { name: '亲爱的你', title: '给她的礼物', birthday: '' };
  G.cfg = Object.assign({}, DEFAULT_CFG, G.LS.get('config', {}));
  G.saveCfg = function (patch) {
    Object.assign(G.cfg, patch); G.LS.set('config', G.cfg); G.applyCfg();
  };
  G.applyCfg = function () {
    document.querySelectorAll('[data-bind]').forEach(el => {
      const key = el.getAttribute('data-bind');
      if (G.cfg[key] != null) el.textContent = G.cfg[key];
    });
    document.title = (G.cfg.title || '生日礼物') + ' · ' + (G.cfg.name || '');
    updateCountdown();
  };
  function nextBirthday() {
    if (!G.cfg.birthday) return null;
    const p = String(G.cfg.birthday).split('-').map(Number);
    if (p.length < 3 || !p[1] || !p[2] || p[1] > 12 || p[2] > 31) return null;
    const m = p[1], d = p[2];
    const now = new Date(); now.setHours(0, 0, 0, 0);
    let target = new Date(now.getFullYear(), m - 1, d);
    if (target < now) target = new Date(now.getFullYear() + 1, m - 1, d);
    return isNaN(target.getTime()) ? null : target;
  }
  /* 年历默认年份与首页倒计时保持一致：下次生日所在的那一年 */
  G.defaultYear = function () {
    const t = nextBirthday();
    return t ? t.getFullYear() : new Date().getFullYear();
  };
  function updateCountdown() {
    const el = document.getElementById('countdown-box'); if (!el) return;
    const t = nextBirthday();
    if (!t) { el.innerHTML = '设置一个生日日期<br><b>—</b> 天后可见'; return; }
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const days = Math.max(0, Math.round((t - now) / 86400000));
    el.innerHTML = days === 0 ? '就是今天，生日快乐！<br><b>♡</b>' :
      '距离下次生日还有<br><b>' + days + '</b> 天';
  }
  G.nextBirthday = nextBirthday;

  /* 图片工具：读取 + 等比缩放为 dataURL */
  G.readImage = function (file, maxSize) {
    maxSize = maxSize || 900;
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) { reject(new Error('请选择图片文件')); return; }
      const fr = new FileReader();
      fr.onerror = () => reject(new Error('读取失败'));
      fr.onload = () => {
        const img = new Image();
        img.onload = () => {
          let w = img.width, h = img.height;
          if (Math.max(w, h) > maxSize) { const r = maxSize / Math.max(w, h); w = Math.round(w * r); h = Math.round(h * r); }
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          const cx = c.getContext('2d'); cx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = () => reject(new Error('图片解析失败'));
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  };
  G.pickFile = function (accept) {
    return new Promise(resolve => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = accept || 'image/*';
      i.onchange = () => resolve(i.files[0] || null); i.click();
    });
  };
  G.download = function (dataUrl, name) {
    const a = document.createElement('a'); a.href = dataUrl; a.download = name; a.click();
  };

  /* IndexedDB：存放录音、照片等较大的媒体 */
  G.IDB = {
    _db: null,
    open() {
      return new Promise((res, rej) => {
        if (this._db) return res(this._db);
        const r = indexedDB.open('birthday-gift-media', 1);
        r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('media')) r.result.createObjectStore('media', { keyPath: 'id' }); };
        r.onsuccess = () => { this._db = r.result; res(r.result); };
        r.onerror = () => rej(r.error);
      });
    },
    async put(obj) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('media', 'readwrite'); t.objectStore('media').put(obj); t.oncomplete = res; t.onerror = () => rej(t.error); }); },
    async all() { const db = await this.open(); return new Promise((res, rej) => { const r = db.transaction('media', 'readonly').objectStore('media').getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => rej(r.error); }); },
    async del(id) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('media', 'readwrite'); t.objectStore('media').delete(id); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
  };

  /* 媒体仓库：大图存 IndexedDB，localStorage 只留 'idb:xxx' 引用。
     url() 是同步的（启动时已把媒体全部读进内存），渲染与 PDF 绘制都能直接用。 */
  G.media = {
    _map: Object.create(null),
    disabled: false,
    ready: Promise.resolve(),
    url(ref) {
      if (!ref) return '';
      if (typeof ref !== 'string') return ref;
      return ref.indexOf('idb:') === 0 ? (this._map[ref.slice(4)] || '') : ref;
    },
    async save(dataUrl) {
      if (this.disabled || !dataUrl || dataUrl.indexOf('data:image/') !== 0) return dataUrl;
      try {
        const id = 'm' + G.uid();
        await G.IDB.put({ id, src: dataUrl });
        this._map[id] = dataUrl;
        return 'idb:' + id;
      } catch (e) { this.disabled = true; return dataUrl; }
    },
    async del(ref) {
      if (!ref || ref.indexOf('idb:') !== 0) return;
      const id = ref.slice(4); delete this._map[id];
      try { await G.IDB.del(id); } catch (e) {}
    },
    async hydrate() {
      if (this.disabled) return;
      const keys = ['calendar', 'memories', 'doodles', 'customBg'];
      let changed = false;
      const conv = async v => {
        if (typeof v === 'string' && v.indexOf('data:image/') === 0) { changed = true; return this.save(v); }
        if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = await conv(v[i]); return v; }
        if (v && typeof v === 'object') { for (const k of Object.keys(v)) v[k] = await conv(v[k]); return v; }
        return v;
      };
      for (const k of keys) {
        changed = false;
        const v = G.LS.get(k, null); if (v == null) continue;
        const nv = await conv(v);
        if (changed) G.LS.set(k, nv);
      }
    }
  };
  let mediaSettled = false;
  const mediaWork = (async () => {
    try { (await G.IDB.all()).forEach(o => { if (o && o.id) G.media._map[o.id] = o.src; }); }
    catch (e) { G.media.disabled = true; }
    if (!G.media.disabled) { try { await G.media.hydrate(); } catch (e) {} }
  })().then(() => { mediaSettled = true; });
  G.media.ready = Promise.race([
    mediaWork,
    new Promise(res => setTimeout(() => { if (!mediaSettled) G.media.disabled = true; res(); }, 1500))
  ]);

  /* 背景星尘 */
  function stardust() {
    const box = document.getElementById('stardust'); if (!box) return;
    let html = '';
    for (let i = 0; i < 34; i++) {
      html += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;bottom:-10px;animation-duration:' +
        (14 + Math.random() * 18).toFixed(1) + 's;animation-delay:-' + (Math.random() * 20).toFixed(1) + 's"></i>';
    }
    box.innerHTML = html;
  }

  /* 导航切换：用 pushState，浏览器返回键可以一页页退回 */
  function nav() {
    const quicks = document.querySelectorAll('[data-go]');
    function go(id, fromPop) {
      if (!document.getElementById('sec-' + id)) return;
      document.querySelectorAll('.section').forEach(s => s.classList.toggle('active', s.id === 'sec-' + id));
      document.querySelectorAll('.nav button').forEach(b => b.classList.toggle('active', b.dataset.go === id));
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (!fromPop && location.hash.slice(1) !== id) history.pushState({ section: id }, '', '#' + id);
      window.dispatchEvent(new CustomEvent('gift:section', { detail: id }));
    }
    quicks.forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
    window.addEventListener('popstate', () => go(location.hash.slice(1) || 'home', true));
    const initial = location.hash.slice(1);
    if (initial && document.getElementById('sec-' + initial)) go(initial, true);
    else history.replaceState({ section: 'home' }, '', location.href);
    G.go = go;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const $ = id => document.getElementById(id);
    stardust(); nav();
    G.applyCfg();
    const save = document.getElementById('cfg-save');
    if (save) save.addEventListener('click', () => {
      G.saveCfg({
        name: document.getElementById('cfg-name').value.trim() || '亲爱的你',
        title: document.getElementById('cfg-title').value.trim() || '给她的礼物',
        birthday: document.getElementById('cfg-birthday').value
      });
      G.toast('已经记下啦，礼物会记住这个名字 ♡');
    });
    ['cfg-name', 'cfg-title', 'cfg-birthday'].forEach(id => {
      const el = document.getElementById(id); if (el) el.value = G.cfg[id.replace('cfg-', '')] || '';
    });
    const top = document.getElementById('toTop');
    if (top) {
      window.addEventListener('scroll', () => top.classList.toggle('show', window.scrollY > 420), { passive: true });
      top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    }
    /* 存储空间面板 */
    const used = $('storageUsed'), bar = $('storageBar');
    function refreshStorage() {
      const mb = Number(G.storage.usedMB());
      if (used) used.textContent = mb + ' MB / 约 5 MB';
      if (bar) { bar.style.width = Math.min(100, mb / 5 * 100) + '%'; bar.classList.toggle('warn', mb > 4); }
    }
    if (used || bar) {
      refreshStorage();
      const exp = $('storageExport');
      if (exp) exp.onclick = async () => { await G.storage.exportBackup(); G.toast('备份已下载 ♡'); };
      const imp = $('storageImport'), impFile = $('storageImportFile');
      if (imp && impFile) {
        imp.onclick = () => impFile.click();
        impFile.onchange = async e => {
          const f = e.target.files[0]; if (!f) return;
          try { await G.storage.importBackup(f); G.toast('备份恢复好了，马上刷新'); setTimeout(() => location.reload(), 900); }
          catch (err) { G.toast('恢复失败：' + err.message); }
          e.target.value = '';
        };
      }
      window.addEventListener('gift:storage', refreshStorage);
    }
  });
})(window.Gift);

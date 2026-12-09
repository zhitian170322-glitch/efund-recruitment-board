/* 招聘看板生成器 — 多客户表单状态与看板绑定 */

const DEFAULT_DATA = {
  date: '2026年10月14日',
  interviews: [
    { name: '林洽', round: '二面', when: '今天下午 17:00' }
  ],
  roles: [
    {
      title: '开发工程师 (全栈)',
      team: 'ims权益投交项目组',
      note: '有AI经验，熟练掌握JAVA，愿学其他技术栈，男性优先；PM偏好技术经验丰富、学历好、有AI落地或华为OD经验；控制新增，5年以下不超过 18.5k',
      progress: '需求较多，各组筛选较快，可一直重点跟进',
      featured: true
    },
    {
      title: 'iOS开发',
      team: 'AI工程团队',
      note: '尽量工作 5-10 年，复杂业务有实际经验',
      progress: '笔试通过率较低，需重点跟进',
      featured: false
    },
    {
      title: '开发工程师 (JAVA)',
      team: '投顾系统组',
      note: '有相关工作优先，或复杂、高风险系统均可；不推荐3年以下；需会前端vue2、AI编程',
      progress: '新需求',
      featured: false
    },
    {
      title: '开发工程师 (数据仓库)',
      team: 'AI平台与数据工程部-数据库团',
      note: '实际需招JAVA后端开发，同时也愿意做数据开发的人选',
      progress: '新需求，暂无人选面试',
      featured: false
    },
    {
      title: '开发工程师 (Java)',
      team: '基金运营团队-估值清算团',
      note: '参考曾晓东、冯上超的简历，学历较好、项目经验好的人选',
      progress: '德科一人进入二面',
      featured: false
    },
    {
      title: '开发工程师 (全栈)',
      team: '清算结算团',
      note: '新开岗位，可参考ims全栈，主要为做信创改造',
      progress: '新岗位，未投入',
      featured: false
    },
    {
      title: '测试工程师',
      team: 'ims权益投交项目组',
      note: '有AI经验，会Python、Java；一本以上；学历好但项目经验不足的不推荐；名校应届有好实习也可；可按AI测试/自动化测试招聘；有空窗期需说明',
      progress: '还差1个名额，各家进展较慢，德科一人一面',
      featured: false
    },
    {
      title: '测试工程师 (开发)',
      team: 'iSALE测试团',
      note: '学历好，最好985/211；3年左右经验，有代码量要求；重点关注证券/基金类开发测试，尤其有信创经验',
      progress: '金证8月底通过一人，9月入场',
      featured: false
    }
  ],
  celebrate: {
    enabled: false,
    kicker: '恭喜',
    summary: '',
    cheer: '继续加油，再接再入！',
    people: []
  },
  pending: { enabled: false, people: [] }
};


const CLIENTS_KEY = 'recruit_board_clients_v1';
const DEFAULT_CLIENT = '易方达';
let clientStore = null; // { current, clients: { name: data } }


// ---- 日期：内部存「YYYY年M月D日」，表单用原生日期选择器（YYYY-MM-DD）----
function cnToISO(t) {
  t = String(t || '').trim();
  let m = t.match(/(\d{4})\s*[年\-\/.]\s*(\d{1,2})\s*[月\-\/.]\s*(\d{1,2})/);
  let y, mo, d;
  if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else if ((m = t.match(/(\d{1,2})\s*月\s*(\d{1,2})/))) { y = new Date().getFullYear(); mo = +m[1]; d = +m[2]; }
  else return '';
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return '';
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
function isoToCN(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${+m[1]}年${+m[2]}月${+m[3]}日` : '';
}
function normDate(t) {
  const iso = cnToISO(t);
  if (iso) return isoToCN(iso);
  return String(t || '').trim() ? String(t).trim() : todayCN();
}

function todayCN() {
  const d = new Date();
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}
function defaultCelebrate() {
  return {
    enabled: false,
    kicker: '恭喜',
    summary: '',
    cheer: '继续加油，再接再入！',
    people: []
  };
}
function defaultPending() {
  return { enabled: false, people: [] };
}
function normalizePending(c) {
  c = c && typeof c === 'object' ? c : {};
  return {
    enabled: !!c.enabled,
    people: Array.isArray(c.people) ? c.people.map((p) => ({
      name: String(p?.name || '').trim(),
      title: String(p?.title || '').trim(),
      date: (function () {
        const raw = String(p?.date || '').trim();
        const iso = cnToISO(raw) || (/^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : '');
        return iso || raw;
      })(),
      follow: String(p?.follow || '').trim()
    })) : []
  };
}
function normalizeCelebrate(c) {
  c = c && typeof c === 'object' ? c : {};
  return {
    enabled: !!c.enabled,
    kicker: typeof c.kicker === 'string' ? c.kicker : '恭喜',
    summary: typeof c.summary === 'string' ? c.summary : '',
    cheer: typeof c.cheer === 'string' ? c.cheer : '继续加油，再接再入！',
    people: Array.isArray(c.people) ? c.people.map((p) => ({
      name: String(p?.name || '').trim(),
      title: String(p?.title || '').trim(),
      follow: String(p?.follow || '').trim(),
      note: String(p?.note || '').trim()
    })) : []
  };
}
function emptyClientData(templateType) {
  const t = BoardTemplates[templateType] ? templateType : 'cards';
  return {
    templateType: t,
    date: todayCN(), interviews: [], roles: [], celebrate: defaultCelebrate(), pending: defaultPending(),
    guoxin: normalizeGuoxin(t === 'guoxin' ? BoardTemplates.guoxin.empty() : null),
    penghua: normalizePenghua(t === 'penghua' ? BoardTemplates.penghua.empty() : null),
    clients: normalizeClients(t === 'clients' ? BoardTemplates.clients.empty() : null)
  };
}
function eFundDefault() {
  const d = structuredClone(DEFAULT_DATA);
  d.templateType = 'cards';
  d.guoxin = normalizeGuoxin(null);
  d.penghua = normalizePenghua(null);
  d.clients = normalizeClients(null);
  return d;
}
function loadClientStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(CLIENTS_KEY) || 'null');
    if (raw && raw.clients && Object.keys(raw.clients).length) {
      if (!raw.clients[raw.current]) raw.current = Object.keys(raw.clients)[0];
      for (const k of Object.keys(raw.clients)) {
        raw.clients[k] = normalizeClientData(raw.clients[k]);
      }
      return raw;
    }
  } catch (e) { /* ignore */ }
  // migrate: no previous per-client data existed; seed 易方达 with sample
  return { current: DEFAULT_CLIENT, clients: { [DEFAULT_CLIENT]: eFundDefault() } };
}
function saveClientStore() {
  if (!clientStore || !clientStore.clients[clientStore.current]) return;
  try {
    clientStore.clients[clientStore.current] = normalizeClientData(state);
    localStorage.setItem(CLIENTS_KEY, JSON.stringify(clientStore));
  } catch (e) { console.warn('save failed', e); }
}
function getClient() { return clientStore ? clientStore.current : DEFAULT_CLIENT; }
function boardPayload() { return { ...state, client: getClient() }; }

function renderClientSelect() {
  const sel = $('#client-select');
  if (!sel) return;
  sel.innerHTML = Object.keys(clientStore.clients)
    .map((n) => `<option value="${escapeAttr(n)}"${n === clientStore.current ? ' selected' : ''}>${escapeText(n)}</option>`)
    .join('');
  $('#btn-client-delete').disabled = Object.keys(clientStore.clients).length <= 1;
  renderClientPills();
}
function renderClientPills() {
  const nav = $('#client-pills');
  if (!nav) return;
  nav.innerHTML = Object.keys(clientStore.clients).map((n) =>
    `<button type="button" class="client-pill${n === clientStore.current ? ' active' : ''}" data-client="${escapeAttr(n)}" title="${escapeAttr(n)}"${n === clientStore.current ? ' aria-current="true"' : ''}>${escapeText(n)}</button>`
  ).join('') + '<button type="button" class="client-pill add" id="btn-pill-add" title="新增客户" aria-label="新增客户">+</button>';
}
function loadClient(name) {
  setTimeout(updateSavedLabel, 0);
  clientStore.current = name;
  const d = clientStore.clients[name] || emptyClientData();
  state = structuredClone(normalizeClientData(d));
  renderClientSelect();
  applyTemplateView(state.templateType);
  renderEditors();
  pushToBoard();
  localStorage.setItem(CLIENTS_KEY, JSON.stringify(clientStore));
}
function switchClient(name) {
  collectStateFromForm();
  dirty = false; // autosave persisted it
  saveClientStore();
  loadClient(name);
  updateUndoOcrButton();
  window.dispatchEvent(new CustomEvent('client-switched', { detail: { to: name } }));
  setStatus(`已切换到「${name}」`);
}
function askClientName(msg, def) {
  const n = (prompt(msg, def || '') || '').trim();
  if (!n) return null;
  if (clientStore.clients[n] && n !== def) { alert('已有同名客户'); return null; }
  return n;
}
function addClient() {
  const dlg = $('#client-dialog');
  if (!dlg || typeof dlg.showModal !== 'function') {
    const n = askClientName('新客户名称（例如：华夏）');
    if (n) createClient(n, 'cards');
    return;
  }
  $('#new-client-name').value = '';
  $('#new-client-template').innerHTML = templateOptionsHTML('cards');
  $('#new-client-error').textContent = '';
  dlg.showModal();
  setTimeout(() => $('#new-client-name').focus(), 30);
}
function confirmAddClient(e) {
  if (e) e.preventDefault();
  const n = ($('#new-client-name').value || '').trim();
  const t = $('#new-client-template').value;
  if (!n) { $('#new-client-error').textContent = '请填写客户名称'; return; }
  if (clientStore.clients[n]) { $('#new-client-error').textContent = '已有同名客户'; return; }
  $('#client-dialog').close();
  createClient(n, t);
}
function createClient(n, t) {
  collectStateFromForm();
  saveClientStore();
  clientStore.clients[n] = emptyClientData(t);
  loadClient(n);
  updateUndoOcrButton();
  window.dispatchEvent(new CustomEvent('client-switched', { detail: { to: n } }));
  setStatus(`已新增客户「${n}」（${getTemplate(t).label}）`);
}
function templateOptionsHTML(selected) {
  return Object.keys(BoardTemplates).map((k) =>
    `<option value="${k}"${k === selected ? ' selected' : ''}>${escapeText(BoardTemplates[k].label)}</option>`).join('');
}
function changeTemplateType(t) {
  if (!BoardTemplates[t] || t === state.templateType) return;
  if (!confirm(`把「${getClient()}」的模板改为「${getTemplate(t).label}」？各模板的数据都会保留，可随时切回。`)) {
    $('#client-template').value = state.templateType;
    return;
  }
  collectStateFromForm();
  state.templateType = t;
  state.orientation = normOrientation(null, t);
  saveClientStore();
  loadClient(getClient());
  window.dispatchEvent(new CustomEvent('client-switched', { detail: { to: getClient() } }));
  setStatus(`模板已改为「${getTemplate(t).label}」`);
}
let currentBoardSrc = null;
function applyTemplateView(type) {
  const tpl = getTemplate(type);
  Object.keys(BoardTemplates).forEach((k) => {
    const el = $(BoardTemplates[k].formSelector);
    if (el) el.hidden = k !== type;
  });
  const sel = $('#client-template');
  if (sel) sel.innerHTML = templateOptionsHTML(type);
  window.currentBoardWidth = boardWidthFor(type, state.orientation);
  renderOrientation();
  if ($('#pending-section')) $('#pending-section').hidden = type !== 'cards';
  const iframe = getIframe();
  const src = tpl.boardSrc + (window.BUILD_VERSION ? `?v=${window.BUILD_VERSION}` : '');
  if (iframe && currentBoardSrc !== src) {
    currentBoardSrc = src;
    boardReady = false;
    if (iframe.getAttribute('src') !== src) {
      iframe.setAttribute('src', src);
    }
  }
  if (typeof window.fitPreview === 'function') window.fitPreview();
  window.dispatchEvent(new CustomEvent('template-changed', { detail: { type } }));
}
function renameClient() {
  const old = clientStore.current;
  const n = askClientName('重命名客户', old);
  if (!n || n === old) return;
  collectStateFromForm();
  const rebuilt = {};
  for (const k of Object.keys(clientStore.clients)) rebuilt[k === old ? n : k] = clientStore.clients[k];
  clientStore.clients = rebuilt;
  clientStore.current = n;
  saveClientStore();
  renderClientSelect();
  pushToBoard();
  try { const b = JSON.parse(localStorage.getItem(OCR_BACKUP_KEY) || 'null'); if (b && b.client === old) { b.client = n; localStorage.setItem(OCR_BACKUP_KEY, JSON.stringify(b)); } } catch (e) { /* ignore */ }
  window.dispatchEvent(new CustomEvent('client-renamed', { detail: { from: old, to: n } }));
  updateUndoOcrButton();
  setStatus(`已重命名为「${n}」`);
}
function deleteClient() {
  const names = Object.keys(clientStore.clients);
  if (names.length <= 1) { alert('至少保留一个客户'); return; }
  const cur = clientStore.current;
  if (!confirm(`确定删除客户「${cur}」及其数据？`)) return;
  delete clientStore.clients[cur];
  loadClient(Object.keys(clientStore.clients)[0]);
  setStatus(`已删除「${cur}」`);
}

let state = eFundDefault();
let boardReady = false;
let pendingPush = false;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function getIframe() {
  return $('#board-frame');
}

function pushToBoard() {
  if (clientStore) saveClientStore();
  const iframe = getIframe();
  if (!iframe || !iframe.contentWindow) {
    pendingPush = true;
    return;
  }
  if (!boardReady) {
    pendingPush = true;
    // Still try — board may already have renderBoard
  }
  try {
    if (iframe.contentWindow.renderBoard) {
      iframe.contentWindow.renderBoard(boardPayload());
      boardReady = true;
      pendingPush = false;
      return;
    }
  } catch (e) {
    /* cross-origin or not loaded */
  }
  try {
    iframe.contentWindow.postMessage({ type: 'BOARD_DATA', payload: boardPayload() }, '*');
  } catch (e) {
    console.warn('pushToBoard failed', e);
  }
}

function collectStateFromForm() {
  const dateEl = $('#field-date');
  const date = dateEl ? (dateEl.value ? isoToCN(dateEl.value) : todayCN()) : (state.date || todayCN());
  const interviews = $$('#iv-editor .item-card').map((card) => ({
    name: (card.querySelector('[data-field="name"]')?.value || '').trim(),
    round: normRound(card.querySelector('[data-field="round"]')?.value),
    when: (card.querySelector('[data-field="when"]')?.value || '').trim()
  }));
  const roles = $$('#role-editor .item-card').map((card) => ({
    title: (card.querySelector('[data-field="title"]')?.value || '').trim(),
    team: (card.querySelector('[data-field="team"]')?.value || '').trim(),
    note: (card.querySelector('[data-field="note"]')?.value || '').trim(),
    progress: (card.querySelector('[data-field="progress"]')?.value || '').trim(),
    featured: !!(card.querySelector('[data-field="featured"]')?.checked)
  }));
  const people = $$('#cele-editor .item-card').map((card) => ({
    name: (card.querySelector('[data-field="name"]')?.value || '').trim(),
    title: (card.querySelector('[data-field="title"]')?.value || '').trim(),
    follow: (card.querySelector('[data-field="follow"]')?.value || '').trim(),
    note: (card.querySelector('[data-field="note"]')?.value || '').trim()
  }));
  const celebrate = {
    enabled: !!$('#cele-enabled')?.checked,
    kicker: ($('#cele-kicker')?.value || '').trim() || '恭喜',
    summary: ($('#cele-summary')?.value || '').trim(),
    cheer: ($('#cele-cheer')?.value || '').trim(),
    people
  };
  const pendingPeople = $$('#pending-editor .item-card').map((card) => ({
    name: (card.querySelector('[data-field="name"]')?.value || '').trim(),
    title: (card.querySelector('[data-field="title"]')?.value || '').trim(),
    date: (card.querySelector('[data-field="date"]')?.value || '').trim(),
    follow: (card.querySelector('[data-field="follow"]')?.value || '').trim()
  }));
  const pending = normalizePending({
    enabled: $('#pending-enabled') ? !!$('#pending-enabled').checked : !!(state.pending && state.pending.enabled),
    people: $('#pending-editor') ? pendingPeople : (state.pending?.people || [])
  });
  const guoxin = collectGuoxinFromForm();
  const penghua = collectPenghuaFromForm();
  const clients = collectClientsFromForm();
  state = { templateType: state.templateType || 'cards', date, interviews, roles, celebrate, pending, guoxin, penghua, clients, orientation: normOrientation(state.orientation, state.templateType), savedAt: state.savedAt || null, ...(state.legacyDemand ? { legacyDemand: state.legacyDemand } : {}) };
  return state;
}

function normRound(v) {
  return v === '二面' || v === '笔试' ? v : '一面';
}
function ivCardHTML(iv, idx) {
  const round = normRound(iv.round);
  return `
    <div class="item-card" data-idx="${idx}">
      <div class="item-card-head">
        <span class="item-label">面试 #${idx + 1}</span>
        <button type="button" class="btn btn-danger btn-sm" data-action="remove-iv">删除</button>
      </div>
      <div class="field-row">
        <label>姓名</label>
        <input type="text" data-field="name" value="${escapeAttr(iv.name || '')}" placeholder="候选人姓名">
      </div>
      <div class="field-row two">
        <div>
          <label>轮次</label>
          <select data-field="round">
            <option value="一面"${round === '一面' ? ' selected' : ''}>一面</option>
            <option value="二面"${round === '二面' ? ' selected' : ''}>二面</option>
            <option value="笔试"${round === '笔试' ? ' selected' : ''}>笔试</option>
          </select>
        </div>
        <div>
          <label>时间</label>
          <input type="text" data-field="when" value="${escapeAttr(iv.when || '')}" placeholder="例如：今天下午 17:00">
        </div>
      </div>
    </div>`;
}

function roleCardHTML(role, idx) {
  return `
    <div class="item-card" data-idx="${idx}">
      <div class="item-card-head">
        <span class="item-label">岗位 #${idx + 1}</span>
        <button type="button" class="btn btn-danger btn-sm" data-action="remove-role">删除</button>
      </div>
      <div class="field-row">
        <label>岗位名称</label>
        <input type="text" data-field="title" value="${escapeAttr(role.title || '')}" placeholder="例如：开发工程师 (全栈)">
      </div>
      <div class="field-row">
        <label>团队</label>
        <input type="text" data-field="team" value="${escapeAttr(role.team || '')}" placeholder="例如：ims权益投交项目组">
      </div>
      <div class="field-row">
        <label>备注要求</label>
        <textarea data-field="note" rows="3" placeholder="任职要求、偏好等">${escapeText(role.note || '')}</textarea>
      </div>
      <div class="field-row">
        <label>进展</label>
        <input type="text" data-field="progress" value="${escapeAttr(role.progress || '')}" placeholder="不需要写「进展：」前缀">
      </div>
      <div class="field-row check">
        <label><input type="checkbox" data-field="featured"${role.featured ? ' checked' : ''}> 重点岗位</label>
      </div>
    </div>`;
}


function celeCardHTML(p, idx) {
  return `
    <div class="item-card" data-idx="${idx}">
      <div class="item-card-head">
        <span class="item-label">入职 #${idx + 1}</span>
        <button type="button" class="btn btn-danger btn-sm" data-action="remove-cele">删除</button>
      </div>
      <div class="field-row two">
        <div>
          <label>姓名</label>
          <input type="text" data-field="name" value="${escapeAttr(p.name || '')}" placeholder="入职同学">
        </div>
        <div>
          <label>岗位</label>
          <input type="text" data-field="title" value="${escapeAttr(p.title || '')}" placeholder="例如：全栈开发（IMS）">
        </div>
      </div>
      <div class="field-row two">
        <div>
          <label>跟进人</label>
          <input type="text" data-field="follow" value="${escapeAttr(p.follow || '')}" placeholder="例如：杨燕">
        </div>
        <div>
          <label>备注 / 状态</label>
          <input type="text" data-field="note" value="${escapeAttr(p.note || '')}" placeholder="例如：今天入职">
        </div>
      </div>
    </div>`;
}


// ---- 国信看板编辑器 ----
let lastRichField = null;
function gxRowHTML(r, gi, ri, total) {
  return `
      <div class="gx-row" data-g="${gi}" data-r="${ri}">
        <div class="gx-row-head">
          <span class="item-label">子行 ${ri + 1}</span>
          <span class="row-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-action="gx-row-up"${ri === 0 ? ' disabled' : ''} title="上移">↑</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="gx-row-down"${ri === total - 1 ? ' disabled' : ''} title="下移">↓</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="gx-row-del"${total <= 1 ? ' disabled' : ''}>删除</button>
          </span>
        </div>
        <div class="field-row check"><label><input type="checkbox" data-f="highlight"${r.highlight ? ' checked' : ''}> 重点岗位</label></div>
        <div class="field-row"><label>重点描述</label><textarea data-f="skills" rows="3">${escapeText(r.skills)}</textarea></div>
        <div class="field-row three-even">
          <div><label>面试方式</label><textarea data-f="interview" rows="2">${escapeText(r.interview)}</textarea></div>
          <div><label>详细地址</label><textarea data-f="address" rows="2">${escapeText(r.address)}</textarea></div>
          <div><label>备注</label><textarea data-f="pm" rows="2">${escapeText(r.pm)}</textarea></div>
        </div>
      </div>`;
}
function gxGroupHTML(g, gi, total) {
  return `
    <div class="item-card gx-group" data-g="${gi}">
      <div class="item-card-head">
        <span class="item-label">岗位组 #${gi + 1}</span>
        <span class="row-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-action="gx-up"${gi === 0 ? ' disabled' : ''} title="上移">↑</button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="gx-down"${gi === total - 1 ? ' disabled' : ''} title="下移">↓</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="gx-del">删除</button>
        </span>
      </div>
      <div class="field-row two-even">
        <div><label>岗位</label><input type="text" data-gf="role" value="${escapeAttr(g.role)}" placeholder="例如：Java"></div>
        <div><label>项目组</label><input type="text" data-gf="team" value="${escapeAttr(g.team)}"></div>
      </div>
      <div class="field-row"><label>岗位补充说明</label><input type="text" data-gf="roleNote" value="${escapeAttr(g.roleNote)}" placeholder="例如：**(优先统招本科，现场面试)**"></div>
      <div class="field-row three-even">
        <div><label>当日招聘目标</label><input type="text" data-gf="target" value="${escapeAttr(g.target)}" inputmode="numeric"></div>
        <div><label>薪资</label><input type="text" data-gf="salary" value="${escapeAttr(g.salary)}"></div>
        <div><label>年限</label><input type="text" data-gf="years" value="${escapeAttr(g.years)}"></div>
      </div>
      <div class="gx-rows">${g.rows.map((r, ri) => gxRowHTML(r, gi, ri, g.rows.length)).join('')}</div>
      <div class="section-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="gx-row-add">+ 添加子行</button></div>
    </div>`;
}
function collectGuoxinFromForm() {
  if (!$('#gx-editor')) return normalizeGuoxin(state.guoxin);
  const groups = $$('#gx-editor .gx-group').map((card) => {
    const v = (f) => (card.querySelector(`[data-gf="${f}"]`)?.value || '');
    return {
      role: v('role'), team: v('team'), roleNote: v('roleNote'), target: v('target'), salary: v('salary'), years: v('years'),
      rows: Array.from(card.querySelectorAll('.gx-row')).map((row) => {
        const w = (f) => (row.querySelector(`[data-f="${f}"]`)?.value || '');
        return {
          skills: w('skills'), interview: w('interview'), address: w('address'), pm: w('pm'),
          highlight: !!row.querySelector('[data-f="highlight"]')?.checked
        };
      })
    };
  });
  return normalizeGuoxin({ title: $('#gx-title')?.value ?? '', groups });
}
function renderGuoxinEditor() {
  const ed = $('#gx-editor');
  if (!ed) return;
  const g = normalizeGuoxin(state.guoxin);
  state.guoxin = g;
  $('#gx-title').value = g.title;
  ed.innerHTML = g.groups.length ? g.groups.map((x, i) => gxGroupHTML(x, i, g.groups.length)).join('')
    : '<p class="editor-empty">暂无岗位，点击下方「添加岗位组」，或用截图识别 / 载入示例</p>';
  updateGuoxinCount();
}
function updateGuoxinCount() {
  const g = state.guoxin || { groups: [] };
  if ($('#gx-count')) $('#gx-count').textContent = String(g.groups.length);
}
function guoxinMutate(fn) {
  markDirty();
  collectStateFromForm();
  fn(state.guoxin.groups);
  renderEditors();
  pushToBoard();
}
function loadGuoxinSample() {
  if (state.guoxin.groups.length && !confirm('用截图里的示例覆盖当前国信看板内容？')) return;
  collectStateFromForm();
  state.guoxin = normalizeGuoxin(BoardTemplates.guoxin.sample());
  renderEditors();
  pushToBoard();
  setStatus('已载入国信看板示例');
}
// ---- 鹏华看板编辑器 ----
const PH_URGENCY = ['一般', '紧急/重要'];
function phUrgencyOptions(cur) {
  const opts = PH_URGENCY.slice();
  if (cur && !opts.includes(cur)) opts.unshift(cur);
  return opts.map((o) => `<option value="${escapeAttr(o)}"${o === cur ? ' selected' : ''}>${escapeText(o)}</option>`).join('');
}
function phRoleHTML(r, i, total) {
  return `
    <div class="item-card ph-role" data-i="${i}">
      <div class="item-card-head">
        <span class="item-label">岗位 #${i + 1}</span>
        <span class="row-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-action="ph-up"${i === 0 ? ' disabled' : ''} title="上移">↑</button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="ph-down"${i === total - 1 ? ' disabled' : ''} title="下移">↓</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="ph-del">删除</button>
        </span>
      </div>
      <div class="field-row two-even">
        <div><label>项目名称</label><input type="text" data-field="project" value="${escapeAttr(r.project)}" placeholder="例如：鹏华基金"></div>
        <div><label>岗位名称</label><input type="text" data-field="title" value="${escapeAttr(r.title)}" placeholder="例如：ta测试"></div>
      </div>
      <div class="field-row three-even">
        <div><label>岗位状态</label><input type="text" data-field="status" value="${escapeAttr(r.status)}" placeholder="开启"></div>
        <div><label>紧急程度</label><select data-field="urgency">${phUrgencyOptions(r.urgency || '一般')}</select></div>
        <div><label>需求数</label><input type="text" data-field="headcount" value="${escapeAttr(r.headcount)}" inputmode="numeric" placeholder="1"></div>
      </div>
      <div class="field-row two-even">
        <div><label>面试官</label><input type="text" data-field="interviewer" value="${escapeAttr(r.interviewer)}" placeholder="面试官姓名"></div>
        <div><label>薪资范围</label><input type="text" data-field="salary" value="${escapeAttr(r.salary)}" placeholder="例如：10-12k初级"></div>
      </div>
      <div class="field-row">
        <label>截止时间</label>
        <input type="text" data-field="deadline" value="${escapeAttr(r.deadline)}" placeholder="可空，例如：截至11.27 12点 (4/4)">
      </div>
      <div class="field-row">
        <label>备注</label>
        <textarea data-field="note" rows="2" placeholder="可空">${escapeText(r.note)}</textarea>
      </div>
    </div>`;
}
function collectPenghuaFromForm() {
  if (!$('#ph-editor')) return normalizePenghua(state.penghua);
  const roles = $$('#ph-editor .ph-role').map((card) => {
    const v = (f) => (card.querySelector(`[data-field="${f}"]`)?.value || '');
    return {
      project: v('project'), title: v('title'), status: v('status'), urgency: v('urgency'),
      interviewer: v('interviewer'), deadline: v('deadline'), headcount: v('headcount'),
      salary: v('salary'), note: v('note')
    };
  });
  return normalizePenghua({ roles });
}
function renderPenghuaEditor() {
  const ed = $('#ph-editor');
  if (!ed) return;
  const p = normalizePenghua(state.penghua);
  state.penghua = p;
  ed.innerHTML = p.roles.length
    ? p.roles.map((r, i) => phRoleHTML(r, i, p.roles.length)).join('')
    : '<p class="editor-empty">暂无岗位，点击下方「添加岗位」，或用截图识别 / 载入示例</p>';
  updatePenghuaCount();
}
function updatePenghuaCount() {
  const n = (state.penghua && state.penghua.roles) ? state.penghua.roles.length : 0;
  if ($('#ph-count')) $('#ph-count').textContent = String(n);
}
function penghuaMutate(fn) {
  markDirty();
  collectStateFromForm();
  fn(state.penghua.roles);
  renderEditors();
  pushToBoard();
}
function loadPenghuaSample() {
  if (state.penghua.roles.length && !confirm('用截图里的示例覆盖当前鹏华看板内容？')) return;
  collectStateFromForm();
  state.penghua = normalizePenghua(BoardTemplates.penghua.sample());
  renderEditors();
  pushToBoard();
  setStatus('已载入鹏华看板示例');
}

function cdRoleHTML(r, i, total) {
  return `
    <div class="item-card cd-role" data-i="${i}">
      <div class="item-card-head">
        <span class="item-label">岗位 #${i + 1}</span>
        <span class="row-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-action="cd-up"${i === 0 ? ' disabled' : ''} title="上移">↑</button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="cd-down"${i === total - 1 ? ' disabled' : ''} title="下移">↓</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="cd-del">删除</button>
        </span>
      </div>
      <div class="field-row two-even">
        <div><label>客户</label><input type="text" data-field="client" value="${escapeAttr(r.client)}" placeholder="例如：大成基金"></div>
        <div><label>需求岗位</label><input type="text" data-field="title" value="${escapeAttr(r.title)}" placeholder="例如：全栈"></div>
      </div>
      <div class="field-row two-even">
        <div><label>级别</label><input type="text" data-field="level" value="${escapeAttr(r.level)}" placeholder="中级 / 中高级 / 高级，可自填"></div>
        <div><label>需求数</label><input type="text" data-field="headcount" value="${escapeAttr(r.headcount)}" inputmode="numeric" placeholder="可空"></div>
      </div>
      <div class="field-row">
        <label>重点技能</label>
        <textarea data-field="skills" rows="4" placeholder="选中文字可标红，或写 **文字**">${escapeText(r.skills)}</textarea>
      </div>
      <div class="field-row">
        <label>备注</label>
        <textarea data-field="note" rows="2" placeholder="其他情况，可空">${escapeText(r.note)}</textarea>
      </div>
      <div class="field-row check"><label><input type="checkbox" data-field="highlight"${r.highlight ? ' checked' : ''}> 重点/紧急（看板上靠前，与技能里的红字无关）</label></div>
    </div>`;
}
function collectClientsFromForm() {
  if (!$('#cd-editor')) return normalizeClients(state.clients);
  const roles = $$('#cd-editor .cd-role').map((card) => {
    const v = (f) => (card.querySelector(`[data-field="${f}"]`)?.value || '');
    return {
      client: v('client'), title: v('title'), level: v('level'), skills: v('skills'),
      note: v('note'), headcount: v('headcount'),
      highlight: !!card.querySelector('[data-field="highlight"]')?.checked
    };
  });
  return normalizeClients({ roles });
}
function renderClientsEditor() {
  const ed = $('#cd-editor');
  if (!ed) return;
  const c = normalizeClients(state.clients);
  state.clients = c;
  ed.innerHTML = c.roles.length
    ? c.roles.map((r, i) => cdRoleHTML(r, i, c.roles.length)).join('')
    : '<p class="editor-empty">暂无岗位，点击下方「添加岗位」，或用截图识别 / 载入示例</p>';
  updateClientsCount();
}
function updateClientsCount() {
  const n = (state.clients && state.clients.roles) ? state.clients.roles.length : 0;
  if ($('#cd-count')) $('#cd-count').textContent = String(n);
}
function clientsMutate(fn) {
  markDirty();
  collectStateFromForm();
  fn(state.clients.roles);
  renderEditors();
  pushToBoard();
}
function loadClientsSample() {
  if (state.clients.roles.length && !confirm('用截图里的示例覆盖当前欣怡客户需求招聘看板？')) return;
  collectStateFromForm();
  state.clients = normalizeClients(BoardTemplates.clients.sample());
  renderEditors();
  pushToBoard();
  setStatus('已载入欣怡客户需求招聘看板示例');
}

function isRedField(el) {
  if (!el || !el.matches || el.disabled || el.readOnly) return false;
  if (el.closest('#iv-editor') && el.matches('input[data-field="name"], input[data-field="when"]')) return true;
  const form = el.closest('#form-guoxin');
  if (form && !form.hidden) {
    if (el.id === 'gx-title') return true;
    return el.matches(
      'input[data-gf="role"], input[data-gf="team"], input[data-gf="roleNote"], textarea[data-f="skills"], textarea[data-f="interview"], textarea[data-f="address"], textarea[data-f="pm"]'
    );
  }
  const cd = el.closest('#form-clients');
  if (cd && !cd.hidden) {
    return el.matches('input[data-field="client"], input[data-field="title"], input[data-field="level"], textarea[data-field="skills"], textarea[data-field="note"]');
  }
  const cards = el.closest('#form-cards');
  if (cards && !cards.hidden) {
    return el.matches('#role-editor input[data-field="title"], #role-editor input[data-field="team"], #role-editor textarea[data-field="note"], #role-editor input[data-field="progress"]');
  }
  return false;
}
// Selection wholly inside one **...** span (the same pairs the board renders).
function findRedSpan(value, start, end) {
  if (start == null || end == null || end <= start) return null;
  const re = /\*\*([\s\S]+?)\*\*/g;
  let m;
  while ((m = re.exec(value))) {
    const outerStart = m.index;
    const outerEnd = outerStart + m[0].length;
    if (start >= outerStart && end <= outerEnd) {
      return { outerStart, outerEnd, innerStart: outerStart + 2, innerEnd: outerEnd - 2 };
    }
  }
  return null;
}
function findSizeSpan(value, start, end) {
  if (start == null || end == null || end <= start) return null;
  const re = /\{\{(大|小)\}\}([\s\S]+?)\{\{\/\1\}\}/g;
  let m;
  while ((m = re.exec(value))) {
    const outerStart = m.index;
    const outerEnd = outerStart + m[0].length;
    if (start >= outerStart && end <= outerEnd) {
      const openLen = ('{{' + m[1] + '}}').length;
      const closeLen = ('{{/' + m[1] + '}}').length;
      return {
        size: m[1],
        outerStart,
        outerEnd,
        innerStart: outerStart + openLen,
        innerEnd: outerEnd - closeLen,
        inner: m[2]
      };
    }
  }
  return null;
}
function applySize(el, size) {
  if (!el || !document.body.contains(el)) return false;
  const a = el.selectionStart, b = el.selectionEnd;
  if (a == null || a === b) return false;
  const v = el.value;
  const span = findSizeSpan(v, a, b);
  let next, selStart, selEnd;
  if (size === '中') {
    if (!span) return true;
    next = v.slice(0, span.outerStart) + span.inner + v.slice(span.outerEnd);
    selStart = span.outerStart;
    selEnd = span.outerStart + span.inner.length;
  } else if (span && span.size === size) {
    return true;
  } else if (span) {
    const open = '{{' + size + '}}';
    const close = '{{/' + size + '}}';
    next = v.slice(0, span.outerStart) + open + span.inner + close + v.slice(span.outerEnd);
    selStart = span.outerStart + open.length;
    selEnd = selStart + span.inner.length;
  } else {
    const sel = v.slice(a, b);
    const open = '{{' + size + '}}';
    const close = '{{/' + size + '}}';
    next = v.slice(0, a) + open + sel + close + v.slice(b);
    selStart = a + open.length;
    selEnd = selStart + sel.length;
  }
  el.value = next;
  el.focus();
  el.setSelectionRange(selStart, selEnd);
  lastRichField = el;
  syncFromFormAndPreview();
  return true;
}
function expandCaretToToken(el) {
  const v = el.value || '';
  let i = el.selectionStart;
  let j = el.selectionEnd;
  if (i == null || i !== j || !v.length) return;
  if (i >= v.length) i = v.length - 1;
  const stop = (ch) => /[\s,，。．、；;：:！!？?\n]/.test(ch);
  let a = i;
  let b = Math.min(i + 1, v.length);
  while (a > 0 && !stop(v[a - 1])) a--;
  while (b < v.length && !stop(v[b])) b++;
  if (b > a) el.setSelectionRange(a, b);
}
function applyRedToggle(el) {
  if (!el || !document.body.contains(el)) return false;
  const a = el.selectionStart, b = el.selectionEnd;
  if (a == null || a === b) return false;
  const v = el.value;
  const span = findRedSpan(v, a, b);
  let next, selStart, selEnd;
  if (span) {
    const inner = v.slice(span.innerStart, span.innerEnd);
    next = v.slice(0, span.outerStart) + inner + v.slice(span.outerEnd);
    selStart = span.outerStart;
    selEnd = span.outerStart + inner.length;
  } else {
    const sel = v.slice(a, b);
    next = v.slice(0, a) + '**' + sel + '**' + v.slice(b);
    selStart = a + 2;
    selEnd = a + 2 + sel.length;
  }
  el.value = next;
  el.focus();
  el.setSelectionRange(selStart, selEnd);
  lastRichField = el;
  syncFromFormAndPreview();
  return true;
}
function markRedSelection() {
  const el = lastRichField;
  if (!isRedField(el) && !(el && document.body.contains(el))) { setStatus('先点进一个文字框并选中要标红的文字', true); return; }
  if (!el || !document.body.contains(el)) { setStatus('先点进一个文字框并选中要标红的文字', true); return; }
  const a = el.selectionStart, b = el.selectionEnd;
  if (a == null || a === b) { setStatus('先选中要标红的文字', true); el.focus(); return; }
  if (!applyRedToggle(el)) setStatus('先选中要标红的文字', true);
  else refreshRedPop();
}
function caretViewportPoint(el, index) {
  const computed = getComputedStyle(el);
  const div = document.createElement('div');
  const style = div.style;
  const props = ['direction', 'boxSizing', 'width', 'height', 'overflowX', 'overflowY', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'fontStyle', 'fontVariant', 'fontWeight', 'fontStretch', 'fontSize', 'fontFamily', 'lineHeight', 'textAlign', 'textTransform', 'textIndent', 'letterSpacing', 'wordSpacing'];
  style.position = 'absolute';
  style.visibility = 'hidden';
  style.whiteSpace = el.nodeName === 'TEXTAREA' ? 'pre-wrap' : 'nowrap';
  style.wordWrap = 'break-word';
  style.top = '0';
  style.left = '0';
  props.forEach((p) => { style[p] = computed[p]; });
  div.textContent = el.value.slice(0, index);
  const marker = document.createElement('span');
  marker.textContent = el.value.slice(index, index + 1) || '.';
  div.appendChild(marker);
  document.body.appendChild(div);
  const top = marker.offsetTop + (parseFloat(computed.borderTopWidth) || 0);
  const left = marker.offsetLeft + (parseFloat(computed.borderLeftWidth) || 0);
  const lh = parseFloat(computed.lineHeight);
  const height = Number.isFinite(lh) ? lh : (parseFloat(computed.fontSize) || 16) * 1.45;
  div.remove();
  const rect = el.getBoundingClientRect();
  return {
    x: rect.left + left - el.scrollLeft,
    y: rect.top + top - el.scrollTop,
    height
  };
}
function hideRedPop() {
  const pop = $('#red-pop');
  if (!pop) return;
  pop.classList.remove('show');
  pop.setAttribute('aria-hidden', 'true');
}
function positionRedPop(el) {
  const pop = $('#red-pop');
  if (!pop) return;
  let x, y, h;
  try {
    const pt = caretViewportPoint(el, el.selectionEnd);
    x = pt.x;
    y = pt.y + pt.height + 6;
    h = pt.height;
  } catch (e) {
    const r = el.getBoundingClientRect();
    x = r.left + 8;
    y = r.bottom + 6;
    h = 20;
  }
  pop.classList.add('show');
  const pw = pop.offsetWidth, ph = pop.offsetHeight;
  if (x + pw > window.innerWidth - 8) x = window.innerWidth - pw - 8;
  if (x < 8) x = 8;
  if (y + ph > window.innerHeight - 8) y = Math.max(8, y - h - ph - 12);
  pop.style.left = Math.round(x) + 'px';
  pop.style.top = Math.round(y) + 'px';
}
function refreshRedPop() {
  const pop = $('#red-pop');
  const btn = $('#red-pop-btn');
  if (!pop || !btn) return;
  const el = document.activeElement;
  if (!isRedField(el)) { hideRedPop(); return; }
  const a = el.selectionStart, b = el.selectionEnd;
  if (a == null || a === b) { hideRedPop(); return; }
  lastRichField = el;
  btn.textContent = findRedSpan(el.value, a, b) ? '取消标红' : '标红';
  const sized = findSizeSpan(el.value, a, b);
  pop.querySelectorAll('[data-size]').forEach((b) => {
    const on = b.dataset.size === '中' ? !sized : !!(sized && sized.size === b.dataset.size);
    b.classList.toggle('on', on);
  });
  pop.setAttribute('aria-hidden', 'false');
  positionRedPop(el);
}
let redPointerSelecting = false;
let redPressTimer = null;
let redPressStart = null;
function bindRedPop() {
  const pop = $('#red-pop');
  if (!pop || pop.dataset.bound) return;
  pop.dataset.bound = '1';
  pop.addEventListener('mousedown', (e) => e.preventDefault());
  pop.addEventListener('click', (e) => {
    const el = isRedField(document.activeElement) ? document.activeElement : lastRichField;
    const sizeBtn = e.target.closest && e.target.closest('[data-size]');
    if (sizeBtn) {
      if (!applySize(el, sizeBtn.dataset.size)) return;
      refreshRedPop();
      return;
    }
    if (!(e.target.closest && e.target.closest('#red-pop-btn'))) return;
    if (!applyRedToggle(el)) return;
    refreshRedPop();
  });
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('#red-pop')) return;
    redPointerSelecting = true;
    if (redPressTimer) clearTimeout(redPressTimer);
    redPressStart = null;
    if (!isRedField(e.target) || e.button !== 0) return;
    redPressStart = { x: e.clientX, y: e.clientY, el: e.target };
    redPressTimer = setTimeout(() => {
      redPressTimer = null;
      const el = redPressStart && redPressStart.el;
      if (!el || !document.body.contains(el)) return;
      if (el.selectionStart === el.selectionEnd) expandCaretToToken(el);
      if (el.selectionStart != null && el.selectionStart !== el.selectionEnd) {
        lastRichField = el;
        refreshRedPop();
      }
    }, 480);
  });
  document.addEventListener('pointermove', (e) => {
    if (!redPressTimer || !redPressStart) return;
    if (Math.abs(e.clientX - redPressStart.x) > 10 || Math.abs(e.clientY - redPressStart.y) > 10) {
      clearTimeout(redPressTimer);
      redPressTimer = null;
    }
  });
  document.addEventListener('pointerup', () => {
    if (redPressTimer) { clearTimeout(redPressTimer); redPressTimer = null; }
    redPointerSelecting = false;
    requestAnimationFrame(refreshRedPop);
  });
  document.addEventListener('pointercancel', () => {
    if (redPressTimer) { clearTimeout(redPressTimer); redPressTimer = null; }
  });
  document.addEventListener('contextmenu', (e) => {
    if (isRedField(e.target) && $('#red-pop')?.classList.contains('show')) e.preventDefault();
  });
  document.addEventListener('selectionchange', () => {
    if (redPointerSelecting) return;
    refreshRedPop();
  });
  document.addEventListener('keyup', (e) => {
    if (isRedField(e.target) || e.key === 'Escape') {
      if (e.key === 'Escape') hideRedPop();
      else refreshRedPop();
    }
  });
  document.querySelector('.panel')?.addEventListener('scroll', () => {
    if ($('#red-pop')?.classList.contains('show')) refreshRedPop();
  }, { passive: true });
}

function escapeAttr(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeText(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function pendingCardHTML(p, idx) {
  const iso = cnToISO(p.date) || (/^\d{4}-\d{2}-\d{2}$/.test(String(p.date || '')) ? p.date : '');
  return `
    <div class="item-card" data-idx="${idx}">
      <div class="item-card-head">
        <span class="item-label">待入职 #${idx + 1}</span>
        <button type="button" class="btn btn-danger btn-sm" data-action="remove-pending">删除</button>
      </div>
      <div class="field-row two">
        <div>
          <label>姓名</label>
          <input type="text" data-field="name" value="${escapeAttr(p.name || '')}" placeholder="待入职同学">
        </div>
        <div>
          <label>岗位</label>
          <input type="text" data-field="title" value="${escapeAttr(p.title || '')}" placeholder="例如：开发工程师">
        </div>
      </div>
      <div class="field-row">
        <label>预计入职日期</label>
        <div class="date-row">
          <input type="date" data-field="date" value="${escapeAttr(iso || '')}">
          <button type="button" class="btn btn-ghost btn-sm" data-action="pending-today">今天</button>
        </div>
      </div>
      <div class="field-row">
        <label>跟进人</label>
        <input type="text" data-field="follow" value="${escapeAttr(p.follow || '')}" placeholder="跟进人">
      </div>
    </div>`;
}

function renderEditors() {
  const ivEditor = $('#iv-editor');
  const roleEditor = $('#role-editor');
  const celeEditor = $('#cele-editor');
  const cele = normalizeCelebrate(state.celebrate);
  state.celebrate = cele;
  const pend = normalizePending(state.pending);
  state.pending = pend;
  const pendingEditor = $('#pending-editor');
  ivEditor.innerHTML = state.interviews.length
    ? state.interviews.map(ivCardHTML).join('')
    : '<p class="editor-empty">暂无面试，点击下方「添加面试」</p>';
  roleEditor.innerHTML = state.roles.length
    ? state.roles.map(roleCardHTML).join('')
    : '<p class="editor-empty">暂无岗位，点击下方「添加岗位」</p>';
  if (celeEditor) {
    celeEditor.innerHTML = cele.people.length
      ? cele.people.map(celeCardHTML).join('')
      : '<p class="editor-empty">暂无入职同学，打开开关后添加</p>';
  }
  if (pendingEditor) {
    pendingEditor.innerHTML = pend.people.length
      ? pend.people.map(pendingCardHTML).join('')
      : '<p class="editor-empty">暂无待入职，打开开关后添加</p>';
  }
  $('#field-date').value = cnToISO(state.date) || cnToISO(todayCN());
  $('#iv-count').textContent = String(state.interviews.length);
  $('#role-count').textContent = String(state.roles.length);
  const celeCount = $('#cele-count');
  if (celeCount) celeCount.textContent = String(cele.people.length);
  const en = $('#cele-enabled');
  if (en) en.checked = !!cele.enabled;
  const kicker = $('#cele-kicker');
  if (kicker) kicker.value = cele.kicker || '恭喜';
  const summary = $('#cele-summary');
  if (summary) summary.value = cele.summary || '';
  const cheer = $('#cele-cheer');
  if (cheer) cheer.value = cele.cheer || '';
  const body = $('#cele-body');
  if (body) body.hidden = !cele.enabled;
  const pendCount = $('#pending-count');
  if (pendCount) pendCount.textContent = String(pend.people.length);
  const pendEn = $('#pending-enabled');
  if (pendEn) pendEn.checked = !!pend.enabled;
  const pendBody = $('#pending-body');
  if (pendBody) pendBody.hidden = !pend.enabled;
  renderGuoxinEditor();
  renderPenghuaEditor();
  renderClientsEditor();
}

function syncFromFormAndPreview() {
  markDirty();
  collectStateFromForm();
  $('#iv-count').textContent = String(state.interviews.length);
  $('#role-count').textContent = String(state.roles.length);
  const celeCount = $('#cele-count');
  if (celeCount) celeCount.textContent = String((state.celebrate?.people || []).length);
  const body = $('#cele-body');
  if (body) body.hidden = !state.celebrate?.enabled;
  const pendCount = $('#pending-count');
  if (pendCount) pendCount.textContent = String((state.pending?.people || []).length);
  const pendBody = $('#pending-body');
  if (pendBody) pendBody.hidden = !state.pending?.enabled;
  updateGuoxinCount();
  updatePenghuaCount();
  updateClientsCount();
  pushToBoard();
}

function addInterview() {
  markDirty();
  collectStateFromForm();
  state.interviews.push({ name: '', round: '一面', when: '' });
  renderEditors();
  pushToBoard();
}

function addRole() {
  markDirty();
  collectStateFromForm();
  state.roles.push({ title: '', team: '', note: '', progress: '', featured: false });
  renderEditors();
  pushToBoard();
}

function removeInterview(idx) {
  markDirty();
  collectStateFromForm();
  state.interviews.splice(idx, 1);
  renderEditors();
  pushToBoard();
}

function removeRole(idx) {
  markDirty();
  collectStateFromForm();
  state.roles.splice(idx, 1);
  renderEditors();
  pushToBoard();
}

function addCelebratePerson() {
  markDirty();
  collectStateFromForm();
  if (!state.celebrate) state.celebrate = defaultCelebrate();
  state.celebrate.enabled = true;
  state.celebrate.people.push({ name: '', title: '', follow: '', note: '' });
  renderEditors();
  pushToBoard();
}

function removeCelebratePerson(idx) {
  markDirty();
  collectStateFromForm();
  state.celebrate.people.splice(idx, 1);
  renderEditors();
  pushToBoard();
}

function addPendingPerson() {
  markDirty();
  collectStateFromForm();
  if (!state.pending) state.pending = defaultPending();
  state.pending.enabled = true;
  state.pending.people.push({ name: '', title: '', date: '', follow: '' });
  renderEditors();
  pushToBoard();
}

function removePendingPerson(idx) {
  markDirty();
  collectStateFromForm();
  state.pending.people.splice(idx, 1);
  renderEditors();
  pushToBoard();
}

function exportJSON() {
  collectStateFromForm();
  const blob = new Blob([JSON.stringify({ client: getClient(), ...normalizeClientData(state) }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  const stamp = (state.date || 'board').replace(/[^\d\w\u4e00-\u9fff-]+/g, '_');
  a.href = URL.createObjectURL(blob);
  a.download = `${getClient()}招聘看板_${stamp}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function importJSON(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || typeof data !== 'object') throw new Error('格式不对');
      const cname = typeof data.client === 'string' ? data.client.trim() : '';
      if (cname && cname !== getClient()) {
        collectStateFromForm();
        saveClientStore();
        if (!clientStore.clients[cname]) clientStore.clients[cname] = emptyClientData();
        clientStore.current = cname;
        renderClientSelect();
      }
      state = normalizeClientData(data);
      applyTemplateView(state.templateType);
      renderEditors();
      pushToBoard();
      setStatus(`已导入到「${getClient()}」`);
    } catch (e) {
      setStatus('导入失败：JSON 无效', true);
    }
  };
  reader.readAsText(file);
}

function setStatus(msg, isError) {
  const el = $('#status');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('error', !!isError);
  el.classList.toggle('ok', !isError && !!msg);
}


function initOcrPanelToggle() {
  const det = document.getElementById('ocr-settings');
  if (!det) return;
  const KEY = 'recruit_board_ocr_panel_open';
  try { det.open = localStorage.getItem(KEY) === '1'; } catch (e) { det.open = false; }
  det.addEventListener('toggle', () => {
    try { localStorage.setItem(KEY, det.open ? '1' : '0'); } catch (e) {}
  });
}

function bindEvents() {
  // 日期选择器：点击输入框任意位置都打开日历（Edge/Chrome 支持 showPicker）
  document.addEventListener('click', (e) => {
    const el = e.target;
    if (el && el.tagName === 'INPUT' && el.type === 'date' && typeof el.showPicker === 'function') {
      try { el.showPicker(); } catch (err) {}
    }
  });
  $('#field-date').addEventListener('input', syncFromFormAndPreview);
  $('#field-date').addEventListener('change', syncFromFormAndPreview);
  $('#btn-date-today')?.addEventListener('click', () => { $('#field-date').value = cnToISO(todayCN()); syncFromFormAndPreview(); });

  $('#iv-editor').addEventListener('input', syncFromFormAndPreview);
  $('#iv-editor').addEventListener('change', syncFromFormAndPreview);
  $('#role-editor').addEventListener('input', syncFromFormAndPreview);
  $('#role-editor').addEventListener('change', syncFromFormAndPreview);
  const celeEd = $('#cele-editor');
  if (celeEd) {
    celeEd.addEventListener('input', syncFromFormAndPreview);
    celeEd.addEventListener('change', syncFromFormAndPreview);
    celeEd.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action="remove-cele"]');
      if (!btn) return;
      const card = btn.closest('.item-card');
      const idx = Number(card?.dataset.idx);
      if (!Number.isNaN(idx)) removeCelebratePerson(idx);
    });
  }
  const pendEd = $('#pending-editor');
  if (pendEd) {
    pendEd.addEventListener('input', syncFromFormAndPreview);
    pendEd.addEventListener('change', syncFromFormAndPreview);
    pendEd.addEventListener('click', (e) => {
      const tb = e.target.closest('[data-action="pending-today"]');
      if (tb) {
        const inp = tb.closest('.date-row')?.querySelector('input[type="date"]');
        if (inp) { inp.value = cnToISO(todayCN()); syncFromFormAndPreview(); }
        return;
      }
      const btn = e.target.closest('[data-action="remove-pending"]');
      if (!btn) return;
      const card = btn.closest('.item-card');
      const idx = Number(card?.dataset.idx);
      if (!Number.isNaN(idx)) removePendingPerson(idx);
    });
  }
  $('#pending-enabled')?.addEventListener('change', () => {
    collectStateFromForm();
    renderEditors();
    pushToBoard();
  });
  $('#btn-add-pending')?.addEventListener('click', addPendingPerson);

  ['cele-enabled', 'cele-kicker', 'cele-summary', 'cele-cheer'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', syncFromFormAndPreview);
    el.addEventListener('change', () => {
      if (id === 'cele-enabled') {
        collectStateFromForm();
        renderEditors();
        pushToBoard();
      } else {
        syncFromFormAndPreview();
      }
    });
  });

  $('#iv-editor').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="remove-iv"]');
    if (!btn) return;
    const card = btn.closest('.item-card');
    const idx = Number(card?.dataset.idx);
    if (!Number.isNaN(idx)) removeInterview(idx);
  });

  $('#role-editor').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="remove-role"]');
    if (!btn) return;
    const card = btn.closest('.item-card');
    const idx = Number(card?.dataset.idx);
    if (!Number.isNaN(idx)) removeRole(idx);
  });

  $('#client-select').addEventListener('change', (e) => switchClient(e.target.value));
  $('#client-pills')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.client-pill');
    if (!btn) return;
    if (btn.id === 'btn-pill-add') { addClient(); return; }
    const n = btn.dataset.client;
    if (n && n !== clientStore.current) switchClient(n);
  });
  $('#btn-client-add').addEventListener('click', addClient);
  $('#btn-client-rename').addEventListener('click', renameClient);
  $('#btn-client-delete').addEventListener('click', deleteClient);
  $('#btn-add-iv').addEventListener('click', addInterview);
  $('#btn-add-role').addEventListener('click', addRole);
  $('#btn-ocr-undo')?.addEventListener('click', undoLastOcr);
  $('#btn-save')?.addEventListener('click', saveNow);
  $('#btn-backup-all')?.addEventListener('click', backupAll);
  $('#btn-restore-backup')?.addEventListener('click', () => $('#restore-file').click());
  $('#restore-file')?.addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) restoreBackup(f); e.target.value = ''; });
  document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveNow(); } });
  $('#client-template')?.addEventListener('change', (e) => changeTemplateType(e.target.value));
  $('#client-dialog-form')?.addEventListener('submit', confirmAddClient);
  $('#btn-client-dialog-cancel')?.addEventListener('click', () => $('#client-dialog').close());
  $('#btn-add-gx')?.addEventListener('click', () => guoxinMutate((gs) => {
    gs.push({ team: '', role: '', roleNote: '', target: '', salary: '', years: '', rows: [{ skills: '', interview: '', address: '', pm: '', highlight: false }] });
  }));
  $('#btn-gx-sample')?.addEventListener('click', loadGuoxinSample);
  $('#btn-gx-red')?.addEventListener('mousedown', (e) => e.preventDefault()); // keep selection
  $('#btn-gx-red')?.addEventListener('click', markRedSelection);
  bindRedPop();
  $('#gx-title')?.addEventListener('input', syncFromFormAndPreview);
  $$('#orient-seg button').forEach((b) => b.addEventListener('click', () => setOrientation(b.dataset.o)));
  $('#gx-title')?.addEventListener('focus', (e) => { lastRichField = e.target; });
  const gxEd = $('#gx-editor');
  if (gxEd) {
    gxEd.addEventListener('input', syncFromFormAndPreview);
    gxEd.addEventListener('change', syncFromFormAndPreview);
    gxEd.addEventListener('focusin', (e) => { if (e.target.matches('textarea, input[type=text]')) lastRichField = e.target; });
    gxEd.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const gi = Number(btn.closest('.gx-group')?.dataset.g);
      const ri = Number(btn.closest('.gx-row')?.dataset.r);
      const mv = (arr, i, j) => { if (j >= 0 && j < arr.length) arr.splice(j, 0, arr.splice(i, 1)[0]); };
      switch (btn.dataset.action) {
        case 'gx-del': if (confirm('删除这个岗位组？')) guoxinMutate((gs) => gs.splice(gi, 1)); break;
        case 'gx-up': guoxinMutate((gs) => mv(gs, gi, gi - 1)); break;
        case 'gx-down': guoxinMutate((gs) => mv(gs, gi, gi + 1)); break;
        case 'gx-row-add': guoxinMutate((gs) => {
          const rows = gs[gi].rows; const last = rows[rows.length - 1] || {};
          rows.push({ skills: '', interview: last.interview || '', address: last.address || '', pm: '', highlight: false });
        }); break;
        case 'gx-row-del': guoxinMutate((gs) => { if (gs[gi].rows.length > 1) gs[gi].rows.splice(ri, 1); }); break;
        case 'gx-row-up': guoxinMutate((gs) => mv(gs[gi].rows, ri, ri - 1)); break;
        case 'gx-row-down': guoxinMutate((gs) => mv(gs[gi].rows, ri, ri + 1)); break;
      }
    });
  }
  $('#btn-add-ph')?.addEventListener('click', () => penghuaMutate((rs) => {
    const last = rs[rs.length - 1] || {};
    rs.push({ project: last.project || '', title: '', status: '开启', urgency: '一般', interviewer: '', deadline: '', headcount: '', salary: '', note: '' });
  }));
  $('#btn-ph-sample')?.addEventListener('click', loadPenghuaSample);
  const phEd = $('#ph-editor');
  if (phEd) {
    phEd.addEventListener('input', syncFromFormAndPreview);
    phEd.addEventListener('change', syncFromFormAndPreview);
    phEd.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const i = Number(btn.closest('.ph-role')?.dataset.i);
      const mv = (arr, a, b) => { if (b >= 0 && b < arr.length) arr.splice(b, 0, arr.splice(a, 1)[0]); };
      switch (btn.dataset.action) {
        case 'ph-del': if (confirm('删除这个岗位？')) penghuaMutate((rs) => rs.splice(i, 1)); break;
        case 'ph-up': penghuaMutate((rs) => mv(rs, i, i - 1)); break;
        case 'ph-down': penghuaMutate((rs) => mv(rs, i, i + 1)); break;
      }
    });
  }
  $('#btn-add-cd')?.addEventListener('click', () => clientsMutate((rs) => {
    const last = rs[rs.length - 1] || {};
    rs.push({ client: last.client || '', title: '', level: '', skills: '', note: '', headcount: '', highlight: false });
  }));
  $('#btn-cd-sample')?.addEventListener('click', loadClientsSample);
  const cdEd = $('#cd-editor');
  if (cdEd) {
    cdEd.addEventListener('input', syncFromFormAndPreview);
    cdEd.addEventListener('change', syncFromFormAndPreview);
    cdEd.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const i = Number(btn.closest('.cd-role')?.dataset.i);
      const mv = (arr, a, b) => { if (b >= 0 && b < arr.length) arr.splice(b, 0, arr.splice(a, 1)[0]); };
      switch (btn.dataset.action) {
        case 'cd-del': if (confirm('删除这个岗位？')) clientsMutate((rs) => rs.splice(i, 1)); break;
        case 'cd-up': clientsMutate((rs) => mv(rs, i, i - 1)); break;
        case 'cd-down': clientsMutate((rs) => mv(rs, i, i + 1)); break;
      }
    });
  }
  $('#btn-load-sample')?.addEventListener('click', (e) => { e.preventDefault(); loadSampleIntoCurrent(); });
  const addCele = $('#btn-add-cele');
  if (addCele) addCele.addEventListener('click', addCelebratePerson);
  $('#btn-refresh').addEventListener('click', () => {
    syncFromFormAndPreview();
    setStatus('预览已刷新');
  });
  $('#btn-export-json').addEventListener('click', exportJSON);
  $('#btn-import-json').addEventListener('click', () => $('#import-file').click());
  $('#import-file').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) importJSON(file);
    e.target.value = '';
  });

  window.addEventListener('message', (ev) => {
    if (ev.data && ev.data.type === 'BOARD_READY') {
      boardReady = true;
      pushToBoard();
    }
  });

  const iframe = getIframe();
  iframe.addEventListener('load', () => {
    boardReady = true;
    pushToBoard();
  });
}


// ---- 显式保存 / 备份 ----
let dirty = false;
function markDirty() { dirty = true; updateSavedLabel(); }
function hhmm(ts) { const d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
function updateSavedLabel() {
  const el = $('#saved-at');
  if (!el || !clientStore) return;
  const t = clientStore.clients[clientStore.current]?.savedAt;
  el.textContent = (t ? `上次保存 ${hhmm(t)}` : '尚未手动保存') + (dirty ? ' · 有未保存的修改' : '');
  el.classList.toggle('dirty', dirty);
}
function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 1800);
}
function saveNow() {
  collectStateFromForm();
  state.savedAt = Date.now();
  saveClientStore();
  dirty = false;
  updateSavedLabel();
  toast(`已保存 · ${hhmm(state.savedAt)}`);
}
function backupAll() {
  collectStateFromForm();
  saveClientStore();
  const clients = {};
  for (const [k, v] of Object.entries(clientStore.clients)) clients[k] = normalizeClientData(v);
  const payload = { app: 'recruit-board', version: 1, exportedAt: new Date().toISOString(), current: clientStore.current, clients };
  // API key lives in a separate localStorage entry and is never included here
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const d = new Date();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `招聘看板备份-全部客户-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${hhmm(d).replace(':', '')}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast(`已备份 ${Object.keys(clients).length} 个客户`);
}
function restoreBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let data;
    try { data = JSON.parse(reader.result); } catch (e) { setStatus('恢复失败：不是有效的 JSON', true); return; }
    if (!data || data.app !== 'recruit-board' || !data.clients || typeof data.clients !== 'object' || !Object.keys(data.clients).length) {
      setStatus('恢复失败：这不是「备份全部客户」导出的文件', true);
      return;
    }
    const mode = $('#restore-mode')?.value === 'replace' ? 'replace' : 'merge';
    const names = Object.keys(data.clients);
    const msg = mode === 'replace'
      ? `完全替换：删除本机现有全部客户，换成备份里的 ${names.length} 个客户（${names.join('、')}）。确定？`
      : `合并：备份里的 ${names.length} 个客户（${names.join('、')}）会覆盖本机同名客户，其他客户保留。确定？`;
    if (!confirm(msg)) return;
    collectStateFromForm();
    saveClientStore();
    const incoming = {};
    for (const [k, v] of Object.entries(data.clients)) { if (String(k).trim()) incoming[String(k).trim()] = normalizeClientData(v); }
    clientStore.clients = mode === 'replace' ? incoming : { ...clientStore.clients, ...incoming };
    const target = (data.current && clientStore.clients[data.current]) ? data.current : Object.keys(clientStore.clients)[0];
    localStorage.setItem(CLIENTS_KEY, JSON.stringify(clientStore));
    dirty = false;
    loadClient(target);
    updateUndoOcrButton();
    window.dispatchEvent(new CustomEvent('client-switched', { detail: { to: target } }));
    toast(mode === 'replace' ? `已替换为备份（${names.length} 个客户）` : `已合并备份（${names.length} 个客户）`);
  };
  reader.readAsText(file);
}
window.addEventListener('beforeunload', (e) => {
  if (!dirty) return;
  e.preventDefault();
  e.returnValue = '';
});

function getBoardState() {
  collectStateFromForm();
  return state;
}


function mergeOcrInto(base, parsed, meta) {
  const out = normalizeClientData(base);
  if (parsed.date && cnToISO(parsed.date)) out.date = normDate(parsed.date);
  if (meta.templateType === 'guoxin') {
    const gx = normalizeGuoxin(parsed);
    out.guoxin = { title: gx.title || out.guoxin.title, groups: gx.groups };
    return out;
  }
  if (meta.templateType === 'penghua') {
    out.penghua = normalizePenghua(parsed.penghua || parsed);
    return out;
  }
  if (meta.templateType === 'clients') {
    out.clients = normalizeClients(parsed.clients || parsed);
    return out;
  }
  // OCR never touches celebrate / pending / the other template's roles
  if (meta.hasIv && Array.isArray(parsed.interviews)) {
    out.interviews = parsed.interviews.map((iv) => ({
      name: String(iv?.name || '').trim(),
      round: normRound(iv?.round),
      when: String(iv?.when || '').trim()
    }));
  }
  if (meta.hasRoles && Array.isArray(parsed.roles)) {
    out.roles = parsed.roles.map((r) => ({
      title: String(r?.title || '').trim(),
      team: String(r?.team || '').trim(),
      note: String(r?.note || '').trim(),
      progress: String(r?.progress || '').trim(),
      featured: !!r?.featured
    }));
  }
  return out;
}

const OCR_BACKUP_KEY = 'recruit_board_ocr_backup_v1';

// Writes OCR result ONLY to targetClient (the client active when recognition started).
// Returns { ok, client, reason }.
function applyOcrResult(parsed, meta) {
  meta = meta || {};
  const target = meta.client;
  if (!target || !clientStore.clients[target]) {
    return { ok: false, reason: 'gone', client: target };
  }
  if (meta.templateType && (clientStore.clients[target].templateType || 'cards') !== meta.templateType) {
    return { ok: false, reason: 'template', client: target };
  }
  if (target === clientStore.current) {
    collectStateFromForm();
    saveClientStore();
  }
  const before = structuredClone(clientStore.clients[target]);
  try { localStorage.setItem(OCR_BACKUP_KEY, JSON.stringify({ client: target, data: before, at: Date.now() })); } catch (e) { /* ignore */ }
  const merged = mergeOcrInto(before, parsed, meta);
  clientStore.clients[target] = merged;
  if (target === clientStore.current) {
    state = structuredClone(merged);
    renderEditors();
    pushToBoard();
  }
  localStorage.setItem(CLIENTS_KEY, JSON.stringify(clientStore));
  updateUndoOcrButton();
  return { ok: true, client: target, current: target === clientStore.current };
}

function updateUndoOcrButton() {
  const btn = $('#btn-ocr-undo');
  if (!btn) return;
  let b = null;
  try { b = JSON.parse(localStorage.getItem(OCR_BACKUP_KEY) || 'null'); } catch (e) { b = null; }
  const ok = b && b.client && clientStore.clients[b.client];
  btn.hidden = !ok;
  if (ok) btn.textContent = `撤销上次识图（恢复「${b.client}」识图前数据）`;
}

function undoLastOcr() {
  let b = null;
  try { b = JSON.parse(localStorage.getItem(OCR_BACKUP_KEY) || 'null'); } catch (e) { b = null; }
  if (!b || !clientStore.clients[b.client]) return;
  if (!confirm(`把「${b.client}」恢复到上次识图之前的数据？`)) return;
  if (clientStore.current !== b.client) { collectStateFromForm(); saveClientStore(); }
  clientStore.clients[b.client] = normalizeClientData(b.data);
  localStorage.removeItem(OCR_BACKUP_KEY);
  loadClient(b.client);
  updateUndoOcrButton();
  setStatus(`已恢复「${b.client}」识图前数据`);
}

function normOrientation(o, type) {
  if (o === 'portrait' || o === 'landscape') return o;
  return (BoardTemplates[type] && BoardTemplates[type].defaultOrientation) || 'portrait';
}
function boardWidthFor(type, o) {
  const tpl = getTemplate(type);
  return normOrientation(o, type) === 'landscape' ? (tpl.boardWidthLandscape || tpl.boardWidth) : tpl.boardWidth;
}
function renderOrientation() {
  const o = normOrientation(state.orientation, state.templateType);
  $$('#orient-seg button').forEach((b) => { const on = b.dataset.o === o; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
}
function setOrientation(o) {
  if (o !== 'portrait' && o !== 'landscape') return;
  collectStateFromForm();
  state.orientation = o;
  window.currentBoardWidth = boardWidthFor(state.templateType, o);
  renderOrientation();
  if (typeof window.fitPreview === 'function') window.fitPreview();
  syncFromFormAndPreview();
}
function normalizeClientData(d) {
  d = d || {};
  let type = d.templateType;
  let guoxin = d.guoxin;
  const legacyDemand = d.demand && Array.isArray(d.demand.rows) && d.demand.rows.length ? d.demand : null;
  if (type === 'demandTable') {
    type = 'guoxin'; // 需求表模板已下线 → 迁移到国信看板
    if (!guoxin || !Array.isArray(guoxin.groups) || !guoxin.groups.length) guoxin = legacyDemand ? migrateDemandToGuoxin(legacyDemand) : null;
  }
  const out = {
    templateType: BoardTemplates[type] ? type : 'cards',
    guoxin: normalizeGuoxin(guoxin),
    penghua: normalizePenghua(d.penghua),
    clients: normalizeClients(d.clients),
    date: normDate(d.date),
    interviews: Array.isArray(d.interviews) ? d.interviews : [],
    roles: Array.isArray(d.roles) ? d.roles : [],
    celebrate: normalizeCelebrate(d.celebrate),
    pending: normalizePending(d.pending),
    orientation: normOrientation(d.orientation, BoardTemplates[type] ? type : 'cards'),
    savedAt: typeof d.savedAt === 'number' ? d.savedAt : null
  };
  if (legacyDemand) out.legacyDemand = legacyDemand; // 原始需求表数据保留一份，不丢
  else if (d.legacyDemand) out.legacyDemand = d.legacyDemand;
  return out;
}

// Manual repair for polluted data: reload the built-in Oct 14 sample into the CURRENT client (confirm, never automatic)
function loadSampleIntoCurrent() {
  const c = getClient();
  const label = getTemplate(state.templateType).label;
  if (!confirm(`用「${label}」的内置示例覆盖「${c}」当前内容？（可先导出 JSON 备份）`)) return;
  if (state.templateType === 'guoxin') {
    state.guoxin = normalizeGuoxin(BoardTemplates.guoxin.sample());
  } else if (state.templateType === 'penghua') {
    state.penghua = normalizePenghua(BoardTemplates.penghua.sample());
  } else if (state.templateType === 'clients') {
    state.clients = normalizeClients(BoardTemplates.clients.sample());
  } else {
    const keepGx = state.guoxin;
    const keepPh = state.penghua;
    const keepCd = state.clients;
    state = eFundDefault();
    state.guoxin = keepGx;
    state.penghua = keepPh;
    state.clients = keepCd;
  }
  renderEditors();
  pushToBoard();
  setStatus(`「${c}」已载入示例数据`);
}

window.BoardApp = {
  getState: getBoardState,
  pushToBoard,
  setStatus,
  getIframe,
  applyOcrResult,
  getClient,
  getTemplateType: () => state.templateType || 'cards',
  hasClient: (n) => !!(clientStore && clientStore.clients[n])
};

document.addEventListener('DOMContentLoaded', () => {
  clientStore = loadClientStore();
  bindEvents();
  initOcrPanelToggle();
  loadClient(clientStore.current);
  updateUndoOcrButton();
  // Initial push after short delay in case iframe loads first
  setTimeout(pushToBoard, 100);
});

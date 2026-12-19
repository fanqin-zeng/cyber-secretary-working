/* CyberSecretray::Working — Interactive Web Application Controller */
(function () {
  'use strict';

  const Core = window.CyberCore;
  const {
    TaskState,
    TaskUrgency,
    RecurrenceUnit,
    RestDayRule,
    WorkCalendar,
    TaskRules,
    BrowserTaskStore,
    dateOnly,
    addDays,
    diffCalendarDays,
    formatDateKey,
    formatDateSlash,
    formatTimeHM,
    formatDateTimeDisplay,
    formatShortDateTime,
    formatTodayZh,
    parseDateKeyStrict,
    parseTimeHM,
    formatRecurrence,
    parseTasksJson,
    serializeTasksJson,
    createDemoTasks,
    advanceRecurrenceWindow
  } = Core;

  const VISIBLE_DAYS = 31;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const SKIN_GROUPS = [
    { id: 'light', name: '简约 · 明亮', hint: '纯色 · 低干扰' },
    { id: 'dark', name: '简约 · 黑暗', hint: '纯色 · 护眼' },
    { id: 'touhou', name: '东方 Project 印象', hint: '幻想乡' },
    { id: 'pets', name: '萌宠伙伴', hint: '治愈系' },
    { id: 'nature', name: '自然 · 意境', hint: '风景与留白' },
    { id: 'material', name: '质感 · 材料', hint: '金属与玻璃' },
    { id: 'urban', name: '都市 · 潮流', hint: '街头与霓虹' },
    { id: 'retro', name: '复古 · 怀旧', hint: '像素与终端' }
  ];

  // art: true = 主题皮肤，提供「图案版」与「简约版」两种形态（由图案装饰开关切换）
  const SKINS = [
    { id: 'sage', name: '浅绿卡片', group: 'light', dark: false, swatches: ['#edf2ef', '#ffffff', '#266f5f'] },
    { id: 'paper', name: '暖白无框', group: 'light', dark: false, swatches: ['#faf8f4', '#f2eee6', '#226a60'] },
    { id: 'mist', name: '蓝灰', group: 'light', dark: false, swatches: ['#e9f0f8', '#fbfdff', '#255ca8'] },
    { id: 'sand', name: '暖砂', group: 'light', dark: false, swatches: ['#f5eee4', '#fffdf9', '#8e4d30'] },
    { id: 'lilac', name: '浅藤紫', group: 'light', dark: false, swatches: ['#f0ecf8', '#fefdff', '#67459a'] },
    { id: 'snow', name: '纯白极简', group: 'light', dark: false, swatches: ['#f6f6f4', '#ffffff', '#141414'] },
    { id: 'sakura', name: '樱粉', group: 'light', dark: false, swatches: ['#fbf1f4', '#fffbfc', '#c2416b'] },
    { id: 'glacier', name: '冰川', group: 'light', dark: false, swatches: ['#edf5f7', '#fbfeff', '#1a7a8c'] },
    { id: 'graphite', name: '石墨', group: 'dark', dark: true, swatches: ['#131518', '#1b1e22', '#9bc3ef'] },
    { id: 'midnight', name: '午夜蓝', group: 'dark', dark: true, swatches: ['#0d1524', '#141f34', '#82b2ff'] },
    { id: 'forest', name: '墨绿', group: 'dark', dark: true, swatches: ['#0f1a16', '#162520', '#86d3ac'] },
    { id: 'plum', name: '暗紫', group: 'dark', dark: true, swatches: ['#171220', '#211a2c', '#c8a4f6'] },
    { id: 'ember', name: '深栗', group: 'dark', dark: true, swatches: ['#1d1511', '#271e18', '#f0b288'] },
    { id: 'ink', name: '纯黑极简', group: 'dark', dark: true, swatches: ['#000000', '#161616', '#f4f4f4'] },
    { id: 'nord', name: '极夜', group: 'dark', dark: true, swatches: ['#242933', '#3b4252', '#88c0d0'] },
    { id: 'wine', name: '酒红', group: 'dark', dark: true, swatches: ['#1a0e12', '#2e1a21', '#e88aa6'] },
    { id: 'reimu', name: '博丽灵梦印象', group: 'touhou', dark: false, art: true, swatches: ['#ffffff', '#c8102e', '#2c1a1a'] },
    { id: 'marisa', name: '魔理沙印象', group: 'touhou', dark: true, art: true, swatches: ['#121018', '#f7f2e7', '#f2c94c'] },
    { id: 'patchouli', name: '帕秋莉印象', group: 'touhou', dark: false, art: true, swatches: ['#f4eff9', '#d678aa', '#8a4fb5'] },
    { id: 'aya', name: '射命丸文印象', group: 'touhou', dark: false, art: true, swatches: ['#f8f4ef', '#c83228', '#242026'] },
    { id: 'nyan', name: '彩虹猫', group: 'pets', dark: true, art: true, swatches: ['#0c2348', '#ffcc99', '#ff99cc'] },
    { id: 'capybara', name: '卡皮巴拉', group: 'pets', dark: false, art: true, swatches: ['#89c4d6', '#f2a52a', '#a2622c'] },
    { id: 'cat', name: '猫猫', group: 'pets', dark: false, art: true, swatches: ['#ffffff', '#f7c688', '#d46b7e'] },
    { id: 'happydog', name: '快乐小狗', group: 'pets', dark: false, art: true, swatches: ['#f2b25c', '#fff6e6', '#2f7fd1'] },
    { id: 'meadow', name: '自由田野', group: 'nature', dark: false, art: true, swatches: ['#d9ebf6', '#ffd166', '#4a8a2c'] },
    { id: 'starry', name: '浪漫星空', group: 'nature', dark: true, art: true, swatches: ['#0a0a22', '#8c6eff', '#ffc1e3'] },
    { id: 'zen', name: '禅', group: 'nature', dark: false, art: true, swatches: ['#f1eee5', '#1f1d19', '#3f5a46'] },
    { id: 'aurora', name: '极光', group: 'nature', dark: true, art: true, swatches: ['#06141a', '#9b7bff', '#6cf2c2'] },
    { id: 'metal', name: '金属质感', group: 'material', dark: false, art: true, swatches: ['#d8dbdf', '#fafbfb', '#3b6ea5'] },
    { id: 'gunmetal', name: '金属 · 枪灰', group: 'material', dark: true, art: true, swatches: ['#1a1d21', '#4a525c', '#c9d3de'] },
    { id: 'bubble', name: '泡沫', group: 'material', dark: false, art: true, swatches: ['#bdefff', '#e6c6ff', '#1789b0'] },
    { id: 'marble', name: '大理石', group: 'material', dark: false, art: true, swatches: ['#f7f5f1', '#a29a8e', '#8a6a2c'] },
    { id: 'urban', name: '都市男人', group: 'urban', dark: true, art: true, swatches: ['#15171a', '#3b4047', '#c98d55'] },
    { id: 'mcd', name: '麦麦', group: 'urban', dark: false, art: true, swatches: ['#ffc72c', '#fffdf7', '#da291c'] },
    { id: 'cyber', name: '赛博霓虹', group: 'urban', dark: true, art: true, swatches: ['#090511', '#ff2fb3', '#00e5ff'] },
    { id: 'metro', name: '地铁线路', group: 'urban', dark: false, art: true, swatches: ['#e4002b', '#97d700', '#0072ce'] },
    { id: 'win98', name: 'Windows 经典', group: 'retro', dark: false, art: true, swatches: ['#008080', '#c0c0c0', '#000080'] },
    { id: 'gameboy', name: '掌机绿屏', group: 'retro', dark: false, art: true, swatches: ['#9bbc0f', '#306230', '#0f380f'] },
    { id: 'terminal', name: '复古终端', group: 'retro', dark: true, art: true, swatches: ['#040904', '#0b1b0b', '#39ff6a'] },
    { id: 'newspaper', name: '旧报纸', group: 'retro', dark: false, art: true, swatches: ['#e9e3d3', '#f4f0e4', '#1a1815'] }
  ];

  // 已下线皮肤的旧 id → 替代皮肤
  const SKIN_ALIASES = { linedog: 'cat', memecat: 'cat', remilia: 'aya', kokoro: 'aya' };

  const REST_RULES = [
    {
      rule: RestDayRule.Huawei,
      name: '华为风格',
      desc: '按中国法定节假日和调休计算，每月最后一个周六额外计为工作日（与调休重合仅计一次）。'
    },
    {
      rule: RestDayRule.TwoDayWeekend,
      name: '双休',
      desc: '每周六、周日休息，不依赖法定节假日调休。'
    },
    {
      rule: RestDayRule.OneDayWeekend,
      name: '单休',
      desc: '每周日休息，周一至周六计为工作日。'
    },
    {
      rule: RestDayRule.NoRestDays,
      name: '无休',
      desc: '每天均计为工作日。'
    }
  ];

  // Safe localStorage wrapper (handles restrictive file:// privacy modes gracefully)
  function createStorageAdapter() {
    try {
      const testKey = '__csw_probe__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return { storage: window.localStorage, persistent: true };
    } catch {
      const mem = new Map();
      return {
        storage: {
          getItem: (k) => (mem.has(k) ? mem.get(k) : null),
          setItem: (k, v) => mem.set(k, String(v)),
          removeItem: (k) => mem.delete(k)
        },
        persistent: false
      };
    }
  }

  const { storage, persistent: storagePersistent } = createStorageAdapter();
  const store = new BrowserTaskStore(storage);
  const calendar = new WorkCalendar(RestDayRule.Huawei);

  // Load built-in calendars embedded at build time
  const builtInCalendars = Array.isArray(window.__BUILTIN_CALENDARS__) ? window.__BUILTIN_CALENDARS__ : [];
  for (const cal of builtInCalendars) {
    try { calendar.importCalendar(cal); } catch { /* ignore malformed */ }
  }
  for (const custom of store.loadCustomCalendars()) {
    try { calendar.importCalendar(custom); } catch { /* ignore bad optional calendar */ }
  }
  calendar.restDays = store.loadRestDayRule();

  const urlParams = new URLSearchParams(window.location.search);
  const isDemoMode = urlParams.get('demo') === '1';

  const state = {
    tasks: [],
    selectedTaskId: null,
    filter: 'all', // all | pending | overdue | completed
    searchQuery: '',
    skinId: store.loadSkin('sage'),
    skinArt: store.loadSkinArt(true),
    today: dateOnly(new Date()),
    lastRefreshDateKey: '',
    firstVisibleDay: 0,
    maximumDay: VISIBLE_DAYS - 1,
    cells: new Map(), // "day,imp" -> TaskItem[]
    hoverCell: null, // { day, importance, col }
    hoverTimer: null,
    wheelRemainder: 0,
    editingTaskId: null,
    draftImportance: 0,
    confirmCallback: null,
    linkedFileHandle: null,
    linkedFileName: '',
    storageCorrupt: false
  };

  /* ==================== DOM REFERENCES ==================== */
  const $ = (id) => document.getElementById(id);

  const dom = {
    todayLabel: $('todayLabel'),
    todayWorkdayChip: $('todayWorkdayChip'),
    demoBanner: $('demoBanner'),
    kpiPending: $('kpiPending'),
    kpiPendingText: $('kpiPendingText'),
    kpiOverdue: $('kpiOverdue'),
    kpiOverdueText: $('kpiOverdueText'),
    kpiCompleted: $('kpiCompleted'),
    kpiCompletedText: $('kpiCompletedText'),

    matrixRangeLabel: $('matrixRangeLabel'),
    btnPrevWeek: $('btnPrevWeek'),
    btnPrevDay: $('btnPrevDay'),
    btnToday: $('btnToday'),
    btnNextDay: $('btnNextDay'),
    btnNextWeek: $('btnNextWeek'),
    horizonTrack: $('horizonTrack'),
    horizonBar: $('horizonBar'),
    horizonWindow: $('horizonWindow'),
    horizonCaption: $('horizonCaption'),
    legendLastSat: $('legendLastSat'),
    matrixViewport: $('matrixViewport'),
    matrixSvg: $('matrixSvg'),
    matrixTooltip: $('matrixTooltip'),
    cellPicker: $('cellPicker'),

    taskCountBadge: $('taskCountBadge'),
    searchInput: $('searchInput'),
    searchClear: $('searchClear'),
    btnNewTask: $('btnNewTask'),
    taskTable: $('taskTable'),
    taskTableBody: $('taskTableBody'),
    tableScroll: $('tableScroll'),
    emptyState: $('emptyState'),
    emptyTitle: $('emptyTitle'),
    emptyDesc: $('emptyDesc'),
    emptyActions: $('emptyActions'),
    btnEmptyNew: $('btnEmptyNew'),
    btnEmptyImport: $('btnEmptyImport'),
    btnEmptyDemo: $('btnEmptyDemo'),

    saveDot: $('saveDot'),
    saveLabel: $('saveLabel'),
    btnWorkdayRules: $('btnWorkdayRules'),
    footerRuleBadge: $('footerRuleBadge'),
    btnSkinPicker: $('btnSkinPicker'),
    footerSkinSwatch: $('footerSkinSwatch'),
    footerSkinLabel: $('footerSkinLabel'),
    btnDataSync: $('btnDataSync'),

    skinPopover: $('skinPopover'),
    skinGroups: $('skinGroups'),
    artToggle: $('artToggle'),

    taskModal: $('taskModal'),
    taskModalTitle: $('taskModalTitle'),
    taskForm: $('taskForm'),
    inputTitle: $('inputTitle'),
    titleCounter: $('titleCounter'),
    inputStartDate: $('inputStartDate'),
    inputStartTime: $('inputStartTime'),
    inputEndDate: $('inputEndDate'),
    inputEndTime: $('inputEndTime'),
    importanceScale: $('importanceScale'),
    importanceHint: $('importanceHint'),
    inputRecurEnabled: $('inputRecurEnabled'),
    recurControls: $('recurControls'),
    inputRecurInterval: $('inputRecurInterval'),
    inputRecurUnit: $('inputRecurUnit'),
    inputNotes: $('inputNotes'),
    taskFormError: $('taskFormError'),
    btnSaveTask: $('btnSaveTask'),

    workdayModal: $('workdayModal'),
    ruleCards: $('ruleCards'),
    holidaySection: $('holidaySection'),
    calendarCoverageLabel: $('calendarCoverageLabel'),
    btnUpdateCalendar: $('btnUpdateCalendar'),
    btnImportCalendar: $('btnImportCalendar'),
    btnToggleLicense: $('btnToggleLicense'),
    calendarMessage: $('calendarMessage'),
    calendarLicensePre: $('calendarLicensePre'),

    syncModal: $('syncModal'),
    btnExportTasks: $('btnExportTasks'),
    btnImportTasks: $('btnImportTasks'),
    fsSyncCard: $('fsSyncCard'),
    fsSyncDesc: $('fsSyncDesc'),
    btnLinkFile: $('btnLinkFile'),
    btnCreateLinkedFile: $('btnCreateLinkedFile'),
    btnUnlinkFile: $('btnUnlinkFile'),
    btnLoadDemo: $('btnLoadDemo'),
    btnClearAllTasks: $('btnClearAllTasks'),

    confirmModal: $('confirmModal'),
    confirmTitle: $('confirmTitle'),
    confirmMessage: $('confirmMessage'),
    btnConfirmOk: $('btnConfirmOk'),

    fileInputTasks: $('fileInputTasks'),
    fileInputCalendar: $('fileInputCalendar'),
    toastRack: $('toastRack')
  };

  /* ==================== TOAST & SAVE STATUS ==================== */
  function showToast(message, variant = 'info') {
    const el = document.createElement('div');
    el.className = 'toast' + (variant === 'warning' ? ' is-warning' : variant === 'error' ? ' is-error' : '');
    el.textContent = message;
    dom.toastRack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function updateSaveStatus(text, isError = false) {
    dom.saveLabel.textContent = text;
    dom.saveDot.classList.toggle('is-error', isError);
  }

  async function persistTasks(snapshot = state.tasks) {
    if (isDemoMode) {
      updateSaveStatus('示例预览模式（更改不写入个人数据）');
      return true;
    }
    try {
      const json = store.saveTasks(snapshot);
      if (state.linkedFileHandle) {
        try {
          const writable = await state.linkedFileHandle.createWritable();
          await writable.write(json);
          await writable.close();
          updateSaveStatus(`已同步保存至本地与 ${state.linkedFileName}`);
        } catch {
          updateSaveStatus(`已保存至浏览器，写入 ${state.linkedFileName} 失败`, true);
          showToast(`写入关联文件 ${state.linkedFileName} 失败，已保留浏览器副本。`, 'warning');
        }
      } else {
        updateSaveStatus(storagePersistent ? '所有更改已保存至本地' : '当前处于内存模式（建议导出 JSON 备份）', !storagePersistent);
      }
      return true;
    } catch (err) {
      updateSaveStatus('保存失败：' + (err.message || err), true);
      showToast('保存失败：' + (err.message || err), 'error');
      return false;
    }
  }

  /* ==================== SKINS ==================== */
  function applySkin(skinId, savePref = true) {
    const resolvedId = SKIN_ALIASES[skinId] || skinId;
    const skin = SKINS.find((s) => s.id === resolvedId) || SKINS[0];
    state.skinId = skin.id;
    document.documentElement.setAttribute('data-skin', skin.id);
    document.documentElement.setAttribute('data-dark', skin.dark ? 'true' : 'false');
    document.documentElement.setAttribute('data-art', state.skinArt ? 'on' : 'off');
    dom.footerSkinLabel.textContent = `皮肤 · ${skin.name}${skin.art && !state.skinArt ? '（简约）' : ''}`;
    dom.footerSkinSwatch.style.background = skin.swatches[2];
    if (savePref) {
      try { store.saveSkin(skin.id); } catch { /* ignore */ }
    }
    renderSkinPopover();
  }

  function setSkinArt(enabled) {
    state.skinArt = Boolean(enabled);
    try { store.saveSkinArt(state.skinArt); } catch { /* ignore */ }
    applySkin(state.skinId, false);
  }

  function renderSkinPopover() {
    dom.artToggle.classList.toggle('is-on', state.skinArt);
    dom.artToggle.setAttribute('aria-checked', state.skinArt ? 'true' : 'false');
    dom.skinGroups.innerHTML = '';
    for (const group of SKIN_GROUPS) {
      const members = SKINS.filter((s) => s.group === group.id);
      if (members.length === 0) continue;
      const label = document.createElement('div');
      label.className = 'skin-group-label';
      const title = document.createElement('span');
      title.textContent = group.name;
      const hint = document.createElement('span');
      hint.className = 'skin-group-hint';
      hint.textContent = group.hint;
      label.append(title, hint);
      const grid = document.createElement('div');
      grid.className = 'skin-grid';
      for (const skin of members) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'skin-option' + (skin.id === state.skinId ? ' is-active' : '');
        btn.setAttribute('data-skin-id', skin.id);
        btn.title = `${skin.name} · ${skin.dark ? '深色' : '浅色'}${skin.art ? ' · 含图案版' : ''}`;
        const name = document.createElement('span');
        name.className = 'skin-option-name';
        name.textContent = skin.name;
        const meta = document.createElement('span');
        meta.className = 'skin-option-meta';
        const swatches = document.createElement('span');
        swatches.className = 'skin-swatches';
        for (const color of skin.swatches) {
          const dot = document.createElement('span');
          dot.style.background = color;
          swatches.appendChild(dot);
        }
        meta.appendChild(swatches);
        btn.append(name, meta);
        btn.addEventListener('click', () => {
          applySkin(skin.id, true);
          closePopovers();
          const variant = skin.art ? (state.skinArt ? '（图案版）' : '（简约版）') : '';
          showToast(`已切换至「${skin.name}」皮肤${variant}`);
        });
        grid.appendChild(btn);
      }
      dom.skinGroups.append(label, grid);
    }
  }

  function toggleSkinPopover() {
    const isOpen = dom.skinPopover.classList.contains('is-open');
    closePopovers();
    if (isOpen) return;
    dom.skinPopover.classList.add('is-open');
    const rect = dom.btnSkinPicker.getBoundingClientRect();
    const popRect = dom.skinPopover.getBoundingClientRect();
    const left = Math.min(Math.max(12, rect.left), window.innerWidth - popRect.width - 12);
    const top = Math.max(12, rect.top - popRect.height - 10);
    dom.skinPopover.style.left = `${left}px`;
    dom.skinPopover.style.top = `${top}px`;
  }

  function closePopovers() {
    dom.skinPopover.classList.remove('is-open');
    dom.cellPicker.classList.remove('is-open');
  }

  /* ==================== MODALS ==================== */
  function openModal(id) {
    closePopovers();
    hideTooltip();
    const el = $(id);
    if (el) el.classList.add('is-open');
  }

  function closeModal(id) {
    const el = $(id);
    if (el) el.classList.remove('is-open');
  }

  function hasOpenModal() {
    return Boolean(document.querySelector('.modal-backdrop.is-open'));
  }

  /* ==================== MATRIX (SVG TIME × IMPORTANCE GRID) ==================== */
  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function getMatrixLayout() {
    const rect = dom.matrixViewport.getBoundingClientRect();
    const width = Math.max(480, rect.width || 1100);
    const height = Math.max(240, rect.height || 318);
    const left = 44;
    const top = 16;
    const right = 12;
    const bottom = 46;
    const plotW = Math.max(100, width - left - right);
    const plotH = Math.max(100, height - top - bottom);
    return {
      width,
      height,
      left,
      top,
      plotW,
      plotH,
      cellW: plotW / VISIBLE_DAYS,
      cellH: plotH / 11
    };
  }

  function rebuildMatrixCells(now) {
    const prevStart = addDays(state.today, state.firstVisibleDay);
    state.today = dateOnly(now);
    state.cells.clear();
    state.maximumDay = VISIBLE_DAYS - 1;

    const sortedAll = TaskRules.sort(state.tasks);
    for (const task of sortedAll) {
      const day = diffCalendarDays(state.today, task.endAt);
      if (day < 0) continue;
      if (day > state.maximumDay) state.maximumDay = day;
      const key = `${day},${task.importance}`;
      if (!state.cells.has(key)) state.cells.set(key, []);
      state.cells.get(key).push(task);
    }
    const maxFirst = Math.max(0, state.maximumDay - VISIBLE_DAYS + 1);
    const shifted = diffCalendarDays(state.today, prevStart);
    state.firstVisibleDay = Math.max(0, Math.min(maxFirst, shifted));
  }

  function scrollMatrixTo(firstDay) {
    const maxFirst = Math.max(0, state.maximumDay - VISIBLE_DAYS + 1);
    const target = Math.max(0, Math.min(maxFirst, Math.round(firstDay)));
    if (target === state.firstVisibleDay) return;
    state.firstVisibleDay = target;
    hideTooltip();
    closePopovers();
    renderMatrix();
  }

  function ensureTaskVisibleInMatrix(task) {
    const day = diffCalendarDays(state.today, task.endAt);
    if (day < 0) return;
    if (day < state.firstVisibleDay) {
      scrollMatrixTo(Math.max(0, day - 2));
    } else if (day > state.firstVisibleDay + VISIBLE_DAYS - 1) {
      scrollMatrixTo(day - VISIBLE_DAYS + 3);
    }
  }

  function renderHorizonBar() {
    const maxFirst = Math.max(0, state.maximumDay - VISIBLE_DAYS + 1);
    const startDate = addDays(state.today, state.firstVisibleDay);
    const endDate = addDays(state.today, state.firstVisibleDay + VISIBLE_DAYS - 1);
    dom.matrixRangeLabel.textContent = `${formatDateSlash(startDate).slice(5)} — ${formatDateSlash(endDate).slice(5)}`;
    dom.btnPrevDay.disabled = state.firstVisibleDay <= 0;
    dom.btnPrevWeek.disabled = state.firstVisibleDay <= 0;
    dom.btnToday.disabled = state.firstVisibleDay === 0;
    dom.btnNextDay.disabled = state.firstVisibleDay >= maxFirst;
    dom.btnNextWeek.disabled = state.firstVisibleDay >= maxFirst;
    dom.legendLastSat.style.display = calendar.restDays === RestDayRule.Huawei ? 'inline-flex' : 'none';

    if (maxFirst > 0) {
      dom.horizonTrack.classList.add('is-visible');
      const totalSpan = state.maximumDay + 1;
      const winWidthPct = Math.max(12, (VISIBLE_DAYS / totalSpan) * 100);
      const winLeftPct = (state.firstVisibleDay / maxFirst) * (100 - winWidthPct);
      dom.horizonWindow.style.width = `${winWidthPct}%`;
      dom.horizonWindow.style.left = `${winLeftPct}%`;
      dom.horizonCaption.textContent = `最远 +${state.maximumDay}d`;

      // Render task pips on horizon bar
      dom.horizonBar.querySelectorAll('.horizon-pip').forEach((n) => n.remove());
      const seenDays = new Map();
      for (const [key, items] of state.cells.entries()) {
        const day = Number(key.split(',')[0]);
        const priority = items.some((t) => t.status === TaskState.Overdue)
          ? 3
          : items.some((t) => t.status !== TaskState.Completed)
            ? 2
            : 1;
        if (!seenDays.has(day) || seenDays.get(day) < priority) {
          seenDays.set(day, priority);
        }
      }
      for (const [day, prio] of seenDays.entries()) {
        const pip = document.createElement('span');
        pip.className = 'horizon-pip' + (prio === 3 ? ' is-overdue' : prio === 1 ? ' is-done' : '');
        pip.style.left = `${Math.min(97, Math.max(3, (day / state.maximumDay) * 100))}%`;
        dom.horizonBar.appendChild(pip);
      }
    } else {
      dom.horizonTrack.classList.remove('is-visible');
    }
  }

  function renderMatrix() {
    renderHorizonBar();
    const svg = dom.matrixSvg;
    const L = getMatrixLayout();
    svg.setAttribute('viewBox', `0 0 ${L.width} ${L.height}`);
    svg.innerHTML = '';

    // Defs: subtle diagonal hatch for rest days
    const defs = svgEl('defs');
    const pattern = svgEl('pattern', {
      id: 'restHatch',
      width: 8,
      height: 8,
      patternUnits: 'userSpaceOnUse',
      patternTransform: 'rotate(45)'
    });
    pattern.appendChild(svgEl('line', {
      x1: 0, y1: 0, x2: 0, y2: 8,
      stroke: 'var(--rest-hatch)',
      'stroke-width': 1.2
    }));
    defs.appendChild(pattern);
    svg.appendChild(defs);

    // Subtle tint for Important Zone (+5 to +1 = top 5 rows)
    svg.appendChild(svgEl('rect', {
      x: L.left,
      y: L.top,
      width: L.plotW,
      height: L.cellH * 5,
      class: 'important-zone-bg'
    }));

    // Day column backgrounds (rest days, unknown years, today)
    for (let col = 0; col < VISIBLE_DAYS; col++) {
      const day = state.firstVisibleDay + col;
      const d = addDays(state.today, day);
      const x = L.left + col * L.cellW;
      const workday = calendar.isWorkday(d);

      if (workday === false) {
        svg.appendChild(svgEl('rect', { x, y: L.top, width: L.cellW, height: L.plotH, class: 'rest-col' }));
        svg.appendChild(svgEl('rect', { x, y: L.top, width: L.cellW, height: L.plotH, fill: 'url(#restHatch)' }));
      } else if (workday === null) {
        svg.appendChild(svgEl('rect', { x, y: L.top, width: L.cellW, height: L.plotH, class: 'unknown-col' }));
      }

      if (day === 0) {
        svg.appendChild(svgEl('rect', { x, y: L.top, width: L.cellW, height: L.plotH, class: 'today-col' }));
        svg.appendChild(svgEl('rect', { x: x + 1, y: L.top, width: Math.max(2, L.cellW - 2), height: 3, rx: 1.5, class: 'today-cap' }));
      }
    }

    // Hover crosshair & cell highlight
    if (state.hoverCell) {
      const { day, importance } = state.hoverCell;
      const col = day - state.firstVisibleDay;
      if (col >= 0 && col < VISIBLE_DAYS) {
        const row = 5 - importance;
        svg.appendChild(svgEl('rect', {
          x: L.left + col * L.cellW,
          y: L.top,
          width: L.cellW,
          height: L.plotH,
          class: 'hover-band'
        }));
        svg.appendChild(svgEl('rect', {
          x: L.left,
          y: L.top + row * L.cellH,
          width: L.plotW,
          height: L.cellH,
          class: 'hover-band'
        }));
        svg.appendChild(svgEl('rect', {
          x: L.left + col * L.cellW,
          y: L.top + row * L.cellH,
          width: L.cellW,
          height: L.cellH,
          class: 'hover-cell'
        }));
      }
    }

    // Grid lines
    for (let i = 1; i < VISIBLE_DAYS; i++) {
      const x = L.left + i * L.cellW;
      svg.appendChild(svgEl('line', { x1: x, y1: L.top, x2: x, y2: L.top + L.plotH, class: 'grid-line' }));
    }
    for (let i = 1; i < 11; i++) {
      const y = L.top + i * L.cellH;
      // Subtle dashed separator between +1 (important) and 0 (neutral)
      const cls = i === 5 ? 'grid-line-major' : 'grid-line';
      svg.appendChild(svgEl('line', { x1: L.left, y1: y, x2: L.left + L.plotW, y2: y, class: cls }));
    }

    // Outer frame
    svg.appendChild(svgEl('rect', {
      x: L.left,
      y: L.top,
      width: L.plotW,
      height: L.plotH,
      class: 'grid-frame'
    }));

    // Y-axis importance labels (+5 to -5)
    for (let imp = 5; imp >= -5; imp--) {
      const row = 5 - imp;
      const y = L.top + (row + 0.5) * L.cellH;
      const isHovered = state.hoverCell && state.hoverCell.importance === imp;
      const label = svgEl('text', {
        x: L.left - 10,
        y,
        'text-anchor': 'end',
        'dominant-baseline': 'central',
        class: 'axis-label' + (imp === 0 ? ' is-accent' : '') + (isHovered ? ' is-hot' : '')
      });
      label.textContent = imp > 0 ? `+${imp}` : String(imp);
      svg.appendChild(label);
    }

    // X-axis day offset & date ticks & last-Saturday diamond markers
    for (let col = 0; col < VISIBLE_DAYS; col++) {
      const day = state.firstVisibleDay + col;
      const d = addDays(state.today, day);
      const cx = L.left + (col + 0.5) * L.cellW;
      const isHovered = state.hoverCell && state.hoverCell.day === day;

      const tick = svgEl('text', {
        x: cx,
        y: L.top + L.plotH + 15,
        'text-anchor': 'middle',
        class: 'axis-label' + (day === 0 ? ' is-accent' : '') + (isHovered ? ' is-hot' : '')
      });
      tick.textContent = day === 0 ? '0d' : String(day);
      svg.appendChild(tick);

      if (col % 5 === 0) {
        const dt = svgEl('text', {
          x: cx,
          y: L.top + L.plotH + 33,
          'text-anchor': 'middle',
          class: 'axis-date'
        });
        dt.textContent = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
        svg.appendChild(dt);
      } else if (d.getDate() === 1 && col % 5 !== 1 && col % 5 !== 4) {
        const mo = svgEl('text', {
          x: cx,
          y: L.top + L.plotH + 33,
          'text-anchor': 'middle',
          class: 'axis-month'
        });
        mo.textContent = `${d.getMonth() + 1}月`;
        svg.appendChild(mo);
      }

      if (calendar.restDays === RestDayRule.Huawei && WorkCalendar.isLastSaturday(d)) {
        const dy = L.top - 7;
        svg.appendChild(svgEl('polygon', {
          points: `${cx},${dy - 3.2} ${cx + 3.2},${dy} ${cx},${dy + 3.2} ${cx - 3.2},${dy}`,
          fill: 'var(--gold)'
        }));
      }
    }

    // Task nodes
    const lastVisibleDay = state.firstVisibleDay + VISIBLE_DAYS - 1;
    for (const [key, items] of state.cells.entries()) {
      const [dayStr, impStr] = key.split(',');
      const day = Number(dayStr);
      const imp = Number(impStr);
      if (day < state.firstVisibleDay || day > lastVisibleDay) continue;

      const col = day - state.firstVisibleDay;
      const row = 5 - imp;
      const cx = L.left + (col + 0.5) * L.cellW;
      const cy = L.top + (row + 0.5) * L.cellH;

      const lead = items.find((t) => t.status === TaskState.Overdue)
        || items.find((t) => t.status !== TaskState.Completed)
        || items[0];
      const hasSelected = items.some((t) => t.id === state.selectedTaskId);
      const isCluster = items.length > 1;
      const radius = Math.min(L.cellH * 0.41, isCluster ? 10.5 : 6.4);

      const group = svgEl('g', { class: 'task-node-group' });

      if (lead.status === TaskState.Overdue) {
        group.appendChild(svgEl('circle', { cx, cy, r: radius + 1.5, class: 'overdue-pulse' }));
      }

      if (hasSelected) {
        group.appendChild(svgEl('circle', { cx, cy, r: radius + 4.5, class: 'selected-halo' }));
      }

      const fillVar =
        lead.status === TaskState.Completed
          ? 'var(--muted)'
          : lead.status === TaskState.Overdue
            ? 'var(--critical-bar)'
            : 'var(--node, var(--accent))';

      if (!isCluster && lead.status === TaskState.Completed) {
        group.appendChild(svgEl('circle', {
          cx, cy, r: radius,
          fill: 'var(--surface)',
          stroke: 'var(--muted)',
          'stroke-width': 2,
          class: 'task-node'
        }));
      } else {
        group.appendChild(svgEl('circle', {
          cx, cy, r: radius,
          fill: fillVar,
          stroke: 'var(--surface)',
          'stroke-width': 1.8,
          class: 'task-node'
        }));
        if (isCluster) {
          const countText = svgEl('text', {
            x: cx,
            y: cy + 0.3,
            fill: lead.status === TaskState.Overdue ? '#ffffff' : 'var(--node-ink, var(--accent-ink))',
            class: 'node-count'
          });
          countText.textContent = items.length > 99 ? '+' : String(items.length);
          group.appendChild(countText);
        }
      }
      svg.appendChild(group);
    }
  }

  function cellAtClientPoint(clientX, clientY) {
    const rect = dom.matrixViewport.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const L = getMatrixLayout();
    if (x < L.left || x >= L.left + L.plotW || y < L.top || y >= L.top + L.plotH) return null;
    const col = Math.floor((x - L.left) / L.cellW);
    const row = Math.floor((y - L.top) / L.cellH);
    if (col < 0 || col >= VISIBLE_DAYS || row < 0 || row >= 11) return null;
    return {
      day: state.firstVisibleDay + col,
      importance: 5 - row,
      col,
      row
    };
  }

  function hideTooltip() {
    if (state.hoverTimer) {
      clearTimeout(state.hoverTimer);
      state.hoverTimer = null;
    }
    dom.matrixTooltip.classList.remove('is-open');
  }

  function showCellTooltip(cell) {
    const d = addDays(state.today, cell.day);
    const items = state.cells.get(`${cell.day},${cell.importance}`) || [];
    const tip = dom.matrixTooltip;
    tip.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'tooltip-header';
    const dateEl = document.createElement('span');
    dateEl.className = 'tooltip-date';
    dateEl.textContent = `${formatDateSlash(d)}  ${Core.WEEKDAYS_ZH[d.getDay()]}`;
    const impEl = document.createElement('span');
    impEl.className = 'tooltip-imp';
    impEl.textContent = `重要 ${cell.importance > 0 ? '+' : ''}${cell.importance}`;
    head.append(dateEl, impEl);
    tip.appendChild(head);

    const descEl = document.createElement('div');
    descEl.className = 'tooltip-daydesc';
    descEl.textContent = calendar.describe(d);
    tip.appendChild(descEl);

    if (items.length === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'tooltip-empty';
      emptyEl.textContent = '这个栅格暂无任务 · 双击此处可快速新建';
      tip.appendChild(emptyEl);
    } else {
      for (const item of items) {
        const block = document.createElement('div');
        block.className = 'tooltip-task';
        const tTitle = document.createElement('div');
        tTitle.className = 'tooltip-task-title';
        tTitle.textContent = item.title;
        const tMeta = document.createElement('div');
        tMeta.className = 'tooltip-task-meta';
        const statusSpan = document.createElement('span');
        statusSpan.className = 'status-pill ' + (
          item.status === TaskState.Completed ? 'is-completed' :
          item.status === TaskState.Overdue ? 'is-overdue' : 'is-inprogress'
        );
        statusSpan.textContent = TaskRules.statusText(item.status);
        const spanTime = document.createElement('span');
        spanTime.textContent = `${formatShortDateTime(item.startAt)} — ${formatShortDateTime(item.endAt)}`;
        tMeta.append(statusSpan, spanTime);
        if (item.recurrence) {
          const rec = document.createElement('span');
          rec.className = 'recur-chip';
          rec.textContent = `↻ ${formatRecurrence(item.recurrence)}`;
          tMeta.appendChild(rec);
        }
        block.append(tTitle, tMeta);
        if (item.notes) {
          const notesEl = document.createElement('div');
          notesEl.className = 'tooltip-task-notes';
          notesEl.textContent = item.notes;
          block.appendChild(notesEl);
        }
        tip.appendChild(block);
      }
    }

    // Position tooltip intelligently near the hovered cell
    const vpRect = dom.matrixViewport.getBoundingClientRect();
    const L = getMatrixLayout();
    const cellCenterX = vpRect.left + L.left + (cell.col + 0.5) * L.cellW;
    const cellCenterY = vpRect.top + L.top + (cell.row + 0.5) * L.cellH;
    tip.classList.add('is-open');
    const tipRect = tip.getBoundingClientRect();
    let left = cellCenterX + 16;
    if (left + tipRect.width > window.innerWidth - 14) {
      left = Math.max(14, cellCenterX - tipRect.width - 16);
    }
    let top = cellCenterY - tipRect.height - 14;
    if (top < 14) {
      top = Math.min(window.innerHeight - tipRect.height - 14, cellCenterY + 16);
    }
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  }

  function showCellPicker(items, clientX, clientY) {
    closePopovers();
    hideTooltip();
    const picker = dom.cellPicker;
    picker.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'cell-picker-head';
    head.textContent = `该坐标共 ${items.length} 项任务 · 点击定位`;
    picker.appendChild(head);

    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell-picker-item';
      const title = document.createElement('span');
      title.className = 'cell-picker-title';
      title.textContent = item.title;
      const badge = document.createElement('span');
      badge.className = 'status-pill ' + (
        item.status === TaskState.Completed ? 'is-completed' :
        item.status === TaskState.Overdue ? 'is-overdue' : 'is-inprogress'
      );
      badge.textContent = TaskRules.statusText(item.status);
      btn.append(title, badge);
      btn.addEventListener('click', () => {
        closePopovers();
        selectTask(item.id, true);
      });
      picker.appendChild(btn);
    }

    picker.classList.add('is-open');
    const pRect = picker.getBoundingClientRect();
    const left = Math.min(Math.max(12, clientX + 8), window.innerWidth - pRect.width - 12);
    const top = Math.min(Math.max(12, clientY + 8), window.innerHeight - pRect.height - 12);
    picker.style.left = `${left}px`;
    picker.style.top = `${top}px`;
  }

  /* ==================== TABLE & HEADER RENDERING ==================== */
  function getVisibleTasks(now) {
    const query = state.searchQuery.trim().toLowerCase();
    return TaskRules.sort(state.tasks, now).filter((t) => {
      if (state.filter === 'pending' && t.status === TaskState.Completed) return false;
      if (state.filter === 'overdue' && t.status !== TaskState.Overdue) return false;
      if (state.filter === 'completed' && t.status !== TaskState.Completed) return false;
      if (query.length > 0) {
        return t.title.toLowerCase().includes(query) || t.notes.toLowerCase().includes(query);
      }
      return true;
    });
  }

  function renderHeader(now) {
    dom.todayLabel.textContent = formatTodayZh(now);
    const todayDesc = calendar.describe(now);
    const isTodayWorkday = calendar.isWorkday(now);
    dom.todayWorkdayChip.textContent = todayDesc;
    dom.todayWorkdayChip.className = 'workday-chip' + (
      todayDesc.includes('月末周六') || todayDesc.includes('调休')
        ? ' is-special'
        : isTodayWorkday === true
          ? ' is-workday'
          : ''
    );

    const completed = state.tasks.filter((t) => t.status === TaskState.Completed).length;
    const overdue = state.tasks.filter((t) => t.status === TaskState.Overdue).length;
    const pending = state.tasks.length - completed;

    dom.kpiPendingText.textContent = `${pending} 项待办`;
    dom.kpiCompletedText.textContent = `${completed} 项已结束`;
    dom.kpiOverdue.style.display = overdue > 0 ? 'inline-flex' : 'none';
    dom.kpiOverdueText.textContent = `${overdue} 项已超期`;
    dom.kpiOverdue.classList.toggle('has-overdue', overdue > 0);

    dom.kpiPending.classList.toggle('is-active', state.filter === 'pending');
    dom.kpiOverdue.classList.toggle('is-active', state.filter === 'overdue');
    dom.kpiCompleted.classList.toggle('is-active', state.filter === 'completed');

    document.querySelectorAll('.filter-tab').forEach((btn) => {
      const active = btn.getAttribute('data-filter') === state.filter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    const ruleObj = REST_RULES.find((r) => r.rule === calendar.restDays) || REST_RULES[0];
    dom.footerRuleBadge.textContent = ruleObj.name;
    dom.demoBanner.style.display = isDemoMode ? 'inline-flex' : 'none';
  }

  function renderTable(now) {
    const visible = getVisibleTasks(now);
    const isFiltered = state.searchQuery.trim().length > 0 || state.filter !== 'all';
    dom.taskCountBadge.textContent = isFiltered ? `${visible.length} / ${state.tasks.length} 项` : `${state.tasks.length} 项`;
    dom.searchClear.classList.toggle('is-visible', state.searchQuery.length > 0);

    dom.taskTableBody.innerHTML = '';
    const hasRows = visible.length > 0;
    dom.taskTable.style.display = hasRows ? 'table' : 'none';
    dom.emptyState.classList.toggle('is-visible', !hasRows);

    if (!hasRows) {
      if (state.tasks.length === 0) {
        dom.emptyTitle.textContent = '从一个小计划开始';
        dom.emptyDesc.textContent = '点击右上角「新建任务」，或在上方时间栅格中双击任意坐标快速安排。';
        dom.emptyActions.style.display = 'flex';
      } else {
        dom.emptyTitle.textContent = '没有找到相关任务';
        dom.emptyDesc.textContent = '试试其他关键词，或切换回「全部」状态查看所有任务。';
        dom.emptyActions.style.display = 'none';
      }
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of visible) {
      const tr = document.createElement('tr');
      const isCompleted = item.status === TaskState.Completed;
      const urgency = TaskRules.urgency(item, now, calendar);
      const hint = TaskRules.deadlineHint(item, now, calendar);
      const isSelected = item.id === state.selectedTaskId;

      let rowClass = 'task-row';
      if (isCompleted) rowClass += ' is-completed';
      else if (urgency === TaskUrgency.Critical) rowClass += ' urgency-critical';
      else if (urgency === TaskUrgency.Soon) rowClass += ' urgency-soon';
      if (isSelected) rowClass += ' is-selected';
      tr.className = rowClass;
      tr.setAttribute('data-task-id', item.id);

      // 1. Title cell
      const tdTitle = document.createElement('td');
      const titleCell = document.createElement('div');
      titleCell.className = 'title-cell';
      const selDot = document.createElement('span');
      selDot.className = 'select-dot';
      const titleStack = document.createElement('div');
      titleStack.className = 'title-stack';
      const titleSpan = document.createElement('span');
      titleSpan.className = 'task-title-text';
      titleSpan.textContent = item.title;
      titleSpan.title = item.title;
      titleStack.appendChild(titleSpan);
      if (item.recurrence) {
        const rec = document.createElement('span');
        rec.className = 'recur-chip';
        rec.textContent = `↻ ${formatRecurrence(item.recurrence)}`;
        rec.title = `周期任务：${formatRecurrence(item.recurrence)}`;
        titleStack.appendChild(rec);
      }
      titleCell.append(selDot, titleStack);
      tdTitle.appendChild(titleCell);

      // 2. Start time
      const tdStart = document.createElement('td');
      const startDiv = document.createElement('div');
      startDiv.className = 'time-main';
      startDiv.textContent = formatDateTimeDisplay(item.startAt);
      tdStart.appendChild(startDiv);

      // 3. End time + deadline hint
      const tdEnd = document.createElement('td');
      const endDiv = document.createElement('div');
      endDiv.className = 'time-main';
      endDiv.textContent = formatDateTimeDisplay(item.endAt);
      const hintDiv = document.createElement('div');
      hintDiv.className = 'deadline-hint' + (
        !isCompleted && urgency === TaskUrgency.Critical ? ' is-critical' :
        !isCompleted && urgency === TaskUrgency.Soon ? ' is-soon' : ''
      );
      hintDiv.textContent = hint;
      tdEnd.append(endDiv, hintDiv);

      // 4. Importance
      const tdImp = document.createElement('td');
      const impBadge = document.createElement('span');
      impBadge.className = 'imp-badge' + (item.importance >= 4 ? ' is-top' : item.importance >= 1 ? ' is-high' : '');
      impBadge.textContent = item.importance > 0 ? `+${item.importance}` : String(item.importance);
      tdImp.appendChild(impBadge);

      // 5. Status
      const tdStatus = document.createElement('td');
      const statusPill = document.createElement('span');
      statusPill.className = 'status-pill ' + (
        item.status === TaskState.Completed ? 'is-completed' :
        item.status === TaskState.Overdue ? 'is-overdue' : 'is-inprogress'
      );
      statusPill.textContent = TaskRules.statusText(item.status);
      tdStatus.appendChild(statusPill);

      // 6. Notes
      const tdNotes = document.createElement('td');
      const notesDiv = document.createElement('div');
      notesDiv.className = 'notes-preview';
      const cleanedNotes = item.notes.replace(/\r?\n/g, ' ').trim();
      notesDiv.textContent = cleanedNotes || '—';
      if (item.notes) notesDiv.title = item.notes;
      tdNotes.appendChild(notesDiv);

      // 7. Actions
      const tdActions = document.createElement('td');
      const actions = document.createElement('div');
      actions.className = 'row-actions';
      if (!isCompleted) {
        const btnComplete = document.createElement('button');
        btnComplete.type = 'button';
        btnComplete.className = 'action-btn is-complete';
        btnComplete.textContent = '完成';
        btnComplete.addEventListener('click', (e) => {
          e.stopPropagation();
          completeTask(item.id);
        });
        actions.appendChild(btnComplete);
      }
      const btnEdit = document.createElement('button');
      btnEdit.type = 'button';
      btnEdit.className = 'action-btn';
      btnEdit.textContent = '编辑';
      btnEdit.addEventListener('click', (e) => {
        e.stopPropagation();
        openTaskModal(item);
      });
      const btnDelete = document.createElement('button');
      btnDelete.type = 'button';
      btnDelete.className = 'action-btn is-delete';
      btnDelete.textContent = '删除';
      btnDelete.addEventListener('click', (e) => {
        e.stopPropagation();
        requestDeleteTask(item);
      });
      actions.append(btnEdit, btnDelete);
      tdActions.appendChild(actions);

      tr.append(tdTitle, tdStart, tdEnd, tdImp, tdStatus, tdNotes, tdActions);

      tr.addEventListener('click', () => {
        selectTask(item.id, false);
        ensureTaskVisibleInMatrix(item);
      });
      tr.addEventListener('dblclick', () => openTaskModal(item));

      frag.appendChild(tr);
    }
    dom.taskTableBody.appendChild(frag);
  }

  function refreshAll() {
    const now = new Date();
    state.lastRefreshDateKey = formatDateKey(now);
    let statusChanged = false;
    for (const item of state.tasks) {
      const eff = TaskRules.effectiveStatus(item, now);
      if (eff !== item.status) {
        item.status = eff;
        statusChanged = true;
      }
    }
    if (statusChanged && !state.storageCorrupt) {
      persistTasks();
    }
    renderHeader(now);
    rebuildMatrixCells(now);
    renderMatrix();
    renderTable(now);
  }

  function selectTask(taskId, scrollTableRow = true) {
    state.selectedTaskId = taskId;
    const now = new Date();
    let visible = getVisibleTasks(now);
    if (!visible.some((t) => t.id === taskId) && (state.searchQuery || state.filter !== 'all')) {
      state.searchQuery = '';
      state.filter = 'all';
      dom.searchInput.value = '';
      renderHeader(now);
    }
    renderTable(now);
    renderMatrix();
    if (scrollTableRow) {
      const rowEl = dom.taskTableBody.querySelector(`tr[data-task-id="${CSS.escape(taskId)}"]`);
      if (rowEl) rowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  /* ==================== TASK CRUD ==================== */
  function renderImportanceScale(selectedValue) {
    state.draftImportance = selectedValue;
    dom.importanceScale.innerHTML = '';
    for (let v = -5; v <= 5; v++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'imp-step' + (v >= 1 ? ' is-important-tier' : '') + (v === selectedValue ? ' is-selected' : '');
      btn.textContent = v > 0 ? `+${v}` : String(v);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', v === selectedValue ? 'true' : 'false');
      btn.addEventListener('click', () => renderImportanceScale(v));
      dom.importanceScale.appendChild(btn);
    }
    dom.importanceHint.textContent = selectedValue >= 1
      ? `当前 ${selectedValue > 0 ? '+' : ''}${selectedValue} · 重要任务（≤ 2 个工作日标红）`
      : `当前 ${selectedValue} · 普通任务（< 5 个工作日标黄）`;
  }

  function openTaskModal(existing = null, prefill = null) {
    const now = new Date();
    const draft = existing ? TaskRules.cloneTask(existing) : TaskRules.createDraft(now);
    if (!existing && prefill) {
      if (prefill.endDate) {
        const endDate = dateOnly(prefill.endDate);
        draft.endAt = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 18, 0, 0, 0);
        if (draft.endAt.getTime() < draft.startAt.getTime()) {
          draft.startAt = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 9, 0, 0, 0);
        }
      }
      if (Number.isInteger(prefill.importance)) {
        draft.importance = prefill.importance;
      }
    }

    state.editingTaskId = existing ? existing.id : null;
    dom.taskModalTitle.textContent = existing ? '编辑任务' : '新建任务';
    dom.btnSaveTask.textContent = existing ? '保存修改' : '创建任务';
    dom.inputTitle.value = draft.title;
    dom.titleCounter.textContent = `${draft.title.length} / 120`;
    dom.inputStartDate.value = formatDateKey(draft.startAt);
    dom.inputStartTime.value = formatTimeHM(draft.startAt);
    dom.inputEndDate.value = formatDateKey(draft.endAt);
    dom.inputEndTime.value = formatTimeHM(draft.endAt);
    renderImportanceScale(draft.importance);

    const hasRecur = Boolean(draft.recurrence);
    dom.inputRecurEnabled.checked = hasRecur;
    dom.recurControls.classList.toggle('is-visible', hasRecur);
    dom.inputRecurInterval.value = String(draft.recurrence ? draft.recurrence.interval : 1);
    dom.inputRecurUnit.value = draft.recurrence ? draft.recurrence.unit : RecurrenceUnit.Days;
    dom.inputNotes.value = draft.notes;
    dom.taskFormError.textContent = '';

    openModal('taskModal');
    setTimeout(() => {
      dom.inputTitle.focus();
      dom.inputTitle.setSelectionRange(dom.inputTitle.value.length, dom.inputTitle.value.length);
    }, 30);
  }

  async function handleTaskFormSubmit(e) {
    e.preventDefault();
    dom.taskFormError.textContent = '';

    const title = dom.inputTitle.value.trim();
    const startDate = parseDateKeyStrict(dom.inputStartDate.value);
    if (!startDate) { dom.taskFormError.textContent = '请填写有效的开始日期。'; dom.inputStartDate.focus(); return; }
    const endDate = parseDateKeyStrict(dom.inputEndDate.value);
    if (!endDate) { dom.taskFormError.textContent = '请填写有效的结束日期。'; dom.inputEndDate.focus(); return; }
    const startTime = parseTimeHM(dom.inputStartTime.value);
    if (!startTime) { dom.taskFormError.textContent = '开始时刻请使用 24 小时制，例如 09:00。'; dom.inputStartTime.focus(); return; }
    const endTime = parseTimeHM(dom.inputEndTime.value);
    if (!endTime) { dom.taskFormError.textContent = '结束时刻请使用 24 小时制，例如 18:00。'; dom.inputEndTime.focus(); return; }

    let recurrence = null;
    if (dom.inputRecurEnabled.checked) {
      const rawInt = dom.inputRecurInterval.value.trim();
      const interval = Number(rawInt);
      const unit = dom.inputRecurUnit.value;
      if (!/^\d+$/.test(rawInt) || !Number.isInteger(interval) || interval <= 0) {
        dom.taskFormError.textContent = '周期须使用正整数和有效的单位。';
        dom.inputRecurInterval.focus();
        return;
      }
      recurrence = { interval, unit };
    }

    const startAt = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate(), startTime.hours, startTime.minutes, 0, 0);
    const endAt = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), endTime.hours, endTime.minutes, 0, 0);

    const existingIndex = state.editingTaskId ? state.tasks.findIndex((t) => t.id === state.editingTaskId) : -1;
    const now = new Date();
    const candidate = existingIndex >= 0
      ? TaskRules.cloneTask(state.tasks[existingIndex])
      : TaskRules.createDraft(now);

    candidate.title = title;
    candidate.startAt = startAt;
    candidate.endAt = endAt;
    candidate.importance = state.draftImportance;
    candidate.notes = dom.inputNotes.value.trim();
    candidate.recurrence = recurrence;

    const validationError = TaskRules.validate(candidate);
    if (validationError) {
      dom.taskFormError.textContent = validationError;
      if (!title) dom.inputTitle.focus();
      return;
    }

    if (recurrence) {
      try {
        advanceRecurrenceWindow(candidate.startAt, candidate.endAt, recurrence);
      } catch {
        dom.taskFormError.textContent = '下一期超出日期范围，请缩短周期。';
        dom.inputRecurInterval.focus();
        return;
      }
    }

    candidate.status = TaskRules.effectiveStatus(candidate, now);
    const nextSnapshot = [...state.tasks];
    if (existingIndex >= 0) nextSnapshot[existingIndex] = candidate;
    else nextSnapshot.push(candidate);

    if (!(await persistTasks(nextSnapshot))) return;
    state.tasks = nextSnapshot;
    state.storageCorrupt = false;
    closeModal('taskModal');
    if (existingIndex < 0) {
      state.searchQuery = '';
      dom.searchInput.value = '';
      showToast('任务已创建');
    } else {
      showToast('任务已更新');
    }
    refreshAll();
    selectTask(candidate.id, true);
    ensureTaskVisibleInMatrix(candidate);
  }

  async function completeTask(taskId) {
    const idx = state.tasks.findIndex((t) => t.id === taskId);
    if (idx < 0) return;
    const target = state.tasks[idx];
    if (target.status === TaskState.Completed) return;

    const now = new Date();
    let next = null;
    try {
      next = TaskRules.nextOccurrence(target, now);
    } catch {
      showToast('下一期超出日期范围，请先编辑任务周期。', 'warning');
      return;
    }

    const completed = TaskRules.cloneTask(target);
    completed.status = TaskState.Completed;
    const snapshot = [...state.tasks];
    snapshot[idx] = completed;
    if (next) snapshot.push(next);

    if (!(await persistTasks(snapshot))) return;
    state.tasks = snapshot;
    showToast(next ? '任务已结束，已创建下一期' : '任务已结束');
    refreshAll();
    if (next) {
      selectTask(next.id, true);
      ensureTaskVisibleInMatrix(next);
    }
  }

  function openConfirm(title, message, okLabel, onConfirm) {
    dom.confirmTitle.textContent = title;
    dom.confirmMessage.textContent = message;
    dom.btnConfirmOk.textContent = okLabel;
    state.confirmCallback = onConfirm;
    openModal('confirmModal');
  }

  function requestDeleteTask(item) {
    openConfirm(
      '删除任务',
      `确定删除「${item.title}」吗？${item.recurrence ? ' 删除未完成的周期任务将停止后续续建。' : ''}此操作不可撤销。`,
      '确认删除',
      async () => {
        const snapshot = state.tasks.filter((t) => t.id !== item.id);
        if (!(await persistTasks(snapshot))) return;
        state.tasks = snapshot;
        if (state.selectedTaskId === item.id) state.selectedTaskId = null;
        showToast('任务已删除');
        refreshAll();
      }
    );
  }

  /* ==================== WORKDAY RULES MODAL ==================== */
  function renderWorkdayModal() {
    dom.ruleCards.innerHTML = '';
    for (const item of REST_RULES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rule-card' + (calendar.restDays === item.rule ? ' is-active' : '');
      const title = document.createElement('div');
      title.className = 'rule-card-title';
      title.textContent = item.name;
      const desc = document.createElement('div');
      desc.className = 'rule-card-desc';
      desc.textContent = item.desc;
      btn.append(title, desc);
      btn.addEventListener('click', () => {
        if (calendar.restDays === item.rule) return;
        calendar.restDays = item.rule;
        try { store.saveRestDayRule(item.rule); } catch { /* ignore */ }
        renderWorkdayModal();
        refreshAll();
        showToast(`工作日规则已切换为「${item.name}」`);
      });
      dom.ruleCards.appendChild(btn);
    }

    dom.holidaySection.classList.toggle('is-hidden', calendar.restDays !== RestDayRule.Huawei);
    dom.calendarCoverageLabel.textContent = '已收录法定日历：' + calendar.coveredYears.join('、') + ' 年';
    dom.calendarLicensePre.textContent =
      '日历数据：NateScarlet/holiday-cn\nhttps://github.com/NateScarlet/holiday-cn\n' +
      '依据国务院年度节假日公告：\n' +
      '2026 年：https://www.gov.cn/zhengce/content/202511/content_7047090.htm\n' +
      '2027 年：https://www.gov.cn/zhengce/zhengceku/202611/content_7085102.htm\n\n' +
      (window.__CALENDAR_LICENSE__ || 'MIT License');
  }

  async function updateCalendarOnline() {
    dom.btnUpdateCalendar.disabled = true;
    dom.btnImportCalendar.disabled = true;
    dom.calendarMessage.textContent = '正在获取最新年度日历…';
    const currentYear = new Date().getFullYear();
    let updated = 0;
    const unavailable = [];
    for (let year = currentYear; year <= currentYear + 1; year++) {
      try {
        const res = await fetch(`https://raw.githubusercontent.com/NateScarlet/holiday-cn/master/${year}.json`, { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const text = await res.text();
        const doc = WorkCalendar.parse(text);
        if (doc.year !== year) throw new Error('年度不匹配。');
        calendar.importCalendar(doc);
        store.saveCustomCalendar(doc);
        updated++;
      } catch {
        unavailable.push(year);
      }
    }
    let msg = updated > 0 ? `已更新 ${updated} 个年度。` : '暂时无法获取新日历，请稍后重试或导入本地 JSON 文件。';
    if (unavailable.length > 0) {
      msg += unavailable.join('、') + ' 年尚未公布或暂时无法访问。';
    }
    dom.calendarMessage.textContent = msg;
    renderWorkdayModal();
    refreshAll();
    dom.btnUpdateCalendar.disabled = false;
    dom.btnImportCalendar.disabled = false;
  }

  /* ==================== DATA SYNC & IMPORT / EXPORT ==================== */
  function exportTasksFile() {
    try {
      const json = serializeTasksJson(state.tasks);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tasks.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('已导出 tasks.json');
    } catch (err) {
      showToast('导出失败：' + (err.message || err), 'error');
    }
  }

  async function importTasksText(text) {
    try {
      const imported = parseTasksJson(text, new Date());
      if (!(await persistTasks(imported))) return;
      state.tasks = imported;
      state.storageCorrupt = false;
      state.selectedTaskId = null;
      refreshAll();
      closeModal('syncModal');
      showToast(`已导入 ${imported.length} 项任务`);
    } catch (err) {
      showToast('导入失败：' + (err.message || err), 'error');
    }
  }

  function updateFsSyncUI() {
    const supported = typeof window.showOpenFilePicker === 'function' && typeof window.showSaveFilePicker === 'function';
    if (!supported) {
      dom.fsSyncDesc.textContent = '当前浏览器不支持直接关联本地磁盘文件，请使用上方「导出 / 导入 tasks.json」手动同步。';
      dom.btnLinkFile.disabled = true;
      dom.btnCreateLinkedFile.disabled = true;
      dom.btnUnlinkFile.style.display = 'none';
      return;
    }
    if (state.linkedFileHandle) {
      dom.fsSyncDesc.textContent = `当前已关联本地文件：${state.linkedFileName}。每次修改任务都会自动同步写入该文件。`;
      dom.btnUnlinkFile.style.display = 'inline-flex';
    } else {
      dom.fsSyncDesc.textContent = '可直接绑定本机 tasks.json（如桌面版数据文件），每次修改自动同步落盘。';
      dom.btnUnlinkFile.style.display = 'none';
    }
  }

  async function linkExistingFile() {
    try {
      const [handle] = await window.showOpenFilePicker({
        types: [{ description: 'CyberSecretary 任务文件 (JSON)', accept: { 'application/json': ['.json'] } }],
        multiple: false
      });
      const file = await handle.getFile();
      const text = await file.text();
      const imported = text.trim() ? parseTasksJson(text, new Date()) : [];
      state.linkedFileHandle = handle;
      state.linkedFileName = file.name;
      state.tasks = imported;
      state.storageCorrupt = false;
      await persistTasks(state.tasks);
      updateFsSyncUI();
      refreshAll();
      showToast(`已关联并加载 ${file.name}（${imported.length} 项任务）`);
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      showToast('关联文件失败：' + (err.message || err), 'error');
    }
  }

  async function createLinkedFile() {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: 'tasks.json',
        types: [{ description: 'CyberSecretary 任务文件 (JSON)', accept: { 'application/json': ['.json'] } }]
      });
      state.linkedFileHandle = handle;
      state.linkedFileName = handle.name || 'tasks.json';
      await persistTasks(state.tasks);
      updateFsSyncUI();
      showToast(`已新建并关联 ${state.linkedFileName}`);
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      showToast('创建关联文件失败：' + (err.message || err), 'error');
    }
  }

  async function loadDemoIntoWorkspace() {
    const demo = createDemoTasks(new Date());
    if (state.tasks.length > 0 && !isDemoMode) {
      openConfirm(
        '加载示例任务',
        '当前已有任务，加载示例任务会替换当前任务列表（自动保留上一份备份）。确定继续吗？',
        '加载示例',
        async () => {
          if (!(await persistTasks(demo))) return;
          state.tasks = demo;
          state.selectedTaskId = null;
          closeModal('syncModal');
          refreshAll();
          showToast('已加载 13 项示例任务');
        }
      );
      return;
    }
    if (!(await persistTasks(demo))) return;
    state.tasks = demo;
    state.selectedTaskId = null;
    closeModal('syncModal');
    refreshAll();
    showToast('已加载 13 项示例任务');
  }

  /* ==================== EVENT BINDINGS ==================== */
  function bindEvents() {
    // Filter pills (both KPI strip and filter tabs)
    const setFilter = (next) => {
      state.filter = state.filter === next && next !== 'all' ? 'all' : next;
      refreshAll();
    };
    dom.kpiPending.addEventListener('click', () => setFilter('pending'));
    dom.kpiOverdue.addEventListener('click', () => setFilter('overdue'));
    dom.kpiCompleted.addEventListener('click', () => setFilter('completed'));
    document.querySelectorAll('.filter-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filter = btn.getAttribute('data-filter') || 'all';
        refreshAll();
      });
    });

    // Search
    dom.searchInput.addEventListener('input', () => {
      state.searchQuery = dom.searchInput.value;
      renderTable(new Date());
    });
    dom.searchClear.addEventListener('click', () => {
      state.searchQuery = '';
      dom.searchInput.value = '';
      renderTable(new Date());
      dom.searchInput.focus();
    });

    // New task triggers
    dom.btnNewTask.addEventListener('click', () => openTaskModal(null));
    dom.btnEmptyNew.addEventListener('click', () => openTaskModal(null));
    dom.btnEmptyImport.addEventListener('click', () => dom.fileInputTasks.click());
    dom.btnEmptyDemo.addEventListener('click', loadDemoIntoWorkspace);

    // Matrix navigation buttons
    dom.btnPrevWeek.addEventListener('click', () => scrollMatrixTo(state.firstVisibleDay - 7));
    dom.btnPrevDay.addEventListener('click', () => scrollMatrixTo(state.firstVisibleDay - 1));
    dom.btnToday.addEventListener('click', () => scrollMatrixTo(0));
    dom.btnNextDay.addEventListener('click', () => scrollMatrixTo(state.firstVisibleDay + 1));
    dom.btnNextWeek.addEventListener('click', () => scrollMatrixTo(state.firstVisibleDay + 7));

    // Horizon bar click & drag
    const jumpFromHorizonEvent = (e) => {
      const maxFirst = Math.max(0, state.maximumDay - VISIBLE_DAYS + 1);
      if (maxFirst <= 0) return;
      const rect = dom.horizonBar.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      scrollMatrixTo(ratio * maxFirst);
    };
    dom.horizonBar.addEventListener('pointerdown', (e) => {
      jumpFromHorizonEvent(e);
      const onMove = (ev) => jumpFromHorizonEvent(ev);
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    // Matrix mouse wheel (both vertical & horizontal wheels scroll timeline smoothly)
    dom.matrixViewport.addEventListener('wheel', (e) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (delta === 0) return;
      e.preventDefault();
      dom.matrixViewport.focus({ preventScroll: true });
      const normalized = e.deltaMode === 1 ? delta * 40 : delta;
      state.wheelRemainder += (normalized / 120) * 3;
      const steps = Math.trunc(state.wheelRemainder);
      state.wheelRemainder -= steps;
      if (steps !== 0) scrollMatrixTo(state.firstVisibleDay + steps);
    }, { passive: false });

    // Matrix keyboard navigation
    dom.matrixViewport.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 7 : 1;
      if (e.key === 'ArrowLeft') { e.preventDefault(); scrollMatrixTo(state.firstVisibleDay - step); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); scrollMatrixTo(state.firstVisibleDay + step); }
      else if (e.key === 'Home') { e.preventDefault(); scrollMatrixTo(0); }
      else if (e.key === 'End') { e.preventDefault(); scrollMatrixTo(state.maximumDay - VISIBLE_DAYS + 1); }
    });

    // Matrix hover, click, double-click
    dom.matrixViewport.addEventListener('mousemove', (e) => {
      const cell = cellAtClientPoint(e.clientX, e.clientY);
      const prev = state.hoverCell;
      const same = Boolean(cell && prev && cell.day === prev.day && cell.importance === prev.importance);
      if (same) return;
      hideTooltip();
      state.hoverCell = cell;
      dom.matrixViewport.style.cursor = cell && state.cells.has(`${cell.day},${cell.importance}`) ? 'pointer' : 'default';
      renderMatrix();
      if (cell) {
        state.hoverTimer = setTimeout(() => showCellTooltip(cell), 300);
      }
    });

    dom.matrixViewport.addEventListener('mouseleave', () => {
      hideTooltip();
      if (state.hoverCell) {
        state.hoverCell = null;
        renderMatrix();
      }
    });

    dom.matrixViewport.addEventListener('click', (e) => {
      dom.matrixViewport.focus({ preventScroll: true });
      hideTooltip();
      const cell = cellAtClientPoint(e.clientX, e.clientY);
      if (!cell) { closePopovers(); return; }
      const items = state.cells.get(`${cell.day},${cell.importance}`);
      if (!items || items.length === 0) { closePopovers(); return; }
      if (items.length === 1) {
        closePopovers();
        selectTask(items[0].id, true);
      } else {
        showCellPicker(items, e.clientX, e.clientY);
      }
    });

    dom.matrixViewport.addEventListener('dblclick', (e) => {
      hideTooltip();
      closePopovers();
      const cell = cellAtClientPoint(e.clientX, e.clientY);
      if (!cell) return;
      const items = state.cells.get(`${cell.day},${cell.importance}`);
      if (items && items.length === 1) {
        openTaskModal(items[0]);
      } else if (!items || items.length === 0) {
        openTaskModal(null, { endDate: addDays(state.today, cell.day), importance: cell.importance });
      }
    });

    // Footer triggers
    dom.btnWorkdayRules.addEventListener('click', () => {
      dom.calendarMessage.textContent = '';
      dom.calendarLicensePre.classList.remove('is-open');
      renderWorkdayModal();
      openModal('workdayModal');
    });
    dom.btnSkinPicker.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSkinPopover();
    });
    dom.artToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      setSkinArt(!state.skinArt);
      const current = SKINS.find((s) => s.id === state.skinId);
      showToast(state.skinArt
        ? '已开启图案装饰：主题皮肤显示插画与纹理'
        : `已切换为简约版${current && current.art ? `：「${current.name}」仅保留配色` : '：主题皮肤仅保留配色'}`);
    });
    dom.btnDataSync.addEventListener('click', () => {
      updateFsSyncUI();
      openModal('syncModal');
    });

    // Task form controls
    dom.inputTitle.addEventListener('input', () => {
      dom.titleCounter.textContent = `${dom.inputTitle.value.length} / 120`;
    });
    dom.inputRecurEnabled.addEventListener('change', () => {
      dom.recurControls.classList.toggle('is-visible', dom.inputRecurEnabled.checked);
    });
    dom.taskForm.addEventListener('submit', handleTaskFormSubmit);
    dom.taskModal.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        dom.taskForm.requestSubmit();
      }
    });

    // Workday modal actions
    dom.btnUpdateCalendar.addEventListener('click', updateCalendarOnline);
    dom.btnImportCalendar.addEventListener('click', () => dom.fileInputCalendar.click());
    dom.btnToggleLicense.addEventListener('click', () => {
      dom.calendarLicensePre.classList.toggle('is-open');
    });

    // Sync modal actions
    dom.btnExportTasks.addEventListener('click', exportTasksFile);
    dom.btnImportTasks.addEventListener('click', () => dom.fileInputTasks.click());
    dom.btnLinkFile.addEventListener('click', linkExistingFile);
    dom.btnCreateLinkedFile.addEventListener('click', createLinkedFile);
    dom.btnUnlinkFile.addEventListener('click', () => {
      state.linkedFileHandle = null;
      state.linkedFileName = '';
      updateFsSyncUI();
      updateSaveStatus('所有更改已保存至本地');
      showToast('已断开本地文件关联');
    });
    dom.btnLoadDemo.addEventListener('click', loadDemoIntoWorkspace);
    dom.btnClearAllTasks.addEventListener('click', () => {
      if (state.tasks.length === 0) {
        showToast('当前任务列表已为空');
        return;
      }
      openConfirm(
        '清空全部任务',
        `确定清空全部 ${state.tasks.length} 项任务吗？建议先导出 tasks.json 备份。`,
        '确认清空',
        async () => {
          if (!(await persistTasks([]))) return;
          state.tasks = [];
          state.selectedTaskId = null;
          closeModal('syncModal');
          refreshAll();
          showToast('已清空全部任务');
        }
      );
    });

    // Confirm modal ok
    dom.btnConfirmOk.addEventListener('click', async () => {
      const cb = state.confirmCallback;
      state.confirmCallback = null;
      closeModal('confirmModal');
      if (cb) await cb();
    });

    // Close modals by button or backdrop click
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.remove('is-open');
      });
    });

    // File inputs
    dom.fileInputTasks.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      const text = await file.text();
      await importTasksText(text);
    });
    dom.fileInputCalendar.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const text = await file.text();
        const doc = calendar.importCalendar(text);
        store.saveCustomCalendar(doc);
        dom.calendarMessage.textContent = `已导入 ${doc.year} 年法定日历，提醒已立即重新计算。`;
        renderWorkdayModal();
        refreshAll();
        showToast(`已导入 ${doc.year} 年法定日历`);
      } catch (err) {
        dom.calendarMessage.textContent = '导入失败：' + (err.message || err);
      }
    });

    // Click outside popovers closes them
    document.addEventListener('click', (e) => {
      if (dom.skinPopover.classList.contains('is-open') &&
          !dom.skinPopover.contains(e.target) &&
          !dom.btnSkinPicker.contains(e.target)) {
        dom.skinPopover.classList.remove('is-open');
      }
      if (dom.cellPicker.classList.contains('is-open') &&
          !dom.cellPicker.contains(e.target) &&
          !dom.matrixViewport.contains(e.target)) {
        dom.cellPicker.classList.remove('is-open');
      }
    });

    // Global keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (hasOpenModal()) {
          document.querySelectorAll('.modal-backdrop.is-open').forEach((m) => m.classList.remove('is-open'));
          return;
        }
        closePopovers();
        hideTooltip();
        return;
      }
      if (hasOpenModal()) return;
      const tag = (e.target && e.target.tagName) || '';
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey || e.altKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        openTaskModal(null);
        return;
      }
      if (!isTyping && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key.toLowerCase() === 'n') {
          e.preventDefault();
          openTaskModal(null);
        } else if (e.key === '/') {
          e.preventDefault();
          dom.searchInput.focus();
        }
      }
    });

    // Responsive SVG redraw on resize
    let resizeRaf = null;
    window.addEventListener('resize', () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        closePopovers();
        hideTooltip();
        renderMatrix();
      });
    });
  }

  /* ==================== BOOTSTRAP ==================== */
  function init() {
    applySkin(state.skinId, false);
    if (isDemoMode) {
      state.tasks = createDemoTasks(new Date());
      updateSaveStatus('示例预览模式（更改不写入个人数据）');
    } else {
      try {
        state.tasks = store.loadTasks(new Date());
        if (store.recoveredFromBackup) {
          showToast('检测到本地数据异常，已自动从上一份备份恢复。', 'warning');
        }
        updateSaveStatus(storagePersistent ? '所有更改已保存至本地' : '当前处于内存模式（建议导出 JSON 备份）', !storagePersistent);
      } catch (err) {
        state.storageCorrupt = true;
        state.tasks = [];
        updateSaveStatus('本地任务数据损坏，未覆盖原数据', true);
        showToast(err.message || '本地任务数据损坏', 'error');
      }
    }

    bindEvents();
    refreshAll();

    // 15-second live status & midnight refresh clock (exact parity with desktop)
    setInterval(() => {
      const now = new Date();
      const dateChanged = formatDateKey(now) !== state.lastRefreshDateKey;
      const statusStale = state.tasks.some((t) => TaskRules.effectiveStatus(t, now) !== t.status);
      if (dateChanged || statusStale) {
        refreshAll();
        return;
      }
      // Check if completed-task distance ordering changed
      const visibleNow = getVisibleTasks(now);
      const renderedIds = Array.from(dom.taskTableBody.querySelectorAll('tr')).map((r) => r.getAttribute('data-task-id'));
      const expectedIds = visibleNow.map((t) => t.id);
      if (renderedIds.length === expectedIds.length && renderedIds.some((id, i) => id !== expectedIds[i])) {
        renderTable(now);
      }
    }, 15000);
  }

  init();
})();

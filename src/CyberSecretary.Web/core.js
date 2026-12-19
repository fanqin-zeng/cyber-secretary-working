/* CyberSecretray::Working — Core Domain Engine
 * Full parity with CyberSecretary.Core (TaskRules, WorkCalendar, TaskStore semantics).
 */
(function (root) {
  'use strict';

  const TaskState = Object.freeze({
    InProgress: 'InProgress',
    Completed: 'Completed',
    Overdue: 'Overdue'
  });

  const TaskUrgency = Object.freeze({
    Normal: 'Normal',
    Soon: 'Soon',
    Critical: 'Critical',
    Unknown: 'Unknown'
  });

  const RecurrenceUnit = Object.freeze({
    Minutes: 'Minutes',
    Hours: 'Hours',
    Days: 'Days',
    Weeks: 'Weeks',
    Months: 'Months',
    Years: 'Years'
  });

  const RestDayRule = Object.freeze({
    Huawei: 'Huawei',
    TwoDayWeekend: 'TwoDayWeekend',
    OneDayWeekend: 'OneDayWeekend',
    NoRestDays: 'NoRestDays'
  });

  const VALID_STATES = new Set(Object.values(TaskState));
  const VALID_UNITS = new Set(Object.values(RecurrenceUnit));
  const VALID_REST_RULES = new Set(Object.values(RestDayRule));
  const UNIT_BY_INDEX = ['Minutes', 'Hours', 'Days', 'Weeks', 'Months', 'Years'];
  const IMPORTANT_THRESHOLD = 1;

  const RECURRENCE_LABELS = {
    Minutes: '分钟',
    Hours: '小时',
    Days: '天',
    Weeks: '周',
    Months: '月',
    Years: '年'
  };

  const WEEKDAYS_ZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function pad4(n) {
    return String(n).padStart(4, '0');
  }

  function daysInMonth(year, monthIndex) {
    return new Date(year, monthIndex + 1, 0).getDate();
  }

  function dateOnly(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  }

  function formatDateKey(d) {
    return `${pad4(d.getFullYear())}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function formatDateSlash(d) {
    return `${pad4(d.getFullYear())}/${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}`;
  }

  function formatTimeHM(d) {
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function formatDateTimeDisplay(d) {
    return `${formatDateSlash(d)} ${formatTimeHM(d)}`;
  }

  function formatShortDateTime(d) {
    return `${pad2(d.getMonth() + 1)}/${pad2(d.getDate())} ${formatTimeHM(d)}`;
  }

  function formatLocalISO(d) {
    return `${pad4(d.getFullYear())}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  }

  function formatTodayZh(d) {
    return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日  ${WEEKDAYS_ZH[d.getDay()]}`;
  }

  function parseDateKeyStrict(str) {
    if (typeof str !== 'string') return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const day = Number(m[3]);
    if (mo < 1 || mo > 12 || day < 1 || day > daysInMonth(y, mo - 1)) return null;
    return new Date(y, mo - 1, day, 0, 0, 0, 0);
  }

  function parseLocalDateTime(value) {
    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
    }
    if (typeof value !== 'string') return null;
    const text = value.trim();
    if (!text) return null;
    // Handle ISO local timestamps (matching C# System.Text.Json) without UTC shift
    const localMatch = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?)?$/.exec(text);
    if (localMatch) {
      const y = Number(localMatch[1]);
      const mo = Number(localMatch[2]);
      const day = Number(localMatch[3]);
      const h = localMatch[4] ? Number(localMatch[4]) : 0;
      const mi = localMatch[5] ? Number(localMatch[5]) : 0;
      const s = localMatch[6] ? Number(localMatch[6]) : 0;
      const ms = localMatch[7] ? Number(localMatch[7].slice(0, 3).padEnd(3, '0')) : 0;
      if (mo < 1 || mo > 12 || day < 1 || day > daysInMonth(y, mo - 1)) return null;
      if (h > 23 || mi > 59 || s > 59) return null;
      if (y === 1 && mo === 1 && day === 1 && h === 0 && mi === 0 && s === 0) return null; // C# default(DateTime)
      return new Date(y, mo - 1, day, h, mi, s, ms);
    }
    const parsed = new Date(text);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  function parseTimeHM(str) {
    if (typeof str !== 'string') return null;
    const m = /^(\d{1,2}):(\d{2})$/.exec(str.trim());
    if (!m) return null;
    const h = Number(m[1]);
    const mi = Number(m[2]);
    if (h < 0 || h > 23 || mi < 0 || mi > 59) return null;
    return { hours: h, minutes: mi };
  }

  function addDays(d, days) {
    const out = new Date(d.getTime());
    out.setDate(out.getDate() + days);
    return out;
  }

  function diffCalendarDays(fromDate, toDate) {
    const a = Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    const b = Date.UTC(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
    return Math.round((b - a) / 86400000);
  }

  function addMonthsClamped(d, months) {
    const totalMonths = d.getFullYear() * 12 + d.getMonth() + months;
    const targetYear = Math.floor(totalMonths / 12);
    const targetMonth = ((totalMonths % 12) + 12) % 12;
    if (targetYear < 1 || targetYear > 9999) {
      throw new RangeError('日期超出有效范围。');
    }
    const maxDay = daysInMonth(targetYear, targetMonth);
    const day = Math.min(d.getDate(), maxDay);
    return new Date(
      targetYear,
      targetMonth,
      day,
      d.getHours(),
      d.getMinutes(),
      d.getSeconds(),
      d.getMilliseconds()
    );
  }

  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function advanceRecurrence(date, recurrence) {
    if (!recurrence || !Number.isInteger(recurrence.interval) || recurrence.interval <= 0) {
      throw new RangeError('周期须使用正整数和有效的单位。');
    }
    const n = recurrence.interval;
    let next;
    switch (recurrence.unit) {
      case RecurrenceUnit.Minutes:
        next = new Date(date.getTime() + n * 60000);
        break;
      case RecurrenceUnit.Hours:
        next = new Date(date.getTime() + n * 3600000);
        break;
      case RecurrenceUnit.Days:
        next = addDays(date, n);
        break;
      case RecurrenceUnit.Weeks:
        next = addDays(date, n * 7);
        break;
      case RecurrenceUnit.Months:
        next = addMonthsClamped(date, n);
        break;
      case RecurrenceUnit.Years:
        next = addMonthsClamped(date, n * 12);
        break;
      default:
        throw new RangeError('周期单位无效。');
    }
    if (Number.isNaN(next.getTime()) || next.getFullYear() < 1 || next.getFullYear() > 9999) {
      throw new RangeError('下一期超出日期范围。');
    }
    return next;
  }

  function advanceRecurrenceWindow(start, end, recurrence) {
    const nextStart = advanceRecurrence(start, recurrence);
    const nextEndRaw = advanceRecurrence(end, recurrence);
    let nextEnd = nextEndRaw;
    if (nextEnd.getTime() < nextStart.getTime()) {
      nextEnd = new Date(nextStart.getTime() + (end.getTime() - start.getTime()));
      if (Number.isNaN(nextEnd.getTime()) || nextEnd.getFullYear() < 1 || nextEnd.getFullYear() > 9999) {
        throw new RangeError('下一期超出日期范围。');
      }
    }
    return { startAt: nextStart, endAt: nextEnd };
  }

  function formatRecurrence(recurrence) {
    if (!recurrence) return '';
    const unitLabel = RECURRENCE_LABELS[recurrence.unit] || recurrence.unit;
    return `每 ${recurrence.interval} ${unitLabel}`;
  }

  /* ==================== WorkCalendar ==================== */
  class WorkCalendar {
    constructor(restDays = RestDayRule.Huawei) {
      this._documents = new Map(); // year -> doc
      this._exceptions = new Map(); // 'yyyy-MM-dd' -> day
      this.restDays = VALID_REST_RULES.has(restDays) ? restDays : RestDayRule.Huawei;
    }

    get coveredYears() {
      return Array.from(this._documents.keys()).sort((a, b) => a - b);
    }

    static parse(jsonInput) {
      let doc;
      try {
        doc = typeof jsonInput === 'string' ? JSON.parse(jsonInput) : jsonInput;
      } catch {
        throw new Error('日历 JSON 格式无效。');
      }
      if (!doc || typeof doc !== 'object') {
        throw new Error('日历内容为空。');
      }
      if (
        !Number.isInteger(doc.year) ||
        doc.year < 2000 ||
        doc.year > 2100 ||
        !Array.isArray(doc.papers) ||
        doc.papers.length === 0 ||
        !Array.isArray(doc.days) ||
        doc.days.length === 0
      ) {
        throw new Error('该年度的法定节假日尚未公布，或日历文件不完整。');
      }
      const seen = new Set();
      const cleanedDays = [];
      for (const day of doc.days) {
        if (!day || typeof day !== 'object') {
          throw new Error('日历日期格式无效。');
        }
        const parsed = parseDateKeyStrict(day.date);
        if (!parsed || Math.abs(parsed.getFullYear() - doc.year) > 1) {
          throw new Error('日历日期格式无效。');
        }
        if (seen.has(day.date)) {
          throw new Error('日历有重复日期。');
        }
        seen.add(day.date);
        cleanedDays.push({
          date: day.date,
          name: typeof day.name === 'string' ? day.name : '',
          isOffDay: Boolean(day.isOffDay)
        });
      }
      return {
        year: doc.year,
        papers: doc.papers.map((p) => String(p)),
        days: cleanedDays
      };
    }

    importCalendar(jsonInput) {
      const doc = WorkCalendar.parse(jsonInput);
      this._documents.set(doc.year, doc);
      this._rebuildExceptions();
      return doc;
    }

    _rebuildExceptions() {
      this._exceptions.clear();
      const years = this.coveredYears;
      for (const year of years) {
        const doc = this._documents.get(year);
        for (const day of doc.days) {
          this._exceptions.set(day.date, day);
        }
      }
    }

    exportCustomDocuments(builtInYears = []) {
      const builtInSet = new Set(builtInYears);
      const out = {};
      for (const [year, doc] of this._documents.entries()) {
        if (!builtInSet.has(year) || doc._custom) {
          out[year] = { year: doc.year, papers: doc.papers, days: doc.days };
        }
      }
      return out;
    }

    static isLastSaturday(date) {
      const d = dateOnly(date);
      return d.getDay() === 6 && d.getDate() + 7 > daysInMonth(d.getFullYear(), d.getMonth());
    }

    isWorkday(date) {
      const d = dateOnly(date);
      const dow = d.getDay();
      if (this.restDays === RestDayRule.TwoDayWeekend) {
        return dow !== 0 && dow !== 6;
      }
      if (this.restDays === RestDayRule.OneDayWeekend) {
        return dow !== 0;
      }
      if (this.restDays === RestDayRule.NoRestDays) {
        return true;
      }
      // Huawei rule
      if (WorkCalendar.isLastSaturday(d)) return true;
      const key = formatDateKey(d);
      const exc = this._exceptions.get(key);
      if (exc) return !exc.isOffDay;
      if (!this._documents.has(d.getFullYear())) return null;
      return dow !== 0 && dow !== 6;
    }

    describe(date) {
      const d = dateOnly(date);
      if (this.restDays !== RestDayRule.Huawei) {
        return this.isWorkday(d) === true ? '工作日' : '休息日';
      }
      const last = WorkCalendar.isLastSaturday(d);
      const exc = this._exceptions.get(formatDateKey(d));
      if (exc) {
        if (!exc.isOffDay) {
          return last ? '调休工作日（与月末周六重合，仅计一次）' : '调休工作日';
        }
        if (last) {
          return '月末周六工作日 · ' + exc.name;
        }
        return exc.name + '假期';
      }
      if (last) return '月末周六工作日';
      const w = this.isWorkday(d);
      if (w === true) return '工作日';
      if (w === false) return '休息日';
      return '该年法定日历待补全';
    }

    workdayPosition(today, dueDate) {
      const start = dateOnly(today);
      const end = dateOnly(dueDate);
      if (end.getTime() < start.getTime()) return 0;
      let count = 0;
      for (let d = new Date(start.getTime()); d.getTime() <= end.getTime(); d = addDays(d, 1)) {
        const w = this.isWorkday(d);
        if (w === null) return null;
        if (w === true && ++count >= 5) return 5;
      }
      return Math.max(1, count);
    }
  }

  /* ==================== TaskRules ==================== */
  const TaskRules = {
    IMPORTANT_THRESHOLD,

    createDraft(now = new Date()) {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes(), 0, 0);
      const end =
        now.getHours() < 18
          ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), 18, 0, 0, 0)
          : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 18, 0, 0, 0);
      return {
        id: generateId(),
        title: '',
        startAt: start,
        endAt: end,
        importance: 0,
        status: TaskState.InProgress,
        notes: '',
        recurrence: null,
        createdAt: new Date(now.getTime())
      };
    },

    cloneTask(item) {
      return {
        id: item.id,
        title: item.title,
        startAt: new Date(item.startAt.getTime()),
        endAt: new Date(item.endAt.getTime()),
        importance: item.importance,
        status: item.status,
        notes: item.notes,
        recurrence: item.recurrence ? { interval: item.recurrence.interval, unit: item.recurrence.unit } : null,
        createdAt: new Date(item.createdAt.getTime())
      };
    },

    validate(item) {
      if (!item || typeof item !== 'object') return '任务数据无效。';
      if (typeof item.title !== 'string' || item.title.trim().length === 0) return '请输入任务名称。';
      if (item.title.length > 120) return '任务名称最多 120 个字符。';
      if (!Number.isInteger(item.importance) || item.importance < -5 || item.importance > 5) {
        return '重要程度必须是 -5 至 +5 的整数。';
      }
      if (!(item.startAt instanceof Date) || Number.isNaN(item.startAt.getTime()) ||
          !(item.endAt instanceof Date) || Number.isNaN(item.endAt.getTime())) {
        return '请填写开始和结束时间。';
      }
      if (item.endAt.getTime() < item.startAt.getTime()) {
        return '结束时间不能早于开始时间。';
      }
      if (!VALID_STATES.has(item.status)) return '任务状态无效。';
      if (typeof item.notes !== 'string') return '备注应为文字，未填写时请留空。';
      if (item.recurrence !== null && item.recurrence !== undefined) {
        if (
          typeof item.recurrence !== 'object' ||
          !Number.isInteger(item.recurrence.interval) ||
          item.recurrence.interval <= 0 ||
          !VALID_UNITS.has(item.recurrence.unit)
        ) {
          return '周期须使用正整数和有效的单位。';
        }
      }
      return null;
    },

    effectiveStatus(item, now = new Date()) {
      if (item.status === TaskState.Completed) return TaskState.Completed;
      return item.endAt.getTime() < now.getTime() ? TaskState.Overdue : TaskState.InProgress;
    },

    nextOccurrence(item, now = new Date()) {
      if (!item.recurrence) return null;
      const next = TaskRules.cloneTask(item);
      next.id = generateId();
      next.createdAt = new Date(now.getTime());
      const advanced = advanceRecurrenceWindow(item.startAt, item.endAt, item.recurrence);
      next.startAt = advanced.startAt;
      next.endAt = advanced.endAt;
      next.status = TaskState.InProgress;
      next.status = TaskRules.effectiveStatus(next, now);
      return next;
    },

    urgency(item, today, calendar) {
      if (item.status === TaskState.Completed) return TaskUrgency.Normal;
      const position = calendar.workdayPosition(today, item.endAt);
      if (position === null) return TaskUrgency.Unknown;
      if (item.importance >= IMPORTANT_THRESHOLD && position <= 2) return TaskUrgency.Critical;
      return position < 5 ? TaskUrgency.Soon : TaskUrgency.Normal;
    },

    deadlineHint(item, now, calendar) {
      if (item.status === TaskState.Completed) return '已结束';
      const urg = TaskRules.urgency(item, now, calendar);
      if (urg === TaskUrgency.Unknown) return '法定日历待补全';
      const diff = diffCalendarDays(now, item.endAt);
      if (diff < 0) return `已过截止日 ${Math.abs(diff)} 天`;
      if (diff === 0) return '今天截止';
      if (diff === 1) return '明天截止';
      return `${diff} 天后截止`;
    },

    sort(tasks, completedByDistanceFrom = null) {
      const refMs = completedByDistanceFrom instanceof Date ? completedByDistanceFrom.getTime() : null;
      return [...tasks].sort((a, b) => {
        const aDone = a.status === TaskState.Completed ? 1 : 0;
        const bDone = b.status === TaskState.Completed ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        if (aDone === 1 && refMs !== null) {
          const distA = Math.abs(a.endAt.getTime() - refMs);
          const distB = Math.abs(b.endAt.getTime() - refMs);
          if (distA !== distB) return distA - distB;
        }
        const endDiff = a.endAt.getTime() - b.endAt.getTime();
        if (endDiff !== 0) return endDiff;
        const createdDiff = a.createdAt.getTime() - b.createdAt.getTime();
        if (createdDiff !== 0) return createdDiff;
        return String(a.id).localeCompare(String(b.id));
      });
    },

    statusText(status) {
      switch (status) {
        case TaskState.InProgress:
          return '进行中';
        case TaskState.Completed:
          return '已结束';
        case TaskState.Overdue:
          return '已超期';
        default:
          return String(status);
      }
    }
  };

  /* ==================== Serialization (100% compatible with Desktop tasks.json) ==================== */
  function normalizeStatus(raw) {
    if (raw === undefined || raw === null) return TaskState.InProgress;
    if (typeof raw === 'number') {
      if (raw === 0 || raw === 1) return TaskState.InProgress;
      if (raw === 2) return TaskState.Completed;
      if (raw === 3) return TaskState.Overdue;
      return '__INVALID__';
    }
    if (typeof raw === 'string') {
      const s = raw.trim();
      if (/^notstarted$/i.test(s)) return TaskState.InProgress;
      if (/^inprogress$/i.test(s)) return TaskState.InProgress;
      if (/^completed$/i.test(s)) return TaskState.Completed;
      if (/^overdue$/i.test(s)) return TaskState.Overdue;
      return '__INVALID__';
    }
    return '__INVALID__';
  }

  function normalizeRecurrence(raw) {
    if (raw === null || raw === undefined) return null;
    if (typeof raw !== 'object') return { interval: -1, unit: '__INVALID__' };
    const interval = raw.Interval !== undefined ? raw.Interval : raw.interval;
    let unit = raw.Unit !== undefined ? raw.Unit : raw.unit;
    if (typeof unit === 'number') {
      unit = UNIT_BY_INDEX[unit] || '__INVALID__';
    } else if (typeof unit === 'string') {
      const matched = Object.values(RecurrenceUnit).find((u) => u.toLowerCase() === unit.trim().toLowerCase());
      unit = matched || '__INVALID__';
    }
    return { interval, unit };
  }

  function parseTasksJson(jsonText, now = new Date()) {
    let rawList;
    try {
      rawList = JSON.parse(jsonText);
    } catch {
      throw new Error('任务文件 JSON 格式无效。');
    }
    if (!Array.isArray(rawList)) {
      throw new Error('任务文件内容无效（应为数组）。');
    }
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0, 0, 0);
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 18, 0, 0, 0);
    const ids = new Set();
    const tasks = [];
    for (const raw of rawList) {
      if (!raw || typeof raw !== 'object') {
        throw new Error('任务文件包含空记录。');
      }
      const id = raw.Id !== undefined ? String(raw.Id) : raw.id !== undefined ? String(raw.id) : generateId();
      const title = raw.Title !== undefined ? raw.Title : raw.title !== undefined ? raw.title : '';
      const startRaw = raw.StartAt !== undefined ? raw.StartAt : raw.startAt;
      const endRaw = raw.EndAt !== undefined ? raw.EndAt : raw.endAt;
      const createdRaw = raw.CreatedAt !== undefined ? raw.CreatedAt : raw.createdAt;
      const startAt = startRaw === undefined ? new Date(todayStart.getTime()) : parseLocalDateTime(startRaw);
      const endAt = endRaw === undefined ? new Date(todayEnd.getTime()) : parseLocalDateTime(endRaw);
      const createdAt = createdRaw === undefined ? new Date(now.getTime()) : parseLocalDateTime(createdRaw) || new Date(now.getTime());
      const importance = raw.Importance !== undefined ? raw.Importance : raw.importance !== undefined ? raw.importance : 0;
      const status = normalizeStatus(raw.Status !== undefined ? raw.Status : raw.status);
      const notes = raw.Notes !== undefined ? raw.Notes : raw.notes !== undefined ? raw.notes : '';
      const recurrence = normalizeRecurrence(raw.Recurrence !== undefined ? raw.Recurrence : raw.recurrence);

      const item = {
        id,
        title: typeof title === 'string' ? title : '',
        startAt,
        endAt,
        importance,
        status,
        notes,
        recurrence,
        createdAt
      };
      const error = TaskRules.validate(item);
      if (error) {
        throw new Error('任务文件包含无效记录：' + error);
      }
      if (ids.has(item.id)) {
        throw new Error('任务文件包含重复的任务 ID。');
      }
      ids.add(item.id);
      tasks.push(item);
    }
    return tasks;
  }

  function serializeTasksJson(tasks) {
    const out = [];
    for (const item of tasks) {
      const error = TaskRules.validate(item);
      if (error) throw new Error(error);
      out.push({
        Id: item.id,
        Title: item.title,
        StartAt: formatLocalISO(item.startAt),
        EndAt: formatLocalISO(item.endAt),
        Importance: item.importance,
        Status: item.status,
        Notes: item.notes,
        Recurrence: item.recurrence
          ? { Interval: item.recurrence.interval, Unit: item.recurrence.unit }
          : null,
        CreatedAt: formatLocalISO(item.createdAt)
      });
    }
    return JSON.stringify(out, null, 2);
  }

  /* ==================== LocalStorage TaskStore with Backup Recovery ==================== */
  class BrowserTaskStore {
    constructor(storage, prefix = 'cyber_secretary_working_v1') {
      this.storage = storage;
      this.keys = {
        tasks: `${prefix}:tasks`,
        backup: `${prefix}:tasks_bak`,
        damaged: `${prefix}:tasks_damaged`,
        restRule: `${prefix}:rest_day_rule`,
        skin: `${prefix}:skin`,
        skinArt: `${prefix}:skin_art`,
        calendars: `${prefix}:custom_calendars`
      };
      this.recoveredFromBackup = false;
    }

    loadTasks(now = new Date()) {
      this.recoveredFromBackup = false;
      const primary = this.storage.getItem(this.keys.tasks);
      if (primary === null) return [];
      try {
        return parseTasksJson(primary, now);
      } catch (primaryErr) {
        const bak = this.storage.getItem(this.keys.backup);
        if (bak === null) {
          throw new Error('本地任务数据损坏且没有可用备份，已保留原数据未被覆盖。');
        }
        const recovered = parseTasksJson(bak, now);
        this.storage.setItem(this.keys.damaged, primary);
        this.storage.setItem(this.keys.tasks, bak);
        this.recoveredFromBackup = true;
        return recovered;
      }
    }

    saveTasks(tasks) {
      const json = serializeTasksJson(tasks);
      const previous = this.storage.getItem(this.keys.tasks);
      if (previous !== null) {
        this.storage.setItem(this.keys.backup, previous);
      }
      this.storage.setItem(this.keys.tasks, json);
      return json;
    }

    loadRestDayRule() {
      const value = this.storage.getItem(this.keys.restRule);
      return value && VALID_REST_RULES.has(value) ? value : RestDayRule.Huawei;
    }

    saveRestDayRule(rule) {
      if (!VALID_REST_RULES.has(rule)) throw new Error('无效的休息日规则。');
      this.storage.setItem(this.keys.restRule, rule);
    }

    loadSkin(defaultId = 'sage') {
      return this.storage.getItem(this.keys.skin) || defaultId;
    }

    saveSkin(id) {
      this.storage.setItem(this.keys.skin, id);
    }

    loadSkinArt(defaultValue = true) {
      const value = this.storage.getItem(this.keys.skinArt);
      if (value === 'on') return true;
      if (value === 'off') return false;
      return defaultValue;
    }

    saveSkinArt(enabled) {
      this.storage.setItem(this.keys.skinArt, enabled ? 'on' : 'off');
    }

    loadCustomCalendars() {
      const raw = this.storage.getItem(this.keys.calendars);
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : Object.values(parsed || {});
      } catch {
        return [];
      }
    }

    saveCustomCalendar(doc) {
      const map = {};
      for (const existing of this.loadCustomCalendars()) {
        if (existing && Number.isInteger(existing.year)) {
          map[existing.year] = existing;
        }
      }
      map[doc.year] = { year: doc.year, papers: doc.papers, days: doc.days };
      this.storage.setItem(this.keys.calendars, JSON.stringify(map));
    }
  }

  /* ==================== Demo Tasks (matching DemoTasks.cs) ==================== */
  function createDemoTasks(now = new Date()) {
    const today = dateOnly(now);
    const make = (title, days, importance, status, notes = '', recurrence = null) => ({
      id: generateId(),
      title,
      startAt: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2, 9, 0, 0, 0),
      endAt: new Date(today.getFullYear(), today.getMonth(), today.getDate() + days, 18, 0, 0, 0),
      importance,
      status,
      notes,
      recurrence,
      createdAt: new Date(now.getTime())
    });
    return [
      make('整理本周计划', 0, 4, TaskState.InProgress, '梳理本周重点，预留专注时间。', { interval: 1, unit: RecurrenceUnit.Weeks }),
      make('完成项目方案', 1, 5, TaskState.InProgress, '补充里程碑与交付清单。'),
      make('阅读与笔记', 2, 0, TaskState.InProgress, '每天留出半小时阅读。'),
      make('更新个人作品集', 4, 3, TaskState.InProgress),
      make('安排周末运动', 5, -2, TaskState.InProgress, '户外慢跑 5 公里。'),
      make('月度复盘', 12, 4, TaskState.InProgress, '回顾关键目标推进情况与下月调整项。', { interval: 1, unit: RecurrenceUnit.Months }),
      make('规划下阶段学习', 19, 2, TaskState.InProgress),
      make('备份资料', 26, -1, TaskState.InProgress),
      make('确认下月行程', 30, 1, TaskState.InProgress),
      make('下阶段项目计划', 45, 5, TaskState.InProgress, '用于演示超过 30 天的横向时间栅格。'),
      make('季度复盘', 90, 3, TaskState.InProgress),
      make('整理本周计划 · 资料收集', 0, 4, TaskState.Completed, '与同一坐标任务合并显示数量。'),
      make('归档上月文件', -1, -1, TaskState.Completed)
    ];
  }

  const CyberCore = {
    TaskState,
    TaskUrgency,
    RecurrenceUnit,
    RestDayRule,
    RECURRENCE_LABELS,
    WEEKDAYS_ZH,
    WorkCalendar,
    TaskRules,
    BrowserTaskStore,
    dateOnly,
    addDays,
    diffCalendarDays,
    daysInMonth,
    formatDateKey,
    formatDateSlash,
    formatTimeHM,
    formatDateTimeDisplay,
    formatShortDateTime,
    formatLocalISO,
    formatTodayZh,
    parseDateKeyStrict,
    parseLocalDateTime,
    parseTimeHM,
    generateId,
    advanceRecurrence,
    advanceRecurrenceWindow,
    formatRecurrence,
    parseTasksJson,
    serializeTasksJson,
    createDemoTasks
  };

  root.CyberCore = CyberCore;
})(typeof globalThis !== 'undefined' ? globalThis : window);

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../../src/CyberSecretary.Web/core.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');
const calendarsDir = path.join(repoRoot, 'src', 'CyberSecretary.Core', 'Calendars');

const {
  TaskState,
  TaskUrgency,
  RecurrenceUnit,
  RestDayRule,
  WorkCalendar,
  TaskRules,
  BrowserTaskStore,
  advanceRecurrence,
  advanceRecurrenceWindow,
  parseTasksJson,
  serializeTasksJson,
  createDemoTasks
} = globalThis.CyberCore;

let assertions = 0;
function check(condition, name) {
  assertions++;
  if (!condition) {
    throw new Error('FAILED: ' + name);
  }
  console.log('PASS ' + name);
}

function D(text) {
  const [y, m, d] = text.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

function DH(text, hour = 0, minute = 0) {
  const dt = D(text);
  dt.setHours(hour, minute, 0, 0);
  return dt;
}

function makeItem(title, due, importance = 0, status = TaskState.InProgress) {
  return {
    id: globalThis.CyberCore.generateId(),
    title,
    startAt: D('2025-01-01'),
    endAt: DH(due, 18, 0),
    importance,
    status,
    notes: '',
    recurrence: null,
    createdAt: new Date(2026, 10, 1, 9, 0, 0)
  };
}

// Load built-in 2025 and 2026 calendars from single source of truth
const calendar = new WorkCalendar(RestDayRule.Huawei);
for (const file of fs.readdirSync(calendarsDir).filter((f) => f.endsWith('.json')).sort()) {
  calendar.importCalendar(fs.readFileSync(path.join(calendarsDir, file), 'utf8'));
}

check(JSON.stringify(calendar.coveredYears) === JSON.stringify([2025, 2026, 2027]), 'embedded calendars load');
check(calendar.isWorkday(D('2027-01-01')) === false, '2027 New Year Day is off');
check(calendar.isWorkday(D('2027-01-31')) === true, '2027 Spring Festival Sunday make-up workday');
check(calendar.isWorkday(D('2026-10-01')) === false, 'National Day weekday is off');
check(calendar.isWorkday(D('2026-10-10')) === true, 'Saturday make-up workday');
check(calendar.isWorkday(D('2026-09-20')) === true, 'Sunday make-up workday');
check(calendar.isWorkday(D('2026-11-28')) === true, 'last Saturday is workday');
check(calendar.isWorkday(D('2026-11-21')) === false, 'previous Saturday stays off');
check(calendar.isWorkday(D('2026-02-28')) === true, 'last Saturday overlaps make-up');
check(calendar.isWorkday(D('2026-02-21')) === false, 'no replacement Saturday for overlapping month');
check(calendar.workdayPosition(D('2026-02-27'), D('2026-03-02')) === 3, 'overlapping last Saturday counted once');
check(calendar.isWorkday(D('2026-09-26')) === true, 'extra last Saturday overrides holiday');
check(calendar.isWorkday(D('2028-01-04')) === null, 'unpublished calendar is unknown');

// Rest day rule modes
calendar.restDays = RestDayRule.TwoDayWeekend;
check(
  calendar.isWorkday(D('2026-10-10')) === false &&
    calendar.isWorkday(D('2026-11-28')) === false &&
    calendar.isWorkday(D('2026-10-01')) === true &&
    calendar.isWorkday(D('2028-01-04')) === true,
  'two-day weekend uses only weekdays, independent of holidays, makeup days and calendar coverage'
);
check(
  TaskRules.urgency(makeItem('weekend', '2026-11-22', 1), D('2026-11-20'), calendar) === TaskUrgency.Critical,
  'weekend days are excluded from reminder counts'
);

calendar.restDays = RestDayRule.OneDayWeekend;
check(
  calendar.isWorkday(D('2026-11-21')) === true && calendar.describe(D('2026-09-20')) === '休息日',
  'one-day weekend treats Saturday as work and Sunday as rest even on a makeup Sunday'
);

calendar.restDays = RestDayRule.NoRestDays;
check(
  TaskRules.urgency(makeItem('weekend', '2026-11-22', 1), D('2026-11-20'), calendar) === TaskUrgency.Soon,
  'no-rest mode counts both weekend days toward reminders'
);

calendar.restDays = RestDayRule.Huawei;
check(calendar.isWorkday(D('2026-10-01')) === false, 'switching back restores holiday rules');

// Workday position & reminder urgency rules
check(calendar.workdayPosition(D('2026-11-02'), D('2026-11-02')) === 1, 'today is first workday');
check(calendar.workdayPosition(D('2026-11-02'), D('2026-11-03')) === 2, 'tomorrow is second workday');
check(calendar.workdayPosition(D('2026-11-27'), D('2026-11-28')) === 2, 'extra Saturday affects countdown');
check(calendar.workdayPosition(D('2026-09-30'), D('2026-10-08')) === 2, 'count skips National Day holiday');
check(calendar.workdayPosition(D('2027-12-01'), D('2028-02-01')) === 5, 'far deadlines do not need unpublished year');

check(TaskRules.urgency(makeItem('a', '2026-11-02', 1), D('2026-11-02'), calendar) === TaskUrgency.Critical, 'important due today red');
check(TaskRules.urgency(makeItem('a', '2026-11-03', 1), D('2026-11-02'), calendar) === TaskUrgency.Critical, 'important due tomorrow red');
check(TaskRules.urgency(makeItem('a', '2026-11-04', 5), D('2026-11-02'), calendar) === TaskUrgency.Soon, 'third workday yellow');
check(TaskRules.urgency(makeItem('a', '2026-11-02', -5), D('2026-11-02'), calendar) === TaskUrgency.Soon, 'unimportant due today yellow');
check(TaskRules.urgency(makeItem('a', '2026-11-05', 0), D('2026-11-02'), calendar) === TaskUrgency.Soon, 'fourth workday yellow');
check(TaskRules.urgency(makeItem('a', '2026-11-06', 5), D('2026-11-02'), calendar) === TaskUrgency.Normal, 'fifth workday excluded from yellow');
check(TaskRules.urgency(makeItem('a', '2026-11-02', 1, TaskState.Completed), D('2026-11-02'), calendar) === TaskUrgency.Normal, 'completed important task is excluded from reminders');
check(TaskRules.urgency(makeItem('a', '2026-11-01', 5, TaskState.Completed), D('2026-11-02'), calendar) === TaskUrgency.Normal, 'completed past deadline does not become urgent');
check(TaskRules.urgency(makeItem('a', '2028-01-05', 5, TaskState.Completed), D('2028-01-01'), calendar) === TaskUrgency.Normal, 'completion overrides a missing calendar');
check(TaskRules.urgency(makeItem('a', '2026-11-01', 1), D('2026-11-02'), calendar) === TaskUrgency.Critical, 'past important deadline remains red');
check(TaskRules.urgency(makeItem('a', '2028-01-05', 1), D('2027-12-31'), calendar) === TaskUrgency.Unknown, 'unknown near-year calendar does not guess urgency');

// Sorting & automatic status transitions
const completed = makeItem('complete', '2026-11-01', 0, TaskState.Completed);
const late = makeItem('later', '2026-11-04');
const early = makeItem('earlier', '2026-11-03');
check(
  TaskRules.sort([completed, late, early]).map((t) => t.title).join(',') === 'earlier,later,complete',
  'completion primary, deadline secondary sorting'
);

const recentlyCompleted = makeItem('recent', '2026-11-03', 0, TaskState.Completed);
const futureCompleted = makeItem('future deadline', '2026-11-05', 0, TaskState.Completed);
const mixed = [completed, late, futureCompleted, early, recentlyCompleted];
check(
  TaskRules.sort(mixed, D('2026-11-04')).map((t) => t.title).join(',') === 'earlier,later,recent,future deadline,complete',
  'table keeps pending deadlines ascending and orders completed deadlines by distance from now'
);
check(
  TaskRules.sort(mixed, D('2026-11-05')).map((t) => t.title).join(',') === 'earlier,later,future deadline,recent,complete',
  'completed deadlines are reordered as the reference time advances'
);

check(TaskRules.effectiveStatus(early, D('2026-11-04')) === TaskState.Overdue, 'expired task becomes overdue');
check(TaskRules.effectiveStatus(completed, D('2026-11-04')) === TaskState.Completed, 'completion survives expiry');
const rescheduled = makeItem('rescheduled', '2026-11-05', 0, TaskState.Overdue);
check(TaskRules.effectiveStatus(rescheduled, D('2026-11-04')) === TaskState.InProgress, 'moving an overdue deadline into the future reopens it as in progress');

// Recurrence units (including short months & leap years)
const anchor = DH('2024-01-31', 9, 0);
check(
  advanceRecurrence(anchor, { interval: 3, unit: RecurrenceUnit.Minutes }).getTime() === DH('2024-01-31', 9, 3).getTime() &&
    advanceRecurrence(anchor, { interval: 2, unit: RecurrenceUnit.Hours }).getTime() === DH('2024-01-31', 11, 0).getTime() &&
    advanceRecurrence(anchor, { interval: 2, unit: RecurrenceUnit.Days }).getTime() === DH('2024-02-02', 9, 0).getTime() &&
    advanceRecurrence(anchor, { interval: 2, unit: RecurrenceUnit.Weeks }).getTime() === DH('2024-02-14', 9, 0).getTime() &&
    advanceRecurrence(anchor, { interval: 1, unit: RecurrenceUnit.Months }).getTime() === DH('2024-02-29', 9, 0).getTime() &&
    advanceRecurrence(D('2024-02-29'), { interval: 1, unit: RecurrenceUnit.Years }).getTime() === D('2025-02-28').getTime(),
  'all recurrence units advance calendar times, including short months and leap years'
);

const shortMonth = advanceRecurrenceWindow(DH('2026-01-30', 22, 0), DH('2026-01-31', 9, 0), { interval: 1, unit: RecurrenceUnit.Months });
check(
  shortMonth.startAt.getTime() === DH('2026-02-28', 22, 0).getTime() &&
    shortMonth.endAt.getTime() === DH('2026-03-01', 9, 0).getTime(),
  'short month preserves duration if clamping would put the end before the start'
);

// Validation
check(TaskRules.validate(makeItem(' ', '2026-11-03')) !== null, 'blank title rejected');
check(TaskRules.validate(makeItem('a', '2026-11-03', 6)) !== null, 'importance range enforced');
const reverse = makeItem('a', '2026-11-03');
reverse.startAt = D('2026-11-04');
check(TaskRules.validate(reverse) !== null, 'end before start rejected');
check(TaskRules.validate(makeItem('a', '2026-11-03', -5)) === null, 'minimum importance and optional blanks valid');
check(TaskRules.validate(makeItem('a', '2026-11-03', 5)) === null, 'maximum importance valid');

// BrowserTaskStore & legacy JSON compatibility
const memMap = new Map();
const mockStorage = {
  getItem: (k) => (memMap.has(k) ? memMap.get(k) : null),
  setItem: (k, v) => memMap.set(k, String(v)),
  removeItem: (k) => memMap.delete(k)
};
const store = new BrowserTaskStore(mockStorage);
check(store.loadTasks().length === 0, 'first launch has no sample tasks');
check(store.loadRestDayRule() === RestDayRule.Huawei, 'existing data defaults to Huawei workdays');
store.saveRestDayRule(RestDayRule.OneDayWeekend);
store.saveRestDayRule(RestDayRule.NoRestDays);
check(store.loadRestDayRule() === RestDayRule.NoRestDays && mockStorage.getItem(store.keys.tasks) === null, 'rest day preference persists separately from tasks');
check(store.loadSkin() === 'sage' && store.loadSkinArt() === true, 'skin defaults to sage with illustrated themes enabled');
store.saveSkin('reimu');
store.saveSkinArt(false);
check(store.loadSkin() === 'reimu' && store.loadSkinArt(true) === false && mockStorage.getItem(store.keys.skinArt) === 'off', 'skin and pattern preference persist independently');
mockStorage.setItem(store.keys.skinArt, 'garbage');
check(store.loadSkinArt(true) === true && store.loadSkinArt(false) === false, 'unknown pattern preference falls back to default');
store.saveSkinArt(true);

const legacyJson = JSON.stringify([
  { Title: 'legacy', Status: 'NotStarted', Collaborators: null },
  { Title: 'legacy number', Status: 0 },
  { Title: 'legacy completed', Status: 2 }
]);
const legacyLoaded = parseTasksJson(legacyJson);
check(
  legacyLoaded.map((t) => t.status).join(',') === 'InProgress,InProgress,Completed',
  'legacy names and numeric statuses load even when the removed collaborator field is present'
);

early.notes = '多行备注\n第二行';
early.recurrence = { interval: 2, unit: RecurrenceUnit.Weeks };
store.saveTasks([early]);
const roundtripped = store.loadTasks();
check(
  roundtripped.length === 1 &&
    roundtripped[0].id === early.id &&
    roundtripped[0].notes === early.notes &&
    roundtripped[0].recurrence.interval === 2 &&
    roundtripped[0].recurrence.unit === RecurrenceUnit.Weeks &&
    roundtripped[0].endAt.getTime() === early.endAt.getTime(),
  'full JSON roundtrip'
);

store.saveTasks([early, late]);
check(mockStorage.getItem(store.keys.backup) !== null, 'save retains backup snapshot');
mockStorage.setItem(store.keys.tasks, 'invalid json');
const recovered = store.loadTasks();
check(recovered.length === 1 && store.recoveredFromBackup === true, 'damaged storage recovers previous backup');
check(mockStorage.getItem(store.keys.damaged) === 'invalid json', 'damaged original preserved');

mockStorage.setItem(store.keys.tasks, 'null');
mockStorage.removeItem(store.keys.backup);
let corruptRejected = false;
try {
  store.loadTasks();
} catch {
  corruptRejected = true;
}
check(corruptRejected && mockStorage.getItem(store.keys.tasks) === 'null', 'corrupt data without backup is not overwritten');

// Placeholder calendar rejected
let placeholderRejected = false;
try {
  calendar.importCalendar('{"year":2028,"papers":[],"days":[]}');
} catch {
  placeholderRejected = true;
}
check(placeholderRejected && !calendar.coveredYears.includes(2028), 'unpublished placeholder import rejected');

// Demo tasks validity & serialization roundtrip
const demoTasks = createDemoTasks(D('2026-11-02'));
const demoJson = serializeTasksJson(demoTasks);
const demoReloaded = parseTasksJson(demoJson);
check(demoTasks.length === 13 && demoReloaded.length === 13, 'demo tasks validate and roundtrip cleanly');

console.log(`\n${assertions} web core assertions passed.`);

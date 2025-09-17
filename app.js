// Data model
const STORAGE_KEY = "todo.tasks.v1";

/**
 * @typedef {Object} Task
 * @property {string} id
 * @property {string} title
 * @property {string} date // YYYY-MM-DD
 * @property {string} notes
 * @property {boolean} completed
 * @property {number} createdAt
 * @property {number} updatedAt
 */

/**
 * Load tasks from localStorage
 * @returns {Task[]}
 */
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch (e) {
    console.error("Failed to load tasks", e);
    return [];
  }
}

/**
 * Save tasks to localStorage
 * @param {Task[]} tasks
 */
function saveTasks(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (e) {
    console.error("Failed to save tasks", e);
  }
}

/**
 * Generate a simple id
 */
function generateId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// State
let tasks = loadTasks();
let isEditingId = null; // string | null
let showCompleted = true;

// Elements
const tabListBtn = document.getElementById("tab-list");
const tabCalendarBtn = document.getElementById("tab-calendar");
const panelList = document.getElementById("panel-list");
const panelCalendar = document.getElementById("panel-calendar");

const form = document.getElementById("task-form");
const inputTitle = document.getElementById("task-title");
const inputDate = document.getElementById("task-date");
const inputNotes = document.getElementById("task-notes");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");

const filterCompleted = document.getElementById("filter-completed");
const taskListEl = document.getElementById("task-list");

const calendarTitle = document.getElementById("calendar-title");
const prevMonthBtn = document.getElementById("prev-month");
const nextMonthBtn = document.getElementById("next-month");
const calendarGrid = document.getElementById("calendar-grid");

// Initialize default date
inputDate.valueAsDate = new Date();

// Tab handling
function activateTab(tab) {
  const isList = tab === "list";
  tabListBtn.classList.toggle("tab--active", isList);
  tabCalendarBtn.classList.toggle("tab--active", !isList);
  tabListBtn.setAttribute("aria-selected", String(isList));
  tabCalendarBtn.setAttribute("aria-selected", String(!isList));
  panelList.hidden = !isList;
  panelCalendar.hidden = isList;
}

tabListBtn.addEventListener("click", () => activateTab("list"));
tabCalendarBtn.addEventListener("click", () => activateTab("calendar"));

// Form submit
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = inputTitle.value.trim();
  const date = inputDate.value;
  const notes = inputNotes.value.trim();
  if (!title || !date) return;

  if (isEditingId) {
    tasks = tasks.map((t) => (t.id === isEditingId ? { ...t, title, date, notes, updatedAt: Date.now() } : t));
    isEditingId = null;
    submitBtn.textContent = "추가";
    cancelEditBtn.hidden = true;
  } else {
    /** @type {Task} */
    const newTask = {
      id: generateId(),
      title,
      date,
      notes,
      completed: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    tasks = [newTask, ...tasks];
  }
  saveTasks(tasks);
  form.reset();
  inputDate.valueAsDate = new Date(date);
  renderAll();
});

cancelEditBtn.addEventListener("click", () => {
  isEditingId = null;
  submitBtn.textContent = "추가";
  cancelEditBtn.hidden = true;
  form.reset();
  inputDate.valueAsDate = new Date();
});

// Filters
filterCompleted.checked = true;
filterCompleted.addEventListener("change", () => {
  showCompleted = filterCompleted.checked;
  renderList();
  renderCalendar();
});

// List rendering
function renderList() {
  const visible = tasks.filter((t) => (showCompleted ? true : !t.completed));
  visible.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date.localeCompare(b.date)));
  taskListEl.innerHTML = "";
  if (visible.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = "할 일이 없습니다. 새로 추가해 보세요.";
    empty.className = "task-item";
    taskListEl.appendChild(empty);
    return;
  }
  for (const task of visible) {
    const li = document.createElement("li");
    li.className = "task-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.addEventListener("change", () => {
      task.completed = checkbox.checked;
      task.updatedAt = Date.now();
      saveTasks(tasks);
      renderCalendar();
    });

    const content = document.createElement("div");
    const titleEl = document.createElement("div");
    titleEl.className = "task-item__title";
    titleEl.textContent = task.title;
    if (task.completed) titleEl.style.textDecoration = "line-through";

    const meta = document.createElement("div");
    meta.className = "task-item__meta";
    meta.textContent = `${task.date}${task.notes ? " · " + task.notes : ""}`;

    content.appendChild(titleEl);
    content.appendChild(meta);

    const actions = document.createElement("div");
    actions.className = "task-item__actions";

    const editBtn = document.createElement("button");
    editBtn.className = "btn";
    editBtn.textContent = "수정";
    editBtn.addEventListener("click", () => startEdit(task));

    const delBtn = document.createElement("button");
    delBtn.className = "btn";
    delBtn.textContent = "삭제";
    delBtn.addEventListener("click", () => deleteTask(task.id));

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    li.appendChild(checkbox);
    li.appendChild(content);
    li.appendChild(actions);
    taskListEl.appendChild(li);
  }
}

function startEdit(task) {
  isEditingId = task.id;
  inputTitle.value = task.title;
  inputDate.value = task.date;
  inputNotes.value = task.notes || "";
  submitBtn.textContent = "수정 저장";
  cancelEditBtn.hidden = false;
  inputTitle.focus();
}

function deleteTask(id) {
  const ok = confirm("삭제하시겠어요?");
  if (!ok) return;
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks(tasks);
  renderAll();
}

// Calendar rendering
let currentMonth = (() => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1);
})();

prevMonthBtn.addEventListener("click", () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
  renderCalendar();
});
nextMonthBtn.addEventListener("click", () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
  renderCalendar();
});

function formatDate(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function renderCalendar() {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  calendarTitle.textContent = `${year}년 ${month + 1}월`;

  // Build grid with weekdays header + days
  calendarGrid.innerHTML = "";
  const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
  for (const w of weekdays) {
    const cell = document.createElement("div");
    cell.className = "calendar__weekday";
    cell.textContent = w;
    calendarGrid.appendChild(cell);
  }

  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Leading blanks
  for (let i = 0; i < firstDayIndex; i++) {
    const blank = document.createElement("div");
    blank.className = "calendar__cell";
    calendarGrid.appendChild(blank);
  }

  // Days
  for (let day = 1; day <= daysInMonth; day++) {
    const dateObj = new Date(year, month, day);
    const dateStr = formatDate(dateObj);
    const cell = document.createElement("div");
    cell.className = "calendar__cell";

    const dateEl = document.createElement("div");
    dateEl.className = "calendar__date";
    dateEl.textContent = String(day);

    const listEl = document.createElement("div");
    listEl.className = "calendar__tasks";

    const dayTasks = tasks.filter((t) => t.date === dateStr && (showCompleted ? true : !t.completed));
    // Sort by createdAt for stable order
    dayTasks.sort((a, b) => a.createdAt - b.createdAt);

    const maxVisible = 3;
    for (let i = 0; i < Math.min(maxVisible, dayTasks.length); i++) {
      const t = dayTasks[i];
      const tEl = document.createElement("div");
      tEl.className = "calendar__task";
      tEl.textContent = t.title;
      listEl.appendChild(tEl);
    }
    if (dayTasks.length > maxVisible) {
      const more = document.createElement("div");
      more.className = "calendar__more";
      more.textContent = `+${dayTasks.length - maxVisible} 더보기`;
      listEl.appendChild(more);
    }

    cell.appendChild(dateEl);
    cell.appendChild(listEl);
    calendarGrid.appendChild(cell);
  }
}

function renderAll() {
  renderList();
  renderCalendar();
}

// Initial render
renderAll();
activateTab("list");



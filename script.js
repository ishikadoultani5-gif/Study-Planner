const STORAGE_KEY = "taskflow_tasks_v1";

const navBtns = document.querySelectorAll(".nav-btn");
const pageTitle = document.getElementById("pageTitle");
const pageSub = document.getElementById("pageSub");
const listTitle = document.getElementById("listTitle");

const taskTitle = document.getElementById("taskTitle");
const taskPriority = document.getElementById("taskPriority");
const taskDue = document.getElementById("taskDue");
const taskStatus = document.getElementById("taskStatus");
const addBtn = document.getElementById("addBtn");

const taskList = document.getElementById("taskList");

const completionRateEl = document.getElementById("completionRate");
const completionTextEl = document.getElementById("completionText");
const activeTasksEl = document.getElementById("activeTasks");
const highPriorityEl = document.getElementById("highPriority");
const thisWeekEl = document.getElementById("thisWeek");

let currentView = "analytics";

function loadTasks(){
  try{
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  }catch{
    return [];
  }
}

function saveTasks(tasks){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

let tasks = loadTasks();

// Seed sample if empty
if(tasks.length === 0){
  tasks = [
    { id: crypto.randomUUID(), title: "FR - Ind AS 21", priority: "High", due: "", status: "Pending" },
    { id: crypto.randomUUID(), title: "AFM - Lec 1", priority: "Medium", due: "", status: "In Process" },
    { id: crypto.randomUUID(), title: "SPOM A - Law Lec 1", priority: "Low", due: "", status: "Completed" },
  ];
  saveTasks(tasks);
}

function isToday(dateStr){
  if(!dateStr) return false;
  const d = new Date(dateStr);
  const t = new Date();
  return d.toDateString() === t.toDateString();
}

function isThisWeek(dateStr){
  if(!dateStr) return false;
  const d = new Date(dateStr);
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - now.getDay()); // Sunday
  start.setHours(0,0,0,0);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return d >= start && d < end;
}

function badgeClass(status){
  if(status === "Completed") return "done";
  if(status === "In Process") return "process";
  return "pending";
}

function render(){
  // Update header text based on view
  const titles = {
    dashboard: ["Dashboard", "Your tasks at a glance"],
    today: ["Today's Tasks", "Focus on what’s due today"],
    all: ["All Tasks", "Everything you’ve added"],
    completed: ["Completed", "Tasks you finished"],
    analytics: ["Analytics", "Track your productivity and progress"],
  };

  const [t, s] = titles[currentView];
  pageTitle.textContent = t;
  pageSub.textContent = s;

  listTitle.textContent =
    currentView === "today" ? "Today’s List" :
    currentView === "completed" ? "Completed List" :
    currentView === "all" ? "All Tasks" :
    currentView === "dashboard" ? "Quick Tasks" :
    "Tasks";

  // Filter tasks by view
  let visible = [...tasks];

  if(currentView === "today"){
    visible = visible.filter(x => isToday(x.due) && x.status !== "Completed");
  } else if(currentView === "completed"){
    visible = visible.filter(x => x.status === "Completed");
  } else if(currentView === "dashboard"){
    visible = visible.filter(x => x.status !== "Completed").slice(0, 8);
  } else if(currentView === "analytics"){
    visible = visible.filter(x => x.status !== "Completed").slice(0, 8);
  } // "all" shows everything

  // Render task list
  taskList.innerHTML = "";
  if(visible.length === 0){
    taskList.innerHTML = `<div style="color:#6b7280;padding:8px 2px;">No tasks found for this view.</div>`;
  } else {
    visible.forEach(task => {
      const row = document.createElement("div");
      row.className = "task";

      const meta = [
        task.priority ? `Priority: ${task.priority}` : null,
        task.due ? `Due: ${task.due}` : "Due: —"
      ].filter(Boolean).join(" • ");

      row.innerHTML = `
        <div class="task-left">
          <div class="task-title">${escapeHtml(task.title)}</div>
          <div class="task-meta">${meta}</div>
        </div>

        <div class="task-right">
          <span class="badge ${badgeClass(task.status)}">${task.status}</span>

          <select class="small-select" data-id="${task.id}">
            <option ${task.status==="Pending"?"selected":""}>Pending</option>
            <option ${task.status==="In Process"?"selected":""}>In Process</option>
            <option ${task.status==="Completed"?"selected":""}>Completed</option>
          </select>

          <button class="icon-btn" data-del="${task.id}" title="Delete">🗑️</button>
        </div>
      `;

      taskList.appendChild(row);
    });
  }

  // Hook dropdown changes
  document.querySelectorAll('select.small-select').forEach(sel => {
    sel.addEventListener("change", (e) => {
      const id = e.target.getAttribute("data-id");
      const val = e.target.value;
      tasks = tasks.map(t => t.id === id ? { ...t, status: val } : t);
      saveTasks(tasks);
      updateAnalytics();
      render();
    });
  });

  // Hook delete
  document.querySelectorAll('button.icon-btn').forEach(btn => {
    btn.addEventListener("click", (e) => {
      const id = e.target.getAttribute("data-del");
      tasks = tasks.filter(t => t.id !== id);
      saveTasks(tasks);
      updateAnalytics();
      render();
    });
  });

  updateAnalytics();
}

function updateAnalytics(){
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === "Completed").length;
  const active = tasks.filter(t => t.status !== "Completed").length;
  const high = tasks.filter(t => t.priority === "High" && t.status !== "Completed").length;
  const weekDue = tasks.filter(t => isThisWeek(t.due) && t.status !== "Completed").length;

  const rate = total === 0 ? 0 : Math.round((completed / total) * 100);

  completionRateEl.textContent = `${rate}%`;
  completionTextEl.textContent = `${completed} of ${total} tasks`;
  activeTasksEl.textContent = `${active}`;
  highPriorityEl.textContent = `${high}`;
  thisWeekEl.textContent = `${weekDue}`;
}

function addTask(){
  const title = taskTitle.value.trim();
  if(!title) return;

  const newTask = {
    id: crypto.randomUUID(),
    title,
    priority: taskPriority.value,
    due: taskDue.value || "",
    status: taskStatus.value
  };

  tasks.unshift(newTask);
  saveTasks(tasks);

  taskTitle.value = "";
  taskDue.value = "";
  taskStatus.value = "Pending";
  taskPriority.value = "Medium";

  updateAnalytics();
  render();
}

addBtn.addEventListener("click", addTask);
taskTitle.addEventListener("keydown", (e) => {
  if(e.key === "Enter") addTask();
});

// Navigation
navBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    navBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentView = btn.getAttribute("data-view");
    render();
  });
});

function escapeHtml(str){
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

render();

const input = document.getElementById("todo-input");
const addButton = document.getElementById("add-button");
const list = document.getElementById("list");
const count = document.getElementById("count");
const clearDone = document.getElementById("clear-done");
const filterButtons = document.querySelectorAll(".filters__button");

const STORAGE_KEY = "todo-items-v1";
let items = loadItems();
let filter = "all";
let dragId = null;

function loadItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveItems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function addItem(text) {
  const trimmed = text.trim();
  if (!trimmed) return;
  items.unshift({
    id: crypto.randomUUID(),
    text: trimmed,
    done: false,
    createdAt: Date.now(),
  });
  saveItems();
  render();
}

function toggleItem(id) {
  items = items.map((item) =>
    item.id === id ? { ...item, done: !item.done } : item
  );
  saveItems();
  render();
}

function removeItem(id) {
  items = items.filter((item) => item.id !== id);
  saveItems();
  render();
}

function clearDoneItems() {
  items = items.filter((item) => !item.done);
  saveItems();
  render();
}

function setFilter(next) {
  filter = next;
  filterButtons.forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.filter === filter);
  });
  render();
}

function reorderItems(draggedId, droppedId) {
  const ids = Array.from(list.children).map((el) => el.dataset.id);
  const from = ids.indexOf(draggedId);
  const to = ids.indexOf(droppedId);
  if (from === -1 || to === -1) return;

  ids.splice(from, 1);
  ids.splice(to, 0, draggedId);

  const itemMap = new Map(items.map((item) => [item.id, item]));
  const visibleSet = new Set(ids);
  const reordered = [];

  ids.forEach((id) => {
    const item = itemMap.get(id);
    if (item) reordered.push(item);
  });

  items.forEach((item) => {
    if (!visibleSet.has(item.id)) reordered.push(item);
  });

  items = reordered;
  saveItems();
  render();
}

function render() {
  list.innerHTML = "";
  const filtered = items.filter((item) => {
    if (filter === "active") return !item.done;
    if (filter === "done") return item.done;
    return true;
  });

  filtered.forEach((item) => {
    const li = document.createElement("li");
    li.className = `todo ${item.done ? "todo--done" : ""}`;
    li.draggable = true;
    li.dataset.id = item.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = item.done;
    checkbox.addEventListener("change", () => toggleItem(item.id));

    const text = document.createElement("span");
    text.className = "todo__text";
    text.textContent = item.text;

    const del = document.createElement("button");
    del.className = "todo__delete";
    del.type = "button";
    del.textContent = "✕";
    del.addEventListener("click", () => removeItem(item.id));

    li.addEventListener("dragstart", (event) => {
      dragId = item.id;
      li.classList.add("todo--dragging");
      event.dataTransfer.effectAllowed = "move";
    });

    li.addEventListener("dragend", () => {
      dragId = null;
      li.classList.remove("todo--dragging");
      list.querySelectorAll(".todo").forEach((el) => {
        el.classList.remove("todo--dragover");
      });
    });

    li.addEventListener("dragover", (event) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      li.classList.add("todo--dragover");
    });

    li.addEventListener("dragleave", () => {
      li.classList.remove("todo--dragover");
    });

    li.addEventListener("drop", (event) => {
      event.preventDefault();
      li.classList.remove("todo--dragover");
      if (!dragId || dragId === item.id) return;
      reorderItems(dragId, item.id);
    });

    li.append(checkbox, text, del);
    list.appendChild(li);
  });

  const activeCount = items.filter((item) => !item.done).length;
  count.textContent = `${activeCount}件`;
  clearDone.disabled = items.every((item) => !item.done);
}

addButton.addEventListener("click", () => addItem(input.value));
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") addItem(input.value);
});
clearDone.addEventListener("click", clearDoneItems);
filterButtons.forEach((button) => {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
});

render();

document.addEventListener('DOMContentLoaded', () => {
    const taskInput = document.getElementById('taskInput');
    const addTaskButton = document.getElementById('addTaskButton');
    const datePicker = document.getElementById('taskDatePicker');

    // State for date picking
    let pendingTaskId = null;

    // Lists
    const lists = {
        'main': document.getElementById('taskList'),
        'today': document.getElementById('todayTaskList'),
        'upcoming': document.getElementById('upcomingTaskList')
    };

    // Load tasks
    loadTasks();

    // Event Listeners
    if (addTaskButton) {
        addTaskButton.addEventListener('click', () => addNewTask('main'));
    }
    if (taskInput) {
        taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') addNewTask('main');
        });
    }

    // Date Picker Change Event
    if (datePicker) {
        datePicker.addEventListener('change', (e) => {
            if (pendingTaskId && e.target.value) {
                moveTask(pendingTaskId, 'upcoming', e.target.value);
                pendingTaskId = null;
                e.target.value = ''; // Reset
            }
        });
    }

    // Cancel Date Picking (Optional logic if needed, but simple is ok)
    // For now, if user cancels, nothing happens (task stays in previous category)

    function addNewTask(category) {
        const text = taskInput.value.trim();
        if (!text) return;

        const task = {
            id: Date.now(),
            text: text,
            completed: false,
            category: category,
            dueDate: null
        };

        const tasks = getTasks();
        tasks.push(task);
        saveTasks(tasks);

        renderTask(task);
        taskInput.value = '';
    }

    function renderTask(task) {
        const list = lists[task.category];
        // If the list container doesn't exist on this page, do nothing
        if (!list) return;

        const li = document.createElement('li');
        li.dataset.id = task.id;
        li.className = `list-group-item d-flex justify-content-between align-items-center mb-2 ${task.completed ? 'list-group-item-success' : ''}`;

        // Task Content Container
        const contentDiv = document.createElement('div');
        contentDiv.className = 'd-flex align-items-center flex-grow-1';

        // Checkbox (Only if not in main To-Do List)
        if (task.category !== 'main') {
            const checkBox = document.createElement('input');
            checkBox.type = 'checkbox';
            checkBox.className = 'form-check-input mt-0 me-2';
            checkBox.checked = task.completed;
            checkBox.onchange = () => toggleTask(task.id);
            contentDiv.appendChild(checkBox);
        }

        // Task Text & Date
        const textSpan = document.createElement('span');
        textSpan.textContent = task.text;
        if (task.completed) {
            textSpan.style.textDecoration = 'line-through';
        }

        // Append Date if Upcoming
        if (task.category === 'upcoming' && task.dueDate) {
            const dateSpan = document.createElement('span');
            dateSpan.className = 'badge bg-info text-dark ms-2';
            dateSpan.textContent = task.dueDate;
            textSpan.appendChild(dateSpan);
        }

        contentDiv.appendChild(textSpan);
        li.appendChild(contentDiv);

        // Actions Container
        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'd-flex gap-2 align-items-center';

        // Move Options
        if (task.category !== 'today') {
            const todayBtn = createMoveBtn('Today', () => moveTask(task.id, 'today'));
            actionsDiv.appendChild(todayBtn);
        }
        if (task.category !== 'upcoming') {
            // Special handling for Upcoming to pick date
            const upcomingBtn = createMoveBtn('Upcoming', () => {
                pendingTaskId = task.id;
                try {
                    datePicker.showPicker();
                } catch (error) {
                    // Fallback for browsers that don't support showPicker on hidden inputs
                    datePicker.style.display = 'block';
                    datePicker.focus();
                    datePicker.click();
                    datePicker.style.display = 'none';
                }
            });
            actionsDiv.appendChild(upcomingBtn);
        }
        if (task.category !== 'main') {
            const modifyBtn = createMoveBtn('Modify', () => moveTask(task.id, 'main'));
            actionsDiv.appendChild(modifyBtn);
        }

        // Delete Button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn btn-danger btn-sm';
        deleteBtn.textContent = 'X';
        deleteBtn.onclick = () => deleteTask(task.id);
        actionsDiv.appendChild(deleteBtn);

        li.appendChild(actionsDiv);
        list.appendChild(li);
    }

    function createMoveBtn(text, onClick) {
        const btn = document.createElement('button');
        btn.className = 'btn btn-outline-primary btn-sm';
        btn.textContent = text;
        btn.onclick = onClick;
        return btn;
    }

    function toggleTask(id) {
        let tasks = getTasks();
        tasks = tasks.map(t => {
            if (t.id === id) t.completed = !t.completed;
            return t;
        });
        saveTasks(tasks);
        refreshLists();
    }

    function moveTask(id, newCategory, date = null) {
        let tasks = getTasks();
        tasks = tasks.map(t => {
            if (t.id === id) {
                t.category = newCategory;
                if (date) t.dueDate = date;
                // Clear date if moving back to main/today? Maybe keep it? Let's keep it simple.
                if (newCategory !== 'upcoming') t.dueDate = null;
            }
            return t;
        });
        saveTasks(tasks);
        refreshLists();
    }

    function deleteTask(id) {
        let tasks = getTasks();
        tasks = tasks.filter(t => t.id !== id);
        saveTasks(tasks);
        refreshLists();
    }

    function getTasks() {
        return JSON.parse(localStorage.getItem('tasks') || '[]');
    }

    function saveTasks(tasks) {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }

    function refreshLists() {
        Object.values(lists).forEach(list => {
            if (list) list.innerHTML = '';
        });
        loadTasks();
    }

    function loadTasks() {
        const tasks = getTasks();
        const isIndexPage = !!lists['main']; // Main list only exists on index.html

        let todayCount = 0;
        let upcomingCount = 0;

        tasks.forEach(task => {
            if (task.category === 'main') {
                // Render main tasks regardless of page (since main list only on index)
                // If user wants limit for main too, we can add it here.
                // Assuming "three tasks in index.html" means preview lists for today/upcoming.
                renderTask(task);
            } else if (task.category === 'today') {
                if (isIndexPage) {
                    if (todayCount < 3) {
                        renderTask(task);
                        todayCount++;
                    }
                } else {
                    // On today.html, render all
                    renderTask(task);
                }
            } else if (task.category === 'upcoming') {
                if (isIndexPage) {
                    if (upcomingCount < 3) {
                        renderTask(task);
                        upcomingCount++;
                    }
                } else {
                    // On upcoming.html, render all
                    renderTask(task);
                }
            }
        });
    }
});

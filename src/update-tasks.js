function updateTasks() {
  const tasks = state.settings.updateTasks;
  return Array.isArray(tasks) ? tasks.filter(task => task?.id && typeof task.note === 'string') : [];
}

function updateTaskModuleLabel(module) {
  if (module === 'fut') module = 'rating';
  const title = Object.hasOwn(titles, module) ? titles[module] : 'AUTRE';
  return title[0] + title.slice(1).toLocaleLowerCase('fr');
}

function updateTasksPanel() {
  const tasks = updateTasks();
  const pending = tasks.filter(task => !task.done);
  return `<section class="panel panel-pad update-tasks" aria-labelledby="update-tasks-title">
    <div class="panel-heading update-task-heading">
      <h2 id="update-tasks-title">Tâches pour les prochaines mises à jour</h2>
      <div class="update-task-actions">
        <button type="button" class="btn-secondary" data-update-task="copy" ${pending.length ? '' : 'disabled'}>Copier les tâches à faire</button>
        <button type="button" class="btn-primary" data-update-task="add">Ajouter une tâche</button>
      </div>
    </div>
    <p>Choisis un module et note ce que tu veux améliorer. Tu peux copier les tâches à faire et les coller dans le chat Codex.</p>
    ${tasks.length ? `<ul class="update-task-list">${[...pending, ...tasks.filter(task => task.done)].map(task => `
      <li class="update-task-row">
        <div>
          <strong>${esc(updateTaskModuleLabel(task.module))}</strong>
          <span class="update-task-status">${task.done ? 'Terminée' : 'À faire'}</span>
          <p class="update-task-note">${esc(task.note)}</p>
        </div>
        <div class="update-task-actions">
          <button type="button" class="btn-secondary" data-update-task="edit" data-task-id="${esc(task.id)}">Modifier</button>
          <button type="button" class="btn-secondary" data-update-task="toggle" data-task-id="${esc(task.id)}">${task.done ? 'Rouvrir' : 'Marquer comme terminée'}</button>
        </div>
      </li>`).join('')}</ul>` : '<div class="empty-inline">Aucune tâche enregistrée.</div>'}
  </section>`;
}

function openUpdateTask(task) {
  const modules = [...Object.keys(titles), 'other'];
  modal(task ? 'Modifier la tâche' : 'Ajouter une tâche', formWrap('update-task-form', `
    <input type="hidden" name="taskId" value="${esc(task?.id || '')}">
    <div class="field full">
      <label for="update-task-module">Module</label>
      <select id="update-task-module" name="module" required>
        <option value="">Choisir un module</option>
        ${modules.map(module => `<option value="${module}" ${(task?.module === 'fut' ? 'rating' : task?.module) === module ? 'selected' : ''}>${esc(updateTaskModuleLabel(module))}</option>`).join('')}
      </select>
    </div>
    <div class="field full">
      <label for="update-task-note">Note</label>
      <textarea id="update-task-note" name="note" rows="5" maxlength="4000" required>${esc(task?.note || '')}</textarea>
    </div>`));
  content.querySelector('#update-task-module').focus();
}

let updateTaskSaving = false;
async function saveUpdateTask(change, button) {
  updateTaskSaving = true;
  button.disabled = true;
  try {
    state.settings.updateTasks = await window.stadium.updateTask(change);
  } finally {
    updateTaskSaving = false;
    button.disabled = false;
  }
}

const updateTaskShortcut = document.getElementById('update-task-shortcut');
const updateTaskComposer = document.getElementById('update-task-composer');
const updateTaskQuickForm = document.getElementById('update-task-quick-form');
const updateTaskQuickNote = updateTaskQuickForm.elements.note;
const updateTaskQuickSave = updateTaskQuickForm.querySelector('button[type="submit"]');
const updateTaskQuickError = document.getElementById('update-task-quick-error');
const updateTaskDiscard = document.getElementById('update-task-discard');

function showUpdateTaskComposer(open) {
  const restoreFocus = updateTaskComposer.contains(document.activeElement);
  updateTaskComposer.hidden = !open;
  updateTaskShortcut.setAttribute('aria-expanded', String(open));
  if (open) updateTaskQuickNote.focus({ preventScroll: true });
  else if (restoreFocus) updateTaskShortcut.focus({ preventScroll: true });
}

function clearUpdateTaskDraft() {
  updateTaskQuickForm.reset();
  updateTaskQuickError.hidden = true;
  updateTaskQuickError.textContent = '';
  delete updateTaskQuickForm.dataset.module;
}

updateTaskShortcut.addEventListener('click', () => {
  if (!updateTaskComposer.hidden) {
    showUpdateTaskComposer(false);
    return;
  }
  if (!updateTaskQuickNote.value.trim()) {
    clearUpdateTaskDraft();
    updateTaskQuickForm.dataset.module = page;
    document.getElementById('update-task-current-module').textContent = updateTaskModuleLabel(page);
  }
  showUpdateTaskComposer(true);
});

document.getElementById('update-task-hide').addEventListener('click', () => showUpdateTaskComposer(false));
updateTaskDiscard.addEventListener('click', () => {
  clearUpdateTaskDraft();
  showUpdateTaskComposer(false);
});

updateTaskQuickForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (updateTaskSaving) return;
  const note = updateTaskQuickNote.value.trim();
  updateTaskQuickError.hidden = true;
  if (!note) {
    updateTaskQuickError.textContent = 'Saisis une note pour cette tâche.';
    updateTaskQuickError.hidden = false;
    updateTaskQuickNote.focus({ preventScroll: true });
    return;
  }

  updateTaskQuickNote.readOnly = true;
  updateTaskDiscard.disabled = true;
  try {
    await saveUpdateTask({ action: 'save', module: updateTaskQuickForm.dataset.module, note }, updateTaskQuickSave);
    showUpdateTaskComposer(false);
    clearUpdateTaskDraft();
    const panel = content.querySelector('.update-tasks');
    if (panel) panel.outerHTML = updateTasksPanel();
    message('Tâche enregistrée.');
  } catch (error) {
    updateTaskQuickError.textContent = error.message || 'Impossible d’enregistrer la tâche.';
    updateTaskQuickError.hidden = false;
  } finally {
    updateTaskQuickNote.readOnly = false;
    updateTaskDiscard.disabled = false;
  }
});

content.addEventListener('click', async event => {
  const button = event.target.closest('button[data-update-task]');
  if (!button || updateTaskSaving) return;
  const task = updateTasks().find(item => item.id === button.dataset.taskId);
  try {
    switch (button.dataset.updateTask) {
      case 'add':
        openUpdateTask();
        break;
      case 'edit':
        if (task) openUpdateTask(task);
        break;
      case 'toggle':
        if (!task) return;
        await saveUpdateTask({ action: 'toggle', id: task.id }, button);
        if (page === 'settings') render();
        message(task.done ? 'Tâche rouverte.' : 'Tâche terminée.');
        break;
      case 'copy': {
        const pending = updateTasks().filter(item => !item.done);
        const list = pending.map(item => `${updateTaskModuleLabel(item.module)}\n${item.note}`).join('\n\n');
        await window.stadium.copyText(`Tâches pour les prochaines mises à jour de SR1 Foot\n\n${list}`);
        message('Tâches copiées. Tu peux les coller dans le chat Codex.');
        break;
      }
    }
  } catch (error) {
    message(error.message || 'Action impossible.');
  }
});

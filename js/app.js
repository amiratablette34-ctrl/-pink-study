/* Pink Study — logique applicative */
(() => {
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => [...document.querySelectorAll(sel)];
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const todayStr = () => new Date().toISOString().slice(0, 10);
  const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const PALETTE = ['#f06ba4', '#ffb8d2', '#e75480', '#c9a7eb', '#9fd8cb', '#ffd166', '#8ecae6', '#f4a261'];

  const esc = (s) => {
    const d = document.createElement('div');
    d.textContent = s == null ? '' : String(s);
    return d.innerHTML;
  };

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toast._tm);
    toast._tm = setTimeout(() => t.classList.add('hidden'), 2200);
  }

  function openModal(html) {
    $('#modal-content').innerHTML = html;
    $('#modal').classList.remove('hidden');
  }
  function closeModal() {
    $('#modal').classList.add('hidden');
    $('#modal-content').innerHTML = '';
  }
  $('#modal').addEventListener('click', (e) => {
    if (e.target.id === 'modal') closeModal();
  });

  function confirmDelete(msg) {
    return window.confirm(msg || 'Supprimer ?');
  }

  /* ================= NAVIGATION ================= */
  const TITLES = {
    home: 'Accueil 🎀',
    schedule: 'Emploi du temps 🗓️',
    revision: 'Révisions 📖',
    tasks: 'Tâches du jour ✅',
    meals: 'Repas & calories 🍎',
    gym: 'Salle de sport 🏋️',
    flash: 'Flashcards 🃏',
    notes: 'Mes cours ✏️',
    timer: 'Timer ⏱️',
    settings: 'Réglages ⚙️'
  };

  function showPage(page) {
    $('#more-sheet').classList.add('hidden');
    $$('.page').forEach((p) => p.classList.remove('active'));
    const el = $('#page-' + page);
    if (el) el.classList.add('active');
    $('#page-title').textContent = TITLES[page] || 'Pink Study 🎀';
    $$('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.page === page || (page === 'more' && b.dataset.page === 'home')));
    render(page);
    window.scrollTo({ top: 0 });
  }

  $$('.nav-btn').forEach((b) => b.addEventListener('click', () => showPage(b.dataset.page)));
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-page]');
    if (t && !t.classList.contains('nav-btn')) showPage(t.dataset.page);
    const c = e.target.closest('[data-close]');
    if (c) $('#' + c.dataset.close).classList.add('hidden');
  });

  /* ================= HOME ================= */
  async function renderHome() {
    const settings = { name: await DB.getSetting('name', '') };
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';
    $('#greeting-text').textContent = `${greet}${settings.name ? ' ' + settings.name : ''} 💕`;
    $('#greeting-date').textContent = new Date().toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long'
    });

    const photos = (await DB.getAll('photos')).sort((a, b) => a.id < b.id ? -1 : 1);
    $('#photo-widgets').innerHTML = photos.map(
      (p) => `<div class="photo-widget"><img src="${p.dataUrl}" alt="Widget photo"><button class="photo-del" data-del-photo="${p.id}">✕</button></div>`
    ).join('');

    const quotes = (await DB.getAll('quotes')).sort((a, b) => a.id < b.id ? -1 : 1);
    $('#quotes-list').innerHTML = quotes.length
      ? quotes.map((q) => `<div class="quote-item"><span>“${esc(q.text)}”</span><button class="del" data-del-quote="${q.id}">✕</button></div>`).join('')
      : '<p class="empty">Ajoute tes citations préférées ✨</p>';

    const today = todayStr();
    const [tasks, meals, courses, revisions] = await Promise.all([
      DB.getAll('tasks'), DB.getAll('meals'), DB.getAll('courses'), DB.getAll('revisions')
    ]);
    const dayTasks = tasks.filter((t) => t.date === today);
    const dayKcal = meals.filter((m) => m.date === today).reduce((s, m) => s + (m.kcal || 0), 0);
    const wd = new Date().getDay();
    const dayCourses = courses.filter((c) => c.day === wd).sort((a, b) => (a.start || '').localeCompare(b.start || ''));
    const revDue = revisions.filter((r) => r.date === today && !r.done);

    $('#home-today').innerHTML = `
      <div class="item"><div class="grow"><div class="title">${dayTasks.filter(t=>t.done).length}/${dayTasks.length} tâches faites</div><div class="sub">${dayKcal} kcal aujourd'hui</div></div></div>
      <div class="item"><div class="grow"><div class="title">${dayCourses.length ? dayCourses.map(c=>esc(c.subject) + ' (' + esc(c.start) + ')').join(' · ') : 'Pas de cours aujourd\'hui 🌸'}</div><div class="sub">Emploi du temps</div></div></div>
      <div class="item"><div class="grow"><div class="title">${revDue.length} révision(s) prévue(s) aujourd'hui</div><div class="sub">${revDue.slice(0, 3).map((r) => esc(r.subject)).join(' · ') || 'Profite de ta journée 💗'}</div></div></div>
    `;
  }

  $('#add-photo-btn').addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const file = input.files[0];
      if (!file) return;
      const img = new Image();
      const reader = new FileReader();
      reader.onload = () => {
        img.onload = async () => {
          const max = 900;
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const cv = document.createElement('canvas');
          cv.width = Math.round(img.width * scale);
          cv.height = Math.round(img.height * scale);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          await DB.put('photos', { id: uid(), dataUrl: cv.toDataURL('image/jpeg', 0.8) });
          renderHome();
          toast('Photo ajoutée 📸');
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    };
    input.click();
  });

  document.addEventListener('click', async (e) => {
    const dp = e.target.closest('[data-del-photo]');
    if (dp) { await DB.del('photos', dp.dataset.delPhoto); renderHome(); }
    const dq = e.target.closest('[data-del-quote]');
    if (dq) { await DB.del('quotes', dq.dataset.delQuote); renderHome(); }
  });

  $('#add-quote-btn').addEventListener('click', () => {
    openModal(`
      <h3>✨ Nouvelle quote</h3>
      <form id="quote-form" class="grid-form">
        <input type="text" name="text" placeholder="Ta citation..." required style="grid-column:1/-1" />
        <button class="btn" type="submit">Ajouter</button>
      </form>
    `);
    $('#quote-form').onsubmit = async (e) => {
      e.preventDefault();
      await DB.put('quotes', { id: uid(), text: e.target.text.value.trim() });
      closeModal();
      renderHome();
      toast('Quote ajoutée ✨');
    };
  });

  /* ================= EMPLOI DU TEMPS ================= */
  let schedDay = new Date().getDay();

  async function renderSchedule() {
    $('#sched-day-label').textContent = DAYS[schedDay];
    const courses = (await DB.getAll('courses'))
      .filter((c) => c.day === schedDay)
      .sort((a, b) => (a.start || '').localeCompare(b.start || ''));
    $('#schedule-list').innerHTML = courses.length
      ? courses.map((c) => `
        <div class="item" style="border-left-color:${c.color || '#ff9ec2'}">
          <div class="grow">
            <div class="title">${esc(c.subject)}</div>
            <div class="sub">${esc(c.start)} → ${esc(c.end)}${c.room ? ' · ' + esc(c.room) : ''}</div>
          </div>
          <button class="del" data-del-course="${c.id}">🗑</button>
        </div>`).join('')
      : '<p class="empty">Pas de cours ce jour 🌸</p>';
  }
  $('#sched-prev').addEventListener('click', () => { schedDay = (schedDay + 6) % 7; renderSchedule(); });
  $('#sched-next').addEventListener('click', () => { schedDay = (schedDay + 1) % 7; renderSchedule(); });
  document.addEventListener('click', async (e) => {
    const d = e.target.closest('[data-del-course]');
    if (d && confirmDelete('Supprimer ce cours ?')) { await DB.del('courses', d.dataset.delCourse); renderSchedule(); }
  });

  $('#add-course-btn').addEventListener('click', () => {
    const dayOptions = DAYS.map((d, i) => `<option value="${i}" ${i === schedDay ? 'selected' : ''}>${d}</option>`).join('');
    openModal(`
      <h3>🗓️ Nouveau cours</h3>
      <form id="course-form" class="grid-form">
        <input type="text" name="subject" placeholder="Matière" required style="grid-column:1/-1" />
        <select name="day" style="grid-column:1/-1;padding:10px;border:1.5px solid var(--pink-100);border-radius:14px;background:var(--pink-50);color:var(--ink);font-family:inherit">${dayOptions}</select>
        <input type="time" name="start" required />
        <input type="time" name="end" required />
        <input type="text" name="room" placeholder="Salle (optionnel)" style="grid-column:1/-1" />
        <button class="btn" type="submit">Ajouter</button>
      </form>
    `);
    $('#course-form').onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      await DB.put('courses', {
        id: uid(), day: +f.day.value, start: f.start.value, end: f.end.value,
        subject: f.subject.value.trim(), room: f.room.value.trim(),
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)]
      });
      closeModal();
      renderSchedule();
      toast('Cours ajouté 🗓️');
    };
  });

  /* ================= RÉVISIONS ================= */
  async function renderRevision() {
    const revs = (await DB.getAll('revisions')).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    $('#revision-list').innerHTML = revs.length
      ? revs.map((r) => `
        <div class="item ${r.done ? 'done' : ''}">
          <input type="checkbox" data-toggle-revision="${r.id}" ${r.done ? 'checked' : ''} />
          <div class="grow">
            <div class="title">${esc(r.subject)}</div>
            <div class="sub">${r.date || 'sans date'} ${r.note ? '· ' + esc(r.note) : ''}</div>
          </div>
          <button class="del" data-del-revision="${r.id}">🗑</button>
        </div>`).join('')
      : '<p class="empty">Planifie tes révisions 📖</p>';

    drawRevisionPie(revs);
  }

  function drawRevisionPie(revs) {
    const bySubject = {};
    for (const r of revs) {
      const s = r.subject || 'Autre';
      bySubject[s] = bySubject[s] || { done: 0, total: 0 };
      bySubject[s].total++;
      if (r.done) bySubject[s].done++;
    }
    const canvas = $('#revision-pie');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const entries = Object.entries(bySubject);
    if (!entries.length) {
      ctx.fillStyle = '#9c7a8a';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Ajoute des révisions pour voir ta progression 🥧', canvas.width / 2, canvas.height / 2);
      $('#revision-legend').innerHTML = '';
      return;
    }
    const total = entries.reduce((s, [, v]) => s + v.total, 0);
    const cx = canvas.width / 2, cy = canvas.height / 2, r = Math.min(cx, cy) - 14;
    let angle = -Math.PI / 2;
    entries.forEach(([subject, v], i) => {
      const slice = (v.total / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, angle, angle + slice);
      ctx.closePath();
      ctx.fillStyle = PALETTE[i % PALETTE.length];
      ctx.fill();
      angle += slice;
    });
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    const doneTotal = revs.filter((r) => r.done).length;
    const pct = Math.round((doneTotal / total) * 100);
    ctx.fillStyle = '#e75480';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pct + '%', cx, cy);
    $('#revision-legend').innerHTML =
      '<div class="legend">' +
      entries.map(([s, v], i) => `<span><i style="background:${PALETTE[i % PALETTE.length]}"></i>${esc(s)} (${v.done}/${v.total})</span>`).join('') +
      '</div>';
  }

  document.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-toggle-revision]');
    if (t) {
      const r = await DB.get('revisions', t.dataset.toggleRevision);
      r.done = !r.done;
      await DB.put('revisions', r);
      renderRevision();
    }
    const d = e.target.closest('[data-del-revision]');
    if (d && confirmDelete('Supprimer cette révision ?')) { await DB.del('revisions', d.dataset.delRevision); renderRevision(); }
  });

  $('#add-revision-btn').addEventListener('click', () => {
    openModal(`
      <h3>📖 Nouvelle révision</h3>
      <form id="revision-form" class="grid-form">
        <input type="text" name="subject" placeholder="Matière / chapitre" required style="grid-column:1/-1" />
        <input type="date" name="date" value="${todayStr()}" style="grid-column:1/-1" />
        <input type="text" name="note" placeholder="Note (optionnel)" style="grid-column:1/-1" />
        <button class="btn" type="submit">Ajouter</button>
      </form>
    `);
    $('#revision-form').onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      await DB.put('revisions', {
        id: uid(), subject: f.subject.value.trim(), date: f.date.value,
        note: f.note.value.trim(), done: false
      });
      closeModal();
      renderRevision();
      toast('Révision planifiée 📖');
    };
  });

  /* ================= TÂCHES QUOTIDIENNES ================= */
  async function renderTasks() {
    const today = todayStr();
    const tasks = (await DB.getAll('tasks')).filter((t) => t.date === today);
    $('#tasks-list').innerHTML = tasks.length
      ? tasks.map((t) => `
        <div class="item ${t.done ? 'done' : ''}">
          <input type="checkbox" data-toggle-task="${t.id}" ${t.done ? 'checked' : ''} />
          <div class="grow"><div class="title">${esc(t.text)}</div></div>
          <button class="del" data-del-task="${t.id}">🗑</button>
        </div>`).join('')
      : '<p class="empty">Aucune tâche pour aujourd\'hui 🌷</p>';
    const done = tasks.filter((t) => t.done).length;
    $('#task-progress').textContent = tasks.length ? `${done}/${tasks.length} terminées — tu gères 💪` : '';
  }

  $('#task-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = $('#task-input').value.trim();
    if (!text) return;
    await DB.put('tasks', { id: uid(), text, date: todayStr(), done: false });
    $('#task-input').value = '';
    renderTasks();
  });
  document.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-toggle-task]');
    if (t) {
      const task = await DB.get('tasks', t.dataset.toggleTask);
      task.done = !task.done;
      await DB.put('tasks', task);
      renderTasks();
    }
    const d = e.target.closest('[data-del-task]');
    if (d) { await DB.del('tasks', d.dataset.delTask); renderTasks(); }
  });

  /* ================= REPAS ================= */
  async function renderMeals() {
    const today = todayStr();
    const goal = await DB.getSetting('calGoal', 2000);
    $('#cal-goal-label').textContent = goal + ' kcal';
    const meals = (await DB.getAll('meals')).filter((m) => m.date === today);
    $('#meals-list').innerHTML = meals.length
      ? meals.map((m) => `
        <div class="item">
          <div class="grow">
            <div class="title">${esc(m.name)}</div>
            <div class="sub">${esc(m.food || '')}</div>
          </div>
          <span class="chip">${m.kcal} kcal</span>
          <button class="del" data-del-meal="${m.id}">🗑</button>
        </div>`).join('')
      : '<p class="empty">Note tes repas du jour 🍓</p>';
    const total = meals.reduce((s, m) => s + (m.kcal || 0), 0);
    $('#meals-total').textContent = total;
    $('#meals-progress').style.width = Math.min(100, (total / goal) * 100) + '%';
  }

  $('#meal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await DB.put('meals', {
      id: uid(), name: $('#meal-name').value.trim(), food: $('#meal-food').value.trim(),
      kcal: +$('#meal-kcal').value || 0, date: todayStr()
    });
    $('#meal-name').value = ''; $('#meal-food').value = ''; $('#meal-kcal').value = '';
    renderMeals();
  });
  document.addEventListener('click', async (e) => {
    const d = e.target.closest('[data-del-meal]');
    if (d && confirmDelete('Supprimer ce repas ?')) { await DB.del('meals', d.dataset.delMeal); renderMeals(); }
  });

  $('#cal-goal-btn').addEventListener('click', async () => {
    const current = await DB.getSetting('calGoal', 2000);
    openModal(`
      <h3>🎯 Objectif calories / jour</h3>
      <form id="goal-form" class="grid-form">
        <input type="number" name="goal" value="${current}" min="0" step="50" style="grid-column:1/-1" />
        <button class="btn" type="submit">Enregistrer</button>
      </form>
    `);
    $('#goal-form').onsubmit = async (e) => {
      e.preventDefault();
      await DB.setSetting('calGoal', +e.target.goal.value || 2000);
      closeModal();
      renderMeals();
    };
  });

  /* ================= SALLE DE SPORT ================= */
  async function renderGym() {
    const workouts = (await DB.getAll('workouts')).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const byDate = {};
    for (const w of workouts) {
      byDate[w.date || '?'] = byDate[w.date || '?'] || [];
      byDate[w.date || '?'].push(w);
    }
    $('#gym-list').innerHTML = Object.keys(byDate).length
      ? Object.entries(byDate).map(([date, list]) => `
        <p class="hint" style="margin-top:10px">📅 ${date}</p>
        ${list.map((w) => `
          <div class="item">
            <div class="grow">
              <div class="title">${esc(w.exercise)}</div>
              <div class="sub">${esc(w.muscle || '')} · ${w.sets || '-'} séries × ${w.reps || '-'} reps${w.weight ? ' · ' + w.weight + ' kg' : ''}</div>
            </div>
            <button class="del" data-del-workout="${w.id}">🗑</button>
          </div>`).join('')}`).join('')
      : '<p class="empty">Enregistre ta séance 🏋️</p>';
  }

  $('#gym-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await DB.put('workouts', {
      id: uid(), exercise: $('#gym-exercise').value.trim(), muscle: $('#gym-muscle').value.trim(),
      weight: +$('#gym-weight').value || 0, reps: +$('#gym-reps').value || 0,
      sets: +$('#gym-sets').value || 0, date: todayStr()
    });
    ['gym-exercise', 'gym-muscle', 'gym-weight', 'gym-reps', 'gym-sets'].forEach((id) => ($('#' + id).value = ''));
    renderGym();
    toast('Séance enregistrée 💪');
  });
  document.addEventListener('click', async (e) => {
    const d = e.target.closest('[data-del-workout]');
    if (d && confirmDelete('Supprimer cet exercice ?')) { await DB.del('workouts', d.dataset.delWorkout); renderGym(); }
  });

  /* ================= FLASHCARDS ================= */
  let currentDeck = null;
  let reviewQueue = [];
  let reviewIndex = 0;
  let showBack = false;

  async function renderFlash() {
    $('#flash-decks-card').classList.remove('hidden');
    $('#flash-review-card').classList.add('hidden');
    const decks = await DB.getAll('decks');
    const cards = await DB.getAll('cards');
    $('#decks-list').innerHTML = decks.length
      ? decks.map((d) => {
          const n = cards.filter((c) => c.deckId === d.id).length;
          return `
          <div class="item">
            <div class="grow">
              <div class="title">${esc(d.name)}</div>
              <div class="sub">${n} carte(s)</div>
            </div>
            <button class="btn tiny" data-review-deck="${d.id}">Réviser</button>
            <button class="del" data-del-deck="${d.id}">🗑</button>
          </div>`;
        }).join('')
      : '<p class="empty">Crée ton premier paquet 🃏</p>';
  }

  document.addEventListener('click', async (e) => {
    const d = e.target.closest('[data-del-deck]');
    if (d && confirmDelete('Supprimer ce paquet et ses cartes ?')) {
      const deckId = d.dataset.delDeck;
      const cards = await DB.getAll('cards');
      for (const c of cards.filter((c) => c.deckId === deckId)) await DB.del('cards', c.id);
      await DB.del('decks', deckId);
      renderFlash();
    }
    const r = e.target.closest('[data-review-deck]');
    if (r) startReview(r.dataset.reviewDeck);
    const add = e.target.closest('[data-add-card]');
    if (add) openCardModal(add.dataset.addCard);
    const del = e.target.closest('[data-del-card]');
    if (del && confirmDelete('Supprimer cette carte ?')) {
      const card = await DB.get('cards', del.dataset.delCard);
      await DB.del('cards', del.dataset.delCard);
      openDeckCards(card.deckId);
    }
  });

  $('#add-deck-btn').addEventListener('click', () => {
    openModal(`
      <h3>🃏 Nouveau paquet</h3>
      <form id="deck-form" class="grid-form">
        <input type="text" name="name" placeholder="Nom du paquet (ex : Bio CH4)" required style="grid-column:1/-1" />
        <button class="btn" type="submit">Créer</button>
      </form>
    `);
    $('#deck-form').onsubmit = async (e) => {
      e.preventDefault();
      await DB.put('decks', { id: uid(), name: e.target.name.value.trim() });
      closeModal();
      renderFlash();
    };
  });

  async function openDeckCards(deckId) {
    const deck = await DB.get('decks', deckId);
    const cards = (await DB.getAll('cards')).filter((c) => c.deckId === deckId);
    openModal(`
      <h3>${esc(deck.name)}</h3>
      ${cards.map((c) => `
        <div class="item">
          <div class="grow">
            <div class="title">${esc(c.front)}</div>
            <div class="sub">${esc(c.back)}</div>
          </div>
          <button class="del" data-del-card="${c.id}">🗑</button>
        </div>`).join('') || '<p class="empty">Pas encore de cartes</p>'}
      <button class="btn" data-add-card="${deckId}" style="width:100%">+ Nouvelle carte</button>
    `);
  }

  function openCardModal(deckId) {
    openModal(`
      <h3>🃏 Nouvelle carte</h3>
      <form id="card-form" class="grid-form">
        <textarea name="front" rows="2" placeholder="Recto — la question" required style="grid-column:1/-1"></textarea>
        <textarea name="back" rows="2" placeholder="Verso — la réponse" required style="grid-column:1/-1"></textarea>
        <button class="btn" type="submit">Ajouter</button>
      </form>
    `);
    $('#card-form').onsubmit = async (e) => {
      e.preventDefault();
      await DB.put('cards', {
        id: uid(), deckId, front: e.target.front.value.trim(), back: e.target.back.value.trim()
      });
      closeModal();
      openDeckCards(deckId);
    };
  }

  async function startReview(deckId) {
    const deck = await DB.get('decks', deckId);
    const cards = (await DB.getAll('cards')).filter((c) => c.deckId === deckId);
    if (!cards.length) { toast('Ajoute d\'abord des cartes 🃏'); openDeckCards(deckId); return; }
    currentDeck = deck;
    reviewQueue = [...cards].sort(() => Math.random() - 0.5);
    reviewIndex = 0;
    showBack = false;
    $('#flash-decks-card').classList.add('hidden');
    $('#flash-review-card').classList.remove('hidden');
    $('#flash-review-title').textContent = deck.name;
    paintReview();
  }

  function paintReview() {
    const area = $('#flash-review-area');
    if (reviewIndex >= reviewQueue.length) {
      area.innerHTML = `
        <p class="empty" style="font-size:1rem">Paquet terminé, bravo ! 🎀</p>
        <div class="flash-actions">
          <button class="btn" id="flash-restart">↺ Recommencer</button>
          <button class="btn ghost" id="flash-finish">Terminer</button>
        </div>`;
      $('#flash-restart').onclick = () => { reviewIndex = 0; showBack = false; paintReview(); };
      $('#flash-finish').onclick = renderFlash;
      return;
    }
    const card = reviewQueue[reviewIndex];
    area.innerHTML = `
      <p class="hint" style="text-align:center">Carte ${reviewIndex + 1}/${reviewQueue.length} — touche la carte pour retourner</p>
      <div class="flash-card-view" id="flash-card">${showBack ? esc(card.back) : esc(card.front)}</div>
      <div class="flash-actions">
        <button class="btn ghost" id="flash-prev">‹</button>
        <button class="btn" id="flash-next">Suivante ›</button>
      </div>`;
    $('#flash-card').onclick = () => { showBack = !showBack; paintReview(); };
    $('#flash-prev').onclick = () => { reviewIndex = Math.max(0, reviewIndex - 1); showBack = false; paintReview(); };
    $('#flash-next').onclick = () => { reviewIndex++; showBack = false; paintReview(); };
  }

  $('#flash-back-btn').addEventListener('click', renderFlash);

  /* ================= COURS (clavier + stylet) ================= */
  let currentNote = null;
  let drawMode = 'pen';

  async function renderNotes() {
    $('#notes-list-card').classList.remove('hidden');
    $('#note-editor-card').classList.add('hidden');
    const notes = (await DB.getAll('notes')).sort((a, b) => (b.id > a.id ? 1 : -1));
    $('#notes-list').innerHTML = notes.length
      ? notes.map((n) => `
        <div class="item">
          <div class="grow">
            <div class="title">${esc(n.title || 'Sans titre')}</div>
            <div class="sub">${n.drawing ? '🖋️ dessin · ' : ''}${(n.text || '').slice(0, 40)}</div>
          </div>
          <button class="btn tiny" data-open-note="${n.id}">Ouvrir</button>
          <button class="del" data-del-note="${n.id}">🗑</button>
        </div>`).join('')
      : '<p class="empty">Crée ta première note de cours ✏️</p>';
  }

  document.addEventListener('click', async (e) => {
    const d = e.target.closest('[data-del-note]');
    if (d && confirmDelete('Supprimer cette note ?')) { await DB.del('notes', d.dataset.delNote); renderNotes(); }
    const o = e.target.closest('[data-open-note]');
    if (o) openNoteEditor(await DB.get('notes', o.dataset.openNote));
  });

  $('#add-note-btn').addEventListener('click', () => openNoteEditor(null));

  async function openNoteEditor(note) {
    currentNote = note || { id: uid(), title: '', text: '', drawing: null };
    $('#notes-list-card').classList.add('hidden');
    $('#note-editor-card').classList.remove('hidden');
    $('#note-editor-title').textContent = note ? 'Modifier le cours' : 'Nouveau cours';
    $('#note-title').value = currentNote.title || '';
    $('#note-text').value = currentNote.text || '';
    switchTab('text');
    await loadDrawing(currentNote.drawing);
  }

  $('#note-back-btn').addEventListener('click', renderNotes);

  $('#tab-text').addEventListener('click', () => switchTab('text'));
  $('#tab-draw').addEventListener('click', () => switchTab('draw'));

  function switchTab(tab) {
    $('#tab-text').classList.toggle('active', tab === 'text');
    $('#tab-draw').classList.toggle('active', tab === 'draw');
    $('#note-text').classList.toggle('hidden', tab !== 'text');
    $('#note-draw-wrap').classList.toggle('hidden', tab !== 'draw');
    if (tab === 'draw') setupCanvas();
  }

  const canvas = $('#note-canvas');
  let ctx = null;
  let drawing = false;
  let strokes = [];
  let baseImage = null;

  function setupCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (canvas.width !== rect.width) {
      canvas.width = rect.width;
      canvas.height = 300;
    }
    ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    redrawStrokes();
  }

  function redrawStrokes() {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (baseImage) ctx.drawImage(baseImage, 0, 0, canvas.width, canvas.height);
    for (const s of strokes) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.beginPath();
      s.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }
  }

  function pos(e) {
    const rect = canvas.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return { x: p.clientX - rect.left, y: p.clientY - rect.top };
  }

  function startStroke(e) {
    if (!ctx) setupCanvas();
    drawing = true;
    strokes.push({
      color: drawMode === 'eraser' ? '#fffdf7' : $('#draw-color').value,
      size: drawMode === 'eraser' ? 18 : +$('#draw-size').value,
      points: [pos(e)]
    });
    e.preventDefault();
  }
  function moveStroke(e) {
    if (!drawing) return;
    strokes[strokes.length - 1].points.push(pos(e));
    redrawStrokes();
    e.preventDefault();
  }
  function endStroke() { drawing = false; }

  canvas.addEventListener('pointerdown', startStroke);
  canvas.addEventListener('pointermove', moveStroke);
  window.addEventListener('pointerup', endStroke);

  $('#draw-erase').addEventListener('click', () => { drawMode = drawMode === 'eraser' ? 'pen' : 'eraser'; toast(drawMode === 'eraser' ? 'Gomme activée' : 'Stylo activé'); });
  $('#draw-clear').addEventListener('click', () => { strokes = []; baseImage = null; redrawStrokes(); });

  async function loadDrawing(dataUrl) {
    strokes = [];
    baseImage = null;
    setupCanvas();
    if (!dataUrl) return;
    await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        baseImage = img;
        redrawStrokes();
        resolve();
      };
      img.onerror = resolve;
      img.src = dataUrl;
    });
  }

  $('#note-save-btn').addEventListener('click', async () => {
    currentNote.title = $('#note-title').value.trim();
    currentNote.text = $('#note-text').value;
    currentNote.drawing = baseImage || strokes.length ? canvas.toDataURL('image/png') : null;
    await DB.put('notes', currentNote);
    toast('Cours enregistré 💾');
    renderNotes();
  });

  /* ================= TIMER ================= */
  let timerTotal = 25 * 60;
  let timerLeft = 25 * 60;
  let timerId = null;

  function paintTimer() {
    const m = String(Math.floor(timerLeft / 60)).padStart(2, '0');
    const s = String(timerLeft % 60).padStart(2, '0');
    $('#timer-display').textContent = `${m}:${s}`;
  }

  function stopTimer() {
    clearInterval(timerId);
    timerId = null;
    $('#timer-start').textContent = '▶ Démarrer';
  }

  $('#timer-start').addEventListener('click', () => {
    if (timerId) { stopTimer(); $('#timer-status').textContent = 'En pause ☕'; return; }
    timerId = setInterval(() => {
      timerLeft--;
      if (timerLeft <= 0) {
        stopTimer();
        timerLeft = 0;
        $('#timer-status').textContent = 'Terminé, bien joué ! 🎉';
        toast('⏰ Timer terminé !');
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      }
      paintTimer();
    }, 1000);
    $('#timer-start').textContent = '⏸ Pause';
    $('#timer-status').textContent = 'Concentration maximale 💗';
  });

  $('#timer-reset').addEventListener('click', () => {
    stopTimer();
    timerLeft = timerTotal;
    paintTimer();
    $('#timer-status').textContent = 'Prête quand tu l\'es 💪';
  });

  $$('.preset').forEach((b) =>
    b.addEventListener('click', () => {
      timerTotal = timerLeft = +b.dataset.min * 60;
      stopTimer();
      paintTimer();
    })
  );

  $('#timer-set').addEventListener('click', () => {
    const min = Math.max(1, Math.min(180, +$('#timer-min').value || 25));
    timerTotal = timerLeft = min * 60;
    stopTimer();
    paintTimer();
    $('#timer-min').value = '';
  });

  /* ================= RÉGLAGES ================= */
  $('#settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await DB.setSetting('name', $('#settings-name').value.trim());
    toast('Réglages enregistrés ⚙️');
  });

  $('#export-btn').addEventListener('click', async () => {
    const data = await DB.exportAll();
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pink-study-${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $('#import-btn').addEventListener('click', () => $('#import-file').click());
  $('#import-file').addEventListener('change', () => {
    const file = $('#import-file').files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await DB.importAll(JSON.parse(reader.result));
        toast('Données importées 💗');
        await loadSettings();
        render('home');
      } catch {
        toast('Fichier invalide 😢');
      }
    };
    reader.readAsText(file);
  });

  async function loadSettings() {
    $('#settings-name').value = (await DB.getSetting('name', '')) || '';
  }

  /* ================= RENDER ROUTER ================= */
  const RENDERERS = {
    home: renderHome,
    schedule: renderSchedule,
    revision: renderRevision,
    tasks: renderTasks,
    meals: renderMeals,
    gym: renderGym,
    flash: renderFlash,
    notes: renderNotes,
    timer: paintTimer,
    settings: loadSettings
  };

  function render(page) {
    if (RENDERERS[page]) RENDERERS[page]();
  }

  /* ================= INIT ================= */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  loadSettings();
  showPage('home');
})();

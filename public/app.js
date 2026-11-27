'use strict';

/*
 * Interface des itérations 1 à 3.
 *
 * Règles :
 * - tous les contenus Todoist sont insérés avec textContent (jamais innerHTML) ;
 * - aucune écriture Todoist n'est possible depuis cette page ;
 * - l'export est un fichier JSON téléchargé, pas un stockage serveur.
 */

(() => {
  const state = {
    data: null,
    query: '',
    loading: false,
    toastTimer: null,
    diagnosisFilter: 'all',
    applied: new Map(),
    ignored: new Set(),
    acceptedTasks: {},
    ignoredTasks: {},
    selectedDate: null,
    dayPlan: null,
    dayLoading: false,
    dayError: null,
    review: {
      loading: false,
      error: null,
      data: null,
      answers: {},
      submitting: false,
      result: null,
    },
    itheorie: {
      loading: false,
      error: null,
      data: null,
      metrics: null,
      draft: null,
      extracting: false,
      saving: false,
      status: null,
      statusKind: null,
    },
    checkinQuestions: [],
    checkinDefaults: {},
    checkins: {},
    ignoreFeedback: null,
    feedback: {},
    assistant: { notes: [], stats: { pending: 0, total: 0 }, open: false, loading: false },
    prepare: {
      open: false,
      loading: false,
      taskId: null,
      title: '',
      proposals: [],
      strategy: null,
      error: null,
    },
    cleanup: { depth: 0, scan: null, loading: false },
    dayOrder: {
      date: null,
      loading: false,
      error: null,
      data: null,
      mode: 'execution',
      variant: 'equilibre',
    },
    daySuggestions: [],
    suggestionsLoading: false,
    suggestionsError: null,
    suggestionsStrategy: null,
    suggestionHistory: {},
    reminderPlans: {},
    remindersBusy: false,
    reminderSyncTimer: null,
    overviewRefreshTimer: null,
    scheduleSettings: {
      phoneStart: '09:00',
      otherStart: '11:00',
      end: '17:00',
      breakMinutes: 10,
      lunchStart: '12:00',
      lunchEnd: '13:00',
    },
    // Préférence de l'utilisateur, indépendante du calage automatique du jour.
    scheduleBase: { phoneStart: '09:00', otherStart: '11:00' },
    scheduleDay: null,
    orderNotes: {},
    planNotes: {},
    suggestionNotes: {},
    goals: [],
    customGoals: [],
    goalState: {},
    partialCompletions: {},
    goalsLoaded: false,
    rituals: {},
    reportChain: Promise.resolve(),
    reportQueueSize: 0,
    startAdjusted: false,
    screen: 'today',
    scheduleTimer: null,
    taskDetail: {
      open: false,
      taskId: null,
      loading: false,
      error: null,
      strategy: null,
      proposals: [],
      orders: {},
      orderSummary: null,
      orderLoading: false,
      orderError: null,
    },
  };

  const els = {
    loading: document.getElementById('loading'),
    content: document.getElementById('content'),
    errorPanel: document.getElementById('error-panel'),
    errorTitle: document.getElementById('error-title'),
    errorMessage: document.getElementById('error-message'),
    errorHint: document.getElementById('error-hint'),
    retryBtn: document.getElementById('retry-btn'),
    refreshBtn: document.getElementById('refresh-btn'),
    exportBtn: document.getElementById('export-btn'),
    logoutBtn: document.getElementById('logout-btn'),
    todayLabel: document.getElementById('today-label'),
    syncedAt: document.getElementById('synced-at'),
    reviewCallout: document.getElementById('review-callout'),
    reviewCalloutTitle: document.getElementById('review-callout-title'),
    reviewCalloutText: document.getElementById('review-callout-text'),
    reviewCalloutBtn: document.getElementById('review-callout-btn'),
    reviewBadge: document.getElementById('review-badge'),
    reviewPanel: document.getElementById('review-panel'),
    reviewCount: document.getElementById('review-count'),
    itheorieBadge: document.getElementById('itheorie-badge'),
    itheorieUpdated: document.getElementById('itheorie-updated'),
    itheorieDashboard: document.getElementById('itheorie-dashboard'),
    itheorieImportBtn: document.getElementById('itheorie-import-btn'),
    itheorieManualBtn: document.getElementById('itheorie-manual-btn'),
    itheorieResetBtn: document.getElementById('itheorie-reset-btn'),
    itheorieFiles: document.getElementById('itheorie-files'),
    itheorieStatus: document.getElementById('itheorie-status'),
    itheorieDraft: document.getElementById('itheorie-draft'),
    warningsPanel: document.getElementById('warnings-panel'),
    warningsList: document.getElementById('warnings-list'),
    widgetTitle: document.getElementById('widget-title'),
    kpis: document.getElementById('kpis'),
    widgetSummary: document.getElementById('widget-summary'),
    widgetLists: document.getElementById('widget-lists'),
    dayOrderBtn: document.getElementById('day-order-btn'),
    dayOrderHint: document.getElementById('day-order-hint'),
    orderNote: document.getElementById('order-note'),
    planNote: document.getElementById('plan-note'),
    suggestionNote: document.getElementById('suggestion-note'),
    softMode: document.getElementById('soft-mode'),
    timeConfirm: document.getElementById('time-confirm'),
    dayOrderEmpty: document.getElementById('day-order-empty'),
    dayOrder: document.getElementById('day-order'),
    dayPostpone: document.getElementById('day-postpone'),
    dayStart: document.getElementById('day-start'),
    dayOtherStart: document.getElementById('day-other-start'),
    dayEnd: document.getElementById('day-end'),
    dayBreak: document.getElementById('day-break'),
    dayLunchStart: document.getElementById('day-lunch-start'),
    dayLunchEnd: document.getElementById('day-lunch-end'),
    proposalsCount: document.getElementById('proposals-count'),
    capacity: document.getElementById('capacity'),
    goalsPanel: document.getElementById('goals-panel'),
    ritualsPanel: document.getElementById('rituals-panel'),
    goalTitle: document.getElementById('goal-title'),
    goalDesc: document.getElementById('goal-desc'),
    goalDeadline: document.getElementById('goal-deadline'),
    goalSources: document.getElementById('goal-sources'),
    goalPropose: document.getElementById('goal-propose'),
    goalProposal: document.getElementById('goal-proposal'),
    dayPlan: document.getElementById('day-plan'),
    weekRecap: document.getElementById('week-recap'),
    proposalsNote: document.getElementById('proposals-note'),
    cleanupScanBtn: document.getElementById('cleanup-scan-btn'),
    cleanupScanInfo: document.getElementById('cleanup-scan-info'),
    proposalsList: document.getElementById('proposals-list'),
    trash: document.getElementById('trash'),
    insights: document.getElementById('insights'),
    diagnosisSummary: document.getElementById('diagnosis-summary'),
    diagnosisFilters: document.getElementById('diagnosis-filters'),
    projectDiagnosis: document.getElementById('project-diagnosis'),
    search: document.getElementById('search'),
    searchCount: document.getElementById('search-count'),
    projects: document.getElementById('projects'),
    archivedNote: document.getElementById('archived-note'),
    footerTz: document.getElementById('footer-tz'),
    footerVersion: document.getElementById('footer-version'),
    toast: document.getElementById('toast'),
    // Assistant « Notes & idées ».
    assistantFab: document.getElementById('assistant-fab'),
    assistantBadge: document.getElementById('assistant-badge'),
    assistantPanel: document.getElementById('assistant-panel'),
    assistantClose: document.getElementById('assistant-close'),
    assistantSub: document.getElementById('assistant-sub'),
    assistantForm: document.getElementById('assistant-form'),
    assistantKind: document.getElementById('assistant-kind'),
    assistantText: document.getElementById('assistant-text'),
    assistantCopy: document.getElementById('assistant-copy'),
    assistantClearDone: document.getElementById('assistant-clear-done'),
    assistantList: document.getElementById('assistant-list'),
    // Préparation d'une tâche.
    prepare: document.getElementById('prepare'),
    prepareSub: document.getElementById('prepare-sub'),
    prepareBody: document.getElementById('prepare-body'),
    // Détail d'une tâche et sous-tâches.
    taskDetail: document.getElementById('task-detail'),
    taskDetailTitle: document.getElementById('task-detail-title'),
    taskDetailSub: document.getElementById('task-detail-sub'),
    taskDetailBody: document.getElementById('task-detail-body'),
  };

  const TODOIST_COLORS = new Set([
    'berry_red', 'red', 'orange', 'yellow', 'olive_green', 'lime_green', 'green',
    'mint_green', 'teal', 'sky_blue', 'light_blue', 'blue', 'grape', 'violet',
    'lavender', 'magenta', 'salmon', 'charcoal', 'grey', 'taupe',
  ]);

  // Miroir côté navigateur du regroupement des verdicts (voir src/diagnosis.js).
  const VERDICT_BUCKETS = {
    empty: 'archive',
    dormant: 'review',
    stale: 'review',
    overdue: 'catch_up',
    undated: 'schedule',
    congested: 'split',
    healthy: 'healthy',
  };

  const DIAGNOSIS_FILTERS = [
    { key: 'all', label: 'Tous' },
    { key: 'archive', label: 'À archiver' },
    { key: 'review', label: 'À réviser' },
    { key: 'catch_up', label: 'En retard' },
    { key: 'schedule', label: 'À dater' },
    { key: 'split', label: 'Surchargés' },
    { key: 'healthy', label: 'Sains' },
  ];

  function bucketForVerdict(verdict) {
    return VERDICT_BUCKETS[verdict] || 'healthy';
  }

  const PROPOSAL_TYPE_META = {
    reschedule_overdue: 'Reporter',
    archive_project: 'Archiver',
    split_task: 'Scinder',
    set_due_date: 'Dater',
    prepare_task: 'Préparer',
  };

  function cleanupKindLabel(kind) {
    return (
      {
        ghost: 'Fantôme',
        duplicate: 'Doublon',
        orphan: 'Orpheline',
        rare_recurring: 'Récurrente',
      }[kind] || 'À supprimer'
    );
  }
  const IGNORED_KEY = 'todoist-triage:ignored-proposals';
  const REMINDERS_KEY = 'todoist-triage:reminders';
  const SCHEDULE_KEY = 'todoist-triage:schedule';
  const DAY_PLANS_KEY = 'todoist-triage:day-plans';
  const ORDER_NOTES_KEY = 'todoist-triage:order-notes';
  const GOAL_STATE_KEY = 'todoist-triage:goal-state';
  const PLAN_NOTES_KEY = 'todoist-triage:plan-notes';
  const SUGGESTION_NOTES_KEY = 'todoist-triage:suggestion-notes';
  const SOFT_MODE_KEY = 'todoist-triage:soft-mode';
  const RITUALS_KEY = 'todoist-triage:rituals';
  const CUSTOM_GOALS_KEY = 'todoist-triage:custom-goals';
  const PARTIAL_COMPLETIONS_KEY = 'todoist-triage:partial-completions';
  const ACCEPTED_TASKS_KEY = 'todoist-triage:accepted-tasks';
  const IGNORED_TASKS_KEY = 'todoist-triage:ignored-tasks';

  function loadTaskMap(key) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveTaskMap(key, map) {
    try {
      const entries = Object.entries(map)
        .sort((a, b) => String(b[0]).localeCompare(String(a[0])))
        .slice(0, 30);
      localStorage.setItem(key, JSON.stringify(Object.fromEntries(entries)));
    } catch {
      /* stockage indisponible */
    }
  }

  function taskStatusDate() {
    return state.selectedDate || state.data?.meta?.today || null;
  }

  function markTaskStatus(kind, taskId, date = taskStatusDate()) {
    if (!taskId || !date) return;
    const key = kind === 'accepted' ? ACCEPTED_TASKS_KEY : IGNORED_TASKS_KEY;
    const map = kind === 'accepted' ? state.acceptedTasks : state.ignoredTasks;
    const list = Array.isArray(map[date]) ? map[date] : [];
    if (!list.includes(taskId)) list.push(taskId);
    map[date] = list;
    saveTaskMap(key, map);
  }

  function taskIsBlocked(proposal, date) {
    if (proposal?.target?.kind !== 'task') return false;
    const taskId = proposal?.target?.id;
    if (!taskId) return false;
    return (
      (state.acceptedTasks[date] || []).includes(taskId) ||
      (state.ignoredTasks[date] || []).includes(taskId)
    );
  }

  function loadDayPlans() {
    try {
      const parsed = JSON.parse(localStorage.getItem(DAY_PLANS_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveDayPlan(date, data, variant) {
    try {
      const plans = loadDayPlans();
      plans[date] = {
        data,
        variant: variant || 'equilibre',
        settings: data?.schedule || null,
        savedAt: new Date().toISOString(),
      };
      // On garde les 30 jours les plus récents.
      const entries = Object.entries(plans).sort((a, b) =>
        String(b[1].savedAt || '').localeCompare(String(a[1].savedAt || ''))
      );
      const kept = Object.fromEntries(entries.slice(0, 30));
      localStorage.setItem(DAY_PLANS_KEY, JSON.stringify(kept));
    } catch {
      /* stockage indisponible */
    }
  }

  function loadOrderNotes() {
    try {
      const parsed = JSON.parse(localStorage.getItem(ORDER_NOTES_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveOrderNote(date, value) {
    if (!date) return;
    state.orderNotes[date] = String(value || '').slice(0, 500);
    try {
      localStorage.setItem(ORDER_NOTES_KEY, JSON.stringify(state.orderNotes));
    } catch {
      /* stockage indisponible */
    }
  }

  function syncOrderNote(date) {
    if (!els.orderNote) return;
    els.orderNote.value = (date && state.orderNotes[date]) || '';
  }

  function loadNoteMap(key) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveNoteMap(key, store, date, value) {
    if (!date) return;
    store[date] = String(value || '').slice(0, 500);
    try {
      localStorage.setItem(key, JSON.stringify(store));
    } catch {
      /* stockage indisponible */
    }
  }

  function syncNoteInput(element, store, date) {
    if (element) element.value = (date && store[date]) || '';
  }

  function syncPlanNotes(date) {
    syncNoteInput(els.planNote, state.planNotes, date);
    syncNoteInput(els.suggestionNote, state.suggestionNotes, date);
  }

  function loadGoalState() {
    return loadNoteMap(GOAL_STATE_KEY);
  }

  function saveGoalState() {
    try {
      localStorage.setItem(GOAL_STATE_KEY, JSON.stringify(state.goalState || {}));
    } catch {
      /* stockage indisponible */
    }
  }

  function loadCustomGoals() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CUSTOM_GOALS_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCustomGoals() {
    try {
      localStorage.setItem(CUSTOM_GOALS_KEY, JSON.stringify(state.customGoals || []));
    } catch {
      /* stockage indisponible */
    }
  }

  function allGoals() {
    return [...(state.goals || []), ...(state.customGoals || [])];
  }

  function savePartialCompletions() {
    try {
      localStorage.setItem(
        PARTIAL_COMPLETIONS_KEY,
        JSON.stringify(state.partialCompletions || {})
      );
    } catch {
      /* stockage indisponible */
    }
  }

  function goalEntry(goal) {
    return state.goalState[goal.id] || {};
  }

  function goalConfirmed(goal) {
    return Boolean(goal.confirmed || goalEntry(goal).confirmed);
  }

  function goalMilestoneDone(goal, milestone) {
    return window.GoalProgress.milestoneDone(milestone, goalEntry(goal));
  }

  function itheorieMilestoneState(milestoneId) {
    const metrics = state.itheorie?.metrics;
    if (!metrics) return null;
    if (milestoneId === 'tests-10') {
      return {
        done: metrics.tests_finished >= 10,
        meta: `${metrics.tests_finished}/10 tests terminés`,
      };
    }
    if (milestoneId === 'score-80') {
      return {
        done: Number(metrics.best_score) >= 80,
        meta: `meilleur score : ${itheoriePercent(metrics.best_score)} %`,
      };
    }
    if (milestoneId === 'streak-90') {
      return {
        done: Number(metrics.best_streak_90) >= 3,
        meta: `${metrics.current_streak_90}/3 consécutifs · record ${metrics.best_streak_90}`,
      };
    }
    return null;
  }

  function goalProgress(goal) {
    if (!goalConfirmed(goal)) return 0;
    if (
      goal.id === 'itheorie' &&
      state.itheorie?.metrics &&
      state.itheorie.metrics.readiness !== null &&
      state.itheorie.metrics.readiness !== undefined
    ) {
      return state.itheorie.metrics.readiness;
    }
    return window.GoalProgress.goalProgress(
      goal,
      goalEntry(goal),
      ritualBonusForGoal(goal.id)
    );
  }

  function nextGoalMilestone(goal) {
    if (goal.id === 'itheorie' && state.itheorie?.metrics) {
      const milestones = Array.isArray(goal.milestones) ? goal.milestones : [];
      return (
        milestones.find((milestone) => {
          const computed = itheorieMilestoneState(milestone.id);
          return computed ? !computed.done : !goalMilestoneDone(goal, milestone);
        }) || null
      );
    }
    return window.GoalProgress.nextMilestone(goal, goalEntry(goal));
  }

  function toggleGoalStep(goal, milestone, step) {
    const entry = goalEntry(goal);
    const steps = { ...(entry.steps || {}) };
    const done = { ...(steps[milestone.id] || {}) };
    done[step.id] = !done[step.id];
    steps[milestone.id] = done;
    state.goalState[goal.id] = { ...entry, steps };
    saveGoalState();
    renderGoals();
  }

  function activeGoalsSummary() {
    return allGoals()
      .filter((goal) => goalConfirmed(goal))
      .map((goal) => ({
        id: goal.id,
        title: goal.title,
        progress: goalProgress(goal),
        next_milestone: nextGoalMilestone(goal)?.title || null,
        pace: goal.adaptive_pace || goal.pace || null,
      }));
  }

  async function loadGoals() {
    try {
      const exclude = Object.keys(state.partialCompletions || {});
      const query = exclude.length
        ? `?exclude=${encodeURIComponent(exclude.join(','))}`
        : '';
      const result = await apiJson(`/api/goals${query}`);
      state.goals = Array.isArray(result.goals) ? result.goals : [];
      state.goalsLoaded = true;
      renderGoals();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      state.goalsLoaded = true;
      renderRituals();
    }
  }

  function toggleGoalMilestone(goal, milestone) {
    const entry = goalEntry(goal);
    const done = { ...(entry.done || {}) };
    done[milestone.id] = !done[milestone.id];
    state.goalState[goal.id] = { ...entry, done };
    saveGoalState();
    renderGoals();
  }

  function deleteCustomGoal(goal) {
    state.customGoals = (state.customGoals || []).filter((item) => item.id !== goal.id);
    delete state.goalState[goal.id];
    saveCustomGoals();
    saveGoalState();
    renderGoals();
    toast('Objectif supprimé.', 'ok');
  }

  function confirmGoal(goal) {
    state.goalState[goal.id] = { ...goalEntry(goal), confirmed: true };
    saveGoalState();
    renderGoals();
    toast('Jalons validés : le suivi de progression est actif.', 'ok');
  }

  function formatPercent(value) {
    const number = Number(value) || 0;
    return Number.isInteger(number) ? String(number) : number.toFixed(1);
  }

  function ritualToday() {
    return state.data?.meta?.today || localTodayIso();
  }

  function ritualTotal(id) {
    return window.Rituals ? window.Rituals.total(state.rituals[id]) : 0;
  }

  function ritualTodayCount(id) {
    return window.Rituals
      ? window.Rituals.countToday(state.rituals[id], ritualToday())
      : 0;
  }

  function ritualStreak(id) {
    return window.Rituals
      ? window.Rituals.streak(state.rituals[id], ritualToday())
      : 0;
  }

  function ritualBonusForGoal(goalId) {
    return window.Rituals ? window.Rituals.bonusForGoal(goalId, state.rituals) : 0;
  }

  function saveRituals() {
    try {
      localStorage.setItem(RITUALS_KEY, JSON.stringify(state.rituals));
    } catch {
      /* stockage indisponible */
    }
  }

  function changeRitual(id, delta) {
    if (!window.Rituals) return;
    const today = ritualToday();
    const next =
      delta >= 0
        ? window.Rituals.addOne(state.rituals[id], today)
        : window.Rituals.removeOne(state.rituals[id], today);
    state.rituals[id] = next;
    saveRituals();
    // Progression recalculée tout de suite, sans recharger la page.
    renderRituals();
    renderGoals();
  }

  function ritualActions(id) {
    const count = ritualTodayCount(id);
    const add = h(
      'button',
      { type: 'button', class: 'btn btn-primary btn-small ritual-add' },
      'Fait +1'
    );
    add.addEventListener('click', () => changeRitual(id, 1));
    const undo = h(
      'button',
      {
        type: 'button',
        class: 'btn btn-ghost btn-small ritual-undo',
        'aria-label': 'Retirer un passage d’aujourd’hui',
        title: 'Retirer un passage d’aujourd’hui',
      },
      '−'
    );
    undo.addEventListener('click', () => changeRitual(id, -1));
    undo.disabled = count <= 0;
    return h('div', { class: 'ritual-actions' }, add, undo);
  }

  function renderRituals() {
    const el = els.ritualsPanel;
    if (!el || !window.Rituals) return;
    clear(el);
    el.hidden = false;
    el.append(h('h3', { class: 'section-title' }, 'Rituels anti-surcharge'));
    el.append(
      h(
        'p',
        { class: 'fine-print' },
        'Chaque passage compte. Tu peux en faire plusieurs par jour : le compteur s’additionne.'
      )
    );
    const next = allGoals()
      .filter((goal) => goalConfirmed(goal))
      .map((goal) => ({ goal, milestone: nextGoalMilestone(goal) }))
      .find((item) => item.milestone);
    if (next) {
      el.append(
        h(
          'p',
          { class: 'goal-next' },
          `Micro-action possible : ${next.milestone.title} (${next.goal.title})`
        )
      );
    }
    const list = h('div', { class: 'ritual-list' });
    for (const ritual of window.Rituals.UNIVERSAL) {
      const count = ritualTodayCount(ritual.id);
      list.append(
        h(
          'div',
          { class: 'ritual-row' },
          h(
            'div',
            { class: 'ritual-body' },
            h('span', { class: 'ritual-title' }, ritual.title),
            h('span', { class: 'ritual-detail' }, ritual.detail)
          ),
          h(
            'div',
            { class: 'ritual-stats' },
            h('span', { class: 'ritual-count' }, `Aujourd’hui ×${count}`),
            h('span', { class: 'ritual-streak' }, `🔥 ${ritualStreak(ritual.id)} j`)
          ),
          ritualActions(ritual.id)
        )
      );
    }
    el.append(list);
  }

  function renderGoalRitual(goal) {
    if (!window.Rituals) return null;
    const ritual = window.Rituals.goalCardRitual(goal.id);
    if (!ritual) return null;
    const count = ritualTodayCount(ritual.id);
    const total = ritualTotal(ritual.id);
    return h(
      'div',
      { class: 'goal-ritual' },
      h(
        'div',
        { class: 'goal-ritual-body' },
        h('span', { class: 'goal-ritual-title' }, `＋ ${ritual.title}`),
        h(
          'span',
          { class: 'goal-ritual-detail' },
          `${ritual.detail} · aujourd’hui ×${count}${total !== count ? ` · total ×${total}` : ''}`
        )
      ),
      ritualActions(ritual.id)
    );
  }

  function renderGoalProposal(proposal, draft) {
    const el = els.goalProposal;
    if (!el) return;
    clear(el);
    el.hidden = false;
    el.append(h('h4', {}, 'Jalons proposés par l’IA'));
    if (proposal.summary) {
      el.append(h('p', { class: 'goal-desc' }, proposal.summary));
    }
    const list = h('div', { class: 'goal-proposal-list' });
    for (const milestone of proposal.milestones || []) {
      const steps = Array.isArray(milestone.steps) ? milestone.steps : [];
      list.append(
        h(
          'div',
          { class: 'goal-proposal-row' },
          h('span', { class: 'goal-proposal-title' }, milestone.title),
          h(
            'span',
            { class: 'goal-proposal-meta' },
            `${milestone.weight} %${steps.length ? ` · ${steps.length} étapes` : ''}`
          )
        )
      );
    }
    el.append(list);
    const create = h(
      'button',
      { type: 'button', class: 'btn btn-primary btn-small' },
      'Créer cet objectif'
    );
    create.addEventListener('click', () => createCustomGoal(draft, proposal.milestones));
    el.append(create);
  }

  function createCustomGoal(draft, milestones) {
    const id = `custom-${Date.now()}`;
    const goal = {
      id,
      title: draft.title,
      description: draft.description || null,
      deadline: draft.deadline || null,
      sources: draft.sources || [],
      confirmed: true,
      custom: true,
      milestones: (milestones || []).map((milestone, index) => ({
        id: `m-${index + 1}`,
        title: milestone.title,
        weight: milestone.weight,
        type: 'manual',
        steps: (milestone.steps || []).map((step, stepIndex) => ({
          id: step.id || `step-${stepIndex + 1}`,
          title: step.title,
        })),
      })),
    };
    state.customGoals = [...(state.customGoals || []), goal];
    state.goalState[id] = { confirmed: true, done: {}, steps: {} };
    saveCustomGoals();
    saveGoalState();
    if (els.goalTitle) els.goalTitle.value = '';
    if (els.goalDesc) els.goalDesc.value = '';
    if (els.goalDeadline) els.goalDeadline.value = '';
    if (els.goalSources) els.goalSources.value = '';
    if (els.goalProposal) {
      els.goalProposal.hidden = true;
      clear(els.goalProposal);
    }
    renderGoals();
    toast('Objectif créé avec ses jalons.', 'ok');
  }

  async function proposeGoal() {
    const title = (els.goalTitle?.value || '').trim();
    if (!title) {
      toast('Donne un titre à l’objectif.', 'error');
      return;
    }
    const draft = {
      title,
      description: (els.goalDesc?.value || '').trim(),
      deadline: els.goalDeadline?.value || '',
      sources: (els.goalSources?.value || '')
        .split(/[\n,]+/)
        .map((source) => source.trim())
        .filter(Boolean),
    };
    const btn = els.goalPropose;
    btn.disabled = true;
    const original = btn.textContent;
    btn.textContent = 'L’IA réfléchit…';
    try {
      const result = await apiJson('/api/goals/propose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify(draft),
      });
      renderGoalProposal(result, draft);
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      toast(error.message || 'Proposition de jalons impossible.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = original;
    }
  }

  function renderGoals() {
    const el = els.goalsPanel;
    if (!el) return;
    renderRituals();
    const goals = allGoals();
    clear(el);
    if (goals.length === 0) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.append(h('h3', { class: 'section-title' }, 'Objectifs & jalons'));
    const partials = Object.entries(state.partialCompletions || {});
    if (partials.length > 0) {
      const note = h('div', { class: 'partial-note' });
      note.append(
        h(
          'p',
          {},
          `${partials.length} tâche(s) partielle(s) exclue(s) des jalons : ${
            partials
              .map(([, value]) => value.title || 'tâche terminée')
              .slice(0, 3)
              .join(', ')
          }`
        )
      );
      const clear = h(
        'button',
        { type: 'button', class: 'btn btn-ghost btn-small' },
        'Réintégrer ces tâches'
      );
      clear.addEventListener('click', () => {
        state.partialCompletions = {};
        savePartialCompletions();
        loadGoals();
      });
      note.append(clear);
      el.append(note);
    }
    for (const goal of goals) {
      const confirmed = goalConfirmed(goal);
      const progress = goalProgress(goal);
      const next = nextGoalMilestone(goal);
      const card = h('div', { class: 'goal-card' });
      card.append(
        h(
          'div',
          { class: 'goal-head' },
          h('span', { class: 'goal-title' }, goal.title),
          h(
            'span',
            { class: 'goal-percent' },
            confirmed
              ? `${Number.isInteger(progress) ? progress : progress.toFixed(1)} %`
              : 'À valider'
          )
        )
      );
      if (goal.description) {
        card.append(h('p', { class: 'goal-desc' }, goal.description));
      }
      const pace = goal.adaptive_pace || goal.pace || null;
      if (pace) {
        const value = Number(pace.current ?? pace.value);
        const base = Number(pace.base);
        if (Number.isFinite(value) && value > 0) {
          card.append(
            h(
              'p',
              { class: 'goal-pace' },
              base && value !== base
                ? `Rythme adapté : ${value} ${pace.unit || ''}/jour (objectif de départ ${base}).`
                : `Rythme : ${value} ${pace.unit || ''}/jour.`
            )
          );
          if (pace.paused_until) {
            card.append(
              h('p', { class: 'goal-desc' }, `⏸ En pause jusqu’au ${formatDate(pace.paused_until)}.`)
            );
          }
          if (base && value !== base) {
            card.append(
              h(
                'button',
                {
                  type: 'button',
                  class: 'btn btn-ghost btn-small',
                  onclick: () => resetAdaptiveGoal(goal.id),
                },
                'Revenir à l’objectif de départ'
              )
            );
          }
        }
      }
      if (
        goal.id === 'itheorie' &&
        state.itheorie?.metrics &&
        state.itheorie.metrics.readiness !== null
      ) {
        const m = state.itheorie.metrics;
        card.append(
          h(
            'p',
            { class: 'goal-pace' },
            `iTheorie : ${itheoriePercent(m.readiness)} % / ${m.target} % · catalogue ${itheoriePercent(
              m.catalogue_pct
            )} % · derniers tests ${itheoriePercent(m.last_five_average)} %`
          )
        );
        card.append(
          h(
            'button',
            {
              type: 'button',
              class: 'btn btn-secondary btn-small',
              onclick: () => setScreen('itheorie'),
            },
            '📷 Voir / mettre à jour iTheorie'
          )
        );
      }
      const ritualRow = renderGoalRitual(goal);
      if (ritualRow) card.append(ritualRow);
      if (goal.deadline) {
        card.append(h('p', { class: 'goal-desc' }, `Échéance : ${formatDate(goal.deadline)}`));
      }
      if (Array.isArray(goal.sources) && goal.sources.length > 0) {
        const sources = h('p', { class: 'goal-sources' });
        for (const source of goal.sources.slice(0, 5)) {
          if (!/^https?:\/\//i.test(source)) continue;
          sources.append(
            h(
              'a',
              { href: source, target: '_blank', rel: 'noreferrer' },
              source.replace(/^https?:\/\//i, '').slice(0, 60)
            ),
            ' '
          );
        }
        if (sources.childNodes.length > 0) card.append(sources);
      }
      card.append(
        h(
          'div',
          { class: 'goal-progress' },
          h('div', {
            class: 'goal-progress-fill',
            style: `width:${confirmed ? progress : 0}%`,
          })
        )
      );
      const ritualBonus = ritualBonusForGoal(goal.id);
      if (confirmed && ritualBonus > 0) {
        card.append(
          h(
            'p',
            { class: 'goal-ritual-bonus-line' },
            `Dont +${formatPercent(ritualBonus)} % grâce aux micro-rituels.`
          )
        );
      }
      if (!confirmed) {
        card.append(
          h(
            'p',
            { class: 'fine-print' },
            'Proposition de jalons. Valide pour activer le suivi et les suggestions liées.'
          )
        );
        const validate = h(
          'button',
          { type: 'button', class: 'btn btn-primary btn-small' },
          'Valider ces jalons'
        );
        validate.addEventListener('click', () => confirmGoal(goal));
        card.append(validate);
      }

      const list = h('div', { class: 'goal-milestones' });
      for (const milestone of goal.milestones || []) {
        let done = goalMilestoneDone(goal, milestone);
        const auto = milestone.type === 'completed_tasks';
        const steps = Array.isArray(milestone.steps) ? milestone.steps : [];
        const entry = goalEntry(goal);
        const stepDoneCount = steps.filter((step) =>
          window.GoalProgress.stepDone(entry, milestone, step)
        ).length;
        let meta = auto
          ? `${milestone.completed_count || 0}/${milestone.count} tâche(s) · ${milestone.weight} %`
          : steps.length > 0
            ? `${stepDoneCount}/${steps.length} étape(s) · ${milestone.weight} %`
            : `${milestone.weight} %`;
        let computed = false;
        if (goal.id === 'itheorie') {
          const itheorieState = itheorieMilestoneState(milestone.id);
          if (itheorieState) {
            done = itheorieState.done;
            meta = itheorieState.meta;
            computed = true;
          }
        }
        const row = h(
          'div',
          { class: `goal-milestone${done ? ' is-done' : ''}` },
          h('span', { class: 'goal-milestone-title' }, `${done ? '✓ ' : ''}${milestone.title}`),
          h('span', { class: 'goal-milestone-meta' }, meta)
        );

        if (steps.length > 0 && confirmed) {
          const stepList = h('div', { class: 'goal-steps' });
          for (const step of steps) {
            const stepDone = window.GoalProgress.stepDone(entry, milestone, step);
            const stepBtn = h(
              'button',
              {
                type: 'button',
                class: `goal-step${stepDone ? ' is-done' : ''}`,
              },
              `${stepDone ? '✓' : '○'} ${step.title}`
            );
            stepBtn.addEventListener('click', () => toggleGoalStep(goal, milestone, step));
            stepList.append(stepBtn);
          }
          row.append(stepList);
        } else if (!auto && confirmed && !computed) {
          const btn = h(
            'button',
            { type: 'button', class: 'btn btn-ghost btn-small' },
            done ? 'Annuler' : 'Marquer fait'
          );
          btn.addEventListener('click', () => toggleGoalMilestone(goal, milestone));
          row.append(btn);
        }
        list.append(row);
      }
      card.append(list);
      if (confirmed && next) {
        card.append(h('p', { class: 'goal-next' }, `Prochain jalon : ${next.title}`));
      }
      if (goal.custom) {
        const remove = h(
          'button',
          { type: 'button', class: 'btn btn-ghost btn-small goal-remove' },
          'Supprimer cet objectif'
        );
        remove.addEventListener('click', () => deleteCustomGoal(goal));
        card.append(remove);
      }
      el.append(card);
    }
  }

  function restoreDayPlan(date) {
    const plan = loadDayPlans()[date];
    if (!plan || !plan.data) return null;
    return plan;
  }

  function localTodayIso() {
    const now = new Date();
    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');
  }

  function loadScheduleSettings() {
    const api = window.ScheduleSettings;
    const today = localTodayIso();
    try {
      if (!api) throw new Error('schedule-settings indisponible');
      const parsed = JSON.parse(localStorage.getItem(SCHEDULE_KEY) || '{}');
      const normalized = api.normalize(parsed, today);
      state.scheduleBase = normalized.base;
      state.scheduleDay = normalized.day;
      return normalized.settings;
    } catch {
      const fallback = {
        phoneStart: '09:00',
        otherStart: '11:00',
        end: '17:00',
        breakMinutes: 10,
        lunchStart: '12:00',
        lunchEnd: '13:00',
      };
      state.scheduleBase = {
        phoneStart: fallback.phoneStart,
        otherStart: fallback.otherStart,
      };
      state.scheduleDay = today;
      return fallback;
    }
  }

  function saveScheduleSettings() {
    try {
      if (!window.ScheduleSettings) return;
      localStorage.setItem(
        SCHEDULE_KEY,
        JSON.stringify(
          window.ScheduleSettings.serialize(
            state.scheduleSettings,
            state.scheduleBase,
            state.scheduleDay || localTodayIso()
          )
        )
      );
    } catch {
      /* stockage indisponible */
    }
  }

  function syncScheduleInputs() {
    if (els.dayStart) els.dayStart.value = state.scheduleSettings.phoneStart;
    if (els.dayOtherStart) els.dayOtherStart.value = state.scheduleSettings.otherStart;
    if (els.dayEnd) els.dayEnd.value = state.scheduleSettings.end;
    if (els.dayBreak) els.dayBreak.value = String(state.scheduleSettings.breakMinutes);
    if (els.dayLunchStart) els.dayLunchStart.value = state.scheduleSettings.lunchStart;
    if (els.dayLunchEnd) els.dayLunchEnd.value = state.scheduleSettings.lunchEnd;
  }

  /** Au premier chargement du jour, cale les débuts sur l'heure actuelle. */
  function adjustStartTimesToNow() {
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    const rounded = Math.ceil(minutes / 5) * 5;
    const end = parseClock(state.scheduleSettings.end, 17 * 60);
    if (rounded >= end) return false;

    const phone = Math.max(parseClock(state.scheduleSettings.phoneStart, 9 * 60), rounded);
    const other = Math.max(parseClock(state.scheduleSettings.otherStart, 11 * 60), rounded);
    const nextPhone = formatClock(phone);
    const nextOther = formatClock(other);
    const changed =
      nextPhone !== state.scheduleSettings.phoneStart ||
      nextOther !== state.scheduleSettings.otherStart;

    state.scheduleSettings.phoneStart = nextPhone;
    state.scheduleSettings.otherStart = nextOther;
    // Volontairement non sauvegardé : ce calage est propre à la journée en
    // cours. La préférence de base reste intacte pour les jours suivants.
    syncScheduleInputs();
    return changed;
  }

  function readScheduleInputs({ startChanged = false } = {}) {
    const breakMinutes = Number(els.dayBreak?.value);
    state.scheduleSettings = {
      phoneStart: els.dayStart?.value || '09:00',
      otherStart: els.dayOtherStart?.value || '11:00',
      end: els.dayEnd?.value || '17:00',
      breakMinutes: Number.isFinite(breakMinutes)
        ? Math.min(120, Math.max(0, Math.round(breakMinutes)))
        : 10,
      lunchStart: els.dayLunchStart?.value || '12:00',
      lunchEnd: els.dayLunchEnd?.value || '13:00',
    };
    // Seul un changement explicite des heures de début devient la base des
    // jours suivants. Modifier la pause ne doit pas figer l'heure calée
    // automatiquement pour aujourd'hui.
    if (startChanged) {
      state.scheduleBase = {
        phoneStart: state.scheduleSettings.phoneStart,
        otherStart: state.scheduleSettings.otherStart,
      };
    }
    state.scheduleDay = localTodayIso();
    saveScheduleSettings();
  }

  function loadReminderPlans() {
    try {
      const parsed = JSON.parse(localStorage.getItem(REMINDERS_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveReminderPlans() {
    try {
      localStorage.setItem(REMINDERS_KEY, JSON.stringify(state.reminderPlans));
    } catch {
      /* stockage indisponible */
    }
  }

  function loadIgnoredProposals() {
    try {
      return new Set(JSON.parse(localStorage.getItem(IGNORED_KEY) || '[]'));
    } catch {
      return new Set();
    }
  }

  function saveIgnoredProposals() {
    try {
      localStorage.setItem(IGNORED_KEY, JSON.stringify([...state.ignored]));
    } catch {
      /* stockage indisponible : on continue sans persister */
    }
  }

  const CHECKIN_KEY = 'todoist-triage:checkins';

  function loadCheckins() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CHECKIN_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  const FEEDBACK_KEY = 'todoist-triage:feedback';
  const WINDOW_DAYS = { tomorrow: 1, this_week: 4, next_week: 10, weekend: 5 };

  function loadFeedback() {
    try {
      const parsed = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveFeedback() {
    try {
      localStorage.setItem(FEEDBACK_KEY, JSON.stringify(state.feedback));
    } catch {
      /* stockage indisponible */
    }
  }

  function feedbackList() {
    return Object.entries(state.feedback).map(([taskId, entry]) => ({ taskId, ...entry }));
  }

  function recordFeedback(taskId, entry) {
    state.feedback[taskId] = { ...entry, at: new Date().toISOString() };
    saveFeedback();
  }

  /** La réponse donnée bloque-t-elle cette proposition pour la date visée ? */
  function feedbackBlocks(proposal, forDate) {
    const id = proposal?.target?.id;
    const entry = state.feedback[id];
    if (!entry) return false;

    const isDefer = proposal.type === 'set_due_date' && proposal.move === true;
    const isSplit = proposal.type === 'split_task';
    const isRename = proposal.type === 'rename_task';
    const isCleanup = proposal.type === 'delete_task' || proposal.type === 'archive_project';

    // « Jamais » généraux, toutes propositions confondues.
    if (entry.kind === 'place' && (entry.reason === 'never' || entry.window === 'never')) return true;
    if (entry.kind === 'split' && entry.alt === 'delete') return true;
    if (entry.kind === 'rename' && entry.reason === 'useless') return true;

    if (isCleanup) return entry.kind === 'cleanup';
    if (isSplit) {
      return entry.kind === 'split' && ['already_split', 'single', 'too_many'].includes(entry.reason);
    }
    if (isRename) return entry.kind === 'rename';
    if (isDefer) {
      // « Je la garde aujourd'hui » → plus aucun report proposé pour cette tâche.
      return entry.kind === 'defer' && entry.reason !== 'can_wait';
    }

    // Ajouts : report éventuel (« pas avant telle date »).
    const days = WINDOW_DAYS[entry.window];
    if (typeof days === 'number') {
      const today = state.data?.meta?.today;
      if (today && (forDate || today) < addDaysIso(today, days)) return true;
    }
    if (entry.scope === 'always' && ['done', 'not_priority'].includes(entry.reason)) return true;
    return false;
  }

  /** Type de questionnaire adapté à la proposition. */
  function kindForProposal(proposal) {
    if (!proposal) return 'place';
    if (proposal.type === 'delete_task' || proposal.type === 'archive_project') return 'cleanup';
    if (proposal.type === 'split_task') return 'split';
    if (proposal.type === 'rename_task') return 'rename';
    if (proposal.type === 'set_due_date' && proposal.move) return 'defer';
    return 'place';
  }

  function saveCheckins() {
    try {
      localStorage.setItem(CHECKIN_KEY, JSON.stringify(state.checkins));
    } catch {
      /* stockage indisponible */
    }
  }

  function getCheckin(date) {
    const stored = state.checkins[date];
    if (stored && typeof stored === 'object') return stored;
    return { ...state.checkinDefaults };
  }

  function setCheckin(date, answers) {
    state.checkins[date] = answers;
    saveCheckins();
  }

  const shortDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
  const shortDateYear = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const longDate = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // ---------------------------------------------------------------------------
  // Petites aides DOM
  // ---------------------------------------------------------------------------

  function appendChildren(element, children) {
    for (const child of children.flat(Infinity)) {
      if (child === null || child === undefined || child === false) continue;
      if (child instanceof Node) element.append(child);
      else element.append(document.createTextNode(String(child)));
    }
  }

  function h(tag, attrs = {}, ...children) {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
      if (value === null || value === undefined || value === false) continue;
      if (key === 'class') element.className = value;
      else if (key === 'text') element.textContent = value;
      else if (key === 'dataset') {
        for (const [dataKey, dataValue] of Object.entries(value)) {
          if (dataValue !== null && dataValue !== undefined) element.dataset[dataKey] = dataValue;
        }
      } else if (key.startsWith('on') && typeof value === 'function') {
        element.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (key === 'style') {
        // CSP `style-src 'self'` bloque setAttribute('style'), mais pas le
        // CSSOM : on applique donc les styles dynamiques via cssText.
        element.style.cssText = String(value);
      } else if (value === true) {
        element.setAttribute(key, '');
      } else {
        element.setAttribute(key, String(value));
      }
    }
    appendChildren(element, children);
    return element;
  }

  function clear(element) {
    element.replaceChildren();
  }

  function colorClass(color) {
    return TODOIST_COLORS.has(color) ? `color-${color}` : 'color-grey';
  }

  // ---------------------------------------------------------------------------
  // Dates
  // ---------------------------------------------------------------------------

  function isoToLocalDate(iso) {
    return new Date(`${iso}T12:00:00`);
  }

  function addDaysIso(iso, days) {
    const date = new Date(`${iso}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }

  function formatDate(iso) {
    if (!iso) return '';
    const today = state.data?.meta?.today;
    if (today && iso === today) return "aujourd'hui";
    if (today && iso === addDaysIso(today, 1)) return 'demain';
    if (today && iso === addDaysIso(today, -1)) return 'hier';
    const date = isoToLocalDate(iso);
    if (Number.isNaN(date.getTime())) return iso;
    const sameYear = today ? iso.slice(0, 4) === today.slice(0, 4) : true;
    return sameYear ? shortDate.format(date) : shortDateYear.format(date);
  }

  function formatTodayLabel(iso) {
    const date = isoToLocalDate(iso);
    if (Number.isNaN(date.getTime())) return '';
    const label = longDate.format(date);
    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  function formatTime(isoString, timeZone) {
    if (!isoString) return '';
    try {
      return new Intl.DateTimeFormat('fr-FR', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(isoString));
    } catch {
      return '';
    }
  }

  // ---------------------------------------------------------------------------
  // Réseau
  // ---------------------------------------------------------------------------

  async function apiJson(url, options = {}) {
    let response;
    try {
      response = await fetch(url, {
        ...options,
        headers: { Accept: 'application/json', ...(options.headers || {}) },
      });
    } catch {
      const error = new Error('Connexion au serveur impossible.');
      error.code = 'NETWORK_ERROR';
      throw error;
    }

    if (response.status === 401) {
      window.location.replace('/login');
      const error = new Error('Session expirée.');
      error.code = 'SESSION_REQUIRED';
      throw error;
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error(payload?.error?.message || `Erreur ${response.status}.`);
      error.code = payload?.error?.code || 'HTTP_ERROR';
      error.hint = payload?.error?.hint || null;
      error.retryAfter = payload?.error?.retry_after || null;
      throw error;
    }
    return payload;
  }

  // ---------------------------------------------------------------------------
  // Chargement et états
  // ---------------------------------------------------------------------------

  function setLoading(loading) {
    state.loading = loading;
    els.refreshBtn.disabled = loading;
    els.refreshBtn.classList.toggle('is-spinning', loading);
  }

  function showError(error) {
    els.loading.hidden = true;
    els.content.hidden = true;
    els.errorPanel.hidden = false;

    const titles = {
      CONFIG_MISSING: 'Configuration serveur incomplète',
      TODOIST_AUTH: 'Token Todoist refusé',
      TODOIST_FORBIDDEN: 'Accès Todoist refusé',
      RATE_LIMITED: 'Quota Todoist atteint',
      NETWORK_ERROR: 'Réseau indisponible',
      TODOIST_UPSTREAM: 'Todoist est indisponible',
      TODOIST_BAD_RESPONSE: 'Réponse Todoist illisible',
    };
    els.errorTitle.textContent = titles[error.code] || 'Impossible de lire Todoist';
    els.errorMessage.textContent = error.message || 'Erreur inconnue.';
    if (error.hint) {
      els.errorHint.textContent = error.hint;
      els.errorHint.hidden = false;
    } else {
      els.errorHint.hidden = true;
    }
  }

  async function load({ force = false, silent = false } = {}) {
    if (state.loading) return;
    setLoading(true);
    if (!silent) {
      els.errorPanel.hidden = true;
      els.content.hidden = true;
      els.loading.hidden = false;
    }

    try {
      const data = await apiJson(`/api/overview${force ? '?refresh=1' : ''}`);
      state.data = data;
      // Un rafraîchissement complet repart de l'analyse normale.
      if (force) state.cleanup = { depth: 0, scan: null, loading: false };
      render();
      ensureDefaultDay();
      loadGoals();
      loadReview();
      loadItheorie();
      if (state.screen === 'order') refreshOrderStartTimes();
      els.loading.hidden = true;
      els.content.hidden = false;
      if (force && !silent) toast('Données rafraîchies depuis Todoist.', 'ok');
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      if (silent) toast(error.message || 'Rechargement impossible.', 'error');
      else showError(error);
    } finally {
      setLoading(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Rendu principal
  // ---------------------------------------------------------------------------

  function render() {
    const { meta, summary, warnings } = state.data;
    document.title = `Triage · ${formatDate(meta.today)}`;
    els.todayLabel.textContent = formatTodayLabel(meta.today);
    els.syncedAt.textContent = buildSyncLabel(meta);
    els.footerTz.textContent = meta.timezone;
    els.footerVersion.textContent = meta.app_version || '';
    renderWarnings(warnings);
    renderKpis(summary);
    renderReview();
    renderItheorie();
    renderWidget();
    renderPlanner();
    renderWeekRecap();
    renderProposals();
    renderTrash();
    renderInsights();
    renderDiagnosis();
    renderProjects();
  }

  function buildSyncLabel(meta) {
    const time = formatTime(meta.generated_at, meta.timezone);
    const cached = meta.cache?.hit
      ? ` · cache de ${meta.cache.age_seconds}s`
      : '';
    return `Synchronisé à ${time}${cached} · ${meta.timezone}`;
  }

  function renderWarnings(warnings) {
    clear(els.warningsList);
    const unique = [...new Set((warnings || []).filter(Boolean))];
    if (unique.length === 0) {
      els.warningsPanel.hidden = true;
      return;
    }
    for (const warning of unique) els.warningsList.append(h('li', {}, warning));
    els.warningsPanel.hidden = false;
  }

  function renderKpis(summary) {
    clear(els.kpis);
    const cards = [
      {
        label: 'Projets actifs',
        value: summary.projects_total,
        sub: `${summary.sections_total} section(s)`,
      },
      {
        label: 'Tâches actives',
        value: summary.tasks_total,
        sub: `${summary.subtasks_total} sous-tâche(s)`,
      },
      {
        label: 'En retard',
        value: summary.overdue_total,
        sub: 'échéance Todoist dépassée',
        tone: summary.overdue_total > 0 ? 'danger' : null,
      },
      {
        label: "Aujourd'hui",
        value: summary.due_today_total,
        sub:
          summary.title_dates_today > 0
            ? `+ ${summary.title_dates_today} à appliquer depuis le titre`
            : 'échéance du jour',
        tone: summary.due_today_total > 0 ? 'today' : null,
      },
      {
        label: 'Sans échéance',
        value: summary.no_due_total,
        sub: `${summary.title_dates_total} date(s) dans le titre`,
      },
      {
        label: 'Sans activité',
        value: summary.projects_empty + summary.projects_no_progress,
        sub: `${summary.projects_empty} vide(s) · ${summary.projects_no_progress} sans progression`,
      },
    ];

    for (const card of cards) {
      els.kpis.append(
        h(
          'article',
          { class: `kpi${card.tone ? ` kpi-${card.tone}` : ''}` },
          h('span', { class: 'kpi-label' }, card.label),
          h('strong', { class: 'kpi-value' }, card.value),
          h('span', { class: 'kpi-sub' }, card.sub)
        )
      );
    }
  }

  // ---------------------------------------------------------------------------
  // Widget Aujourd'hui
  // ---------------------------------------------------------------------------

  function activeTasks() {
    return state.data.tasks.filter((task) => !task.project_archived);
  }

  function tasksDueOn(date) {
    return activeTasks()
      // Le widget montre les tâches principales ET les préparations du jour
      // (pour pouvoir les voir, les découper ou les préparer à leur tour).
      .filter(
        (task) =>
          task.due_date === date && (!task.parent_id || isPreparationTask(task))
      )
      .sort(
        (a, b) =>
          (b.priority || 0) - (a.priority || 0) ||
          a.display_title.localeCompare(b.display_title, 'fr-FR')
      );
  }

  /** Tâches visibles dans le widget du jour (même filtre). */
  function widgetDayTaskIds(date) {
    const ids = new Set(tasksDueOn(date).map((task) => task.id));
    const today = state.data?.meta?.today;
    if (date === today) {
      for (const task of activeTasks()) {
        if (
          task.is_overdue &&
          task.due_date !== date &&
          (!task.parent_id || isPreparationTask(task))
        ) {
          ids.add(task.id);
        }
      }
    }
    return ids;
  }

  function renderWidget() {
    const tasks = activeTasks();
    const today = state.data.meta.today;
    const focusDate = state.selectedDate || today;
    const isToday = focusDate === today;
    const dayTasks = tasksDueOn(focusDate);
    const overdue = isToday
      ? tasks
          .filter(
            (task) =>
              task.is_overdue &&
              task.due_date !== focusDate &&
              (!task.parent_id || isPreparationTask(task))
          )
          .sort((a, b) => (b.days_overdue || 0) - (a.days_overdue || 0))
      : [];
    const titleOnly = tasks
      .filter((task) => task.date_convention.valid && !task.due_date)
      .sort((a, b) => (a.title_due_date || '').localeCompare(b.title_due_date || '') ||
        a.display_title.localeCompare(b.display_title));
    const conflicts = tasks.filter((task) => task.conflict);

    if (els.widgetTitle) {
      els.widgetTitle.textContent = isToday
        ? 'Le widget « Aujourd’hui »'
        : `Le widget du ${formatTodayLabel(focusDate)}`;
    }

    clear(els.widgetSummary);
    clear(els.widgetLists);

    const stats = [
      {
        tone: dayTasks.length > 0 ? 'ok' : 'muted',
        value: dayTasks.length,
        label: isToday
          ? 'tâche(s) prévue(s) aujourd’hui'
          : `tâche(s) prévue(s) le ${formatDate(focusDate)}`,
      },
      {
        tone: titleOnly.length > 0 ? 'warn' : 'muted',
        value: titleOnly.length,
        label: 'date(s) lue(s) dans le titre, pas encore appliquée(s)',
      },
      {
        tone: conflicts.length > 0 ? 'danger' : 'muted',
        value: conflicts.length,
        label: 'conflit(s) entre titre et échéance',
      },
    ];
    for (const stat of stats) {
      els.widgetSummary.append(
        h(
          'div',
          { class: `widget-stat tone-${stat.tone}` },
          h('strong', {}, stat.value),
          h('span', {}, stat.label)
        )
      );
    }

    // Le clic sur un jour met à jour cette liste : ce sont les tâches du jour
    // sélectionné, pas seulement celles d'aujourd'hui.
    els.widgetLists.append(
      buildListBlock(
        isToday ? 'Visibles aujourd’hui' : `Tâches du ${formatDate(focusDate)}`,
        `${dayTasks.length} tâche(s)`,
        dayTasks.length > 0
          ? dayTasks.slice(0, 12).map((task) => taskLine(task, null, { tools: true }))
          : [
              h(
                'p',
                { class: 'empty-line' },
                isToday
                  ? 'Aucune tâche avec une échéance aujourd’hui.'
                  : 'Aucune tâche prévue ce jour-là.'
              ),
            ],
        'ok'
      )
    );

    if (overdue.length > 0) {
      els.widgetLists.append(
        buildListBlock(
          'En retard (à replacer)',
          `${overdue.length} tâche(s)`,
          overdue.slice(0, 8).map((task) =>
            taskLine(task, `${task.days_overdue || 0} j de retard`, { tools: true })
          ),
          'danger'
        )
      );
    }

    if (titleOnly.length > 0) {
      els.widgetLists.append(
        buildListBlock(
          'Dans le titre, pas encore dans le widget',
          `${titleOnly.length} tâche(s)`,
          titleOnly.slice(0, 8).map((task) =>
            taskLine(task, `${formatDate(task.title_due_date)} · à appliquer`)
          ),
          'warn',
          'Elles n’apparaîtront dans « Aujourd’hui » qu’une fois la date appliquée, dans une itération ultérieure.'
        )
      );
    }

    if (conflicts.length > 0) {
      els.widgetLists.append(
        buildListBlock(
          'Conflits à arbitrer',
          `${conflicts.length} tâche(s)`,
          conflicts.slice(0, 8).map((task) =>
            taskLine(
              task,
              `titre : ${formatDate(task.title_due_date)} / échéance : ${formatDate(task.due_date)}`
            )
          ),
          'danger'
        )
      );
    }

    renderDayOrder();
  }

  const SCREENS = ['today', 'review', 'itheorie', 'tasks', 'order', 'plan', 'goals', 'clean', 'projects'];

  function setScreen(name) {
    if (!SCREENS.includes(name)) return;
    state.screen = name;
    for (const panel of document.querySelectorAll('[data-screen-panel]')) {
      panel.classList.toggle('is-active', panel.dataset.screenPanel === name);
    }
    for (const tab of document.querySelectorAll('[data-screen-tab]')) {
      const active = tab.dataset.screenTab === name;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    }
    const panel = document.querySelector(`[data-screen-panel="${name}"]`);
    if (panel) panel.scrollTop = 0;
    if (name === 'order') refreshOrderStartTimes();
    renderReview();
    renderItheorie();
    if (name === 'review' && !state.review.data && !state.review.loading) loadReview();
    if (name === 'itheorie' && !state.itheorie.data && !state.itheorie.loading) loadItheorie();
    try {
      localStorage.setItem('todoist-triage:screen', name);
    } catch {
      /* stockage indisponible */
    }
  }

  /** Recale les champs Début sur l'heure actuelle quand on ouvre Ordre. */
  function refreshOrderStartTimes() {
    if (currentFocusDate() !== state.data?.meta?.today) return;
    if (adjustStartTimesToNow() && els.dayOrderHint) {
      els.dayOrderHint.textContent = 'Début recalé sur l’heure actuelle.';
    }
  }

  function currentFocusDate() {
    return state.selectedDate || state.data?.meta?.today || null;
  }

  async function loadDayOrder() {
    const date = currentFocusDate();
    if (!date || state.dayOrder.loading) return;
    if (state.reportQueueSize > 0) {
      toast('Reports en cours — attends la fin avant de réorganiser.', 'error');
      return;
    }
    const pendingTimes = pendingTimeConfirmations(date);
    if (pendingTimes.length > 0) {
      setScreen('order');
      renderTimeConfirm();
      toast('Confirme d’abord les horaires déjà présents ci-dessus.', 'error');
      return;
    }
    // Si la page est restée ouverte, on recale le début sur l'heure actuelle
    // avant de calculer l'ordre : les champs ne doivent jamais rester en retard.
    if (date === state.data?.meta?.today && adjustStartTimesToNow() && els.dayOrderHint) {
      els.dayOrderHint.textContent = 'Début recalculé à l’heure actuelle.';
    }
    const alreadyLoaded = state.dayOrder.data?.date === date;
    state.dayOrder = {
      date,
      loading: true,
      error: null,
      data: null,
      mode: state.dayOrder.mode || 'execution',
      variantTouched: false,
    };
    renderDayOrder();

    try {
      const result = await apiJson('/api/day/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({
          date,
          force: alreadyLoaded,
          refresh: true,
          soft: Boolean(els.softMode?.checked),
          instruction: (els.orderNote?.value || '').trim().slice(0, 500),
          ...state.scheduleSettings,
        }),
      });
      if (result.schedule) {
        state.scheduleSettings = result.schedule;
        saveScheduleSettings();
        syncScheduleInputs();
      }
      state.dayOrder.data = result;
      state.dayOrder.loading = false;
      state.dayOrder.mode = 'execution';
      if (els.dayOrderHint) {
        els.dayOrderHint.textContent = 'Priorité et ordre d’exécution.';
      }
      // Journée trop chargée : on garde d'abord les tâches importantes.
      if (
        Array.isArray(result.postpone) &&
        result.postpone.length > 0 &&
        !state.dayOrder.variantTouched &&
        (result.variants || []).some((item) => item.key === 'priorite')
      ) {
        state.dayOrder.variant = 'priorite';
        if (els.dayOrderHint) {
          els.dayOrderHint.textContent =
            'Journée trop chargée : ordre Priorité sélectionné, reports proposés plus bas.';
        }
      }
      saveDayPlan(date, result, state.dayOrder.variant);
      renderDayOrder();

      const selectedVariant =
        (result.variants || []).find((item) => item.key === state.dayOrder.variant) ||
        (result.variants || [])[0] ||
        null;
      // Inscrit les horaires dans les titres Todoist.
      await applyPlanTimes(date, selectedVariant);
      setScreen('order');
      toast('Ordre de la journée prêt, heures ajoutées aux échéances.', 'ok');

      // Le plan est maintenant figé ; si des rappels sont actifs, on les recale
      // uniquement parce que l'utilisateur vient de réorganiser.
      if (state.reminderPlans[date]) {
        await applyReminders({
          date,
          variant: state.dayOrder.variant,
          settings: result.schedule || state.scheduleSettings,
          silent: true,
          items: selectedVariant
            ? selectedVariant.items
                .filter((item) => item.start && item.end && !item.prep)
                .map((item) => ({
                  taskId: item.id,
                  date,
                  time: item.start,
                }))
            : null,
        });
      }
      if (els.dayOrder && typeof els.dayOrder.scrollIntoView === 'function') {
        els.dayOrder.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      state.dayOrder.loading = false;
      state.dayOrder.error = error.message || 'Impossible d’ordonner la journée.';
      renderDayOrder();
    }
  }

  /**
   * Recalcule l'ordre sans IA à partir des tâches actuelles. Utilisé après un
   * report ou quand le plan enregistré ne correspond plus au widget.
   */
  async function rebuildDayOrder({ applyTimes = false, silent = true } = {}) {
    const date = currentFocusDate();
    if (!date || state.dayOrder.rebuilding) return;
    state.dayOrder.rebuilding = true;
    try {
      const result = await apiJson('/api/day/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({
          date,
          force: true,
          ai: false,
          soft: Boolean(els.softMode?.checked),
          ...state.scheduleSettings,
        }),
      });
      if (!result?.ok) return;

      state.dayOrder.data = result;
      state.dayOrder.loading = false;
      state.dayOrder.error = null;
      state.dayOrder.variantTouched = false;
      state.dayOrder.variant = (result.variants || []).some(
        (variant) => variant.key === 'priorite'
      )
        ? 'priorite'
        : state.dayOrder.variant;
      if (result.schedule) {
        state.scheduleSettings = result.schedule;
        saveScheduleSettings();
        syncScheduleInputs();
      }
      saveDayPlan(date, result, state.dayOrder.variant);
      renderDayOrder();

      const variant =
        (result.variants || []).find((item) => item.key === state.dayOrder.variant) ||
        (result.variants || [])[0] ||
        null;
      if (applyTimes && variant) {
        await applyPlanTimes(date, variant);
      }
      if (variant) {
        scheduleReminderSync(date, variant, result.schedule || state.scheduleSettings);
      }
      if (!silent) toast('Ordre recalculé pour rester cohérent.', 'ok');
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      if (!silent) toast(error.message || 'Recalcul de l’ordre impossible.', 'error');
    } finally {
      state.dayOrder.rebuilding = false;
    }
  }

  async function applyReminders({
    date,
    variant,
    clear = false,
    silent = false,
    settings = null,
    items = null,
  }) {
    if (state.remindersBusy) return;
    state.remindersBusy = true;
    const plan = state.reminderPlans[date];
    const known = plan && Array.isArray(plan.mapping) ? plan.mapping : [];
    // Manuel : on utilise les horaires affichés. Auto-refresh : ceux du plan.
    const usedSettings = settings || state.scheduleSettings;
    const payload = { date, variant, known, clear, ...usedSettings };
    if (Array.isArray(items)) payload.items = items;

    try {
      const result = await apiJson('/api/day/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify(payload),
      });

      if (clear) {
        delete state.reminderPlans[date];
      } else {
        state.reminderPlans[date] = {
          variant: result.variant || variant,
          mapping: Array.isArray(result.mapping) ? result.mapping : [],
          settings: usedSettings,
          updatedAt: new Date().toISOString(),
        };
      }
      saveReminderPlans();
      renderDayOrder();

      if (!silent) {
        if (result.errors && result.errors.length > 0) {
          toast(
            `Rappels partiellement créés (${result.errors.length} erreur(s)).`,
            'error'
          );
        } else if (clear) {
          toast('Rappels Todoist désactivés pour cette journée.', 'ok');
        } else {
          toast(
            `Rappels actifs : ${result.created || 0} créé(s), ${result.reused || 0} déjà en place.`,
            'ok'
          );
        }
      }
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      if (!silent) toast(error.message || 'Impossible de créer les rappels.', 'error');
    } finally {
      state.remindersBusy = false;
    }
  }

  async function refreshActiveReminders(date) {
    const plan = state.reminderPlans[date];
    if (!plan) return;
    await applyReminders({
      date,
      variant: plan.variant,
      settings: plan.settings || state.scheduleSettings,
      silent: true,
    });
  }

  /** Prévisualisation locale immédiate pendant que l'IA calcule. */
  function localDayOrderTasks(date) {
    const today = state.data?.meta?.today;
    const list = activeTasks().filter(
      (task) =>
        (!task.parent_id || isPreparationTask(task)) &&
        (task.due_date === date ||
          (date === today && task.is_overdue && task.due_date !== date))
    );
    return list
      .sort(
        (a, b) =>
          (b.priority || 1) - (a.priority || 1) ||
          Number(b.is_overdue) - Number(a.is_overdue) ||
          (a.display_title || '').localeCompare(b.display_title || '', 'fr-FR')
      )
      .slice(0, 12)
      .map((task) => {
        const parent = task.parent_id
          ? (state.data?.tasks || []).find((item) => item.id === task.parent_id)
          : null;
        return {
          id: task.id,
          title: task.display_title || task.content,
          priority_label: task.priority_label,
          size: null,
          overdue: Boolean(task.is_overdue),
          is_prep: isPreparationTask(task),
          parent_title: parent ? cleanTaskTitle(parent) : null,
        };
      });
  }

  function parseClock(value, fallback) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(String(value || ''));
    if (!match) return fallback;
    return Number(match[1]) * 60 + Number(match[2]);
  }

  function formatClock(minutes) {
    const value = Math.max(0, Math.round(minutes));
    return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
  }

  /** Recalcule les horaires d'un plan après un déplacement manuel. */
  function recalcVariant(variant, settings, tasks = null) {
    const phoneStart = parseClock(settings?.phoneStart, 9 * 60);
    const otherStart = parseClock(settings?.otherStart, 11 * 60);
    const dayEnd = parseClock(settings?.end, 17 * 60);
    const lunchStart = parseClock(settings?.lunchStart, 12 * 60);
    const lunchEnd = parseClock(settings?.lunchEnd, 13 * 60);
    const breakMinutes = Number.isFinite(Number(settings?.breakMinutes))
      ? Math.max(0, Number(settings.breakMinutes))
      : 10;
    const taskList = tasks || state.dayOrder.data?.tasks || [];
    const itemIds = new Set(variant.items.map((item) => item.id));
    const parentIds = new Set(
      taskList
        .filter((task) => itemIds.has(task.id) && task.parent_id && itemIds.has(task.parent_id))
        .map((task) => task.parent_id)
    );

    let cursor = null;
    let lastEnd = null;
    let overflow = 0;
    let stopped = false;
    const starts = [];
    const ends = [];

    for (const item of variant.items) {
      // Tâche contenant des sous-tâches : pas de créneau propre, elle finit
      // avec la dernière sous-tâche.
      if (parentIds.has(item.id)) {
        if (stopped || lastEnd === null) {
          item.start = null;
          item.end = null;
          item.unscheduled = true;
          item.overflow = true;
          item.container = true;
          item.minutes = 0;
          continue;
        }
        item.start = formatClock(lastEnd);
        item.end = formatClock(lastEnd);
        item.minutes = 0;
        item.unscheduled = false;
        item.overflow = false;
        item.container = true;
        continue;
      }

      const minStart = item.context === 'phone' ? phoneStart : otherStart;
      const earliest = cursor === null ? minStart : Math.max(cursor, minStart);
      const prepMinutes = Math.max(0, Number(item.prep_minutes) || 0);
      let prepEnd = null;
      let start = earliest;
      if (!stopped && prepMinutes > 0) {
        let prepStart = earliest;
        if (
          lunchEnd > lunchStart &&
          prepStart < lunchEnd &&
          prepStart + prepMinutes > lunchStart
        ) {
          prepStart = lunchEnd;
        }
        start = prepStart + prepMinutes;
        prepEnd = start;
      }
      if (lunchEnd > lunchStart && start < lunchEnd && start + item.minutes > lunchStart) {
        start = lunchEnd;
      }
      start = Math.max(start, prepEnd === null ? earliest : prepEnd);

      // Même règle que le serveur : on s'arrête à la fin de journée, sans
      // jamais glisser après minuit.
      if (stopped || start + item.minutes > dayEnd) {
        stopped = true;
        item.start = null;
        item.end = null;
        item.unscheduled = true;
        item.overflow = true;
        item.container = false;
        overflow += item.minutes;
        continue;
      }

      const end = start + item.minutes;
      lastEnd = end;
      cursor = end + breakMinutes;
      starts.push(start);
      ends.push(end);
      item.start = formatClock(start);
      item.end = formatClock(end);
      item.unscheduled = false;
      item.overflow = false;
      item.container = false;
    }

    variant.overflow_minutes = overflow;
    variant.start = starts.length ? formatClock(Math.min(...starts)) : null;
    variant.end = ends.length ? formatClock(Math.max(...ends)) : null;
    return variant;
  }

  async function applyPlanTimes(date, variant) {
    const items = (variant?.items || [])
      .filter(
        (item) =>
          item.id &&
          item.start &&
          item.end &&
          !item.prep &&
          !item.fixed &&
          item.time_mode !== 'confirm'
      )
      .map((item) => ({
        taskId: item.id,
        start: item.start,
        end: item.end,
        date: item.date || undefined,
      }));
    if (items.length === 0) return;
    try {
      await apiJson('/api/day/times', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({ date, items }),
      });
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      console.warn('[horaires] écriture des titres impossible:', error?.code || error?.message);
    }
  }

  function scheduleReminderSync(date, variant = null, settings = null) {
    clearTimeout(state.reminderSyncTimer);
    state.reminderSyncTimer = setTimeout(() => {
      // Relit le plan au moment du déclenchement : plusieurs reports validés
      // coup sur coup ne doivent pas réécrire les horaires d'une version
      // périmée (ce qui annulerait les reports).
      const saved = restoreDayPlan(date);
      const data = saved?.data || null;
      const latest =
        (data?.variants || []).find((item) => item.key === (saved?.variant || variant?.key)) ||
        (data?.variants || [])[0] ||
        variant;
      const currentSettings = data?.schedule || settings || state.scheduleSettings;
      if (!latest) return;

      applyPlanTimes(date, latest);
      if (state.reminderPlans[date]) {
        applyReminders({
          date,
          variant: latest.key,
          settings: currentSettings,
          silent: true,
          items: latest.items
            .filter((item) => item.start && item.end && !item.prep)
            .map((item) => ({
              taskId: item.id,
              date,
              time: item.start,
            })),
        });
      }
    }, 900);
  }

  /** Retire une tâche du plan figé (report/validation) et recale les horaires. */
  function removeTaskFromDayPlan(date, taskId) {
    if (!date || !taskId) return;
    const plan = restoreDayPlan(date);
    if (!plan || !plan.data) return;
    const data = plan.data;
    const settings = data.schedule || state.scheduleSettings;

    data.tasks = (data.tasks || []).filter((task) => task.id !== taskId);
    data.variants = (data.variants || []).map((variant) => {
      variant.items = (variant.items || []).filter((item) => item.id !== taskId);
      recalcVariant(variant, settings, data.tasks);
      return variant;
    });
    data.execution = (data.execution || []).filter((entry) => entry.id !== taskId);
    data.priority = (data.priority || []).filter((id) => id !== taskId);
    data.postpone = (data.postpone || []).filter(
      (entry) => (entry.task_id || entry.id) !== taskId
    );

    saveDayPlan(date, data, plan.variant);
    if (state.dayOrder.data?.date === date) {
      state.dayOrder.data = data;
      state.dayOrder.variant = plan.variant;
      renderDayOrder();
    }

    const activeVariant =
      data.variants.find((variant) => variant.key === plan.variant) || data.variants[0];
    if (activeVariant) {
      scheduleReminderSync(date, activeVariant, settings);
    }
  }

  function planMetaFor(task, proposal = null) {
    const title = String(
      task?.display_title || task?.content || proposal?.action?.content || proposal?.title || ''
    ).slice(0, 160);
    const size = proposal?.size || 'M';
    const minutes = { L: 60, M: 30, S: 15 }[size] || 30;
    const haystack = `${title} ${(task?.labels || []).join(' ')}`;
    const context = /\b(appel|appeler|t[ée]l[ée]phone|tel|phone|sms|whatsapp)\b/i.test(haystack)
      ? 'phone'
      : /\b(ordi|ordinateur|computer|mail|email|excel|word|code|dev|site|web)\b/i.test(haystack)
        ? 'computer'
        : 'other';
    const priority = Math.min(4, Math.max(1, Number(task?.priority || proposal?.action?.priority) || 1));
    return {
      id: String(task?.id || proposal?.target?.id || ''),
      title,
      priority,
      priority_label: task?.priority_label || `P${5 - priority}`,
      size,
      minutes,
      context,
      overdue: Boolean(task?.is_overdue),
      is_prep: false,
      parent_title: null,
    };
  }

  /** Ajoute une tâche en bas du plan figé (si la journée est déjà organisée). */
  function addTaskToDayPlan(date, taskId, meta) {
    if (!date || !taskId) return false;
    const plan = restoreDayPlan(date);
    if (!plan || !plan.data) return false;
    const data = plan.data;
    const settings = data.schedule || state.scheduleSettings;
    const itemMeta = meta || {};

    let added = false;
    data.variants = (data.variants || []).map((variant) => {
      if (!(variant.items || []).some((item) => item.id === taskId)) {
        variant.items = [
          ...(variant.items || []),
          {
            id: String(taskId),
            title: itemMeta.title || '',
            start: '',
            end: '',
            minutes: itemMeta.minutes || 30,
            context: itemMeta.context || 'other',
            overflow: false,
          },
        ];
        added = true;
      }
      recalcVariant(variant, settings);
      return variant;
    });
    if (!added) return false;

    if (!(data.tasks || []).some((task) => task.id === String(taskId))) {
      data.tasks = [
        ...(data.tasks || []),
        {
          id: String(taskId),
          title: itemMeta.title || '',
          priority_label: itemMeta.priority_label || 'P4',
          size: itemMeta.size || 'M',
          minutes: itemMeta.minutes || 30,
          context: itemMeta.context || 'other',
          overdue: Boolean(itemMeta.overdue),
          is_prep: Boolean(itemMeta.is_prep),
          parent_title: itemMeta.parent_title || null,
        },
      ];
    }
    data.execution = [
      ...(data.execution || []),
      {
        id: String(taskId),
        why: null,
        minutes: itemMeta.minutes || 30,
        context: itemMeta.context || 'other',
      },
    ];
    data.priority = [...new Set([...(data.priority || []), String(taskId)])];

    saveDayPlan(date, data, plan.variant);
    if (state.dayOrder.data?.date === date) {
      state.dayOrder.data = data;
      state.dayOrder.variant = plan.variant;
      renderDayOrder();
    }
    const activeVariant =
      data.variants.find((variant) => variant.key === plan.variant) || data.variants[0];
    if (activeVariant) scheduleReminderSync(date, activeVariant, settings);
    return true;
  }

  /** Empêche un parent de passer avant ses sous-tâches après un déplacement. */
  function subtasksFirstItems(items, tasks) {
    const byId = new Map((tasks || []).map((task) => [task.id, task]));
    const itemsById = new Map(items.map((item) => [item.id, item]));
    const list = items.map((item) => byId.get(item.id)).filter(Boolean);
    if (list.length !== items.length) return items;

    const children = new Map();
    const roots = [];
    for (const task of list) {
      if (task.parent_id && byId.has(task.parent_id)) {
        if (!children.has(task.parent_id)) children.set(task.parent_id, []);
        children.get(task.parent_id).push(task);
      } else {
        roots.push(task);
      }
    }
    if (children.size === 0) return items;

    const ordered = [];
    const visit = (task) => {
      for (const child of children.get(task.id) || []) visit(child);
      ordered.push(task);
    };
    for (const root of roots) visit(root);
    if (ordered.length !== items.length) return items;
    return ordered.map((task) => itemsById.get(task.id));
  }

  function moveDayOrderItem(index, delta) {
    const data = state.dayOrder.data;
    if (!data) return;
    const variant =
      (data.variants || []).find((item) => item.key === state.dayOrder.variant) ||
      (data.variants || [])[0];
    if (!variant) return;
    const target = index + delta;
    if (target < 0 || target >= variant.items.length) return;

    const items = [...variant.items];
    [items[index], items[target]] = [items[target], items[index]];
    variant.items = subtasksFirstItems(items, data.tasks);
    const settings = data.schedule || state.scheduleSettings;
    recalcVariant(variant, settings, data.tasks);
    saveDayPlan(data.date, data, variant.key);
    renderDayOrder();
    scheduleReminderSync(data.date, variant, settings);
  }

  function dayOrderRow(task, index, why, slot = null, controls = null) {
    const sizeLabel = { L: 'Gros', M: 'Moyen', S: 'Petit' };
    return h(
      'div',
      { class: 'day-order-item' },
      h('span', { class: 'day-order-rank' }, `${index + 1}.`),
      h('span', { class: 'pill prio-pill' }, task.priority_label),
      h(
        'div',
        { class: 'day-order-body' },
        h(
          'div',
          { class: 'day-order-title-line' },
          slot?.fixed
            ? h(
                'span',
                { class: 'day-order-time' },
                slot.fixed_time ? `fixe ${slot.fixed_time}` : 'horaire fixe'
              )
            : slot?.container && slot?.end
              ? h(
                  'span',
                  { class: 'day-order-time' },
                  `fin ${
                    slot.date && slot.date !== currentFocusDate()
                      ? `${formatDate(slot.date)} `
                      : ''
                  }${slot.end}`
                )
              : slot?.start && slot?.end
                ? h(
                    'span',
                    { class: 'day-order-time' },
                    `${slot.start}–${slot.end}`
                  )
                : null,
          h('span', { class: 'day-order-title' }, task.title),
          task.size
            ? h('span', { class: `pill size-${task.size}` }, sizeLabel[task.size] || task.size)
            : null,
          slot && !slot.container
            ? h('span', { class: 'day-order-minutes' }, `${slot.minutes} min`)
            : null,
          slot?.container
            ? h('span', { class: 'pill pill-soft' }, 'Fin des sous-tâches')
            : null,
          slot?.wait_minutes > 0
            ? h(
                'span',
                { class: 'pill pill-soft' },
                `⏳ ${slot.wait_minutes} min d’attente${
                  slot.ready ? ` · prêt à ${slot.ready}` : ''
                }`
              )
            : null,
          slot?.prep_minutes > 0
            ? h(
                'span',
                { class: 'pill pill-soft' },
                `🪞 ${slot.prep_minutes} min de préparation avant`
              )
            : null,
          slot?.unscheduled
            ? h('span', { class: 'pill pill-danger' }, 'Non planifié')
            : null,
          task.overdue ? h('span', { class: 'pill pill-danger' }, 'En retard') : null,
          task.is_prep
            ? h(
                'span',
                { class: 'pill pill-soft' },
                `🧩${task.parent_title ? ` de « ${task.parent_title} »` : ''}`
              )
            : null,
          task.is_subtask
            ? h(
                'span',
                { class: 'pill pill-soft' },
                `↳${task.parent_title ? ` ${task.parent_title}` : ' sous-tâche'}`
              )
            : null
        ),
        why ? h('span', { class: 'day-order-why' }, why) : null,
        slot?.parallel_titles?.length
          ? h(
              'span',
              { class: 'day-order-why' },
              `↔ Pendant l’attente : ${slot.parallel_titles
                .map((title) => `« ${title} »`)
                .join(', ')}`
            )
          : null
      ),
      controls
        ? h(
            'div',
            { class: 'day-order-move' },
            h(
              'button',
              {
                type: 'button',
                class: 'icon-btn day-order-move-btn',
                'aria-label': 'Monter la tâche',
                disabled: !controls.canUp,
                onclick: controls.onUp,
              },
              '▲'
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'icon-btn day-order-move-btn',
                'aria-label': 'Descendre la tâche',
                disabled: !controls.canDown,
                onclick: controls.onDown,
              },
              '▼'
            ),
            controls.onTomorrow
              ? h(
                  'button',
                  {
                    type: 'button',
                    class: 'icon-btn day-order-move-btn',
                    title: 'Reporter au lendemain (toute la branche : parents et sous-tâches)',
                    'aria-label': 'Reporter au lendemain avec les parents',
                    onclick: (event) => controls.onTomorrow(event.currentTarget),
                  },
                  '⏭'
                )
              : null
          )
        : null
    );
  }

  function renderDayOrder() {
    if (!els.dayOrder) return;
    if (els.dayPostpone) els.dayPostpone.hidden = true;
    renderTimeConfirm();
    const focus = currentFocusDate();
    const data = state.dayOrder.data;
    const sameDay = data && data.date === focus;

    // Le plan enregistré peut être périmé après un report ou un changement
    // dans Todoist. On le recalcule sans IA pour que l'ordre reste cohérent et
    // contienne toutes les tâches visibles dans le widget.
    if (sameDay && !state.dayOrder.rebuilding && !state.reportQueueSize && state.data) {
      const planIds = new Set((data.tasks || []).map((task) => task.id));
      const activeIds = new Set(activeTasks().map((task) => task.id));
      const visible = widgetDayTaskIds(focus);
      const missing = [...visible].filter((id) => !planIds.has(id)).sort();
      const gone = [...planIds].filter((id) => !activeIds.has(id)).sort();
      if (missing.length > 0 || gone.length > 0) {
        const key = `${focus}:${missing.join('|')}:${gone.join('|')}`;
        if (state.dayOrder.rebuildKey !== key) {
          state.dayOrder.rebuildKey = key;
          // Les horaires enregistrés ne correspondent plus : on les recale
          // aussi dans Todoist, sinon le parent garde son ancienne heure.
          rebuildDayOrder({ silent: true, applyTimes: true });
        }
      }
    }

    els.dayOrderBtn.disabled = Boolean(state.dayOrder.loading);
    els.dayOrderBtn.textContent = state.dayOrder.loading
      ? '🔀 Analyse de l’ordre…'
      : sameDay
        ? '↻ Recalculer l’ordre'
        : '🔀 Réorganiser la journée';

    if (els.dayOrderEmpty) els.dayOrderEmpty.hidden = true;

    if (state.dayOrder.error) {
      els.dayOrder.hidden = false;
      clear(els.dayOrder);
      els.dayOrder.append(
        h('p', { class: 'day-status is-error' }, state.dayOrder.error)
      );
      return;
    }

    if (state.dayOrder.loading) {
      // Affichage immédiat d'un ordre de priorité local, puis l'IA affine
      // l'ordre d'exécution. Le bouton ne donne jamais l'impression de bloquer.
      els.dayOrder.hidden = false;
      clear(els.dayOrder);
      els.dayOrder.append(
        h(
          'div',
          { class: 'day-order-head' },
          h('h3', {}, 'Ordre de priorité (provisoire)')
        ),
        h(
          'p',
          { class: 'day-status' },
          '🧠 Ordre de priorité affiché — je calcule l’ordre d’exécution…'
        )
      );
      const preview = localDayOrderTasks(focus);
      if (preview.length === 0) {
        els.dayOrder.append(h('p', { class: 'empty-line' }, 'Aucune tâche ce jour-là.'));
        return;
      }
      const list = h('div', { class: 'day-order-list' });
      for (const [index, task] of preview.entries()) {
        list.append(dayOrderRow(task, index, null));
      }
      els.dayOrder.append(list);
      return;
    }

    if (!sameDay) {
      els.dayOrder.hidden = true;
      clear(els.dayOrder);
      if (els.dayOrderEmpty) els.dayOrderEmpty.hidden = false;
      return;
    }

    const tasks = Array.isArray(data.tasks) ? data.tasks : [];
    const byId = new Map(tasks.map((task) => [task.id, task]));
    const variants = Array.isArray(data.variants) ? data.variants : [];
    const variant =
      variants.find((item) => item.key === state.dayOrder.variant) ||
      variants[0] ||
      null;
    if (variant) state.dayOrder.variant = variant.key;

    const whyById = new Map(
      (data.execution || []).map((entry) => [
        typeof entry === 'string' ? entry : entry.id,
        typeof entry === 'string' ? null : entry.why,
      ])
    );
    const ordered = (variant
      ? [...variant.items]
          .sort((a, b) =>
            String(a.start || '99:99').localeCompare(String(b.start || '99:99'))
          )
          .map((slot) => ({
            id: slot.id,
            why: whyById.get(slot.id) || null,
            slot,
          }))
      : (data.execution || []).map((entry) => ({
          id: typeof entry === 'string' ? entry : entry.id,
          why: typeof entry === 'string' ? null : entry.why,
          slot: null,
        }))
    ).filter((entry) => byId.has(entry.id));

    els.dayOrder.hidden = false;
    clear(els.dayOrder);
    els.dayOrder.append(
      h(
        'div',
        { class: 'day-order-head' },
        h(
          'h3',
          {},
          focus === state.data?.meta?.today
            ? 'Ordre du jour'
            : `Ordre du ${formatDate(focus)}`
        )
      )
    );

    if (variants.length > 0) {
      els.dayOrder.append(
        h(
          'div',
          { class: 'day-order-variants' },
          h('span', { class: 'fine-print' }, 'Planification :'),
          h(
            'div',
            { class: 'chips' },
            variants.map((item) =>
              h(
                'button',
                {
                  type: 'button',
                  class: `chip${variant && item.key === variant.key ? ' is-active' : ''}`,
                  onclick: () => {
                    state.dayOrder.variant = item.key;
                    state.dayOrder.variantTouched = true;
                    if (state.dayOrder.data) {
                      saveDayPlan(focus, state.dayOrder.data, item.key);
                    }
                    renderDayOrder();
                    scheduleReminderSync(
                      focus,
                      item,
                      state.dayOrder.data?.schedule || state.scheduleSettings
                    );
                  },
                },
                item.label
              )
            )
          )
        )
      );
    }

    if (data.strategy) {
      els.dayOrder.append(h('p', { class: 'day-strategy' }, `🧠 ${data.strategy}`));
    }

    if (ordered.length === 0) {
      els.dayOrder.append(h('p', { class: 'empty-line' }, 'Aucune tâche à ordonner ce jour-là.'));
      return;
    }

    const list = h('div', { class: 'day-order-list' });
    for (const [index, entry] of ordered.entries()) {
      const task = byId.get(entry.id);
      if (!task) continue;
      list.append(
        dayOrderRow(task, index, entry.why, entry.slot, {
          canUp: index > 0,
          canDown: index < ordered.length - 1,
          onUp: () => moveDayOrderItem(index, -1),
          onDown: () => moveDayOrderItem(index, 1),
          onTomorrow: (button) => postponeTaskToTomorrow(task, button),
        })
      );
    }
    els.dayOrder.append(list);
    renderDayPostpone(data, focus);

    if (variant) {
      const plan = state.reminderPlans[focus];
      const active = Boolean(plan && plan.variant === variant.key);
      const actions = h('div', { class: 'day-order-actions' });
      const remindBtn = h(
        'button',
        { type: 'button', class: 'btn btn-primary btn-small' },
        active ? '✅ Mettre à jour les rappels' : '🔔 Activer les rappels'
      );
      remindBtn.addEventListener('click', () =>
        applyReminders({
          date: focus,
          variant: variant.key,
          settings: data.schedule || state.scheduleSettings,
          items: variant.items
            .filter((item) => item.start && item.end && !item.prep)
            .map((item) => ({
              taskId: item.id,
              date: focus,
              time: item.start,
            })),
        })
      );
      actions.append(remindBtn);

      if (plan) {
        const offBtn = h(
          'button',
          { type: 'button', class: 'btn btn-ghost btn-small' },
          'Désactiver'
        );
        offBtn.addEventListener('click', () =>
          applyReminders({ date: focus, variant: variant.key, clear: true })
        );
        actions.append(offBtn);
      }
      els.dayOrder.append(actions);

      if (plan) {
        els.dayOrder.append(
          h(
            'p',
            { class: 'fine-print' },
            `Rappels Todoist actifs sur cette journée (${plan.mapping.length}).`
          )
        );
      }
      if (variant.overflow_minutes > 0) {
        els.dayOrder.append(
          h(
            'p',
            { class: 'day-status is-warn' },
            `${variant.overflow_minutes} min ne tiennent pas avant ${
              (data.schedule || state.scheduleSettings).end || 'la fin de journée'
            } : les tâches en trop restent non planifiées.`
          )
        );
      }
    }
  }

  /** Liste des tâches qui ne tiennent pas dans la journée (écran Ordre). */
  function renderDayPostpone(data, focus) {
    const el = els.dayPostpone;
    if (!el) return;
    const items = Array.isArray(data?.postpone) ? data.postpone : [];
    clear(el);
    if (items.length === 0 || data?.date !== focus) {
      el.hidden = true;
      return;
    }

    const labels = { L: 'Gros', M: 'Moyen', S: 'Petit' };
    const over = items.reduce((sum, item) => sum + (item.over_minutes || 0), 0);
    el.hidden = false;
    el.append(h('h3', { class: 'section-title' }, 'Pas assez de place pour tout'));
    el.append(
      h(
        'p',
        { class: 'day-status is-warn' },
        `${items.length} tâche(s) principale(s) ne tiennent pas dans la journée${
          over > 0 ? ` (${over} min restantes)` : ''
        }. Les sous-tâches qui rentrent restent planifiées ; le reste part avec la tâche principale.`
      )
    );

    const list = h('div', { class: 'postpone-list' });
    for (const item of items) {
      const dateInput = h('input', {
        type: 'date',
        class: 'proposal-date',
        value: item.due_date || '',
        'aria-label': `Nouvelle date pour « ${item.title} »`,
      });
      const btn = h(
        'button',
        { type: 'button', class: 'btn btn-secondary btn-small' },
        'Reporter'
      );
      btn.addEventListener('click', () => reportDayTask(item, dateInput, btn));

      list.append(
        h(
          'div',
          { class: 'postpone-row' },
          h('span', { class: `pill size-${item.size || 'M'}` }, labels[item.size] || 'Moyen'),
          h(
            'div',
            { class: 'postpone-body' },
            h('span', { class: 'postpone-title' }, item.title),
            h(
              'span',
              { class: 'postpone-meta' },
              `${item.priority_label || ''} · ${item.scheduled_count || 0} sous-tâche(s) gardée(s) · ${
                item.unscheduled_count || 0
              } à finir (${item.over_minutes || 0} min)`
            )
          ),
          h('label', { class: 'postpone-date' }, h('span', {}, 'au'), dateInput),
          btn
        )
      );
    }
    el.append(list);
  }

  function enqueueReportAction(action) {
    state.reportQueueSize += 1;
    const run = async () => {
      try {
        return await action();
      } finally {
        state.reportQueueSize = Math.max(0, state.reportQueueSize - 1);
      }
    };
    const next = state.reportChain.then(run, run);
    state.reportChain = next.catch(() => {});
    return next;
  }

  function reportDayTask(item, dateInput, btn) {
    return enqueueReportAction(() => reportDayTaskNow(item, dateInput, btn));
  }

  async function reportDayTaskNow(item, dateInput, btn) {
    const dueDate = dateInput?.value || '';
    if (!dueDate) {
      toast('Choisis une date de report.', 'error');
      return;
    }
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Report…';
    try {
      const alsoTaskIds = Array.isArray(item.also_task_ids) ? item.also_task_ids : [];
      const branch = isTrainingTitle(item.title);
      const result = await apiJson('/api/day/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({
          task_id: item.task_id,
          due_date: dueDate,
          also_task_ids: branch ? [] : alsoTaskIds,
          with_branch: branch,
        }),
      });

      const moved = Array.isArray(result.task_ids) && result.task_ids.length
        ? result.task_ids
        : [item.task_id, ...alsoTaskIds];
      forgetReportedTasks(moved);
      await rebuildDayOrder({ applyTimes: true, silent: true });

      toast(result.message || 'Tâche reportée.', result.verified === false ? 'error' : 'ok');
      renderDayOrder();
      renderPlanner();
      scheduleOverviewRefresh();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      toast(error.message || 'Report impossible.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = original;
    }
  }

  /** Retire du plan local les tâches qui viennent d'être reportées. */
  function forgetReportedTasks(taskIds) {
    const moved = new Set(taskIds);
    if (moved.size === 0) return;
    const data = state.dayOrder.data;
    const date = data?.date;
    if (data) {
      data.tasks = (data.tasks || []).filter((task) => !moved.has(task.id));
      data.postpone = (data.postpone || []).filter(
        (entry) => !moved.has(entry.task_id)
      );
      data.variants = (data.variants || []).map((variant) => ({
        ...variant,
        items: (variant.items || []).filter((entry) => !moved.has(entry.id)),
      }));
    }
    if (state.dayPlan?.planned) {
      state.dayPlan.planned = state.dayPlan.planned.filter(
        (task) => !moved.has(task.id)
      );
    }
    if (date) {
      for (const taskId of moved) removeTaskFromDayPlan(date, taskId);
    }
  }

  /** Reporte la tâche (et ses parents) au lendemain du jour affiché. */
  function postponeTaskToTomorrow(task, btn = null) {
    return enqueueReportAction(() => postponeTaskToTomorrowNow(task, btn));
  }

  async function postponeTaskToTomorrowNow(task, btn = null) {
    const data = state.dayOrder.data;
    const date = data?.date;
    if (!date) return;
    const target = addDaysIso(date, 1);
    const branchRoot = trainingBranchRoot(task, data?.tasks || []);
    const targetId = branchRoot?.id || task.id;
    const original = btn?.textContent || '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = '…';
    }
    try {
      const result = await apiJson('/api/day/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({
          task_id: targetId,
          due_date: target,
          with_ancestors: true,
          with_branch: true,
        }),
      });

      const moved =
        Array.isArray(result.task_ids) && result.task_ids.length
          ? result.task_ids
          : [targetId];
      forgetReportedTasks(moved);
      await rebuildDayOrder({ applyTimes: true, silent: true });
      toast(
        result.message || `Tâche reportée au ${formatDate(target)}.`,
        result.verified === false ? 'error' : 'ok'
      );
      renderDayOrder();
      renderPlanner();
      scheduleOverviewRefresh();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      toast(error.message || 'Report impossible.', 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = original;
      }
    }
  }

  /** Rafraîchit l'aperçu (Tâches/Aujourd'hui) après une écriture. */
  function scheduleOverviewRefresh() {
    clearTimeout(state.overviewRefreshTimer);
    state.overviewRefreshTimer = setTimeout(() => {
      load({ force: true, silent: true });
    }, 1200);
  }

  function buildListBlock(title, count, items, tone = 'muted', note = null) {
    return h(
      'div',
      { class: `list-block tone-${tone}` },
      h(
        'div',
        { class: 'list-head' },
        h('h3', {}, title),
        h('span', { class: 'pill' }, count)
      ),
      h('ul', { class: 'plain-list' }, items),
      note ? h('p', { class: 'fine-print' }, note) : null
    );
  }

  function taskLine(task, meta = null, options = {}) {
    const body = h(
      'span',
      { class: 'plain-item-body' },
      h('span', { class: 'plain-item-title' }, task.display_title || task.content),
      meta
        ? h('span', { class: 'plain-item-meta' }, meta)
        : task.due_date
          ? h(
              'span',
              { class: `plain-item-meta${task.is_overdue ? ' is-danger' : ''}` },
              task.is_overdue
                ? `${task.days_overdue} j de retard`
                : task.is_due_today
                  ? "aujourd'hui"
                  : formatDate(task.due_date)
            )
          : null
    );

    if (isPreparationTask(task)) {
      const parent = (state.data?.tasks || []).find((item) => item.id === task.parent_id);
      body.append(
        h(
          'span',
          { class: 'plain-item-meta prep-meta' },
          `🧩 Préparation${parent ? ` de « ${cleanTaskTitle(parent)} »` : ''}`
        )
      );
    }

    // Même actions que dans l'explorateur, directement depuis le widget du jour.
    if (options.tools) {
      const tools = h('div', { class: 'task-tools widget-task-tools' });
      const detailBtn = h(
        'button',
        { type: 'button', class: 'btn btn-ghost btn-small' },
        task.subtask_count ? `🗂 Voir (${task.subtask_count})` : '🗂 Voir la tâche'
      );
      detailBtn.addEventListener('click', () => openTaskDetail(task));
      tools.append(detailBtn);

      if (state.data?.ai?.enabled && !task.subtask_count && task.type !== 'note') {
        const prepareBtn = h(
          'button',
          { type: 'button', class: 'btn btn-ghost btn-small' },
          '✨ Préparer'
        );
        prepareBtn.addEventListener('click', () => openPrepare(task));
        tools.append(prepareBtn);
      }
      body.append(tools);
    }

    return h(
      'li',
      { class: 'plain-item' },
      h('span', { class: `prio prio-${task.priority}` }, task.priority_label),
      body,
      todoistLink(task.id, 'Ouvrir dans Todoist')
    );
  }

  function todoistLink(taskId, label) {
    return h(
      'a',
      {
        class: 'task-open',
        href: `https://app.todoist.com/app/task/${encodeURIComponent(taskId)}`,
        target: '_blank',
        rel: 'noopener noreferrer',
        'aria-label': label,
        title: label,
      },
      '↗'
    );
  }

  // ---------------------------------------------------------------------------
  // Planification par jour (itération 6)
  // ---------------------------------------------------------------------------

  function proposalTargetLabel(target) {
    if (!target) return '';
    const prefix = target.project_name && target.project_name !== target.name ? `${target.project_name} · ` : '';
    return `${prefix}${target.name}`;
  }

  const weekdayShort = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric' });

  function formatDayChip(iso, today) {
    if (iso === today) return 'auj.';
    if (iso === addDaysIso(today, 1)) return 'dem.';
    return weekdayShort.format(isoToLocalDate(iso));
  }

  function renderPlanner() {
    renderCapacity();
    renderDayPlan();
  }

  function renderCapacity() {
    const capacity = state.data.capacity;
    clear(els.capacity);
    const days = capacity && Array.isArray(capacity.days) ? capacity.days : [];
    if (days.length === 0) {
      els.capacity.hidden = true;
      return;
    }

    els.capacity.hidden = false;
    els.capacity.append(
      h('span', { class: 'capacity-title' }, 'Charge par jour — clique un jour (1 gros · 3 moyens · 5 petits)')
    );

    const today = state.data.meta.today;
    const strip = h('div', { class: 'capacity-strip' });

    for (const day of days) {
      const parts = [];
      if (day.load.L) parts.push(`${day.load.L} gros`);
      if (day.load.M) parts.push(`${day.load.M} moy`);
      if (day.load.S) parts.push(`${day.load.S} pti`);

      strip.append(
        h(
          'button',
          {
            type: 'button',
            class: `capacity-day${day.full ? ' is-full' : day.total === 0 ? ' is-empty' : ''}${
              state.selectedDate === day.date ? ' is-selected' : ''
            }`,
            'aria-pressed': String(state.selectedDate === day.date),
            onclick: () => {
              setScreen('plan');
              selectDay(day.date);
            },
          },
          h('span', { class: 'capacity-date' }, formatDayChip(day.date, today)),
          h('span', { class: 'capacity-load' }, parts.length ? parts.join(' · ') : 'libre'),
          h('span', { class: 'capacity-remaining' }, `reste ${day.remaining.L}G ${day.remaining.M}M ${day.remaining.S}P`)
        )
      );
    }

    els.capacity.append(strip);
  }

  function ensureDefaultDay() {
    if (state.selectedDate) return;
    const today = state.data?.meta?.today;
    const days = state.data?.capacity?.days || [];
    if (today && days.some((day) => day.date === today)) selectDay(today);
  }

  async function selectDay(date, { analyze = false, force = false } = {}) {
    state.selectedDate = date;
    syncOrderNote(date);
    syncPlanNotes(date);
    state.dayLoading = true;
    state.dayError = null;
    state.daySuggestions = [];
    state.suggestionsError = null;
    state.suggestionsStrategy = null;

    // On restaure le plan enregistré : la liste reste fixe tant que
    // l'utilisateur ne clique pas sur « Réorganiser ».
    const saved = restoreDayPlan(date);
    state.dayOrder = {
      date,
      loading: false,
      error: null,
      data: saved ? saved.data : null,
      variant: saved?.variant || 'equilibre',
      variantTouched: false,
      mode: 'execution',
    };
    if (date === state.data?.meta?.today && !state.startAdjusted) {
      state.startAdjusted = true;
      if (adjustStartTimesToNow() && els.dayOrderHint) {
        els.dayOrderHint.textContent =
          'Début ajusté à l’heure actuelle — reclique sur Réorganiser.';
      }
    }

    renderWidget();
    renderPlanner();
    await loadDay(date, { analyze, force });
  }

  async function loadDay(date, { analyze = false, force = false } = {}) {
    try {
      // `analyze:true` (bouton « Analyser ») déclenche l'appel IA.
      // Sans lui, le serveur ne renvoie que l'état du jour + éventuel cache.
      const plan = await apiJson('/api/day/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({
          date,
          force,
          analyze,
          checkin: getCheckin(date),
          feedback: feedbackList(),
          instruction: (els.planNote?.value || '').trim().slice(0, 500),
        }),
      });
      state.dayPlan = plan;
      state.dayLoading = false;
      state.dayError = null;
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      state.dayLoading = false;
      state.dayError = error.message || 'Impossible de charger cette journée.';
    }
    renderDayPlan();
  }

  async function suggestTasks(date) {
    if (state.suggestionsLoading) return;
    state.suggestionsLoading = true;
    state.suggestionsError = null;
    renderDayPlan();

    try {
      const history = Array.isArray(state.suggestionHistory[date])
        ? state.suggestionHistory[date]
        : [];
      const exclude = [
        ...new Set([...history, ...state.daySuggestions.map((item) => item.title)]),
      ];
      const result = await apiJson('/api/day/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({
          date,
          checkin: getCheckin(date),
          exclude,
          force: true,
          instruction: (els.suggestionNote?.value || '').trim().slice(0, 500),
          goals: activeGoalsSummary(),
        }),
      });
      state.daySuggestions = Array.isArray(result.proposals) ? result.proposals : [];
      state.suggestionsStrategy = result.strategy || null;
      state.suggestionHistory[date] = [
        ...new Set([
          ...history,
          ...state.daySuggestions.map((item) => item.title),
        ]),
      ].slice(-50);
      const partials = Array.isArray(result.partial_completions)
        ? result.partial_completions
        : [];
      if (partials.length > 0) {
        const completed = state.data?.completed?.today || [];
        for (const partial of partials) {
          const id = String(partial.task_id || '');
          if (!id) continue;
          const match = completed.find((item) => String(item.id) === id);
          state.partialCompletions[id] = {
            reason: partial.reason || null,
            title: match?.title || null,
          };
        }
        savePartialCompletions();
        loadGoals();
      }
      state.suggestionsLoading = false;
      renderDayPlan();
      const partialNote = partials.length
        ? ` · ${partials.length} tâche(s) partielle(s) exclue(s) des jalons.`
        : '';
      toast(
        state.daySuggestions.length
          ? `${state.daySuggestions.length} nouvelle(s) tâche(s) suggérée(s).${partialNote}`
          : `Rien de pertinent à créer pour cette journée.${partialNote}`,
        partials.length ? 'error' : 'ok'
      );
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      state.suggestionsLoading = false;
      state.suggestionsError = error.message || 'Impossible de suggérer des tâches.';
      renderDayPlan();
    }
  }

  function ignoreSuggestion(proposal) {
    state.daySuggestions = state.daySuggestions.filter((item) => item.id !== proposal.id);
    if (proposal.source === 'watchlist') {
      state.ignored.add(proposal.id);
      saveIgnoredProposals();
      renderProposals();
    }
    renderDayPlan();
  }

  function adjustCapacity(date, size, delta) {
    const capacity = state.data.capacity;
    if (!capacity || !capacity.rule) return;
    const day = (capacity.days || []).find((d) => d.date === date);
    if (!day) return;
    day.load[size] = Math.max(0, day.load[size] + delta);
    day.remaining[size] = Math.max(0, capacity.rule[size] - day.load[size]);
    day.total = day.load.L + day.load.M + day.load.S;
    day.full = ['L', 'M', 'S'].every((key) => day.remaining[key] === 0);
  }

  function renderDayPlan() {
    clear(els.dayPlan);

    if (!state.selectedDate) {
      els.dayPlan.append(
        h('p', { class: 'empty-line' }, 'Choisis un jour dans la bande de charge ci-dessus.')
      );
      return;
    }

    const plan = state.dayPlan;
    const date = state.selectedDate;

    els.dayPlan.append(
      h(
        'div',
        { class: 'day-head' },
        h('span', { class: 'day-title' }, formatTodayLabel(date)),
        plan ? h('span', { class: 'day-sub' }, dayCapacityText(plan.load)) : null
      )
    );

    const checkinForm = renderCheckinForm(date);
    if (checkinForm) els.dayPlan.append(checkinForm);

    if (state.dayLoading) {
      els.dayPlan.append(
        h('p', { class: 'day-status' }, '🧠 L’IA analyse cette journée et cherche les meilleures tâches…')
      );
      return;
    }

    if (state.dayError) {
      els.dayPlan.append(h('p', { class: 'day-status is-error' }, state.dayError));
      els.dayPlan.append(
        h(
          'button',
          { type: 'button', class: 'btn btn-secondary', onclick: () => selectDay(date, { force: true }) },
          'Réessayer'
        )
      );
      return;
    }

    if (!plan) return;

    const isAnalyzed = plan.analyzed === true && !state.dayLoading;

    // Bouton « Analyser » : seule action qui déclenche l'IA pour cette journée.
    if (plan.ai !== false && isAnalyzed === false) {
      els.dayPlan.append(
        h(
          'div',
          { class: 'day-analyze' },
          h(
            'button',
            { type: 'button', id: 'analyze-btn', class: 'btn btn-primary', onclick: () => selectDay(date, { analyze: true, force: true }) },
            '🧠 Analyser avec l’IA'
          ),
          h('p', { class: 'fine-print' }, 'L’IA proposera les tâches les plus adaptées à cette journée, en tenant compte de ton check-in.')
        )
      );
    }

    els.dayPlan.append(
      h(
        'div',
        { class: 'day-capacity' },
        h('span', {}, plan.ai === false ? 'Capacité :' : 'Objectif selon ton état :'),
        h('span', { class: 'pill size-L' }, `${(plan.allowed || plan.remaining).L} gros`),
        h('span', { class: 'pill size-M' }, `${(plan.allowed || plan.remaining).M} moyens`),
        h('span', { class: 'pill size-S' }, `${(plan.allowed || plan.remaining).S} petits`)
      )
    );

    if (Array.isArray(plan.capacity_notes) && plan.capacity_notes.length > 0) {
      const notes = h('ul', { class: 'day-notes' });
      for (const note of plan.capacity_notes) notes.append(h('li', {}, note));
      els.dayPlan.append(notes);
    }

    if (Array.isArray(plan.review_hints) && plan.review_hints.length > 0) {
      const hints = h('ul', { class: 'day-notes review-day-hints' });
      for (const hint of plan.review_hints) hints.append(h('li', {}, `Bilan : ${hint}`));
      els.dayPlan.append(hints);
    }

    const toRemove = plan.to_remove
      ? plan.to_remove.L + plan.to_remove.M + plan.to_remove.S
      : 0;
    if (toRemove > 0) {
      els.dayPlan.append(
        h(
          'p',
          { class: 'day-status is-warn' },
          `Cette journée dépasse ta charge autorisée : reporte environ ${toRemove} tâche(s).`
        )
      );
    }

    if (Array.isArray(plan.planned) && plan.planned.length > 0) {
      const list = h('ul', { class: 'plain-list' });
      for (const task of plan.planned) {
        list.append(
          h(
            'li',
            { class: 'plain-item' },
            h('span', { class: `pill size-${task.size}` }, task.size_label),
            h(
              'span',
              { class: 'plain-item-body' },
              h('span', { class: 'plain-item-title' }, task.title),
              task.subtasks
                ? h('span', { class: 'plain-item-meta' }, `${task.subtasks} sous-tâche(s)`)
                : null
            )
          )
        );
      }
      els.dayPlan.append(
        h(
          'details',
          { class: 'day-planned' },
          h('summary', {}, `Déjà prévu ce jour : ${plan.planned.length} tâche(s)`),
          list
        )
      );
    }

    if (plan.strategy) {
      els.dayPlan.append(h('p', { class: 'day-strategy' }, `🧠 ${plan.strategy}`));
    }

    const proposals = (plan.proposals || []).filter(
      (p) =>
        !state.ignored.has(p.id) &&
        !state.applied.has(p.id) &&
        !feedbackBlocks(p, date) &&
        !taskIsBlocked(p, date)
    );
    const splits = (plan.splits || []).filter(
      (p) =>
        !state.ignored.has(p.id) &&
        !state.applied.has(p.id) &&
        !feedbackBlocks(p, date) &&
        !taskIsBlocked(p, date)
    );
    const renames = (plan.renames || []).filter(
      (p) =>
        !state.ignored.has(p.id) &&
        !state.applied.has(p.id) &&
        !feedbackBlocks(p, date) &&
        !taskIsBlocked(p, date)
    );

    if (proposals.length === 0 && splits.length === 0 && renames.length === 0) {
      if (isAnalyzed === false) {
        // Rien d'analysé : le bloc supérieur affiche déjà le bouton « Analyser ».
        els.dayPlan.append(
          h('p', { class: 'empty-line' }, 'Planifie ce jour pour voir les tâches proposées.')
        );
      } else {
        els.dayPlan.append(
          h(
            'p',
            { class: 'empty-line' },
            plan.ai === false
              ? 'L’IA n’est pas activée : impossible de proposer des tâches.'
              : 'Rien à proposer pour cette journée (place pleine ou aucune tâche adaptée).'
          )
        );
      }
    } else {
      const list = h('div', { class: 'proposals' });
      for (const proposal of proposals) list.append(proposalCard(proposal));
      for (const proposal of renames) list.append(proposalCard(proposal));
      for (const proposal of splits) list.append(proposalCard(proposal));
      els.dayPlan.append(list);
    }

    if (state.suggestionsLoading) {
      els.dayPlan.append(
        h('p', { class: 'day-status' }, '💡 Je cherche de nouvelles tâches utiles…')
      );
    } else if (state.suggestionsError) {
      els.dayPlan.append(
        h('p', { class: 'day-status is-error' }, state.suggestionsError)
      );
    } else if (state.daySuggestions.length === 0 && state.suggestionsStrategy) {
      els.dayPlan.append(
        h('p', { class: 'empty-line' }, state.suggestionsStrategy)
      );
    } else if (state.daySuggestions.length > 0) {
      const suggestions = state.daySuggestions.filter(
        (p) =>
          !state.ignored.has(p.id) &&
          !state.applied.has(p.id) &&
          !feedbackBlocks(p, date) &&
          !taskIsBlocked(p, date)
      );
      if (suggestions.length > 0) {
        els.dayPlan.append(
          h('h3', { class: 'section-title' }, 'Nouvelles tâches suggérées')
        );
        const list = h('div', { class: 'proposals' });
        for (const proposal of suggestions) list.append(proposalCard(proposal));
        els.dayPlan.append(list);
      }
    }

    const reviews = h('div', { class: 'day-actions' });
    if (state.data?.ai?.enabled !== false) {
      reviews.append(
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn-secondary btn-small',
            onclick: () => suggestTasks(date),
          },
          state.suggestionsLoading ? '💡 Recherche…' : '💡 Suggérer de nouvelles tâches'
        )
      );
    }
    if (isAnalyzed) {
      const pending = pendingDayItems();
      if (pending.length > 1) {
        reviews.append(
          h(
            'button',
            { type: 'button', id: 'validate-all-btn', class: 'btn btn-primary', onclick: validateAllDay },
            `Tout valider (${pending.length})`
          )
        );
      }
      reviews.append(
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn-ghost btn-small',
            onclick: () => selectDay(date, { analyze: true, force: true }),
          },
          'Nouvelles propositions'
        )
      );
    }
    els.dayPlan.append(reviews);
  }

  function dayCapacityText(load) {
    const parts = [];
    if (load.L) parts.push(`${load.L} gros`);
    if (load.M) parts.push(`${load.M} moy`);
    if (load.S) parts.push(`${load.S} pti`);
    return `Déjà posé : ${parts.length ? parts.join(' · ') : 'rien'}`;
  }

  function renderWeekRecap() {
    const capacity = state.data.capacity;
    const today = state.data.meta.today;
    const days = Array.isArray(capacity?.days) ? capacity.days : [];
    clear(els.weekRecap);
    if (days.length === 0) {
      els.weekRecap.hidden = true;
      return;
    }

    // Jours restants de la semaine courante : du jour au dimanche (ou +6 jours).
    const startIndex = days.findIndex((d) => d.date === today);
    if (startIndex === -1) {
      els.weekRecap.hidden = true;
      return;
    }
    const week = days.slice(startIndex, startIndex + 7);

    const totalPlanned = week.reduce((sum, d) => sum + d.total, 0);
    const freeDays = week.filter((d) => d.total === 0).length;
    const fullDays = week.filter((d) => d.full).length;
    const biggest = week.reduce((a, b) => (b.total > a.total ? b : a), week[0]);

    els.weekRecap.hidden = false;
    els.weekRecap.append(
      h('h3', { class: 'week-title' }, 'Récap de la semaine')
    );

    const lines = [
      h(
        'p',
        { class: 'week-line' },
        `${week.length} journée(s) · ${totalPlanned} tâche(s) planifiée(s) · ${freeDays} jour(s) libre(s) · ${fullDays} jour(s) complet(s).`
      ),
    ];
    if (biggest.total > 0) {
      lines.push(
        h('p', { class: 'week-line' }, `Le jour le plus chargé : ${formatDate(biggest.date)} (${biggest.total} tâche(s)).`)
      );
    }
    if (biggest.total > 0 && biggest.full) {
      lines.push(
        h('p', { class: 'week-note' }, 'La semaine est dense : pense au check-in ou au report des journées pleines.')
      );
    }
    for (const line of lines) els.weekRecap.append(line);
  }

  // ---------------------------------------------------------------------------
  // Bilan de la veille et adaptation (itération 48)
  // ---------------------------------------------------------------------------

  async function loadReview() {
    if (state.review.loading) return;
    state.review.loading = true;
    if (els.reviewPanel) renderReview();
    try {
      const result = await apiJson('/api/review');
      state.review.data = result;
      state.review.error = null;
      if (
        Array.isArray(result.success_updates) &&
        result.success_updates.some((item) => item.kind === 'raise')
      ) {
        loadGoals();
      }
      // Reprend les réponses déjà données pour ne pas perdre le travail en cours.
      const answers = { ...(state.review.answers || {}) };
      for (const answer of result.answers || []) {
        if (answer?.taskId) {
          answers[answer.taskId] = {
            reason: answer.reason || null,
            action: answer.action || 'auto',
            note: answer.note || '',
          };
        }
      }
      state.review.answers = answers;
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      state.review.error = error.message || 'Impossible de lire le bilan de la veille.';
    } finally {
      state.review.loading = false;
      renderReview();
    }
  }

  function reviewAnswer(taskId) {
    const id = String(taskId);
    if (!state.review.answers[id]) {
      state.review.answers[id] = { reason: null, action: 'auto', note: '' };
    }
    return state.review.answers[id];
  }

  function reviewReasonLabel(reason) {
    const list = state.review.data?.reasons || [];
    return (list.find((item) => item.value === reason) || {}).label || reason;
  }

  function renderReview() {
    const data = state.review.data;
    const pending = Number(data?.pending_count) || 0;
    const showCallout = Boolean(
      data && pending > 0 && !state.review.result && state.screen !== 'review'
    );
    if (els.reviewCallout) els.reviewCallout.hidden = !showCallout;
    if (els.reviewCalloutText && data) {
      els.reviewCalloutText.textContent =
        pending === 1
          ? '1 tâche prévue hier n’a pas été faite. Dis-moi pourquoi et j’adapte.'
          : `${pending} tâches prévues hier n’ont pas été faites. Dis-moi pourquoi et j’adapte.`;
    }
    if (els.reviewBadge) {
      els.reviewBadge.hidden = pending <= 0;
      els.reviewBadge.textContent = String(pending);
    }
    if (els.reviewCount) {
      els.reviewCount.textContent = state.review.result
        ? 'Fait'
        : pending > 0
          ? `${pending} à revoir`
          : data?.reviewed
            ? 'Fait'
            : '0';
    }

    const panel = els.reviewPanel;
    if (!panel) return;
    clear(panel);

    if (state.review.loading && !data) {
      panel.append(h('p', { class: 'day-status' }, 'Lecture du bilan de la veille…'));
      return;
    }
    if (state.review.error) {
      panel.append(h('p', { class: 'day-status is-error' }, state.review.error));
      panel.append(
        h(
          'button',
          { type: 'button', class: 'btn btn-secondary btn-small', onclick: loadReview },
          'Réessayer'
        )
      );
      return;
    }
    if (!data) {
      panel.append(h('p', { class: 'empty-line' }, 'Ouvre cette section après le chargement.'));
      return;
    }

    if (state.review.result) {
      renderReviewResult(panel, state.review.result);
      return;
    }

    const intro = h(
      'div',
      { class: 'review-intro' },
      h(
        'p',
        {},
        data.unfinished.length > 0
          ? `Hier (${formatDate(data.yesterday)}), ${data.unfinished.length} tâche(s) prévue(s) n’ont pas été terminées.`
          : `Hier (${formatDate(data.yesterday)}), aucune tâche prévue n’est restée en suspens.`
      ),
      h(
        'p',
        { class: 'fine-print' },
        `${data.completed_count || 0} tâche(s) terminée(s) hier. Les réponses servent tout de suite à adapter aujourd’hui.`
      )
    );
    panel.append(intro);

    const raises = (Array.isArray(data.success_updates) ? data.success_updates : []).filter(
      (item) => item.kind === 'raise'
    );
    if (raises.length > 0) {
      for (const raise of raises) {
        panel.append(
          h(
            'p',
            { class: 'goal-pace' },
            `Bravo : deux réussites de suite pour ${raise.title}. Le rythme remonte de ${raise.from} à ${raise.to} ${raise.unit || ''}.`
          )
        );
      }
    }

    if (data.reviewed && pending === 0) {
      panel.append(
        h(
          'p',
          { class: 'day-status' },
          'Le bilan d’hier est déjà rempli. Tu peux ajuster le rythme ci-dessous.'
        )
      );
    }

    if (pending === 0) {
      const goals = Array.isArray(data.goals) ? data.goals.filter((goal) => goal.current !== goal.base) : [];
      if (goals.length > 0) {
        panel.append(h('h3', { class: 'section-title' }, 'Rythmes adaptés'));
        for (const goal of goals) panel.append(reviewGoalLine(goal));
      }
      const lastAdjustments = Array.isArray(data.last_adjustments)
        ? data.last_adjustments
        : [];
      if (lastAdjustments.length > 0) {
        panel.append(h('h3', { class: 'section-title' }, 'Actions du dernier bilan'));
        const list = h('div', { class: 'proposals' });
        for (const adjustment of lastAdjustments) list.append(reviewAdjustmentCard(adjustment));
        panel.append(list);
      }
      panel.append(
        h(
          'button',
          {
            type: 'button',
            class: 'btn btn-secondary btn-small',
            onclick: () => {
              state.review.result = null;
              loadReview();
            },
          },
          'Recharger le bilan'
        )
      );
      return;
    }

    if (data.review_hints || (data.hints && data.hints.length)) {
      const hints = data.hints || data.review_hints || [];
      if (hints.length > 0) {
        const list = h('ul', { class: 'day-notes' });
        for (const hint of hints) list.append(h('li', {}, hint));
        panel.append(list);
      }
    }

    const cards = h('div', { class: 'review-tasks' });
    for (const task of data.unfinished) cards.append(reviewTaskCard(task));
    panel.append(cards);

    const submit = h(
      'button',
      { type: 'button', class: 'btn btn-primary' },
      state.review.submitting ? 'Enregistrement…' : 'Valider le bilan et adapter'
    );
    submit.disabled = Boolean(state.review.submitting);
    submit.addEventListener('click', submitReview);
    const actions = h(
      'div',
      { class: 'review-actions' },
      submit,
      h(
        'span',
        { class: 'fine-print' },
        'Aucune écriture Todoist sans validation individuelle des actions proposées.'
      )
    );
    panel.append(actions);
  }

  function reviewGoalLine(goal) {
    const value = Number(goal.current);
    const base = Number(goal.base);
    const unit = goal.unit || '';
    const text = base
      ? `${goal.title} : ${value} ${unit}/jour (objectif de départ ${base}).`
      : `${goal.title} : rythme adapté ${value} ${unit}.`;
    return h('p', { class: 'goal-pace' }, text);
  }

  function reviewTaskCard(task) {
    const answer = reviewAnswer(task.task_id);
    const card = h('article', { class: 'review-task' });
    const head = h(
      'div',
      { class: 'review-task-head' },
      h('h3', {}, task.title),
      task.goal_title ? h('span', { class: 'pill pill-soft' }, task.goal_title) : null
    );
    card.append(head);

    const meta = [];
    if (task.quantity) meta.push(`quantité actuelle : ${task.quantity.label}`);
    if (task.current && task.base && task.current !== task.base) {
      meta.push(`rythme adapté : ${task.current} / objectif ${task.base}`);
    }
    if (task.last_reason) {
      meta.push(`dernier bilan : ${reviewReasonLabel(task.last_reason).toLowerCase()}`);
    }
    if (meta.length > 0) card.append(h('p', { class: 'review-task-meta' }, meta.join(' · ')));

    const reasons = h('div', {
      class: 'review-reasons',
      role: 'group',
      'aria-label': `Pourquoi « ${task.title} » n’a pas été faite ?`,
    });
    for (const reason of state.review.data?.reasons || []) {
      const active = answer.reason === reason.value;
      const button = h(
        'button',
        {
          type: 'button',
          class: `review-reason${active ? ' is-active' : ''}`,
          'aria-pressed': active ? 'true' : 'false',
          title: reason.help || '',
        },
        reason.label
      );
      button.addEventListener('click', () => {
        answer.reason = reason.value;
        renderReview();
      });
      reasons.append(button);
    }
    card.append(reasons);

    const actionSelect = h('select', { class: 'checkin-select', 'aria-label': 'Que faire ?' });
    for (const action of state.review.data?.actions || []) {
      actionSelect.append(h('option', { value: action.value }, action.label));
    }
    actionSelect.value = answer.action || 'auto';
    actionSelect.addEventListener('change', () => {
      answer.action = actionSelect.value;
      renderReview();
    });
    card.append(h('label', { class: 'review-row' }, h('span', {}, 'Que faire ?'), actionSelect));

    if (answer.reason === 'unclear' || answer.reason === 'too_big') {
      const note = h('input', {
        type: 'text',
        class: 'review-note',
        maxlength: '200',
        placeholder:
          answer.reason === 'unclear'
            ? 'Un titre plus clair (optionnel)'
            : 'Une précision (optionnel)',
        value: answer.note || '',
      });
      note.addEventListener('input', () => {
        answer.note = note.value;
      });
      card.append(note);
    }
    return card;
  }

  async function submitReview() {
    if (state.review.submitting) return;
    const data = state.review.data;
    if (!data || !Array.isArray(data.unfinished)) return;

    const answers = [];
    for (const task of data.unfinished) {
      const answer = reviewAnswer(task.task_id);
      if (!answer.reason) {
        toast(`Choisis une raison pour « ${task.title} ».`, 'error');
        return;
      }
      answers.push({
        taskId: task.task_id,
        reason: answer.reason,
        action: answer.action || 'auto',
        note: answer.note || '',
      });
    }
    if (answers.length === 0) {
      toast('Aucune tâche à revoir.', 'ok');
      return;
    }

    state.review.submitting = true;
    renderReview();
    try {
      const result = await apiJson('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({ answers }),
      });
      state.review.result = result;
      state.review.data.pending_count = 0;
      state.review.data.reviewed = true;
      state.review.data.answers = answers;
      state.review.submitting = false;
      toast(result.summary || 'Bilan enregistré.', 'ok');
      loadGoals();
      renderReview();
      // Les consignes du bilan seront lues au prochain calcul du plan.
      if (state.dayPlan) {
        state.dayPlan.review_cap = result.cap || state.dayPlan.review_cap || null;
        state.dayPlan.review_hints = result.hints || state.dayPlan.review_hints || [];
      }
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      state.review.submitting = false;
      toast(error.message || 'Impossible d’enregistrer le bilan.', 'error');
      renderReview();
    }
  }

  function renderReviewResult(panel, result) {
    panel.append(h('p', { class: 'day-strategy' }, result.summary || 'Bilan enregistré.'));

    if (Array.isArray(result.goal_updates) && result.goal_updates.length > 0) {
      panel.append(h('h3', { class: 'section-title' }, 'Objectifs mis à jour'));
      for (const update of result.goal_updates) {
        const unit = update.unit || '';
        const text =
          update.direction === 'paused'
            ? `${update.title} : pause jusqu’au ${formatDate(update.paused_until)}.`
            : `${update.title} : ${update.previous} → ${update.current} ${unit}/jour (objectif de départ ${update.base}).`;
        panel.append(h('p', { class: 'goal-pace' }, text));
      }
    }

    if (Array.isArray(result.hints) && result.hints.length > 0) {
      panel.append(h('h3', { class: 'section-title' }, 'Pour aujourd’hui'));
      const list = h('ul', { class: 'day-notes' });
      for (const hint of result.hints) list.append(h('li', {}, hint));
      panel.append(list);
    }

    if (Array.isArray(result.adjustments) && result.adjustments.length > 0) {
      panel.append(h('h3', { class: 'section-title' }, 'Actions à valider'));
      const list = h('div', { class: 'proposals' });
      for (const adjustment of result.adjustments) {
        if (adjustment.applied || adjustment.ignored) continue;
        list.append(reviewAdjustmentCard(adjustment));
      }
      if (list.childNodes.length > 0) panel.append(list);
    }

    const actions = h('div', { class: 'review-actions' });
    actions.append(
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-primary',
          onclick: () => {
            setScreen('plan');
            const today = state.data?.meta?.today;
            if (today) {
              selectDay(today, {
                analyze: state.data?.ai?.enabled !== false,
                force: true,
              });
            }
          },
        },
        'Adapter mon plan du jour'
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-ghost btn-small',
          onclick: () => {
            state.review.result = null;
            loadReview();
          },
        },
        'Recharger'
      )
    );
    panel.append(actions);
  }

  function reviewAdjustmentCard(adjustment) {
    const card = h('article', { class: `proposal review-adjustment tone-${adjustment.tone || 'ok'}` });
    card.append(
      h(
        'div',
        { class: 'proposal-head' },
        h('span', { class: `proposal-type tone-${adjustment.tone || 'ok'}` }, adjustment.type_label || 'Adapter'),
        h(
          'div',
          { class: 'proposal-title-wrap' },
          h('span', { class: 'proposal-title' }, adjustment.title),
          h('span', { class: 'proposal-target' }, adjustment.target?.name || '')
        )
      ),
      h('p', { class: 'proposal-rationale' }, adjustment.rationale),
      h('p', { class: 'proposal-preview' }, adjustment.preview)
    );
    const apply = h('button', { type: 'button', class: 'btn btn-primary' }, 'Appliquer');
    const ignore = h('button', { type: 'button', class: 'btn btn-ghost' }, 'Ignorer');
    apply.addEventListener('click', async () => {
      apply.disabled = true;
      ignore.disabled = true;
      apply.textContent = 'Application…';
      try {
        const result = await sendApply(adjustment);
        adjustment.applied = true;
        toast(result.message || 'Action appliquée.', result.verified === false ? 'error' : 'ok');
        loadGoals();
        if (state.data?.meta?.today) {
          selectDay(state.data.meta.today, { force: true });
        }
        renderReview();
      } catch (error) {
        if (error.code === 'SESSION_REQUIRED') return;
        apply.disabled = false;
        ignore.disabled = false;
        apply.textContent = 'Appliquer';
        toast(error.message || 'Application impossible.', 'error');
      }
    });
    ignore.addEventListener('click', () => {
      adjustment.ignored = true;
      renderReview();
      apiJson('/api/review/dismiss', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({ proposal_id: adjustment.id }),
      }).catch(() => {});
    });
    card.append(h('div', { class: 'proposal-actions' }, apply, ignore));
    return card;
  }

  async function resetAdaptiveGoal(goalId) {
    try {
      const result = await apiJson('/api/review/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({ goal_id: goalId }),
      });
      toast(
        `Rythme de départ rétabli : ${result.goal.current} ${result.goal.unit || ''}.`,
        'ok'
      );
      loadGoals();
      loadReview();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      toast(error.message || 'Réinitialisation impossible.', 'error');
    }
  }

  // ---------------------------------------------------------------------------
  // iTheorie : import de captures et progression (itération 50)
  // ---------------------------------------------------------------------------

  function itheoriePercent(value) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
    return formatPercent(Number(value));
  }

  function itheorieUpdatedToday() {
    const updated = state.itheorie.data?.updated_at;
    const today = state.data?.meta?.today;
    if (!updated || !today) return false;
    const timezone = state.data?.meta?.timezone;
    if (!timezone) return String(updated).slice(0, 10) === today;
    try {
      const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-CA', {
          timeZone: timezone,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        })
          .formatToParts(new Date(updated))
          .filter((part) => part.type !== 'literal')
          .map((part) => [part.type, part.value])
      );
      return `${parts.year}-${parts.month}-${parts.day}` === today;
    } catch {
      return String(updated).slice(0, 10) === today;
    }
  }

  function setItheorieStatus(message, kind = 'ok') {
    state.itheorie.status = message || null;
    state.itheorie.statusKind = kind;
    renderItheorieStatus();
  }

  function renderItheorieStatus() {
    const el = els.itheorieStatus;
    if (!el) return;
    clear(el);
    if (!state.itheorie.status) return;
    el.className = `itheorie-status${
      state.itheorie.statusKind === 'error' ? ' is-error' : ''
    }`;
    el.append(h('p', {}, state.itheorie.status));
  }

  async function loadItheorie() {
    if (state.itheorie.loading) return;
    state.itheorie.loading = true;
    renderItheorie();
    try {
      const result = await apiJson('/api/itheorie');
      state.itheorie.data = result.snapshot;
      state.itheorie.metrics = result.metrics;
      state.itheorie.error = null;
      state.itheorie.loading = false;
      renderItheorie();
      renderGoals();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') {
        state.itheorie.loading = false;
        return;
      }
      state.itheorie.loading = false;
      state.itheorie.error = error.message || 'Impossible de lire le suivi iTheorie.';
      renderItheorie();
    }
  }

  function renderItheorie() {
    const data = state.itheorie.data;
    const metrics = state.itheorie.metrics;
    const pending = !data || !itheorieUpdatedToday();

    if (els.itheorieBadge) {
      els.itheorieBadge.hidden = !pending;
      els.itheorieBadge.textContent = '!';
    }
    if (els.itheorieUpdated) {
      if (!data || !data.updated_at) els.itheorieUpdated.textContent = 'Aucune capture';
      else if (itheorieUpdatedToday()) els.itheorieUpdated.textContent = 'À jour aujourd’hui';
      else els.itheorieUpdated.textContent = `Mis à jour le ${formatDate(String(data.updated_at).slice(0, 10))}`;
    }

    const dashboard = els.itheorieDashboard;
    if (dashboard) {
      clear(dashboard);
      if (state.itheorie.loading && !data) {
        dashboard.append(h('p', { class: 'day-status' }, 'Lecture du suivi iTheorie…'));
      } else if (state.itheorie.error) {
        dashboard.append(h('p', { class: 'day-status is-error' }, state.itheorie.error));
        dashboard.append(
          h(
            'button',
            { type: 'button', class: 'btn btn-secondary btn-small', onclick: loadItheorie },
            'Réessayer'
          )
        );
      } else if (!metrics || metrics.readiness === null || metrics.readiness === undefined) {
        dashboard.append(
          h(
            'div',
            { class: 'itheorie-empty' },
            h('p', {}, 'Importe tes deux captures iTheorie pour démarrer le suivi.'),
            h(
              'p',
              { class: 'fine-print' },
              'Écran Test + écran Succès (ou Apprendre). Tu pourras corriger les chiffres avant d’enregistrer.'
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'btn btn-primary btn-small',
                onclick: () => els.itheorieFiles?.click(),
              },
              '📷 Choisir les captures'
            )
          )
        );
      } else {
        renderItheorieDashboard(dashboard, data, metrics);
      }
    }

    if (els.itheorieImportBtn) els.itheorieImportBtn.disabled = Boolean(state.itheorie.extracting);
    if (els.itheorieManualBtn) els.itheorieManualBtn.disabled = Boolean(state.itheorie.extracting);
    if (els.itheorieFiles) els.itheorieFiles.disabled = Boolean(state.itheorie.extracting);
    if (els.itheorieResetBtn) els.itheorieResetBtn.disabled = Boolean(state.itheorie.saving);

    renderItheorieDraft();
    renderItheorieStatus();
  }

  function renderItheorieDashboard(container, data, metrics) {
    const readiness = Number(metrics.readiness);
    const target = Number(metrics.target) || 90;
    const progress = Number(metrics.progress_to_target) || 0;

    container.append(
      h(
        'div',
        { class: 'itheorie-hero' },
        h(
          'div',
          { class: 'itheorie-score-block' },
          h('span', { class: 'itheorie-score' }, `${itheoriePercent(readiness)} %`),
          h('span', { class: 'itheorie-target' }, `/ ${target} %`)
        ),
        h(
          'div',
          { class: 'itheorie-hero-body' },
          h('p', { class: 'itheorie-formula' }, 'Préparation = 50 % catalogue + 50 % moyenne des 5 derniers tests'),
          h(
            'div',
            { class: 'itheorie-progress' },
            h('div', { class: 'itheorie-progress-fill', style: `width:${Math.min(100, progress)}%` })
          ),
          h(
            'p',
            { class: 'fine-print' },
            metrics.gap > 0
              ? `Il manque ${itheoriePercent(metrics.gap)} point(s) pour atteindre l’objectif.`
              : 'Objectif atteint : garde ce rythme jusqu’à l’examen.'
          )
        )
      )
    );

    const cards = [
      ['Catalogue', `${itheoriePercent(metrics.catalogue_pct)} %`],
      [
        'Questions vues',
        metrics.questions_seen !== null && metrics.questions_total !== null
          ? `${metrics.questions_seen} / ${metrics.questions_total}`
          : '—',
      ],
      ['Moyenne 5 tests', `${itheoriePercent(metrics.last_five_average)} %`],
      ['Meilleur score', `${itheoriePercent(metrics.best_score)} %`],
      ['Tests terminés', `${metrics.tests_finished}${metrics.tests_remaining_for_10 ? ` · encore ${metrics.tests_remaining_for_10}` : ' / 10'}`],
      ['Taux ≥ 90 %', `${itheoriePercent(metrics.success_rate)} %`],
      ['Série ≥ 90 %', `${metrics.current_streak_90} / 3`],
      ['Couverture', `${itheoriePercent(metrics.coverage)} %`],
    ];
    const grid = h('div', { class: 'itheorie-grid' });
    for (const [label, value] of cards) {
      grid.append(
        h(
          'div',
          { class: 'itheorie-metric' },
          h('span', { class: 'itheorie-metric-label' }, label),
          h('strong', { class: 'itheorie-metric-value' }, value)
        )
      );
    }
    container.append(grid);

    const tests = Array.isArray(data?.tests) ? data.tests.slice(-9) : [];
    if (tests.length > 0) {
      const chart = h('div', { class: 'itheorie-chart-wrap' });
      chart.append(h('h3', { class: 'section-title' }, 'Derniers tests'));
      const bars = h('div', { class: 'itheorie-chart' });
      for (const test of tests) {
        const score = Number(test.score);
        const tone = score >= target ? 'is-good' : score >= 80 ? 'is-ok' : 'is-low';
        const barHeight = Math.max(4, Math.round((Math.min(100, score) / 100) * 110));
        bars.append(
          h(
            'div',
            { class: 'itheorie-bar-wrap', title: `${formatDate(test.date)} : ${score} %` },
            h('span', { class: 'itheorie-bar-value' }, String(score)),
            h(
              'div',
              { class: 'itheorie-bar-area' },
              h('div', {
                class: `itheorie-bar ${tone}`,
                style: `height:${barHeight}px`,
              })
            ),
            h('span', { class: 'itheorie-bar-date' }, formatDate(test.date))
          )
        );
      }
      chart.append(bars);
      chart.append(h('p', { class: 'fine-print' }, 'Ligne d’objectif : 90 %. Vert = réussi, orange = proche, rouge = à retravailler.'));
      container.append(chart);
    }

    if (Array.isArray(metrics.weak_categories) && metrics.weak_categories.length > 0) {
      const weak = h('div', { class: 'itheorie-weak' });
      weak.append(h('h3', { class: 'section-title' }, 'À retravailler'));
      for (const category of metrics.weak_categories) {
        weak.append(
          h(
            'span',
            { class: 'itheorie-weak-chip' },
            `${category.name} · ${itheoriePercent(category.pct)} %`
          )
        );
      }
      container.append(weak);
    }

    const footer = h('div', { class: 'itheorie-footer' });
    if (metrics.last_test) {
      footer.append(
        h(
          'p',
          { class: 'fine-print' },
          `Dernier test : ${itheoriePercent(metrics.last_test.score)} % le ${formatDate(metrics.last_test.date)} · record ${itheoriePercent(metrics.best_score)} %.`
        )
      );
    }
    if (data?.source) footer.append(h('p', { class: 'fine-print' }, `Source : ${data.source}.`));
    if (metrics.best_streak_90 > 0) {
      footer.append(
        h('p', { class: 'fine-print' }, `Meilleure série ≥ 90 % : ${metrics.best_streak_90} test(s).`)
      );
    }
    container.append(footer);
  }

  function renderItheorieDraft() {
    const el = els.itheorieDraft;
    if (!el) return;
    const draft = state.itheorie.draft;
    if (!draft) {
      el.hidden = true;
      clear(el);
      return;
    }
    el.hidden = false;
    clear(el);

    el.append(h('h3', { class: 'section-title' }, 'Vérifie les chiffres'));
    el.append(
      h(
        'p',
        { class: 'fine-print' },
        'Corrige ce qui a été mal lu. Rien n’est envoyé dans Todoist : ces chiffres restent dans Triage.'
      )
    );

    const catalogue = draft.catalogue || {};
    const catalogueGrid = h('div', { class: 'itheorie-form-grid' });
    const addNumberField = (label, key, min, max) => {
      const input = h('input', {
        type: 'number',
        min: String(min),
        max: String(max),
        step: '1',
        value: catalogue[key] ?? '',
        'aria-label': label,
      });
      input.addEventListener('input', () => {
        draft.catalogue = draft.catalogue || {};
        draft.catalogue[key] = input.value === '' ? null : Number(input.value);
      });
      catalogueGrid.append(h('label', { class: 'itheorie-field' }, h('span', {}, label), input));
    };
    addNumberField('Catalogue correct (%)', 'correct_pct', 0, 100);
    addNumberField('Questions vues', 'questions_seen', 0, 20000);
    addNumberField('Total questions', 'questions_total', 0, 20000);
    const started = h('input', {
      type: 'number',
      min: '0',
      max: '10000',
      step: '1',
      value: draft.tests_started ?? '',
      'aria-label': 'Tests commencés',
    });
    started.addEventListener('input', () => {
      draft.tests_started = started.value === '' ? null : Number(started.value);
    });
    catalogueGrid.append(h('label', { class: 'itheorie-field' }, h('span', {}, 'Tests commencés'), started));
    el.append(catalogueGrid);

    const tests = Array.isArray(draft.tests) ? draft.tests : [];
    el.append(h('h4', { class: 'itheorie-subtitle' }, `Tests terminés (${tests.length})`));
    const list = h('div', { class: 'itheorie-test-list' });
    tests.forEach((test, index) => {
      const dateInput = h('input', {
        type: 'date',
        value: test.date || '',
        'aria-label': `Date du test ${index + 1}`,
      });
      const scoreInput = h('input', {
        type: 'number',
        min: '0',
        max: '100',
        step: '1',
        value: test.score ?? '',
        'aria-label': `Score du test ${index + 1}`,
      });
      dateInput.addEventListener('input', () => {
        test.date = dateInput.value;
      });
      scoreInput.addEventListener('input', () => {
        test.score = scoreInput.value === '' ? null : Number(scoreInput.value);
      });
      const remove = h(
        'button',
        { type: 'button', class: 'btn btn-ghost btn-small', 'aria-label': 'Supprimer ce test' },
        '−'
      );
      remove.addEventListener('click', () => {
        tests.splice(index, 1);
        renderItheorie();
      });
      list.append(
        h('div', { class: 'itheorie-test-row' }, dateInput, scoreInput, h('span', {}, '%'), remove)
      );
    });
    el.append(list);

    const addTest = h(
      'button',
      { type: 'button', class: 'btn btn-secondary btn-small' },
      '+ Ajouter un test'
    );
    addTest.addEventListener('click', () => {
      draft.tests = Array.isArray(draft.tests) ? draft.tests : [];
      draft.tests.push({ date: state.data?.meta?.today || localTodayIso(), score: 0 });
      renderItheorie();
    });
    el.append(addTest);

    if (Array.isArray(draft.categories) && draft.categories.length > 0) {
      el.append(h('h4', { class: 'itheorie-subtitle' }, 'Catégories détectées'));
      const chips = h('div', { class: 'itheorie-weak' });
      for (const category of draft.categories) {
        chips.append(
          h('span', { class: 'itheorie-weak-chip' }, `${category.name} · ${itheoriePercent(category.pct)} %`)
        );
      }
      el.append(chips);
    }

    const save = h(
      'button',
      { type: 'button', class: 'btn btn-primary btn-small' },
      state.itheorie.saving ? 'Enregistrement…' : 'Enregistrer'
    );
    save.disabled = Boolean(state.itheorie.saving);
    save.addEventListener('click', saveItheorieDraft);
    const cancel = h(
      'button',
      { type: 'button', class: 'btn btn-ghost btn-small' },
      'Annuler'
    );
    cancel.addEventListener('click', () => {
      state.itheorie.draft = null;
      renderItheorie();
    });
    el.append(h('div', { class: 'itheorie-actions' }, save, cancel));
  }

  async function compressItheorieFile(file) {
    const max = 2200;
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.86);
    } catch {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Capture illisible.'));
        reader.readAsDataURL(file);
      });
    }
  }

  async function handleItheorieFiles(fileList) {
    const files = Array.from(fileList || []).filter((file) =>
      /^image\//i.test(file.type || '')
    );
    if (files.length === 0) {
      setItheorieStatus('Choisis des images PNG, JPEG ou WebP.', 'error');
      return;
    }
    const selected = files.slice(0, 4);
    if (files.length > 4) {
      setItheorieStatus('Je garde les 4 premières captures.', 'ok');
    }
    state.itheorie.extracting = true;
    state.itheorie.error = null;
    setItheorieStatus('Lecture des captures par l’IA…');
    renderItheorie();
    try {
      const images = [];
      for (const file of selected) images.push(await compressItheorieFile(file));
      const result = await apiJson('/api/itheorie/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({ images }),
      });
      state.itheorie.draft = result.draft;
      state.itheorie.extracting = false;
      setItheorieStatus('Chiffres lus. Vérifie-les puis enregistre.');
      renderItheorie();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') {
        state.itheorie.extracting = false;
        return;
      }
      state.itheorie.extracting = false;
      setItheorieStatus(
        `${error.message || 'Lecture impossible.'} Tu peux saisir les chiffres à la main.`,
        'error'
      );
      openItheorieManual();
    }
  }

  function openItheorieManual() {
    const snapshot = state.itheorie.data || {};
    state.itheorie.draft = JSON.parse(
      JSON.stringify({
        catalogue: snapshot.catalogue || {
          correct_pct: null,
          questions_seen: null,
          questions_total: null,
        },
        tests_started: snapshot.tests_started ?? null,
        tests: Array.isArray(snapshot.tests) ? snapshot.tests : [],
        categories: Array.isArray(snapshot.categories) ? snapshot.categories : [],
        source: 'saisie manuelle',
      })
    );
    setItheorieStatus('Saisie manuelle : ajoute les tests et les chiffres connus.');
    renderItheorie();
  }

  async function saveItheorieDraft() {
    const draft = state.itheorie.draft;
    if (!draft || state.itheorie.saving) return;
    state.itheorie.saving = true;
    setItheorieStatus('Enregistrement…');
    renderItheorie();
    try {
      const result = await apiJson('/api/itheorie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({ snapshot: draft, replace_tests: true }),
      });
      state.itheorie.data = result.snapshot;
      state.itheorie.metrics = result.metrics;
      state.itheorie.draft = null;
      state.itheorie.saving = false;
      setItheorieStatus('Suivi iTheorie enregistré.');
      renderItheorie();
      loadGoals();
      toast('iTheorie mis à jour.', 'ok');
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') {
        state.itheorie.saving = false;
        return;
      }
      state.itheorie.saving = false;
      setItheorieStatus(error.message || 'Enregistrement impossible.', 'error');
      renderItheorie();
    }
  }

  async function resetItheorie() {
    if (!window.confirm('Effacer le suivi iTheorie et repartir de zéro ?')) return;
    try {
      const result = await apiJson('/api/itheorie/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({}),
      });
      state.itheorie.data = result.snapshot;
      state.itheorie.metrics = result.metrics;
      state.itheorie.draft = null;
      setItheorieStatus('Suivi réinitialisé.');
      renderItheorie();
      loadGoals();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      setItheorieStatus(error.message || 'Réinitialisation impossible.', 'error');
      renderItheorie();
    }
  }

  function renderCheckinForm(date) {
    if (!Array.isArray(state.checkinQuestions) || state.checkinQuestions.length === 0) return null;
    const answers = getCheckin(date);
    const details = h('details', { class: 'checkin' });
    details.open = Boolean(state.checkins[date]);
    details.append(
      h(
        'summary',
        {},
        state.checkins[date]
          ? 'Ton check-in du jour (adapter la journée)'
          : 'Comment te sens-tu ? (adapter la journée)'
      )
    );

    const form = h('div', { class: 'checkin-form' });
    const controls = {};

    for (const question of state.checkinQuestions) {
      if (question.multiple) {
        const raw = answers[question.key] ?? state.checkinDefaults[question.key];
        const current = Array.isArray(raw) ? raw : raw ? [raw] : [];
        const group = h('div', { class: 'checkin-choices' });
        const boxes = [];
        for (const option of question.options) {
          const input = h('input', {
            type: 'checkbox',
            value: option.value,
            checked: current.includes(option.value),
          });
          boxes.push(input);
          group.append(
            h('label', { class: 'checkin-choice' }, input, h('span', {}, option.label))
          );
        }
        controls[question.key] = () => {
          let values = boxes.filter((box) => box.checked).map((box) => box.value);
          if (values.includes('any')) values = ['any'];
          return values.length ? values : ['any'];
        };
        form.append(
          h(
            'div',
            { class: 'checkin-row checkin-row-multi' },
            h(
              'span',
              {},
              question.label,
              question.hint ? h('small', { class: 'checkin-hint' }, question.hint) : null
            ),
            group
          )
        );
        continue;
      }

      const select = h('select', { class: 'checkin-select', 'aria-label': question.label });
      for (const option of question.options) {
        select.append(h('option', { value: option.value }, option.label));
      }
      select.value = answers[question.key] || (state.checkinDefaults[question.key] ?? '');
      controls[question.key] = () => select.value;
      form.append(h('label', { class: 'checkin-row' }, h('span', {}, question.label), select));
    }

    form.append(
      h(
        'button',
        { type: 'button', class: 'btn btn-primary btn-small' },
        'Adapter ma journée'
      )
    );
    form.querySelector('button').addEventListener('click', () => {
      const next = {};
      for (const question of state.checkinQuestions) {
        next[question.key] = controls[question.key]();
      }
      setCheckin(date, next);
      selectDay(date, { analyze: true, force: true });
    });

    details.append(form);

    const filters = Array.isArray(state.data?.filters) ? state.data.filters : [];
    if (filters.length > 0) {
      details.append(
        h(
          'details',
          { class: 'checkin-filters' },
          h('summary', {}, `Filtres Todoist détectés (${filters.length})`),
          h(
            'ul',
            { class: 'checkin-filter-list' },
            filters.map((filter) =>
              h(
                'li',
                {},
                h('strong', {}, filter.name),
                filter.query ? h('span', {}, ` · ${filter.query}`) : null
              )
            )
          )
        )
      );
    }
    return details;
  }

  function proposalCard(proposal) {
    const isDelete = proposal.type === 'delete_task';
    const isCreate = proposal.type === 'create_task';
    const typeLabel = proposal.type_label || (isDelete ? 'Abandonner' : PROPOSAL_TYPE_META[proposal.type] || proposal.type);
    const card = h('article', { class: `proposal tone-${proposal.tone}` });

    card.append(
      h(
        'div',
        { class: 'proposal-head' },
        h('span', { class: `proposal-type tone-${proposal.tone}` }, typeLabel),
        proposal.cleanup_kind ? h('span', { class: 'pill pill-delete' }, cleanupKindLabel(proposal.cleanup_kind)) : null,
        proposal.source === 'ai' ? h('span', { class: 'pill pill-ai' }, 'IA') : null,
        proposal.size_label ? h('span', { class: `pill size-${proposal.size}` }, proposal.size_label) : null,
        h(
          'div',
          { class: 'proposal-title-wrap' },
          h('span', { class: 'proposal-title' }, proposal.title),
          h('span', { class: 'proposal-target' }, proposalTargetLabel(proposal.target)),
          proposal.ai_group ? h('span', { class: 'proposal-group' }, `Thème : ${proposal.ai_group}`) : null
        )
      ),
      h('p', { class: 'proposal-rationale' }, proposal.rationale),
      h('p', { class: 'proposal-preview' }, proposal.preview)
    );

    let splitChoices = [];
    if (Array.isArray(proposal.subtasks) && proposal.subtasks.length > 0) {
      const selectable = proposal.type === 'split_task';
      const list = h('ul', {
        class: `proposal-subtasks${selectable ? ' is-selectable' : ''}`,
      });
      for (const [index, subtask] of proposal.subtasks.entries()) {
        if (selectable) {
          const input = h('input', {
            type: 'checkbox',
            checked: true,
            'aria-label': `Créer « ${subtask} »`,
          });
          splitChoices.push({ input, index });
          list.append(
            h(
              'li',
              {},
              h(
                'label',
                { class: 'proposal-subtask-choice' },
                input,
                h('span', {}, subtask)
              )
            )
          );
        } else {
          list.append(h('li', {}, subtask));
        }
      }
      card.append(list);
      if (selectable) {
        card.append(
          h(
            'p',
            { class: 'fine-print' },
            'Décoche ce que tu ne veux pas créer ; le reste sera ajouté en sous-tâches.'
          )
        );
      }
    }

    // Préparation : chaque préparation est datée et sélectionnable (déjà faite,
    // inutile…). Les dates se recalent sur les éléments conservés.
    let prepChoices = [];
    if (proposal.format === 'prepare' && Array.isArray(proposal.prep_items)) {
      const list = h('ul', { class: 'proposal-prep is-selectable' });
      for (const item of proposal.prep_items) {
        const input = h('input', {
          type: 'checkbox',
          checked: true,
          'aria-label': `Créer « ${item.title} »`,
        });
        const dateEl = h(
          'span',
          { class: 'proposal-prep-date' },
          item.date ? formatDate(item.date) : ''
        );
        const row = h(
          'label',
          { class: 'proposal-prep-choice' },
          input,
          dateEl,
          h('span', { class: 'proposal-prep-title' }, item.title),
          item.reason ? h('span', { class: 'proposal-prep-reason' }, item.reason) : null
        );
        prepChoices.push({ input, item, dateEl, row, effectiveDate: item.date });
        list.append(h('li', {}, row));
      }
      card.append(list);
      card.append(
        h(
          'p',
          { class: 'fine-print' },
          'Décoche ce que tu as déjà fait ou ce dont tu n’as pas besoin : les dates des préparations gardées se recalent.'
        )
      );

      const previewEl = card.querySelector('.proposal-preview');
      const reflow = () => {
        const active = prepChoices.filter((choice) => choice.input.checked);
        const dates = [
          ...new Set(prepChoices.map((choice) => choice.item.date).filter(Boolean)),
        ].sort();
        active.forEach((choice, index) => {
          const date = dates[index] || dates[dates.length - 1] || choice.item.date || null;
          choice.effectiveDate = date;
          choice.dateEl.textContent = date ? formatDate(date) : '';
        });
        for (const choice of prepChoices) {
          choice.row.classList.toggle('is-done', !choice.input.checked);
        }
        if (previewEl) {
          previewEl.textContent = active.length
            ? `${active.length} préparation(s) : ${active
                .map((choice) => `${choice.item.title} (${choice.effectiveDate || 'sans date'})`)
                .slice(0, 3)
                .join(' · ')}${active.length > 3 ? '…' : ''}`
            : 'Aucune préparation sélectionnée.';
        }
      };
      for (const choice of prepChoices) {
        choice.input.addEventListener('change', reflow);
      }
    }

    let dateInput = null;
    if (Array.isArray(proposal.editable) && proposal.editable.includes('due_date')) {
      dateInput = h('input', {
        type: 'date',
        class: 'proposal-date',
        value: proposal.action.due_date || '',
        'aria-label': 'Date d’échéance à appliquer',
      });
      card.append(
        h('label', { class: 'proposal-date-row' }, h('span', {}, 'Échéance'), dateInput)
      );
    }

    const isPrepare = proposal.type === 'prepare_task';
    const validateBtn = h(
      'button',
      { class: 'btn btn-primary', type: 'button' },
      isDelete ? 'Supprimer' : proposal.action_label || (isPrepare ? 'Créer la préparation' : 'Valider')
    );
    const ignoreBtn = h('button', { class: 'btn btn-ghost', type: 'button' }, 'Ignorer');

    validateBtn.addEventListener('click', () => {
      const selected = splitChoices
        .filter((choice) => choice.input.checked)
        .map((choice) => proposal.subtasks[choice.index]);
      if (proposal.type === 'split_task' && selected.length === 0) {
        toast('Sélectionne au moins une sous-tâche.', 'error');
        return;
      }

      const selectedPrep = prepChoices
        .filter((choice) => choice.input.checked)
        .map((choice) => ({
          title: choice.item.title,
          date: choice.effectiveDate,
          reason: choice.item.reason,
        }));
      if (proposal.type === 'prepare_task' && selectedPrep.length === 0) {
        toast('Sélectionne au moins une préparation.', 'error');
        return;
      }

      validateProposal(
        proposal,
        dateInput,
        validateBtn,
        ignoreBtn,
        proposal.type === 'split_task' ? selected : undefined,
        proposal.type === 'prepare_task' ? selectedPrep : undefined
      );
    });
    ignoreBtn.addEventListener('click', () => {
      if (isCreate) {
        ignoreSuggestion(proposal);
      } else {
        openIgnorePanel(card, proposal);
      }
    });

    const actions = h(
      'div',
      { class: 'proposal-actions' },
      validateBtn,
      isPrepare ? null : ignoreBtn
    );
    card.append(actions);
    return card;
  }

  /** Retire une carte localement, sans recharger la page. */
  function removeProposalLocally(proposal) {
    if (state.dayPlan) {
      state.dayPlan.proposals = (state.dayPlan.proposals || []).filter((p) => p.id !== proposal.id);
      state.dayPlan.splits = (state.dayPlan.splits || []).filter((p) => p.id !== proposal.id);
      state.dayPlan.renames = (state.dayPlan.renames || []).filter((p) => p.id !== proposal.id);
    }
    state.data.proposals = (state.data.proposals || []).filter((p) => p.id !== proposal.id);
    renderPlanner();
    renderProposals();
  }

  function feedbackSelect(options, ariaLabel) {
    const select = h('select', { class: 'ignore-select', 'aria-label': ariaLabel });
    for (const option of options) select.append(h('option', { value: option.value }, option.label));
    return select;
  }

  /**
   * Petit questionnaire quand on ignore une proposition : il apprend à l'IA
   * (pourquoi, quand revoir, taille réelle) et évite de la reproposer.
   */
  function openIgnorePanel(card, proposal) {
    const store = state.ignoreFeedback || {};
    const questionnaires = store.questionnaires || {};
    const kind = kindForProposal(proposal);
    const questionnaire = questionnaires[kind] || questionnaires.place || null;
    const taskId = proposal.target.id;
    const title = proposal.target.name;
    const date = state.selectedDate || state.data.meta.today;
    const container = card.querySelector('.proposal-actions');
    if (!container) return;
    clear(container);

    const record = (entry, message) => {
      recordFeedback(taskId, { title, kind, ...entry });
      // On ne relance PAS une analyse complète : la carte disparaît simplement
      // et la tâche reste bloquée pour cette journée.
      markTaskStatus('ignored', taskId, date);
      toast(message || 'Merci, l’IA en tiendra compte.', 'ok');
      removeProposalLocally(proposal);
    };

    // Raccourcis propres au type de proposition.
    const quick = (questionnaire && questionnaire.quick) || [];
    const quickRow = h('div', { class: 'ignore-quick' });
    for (const item of quick) {
      const button = h('button', { type: 'button', class: 'btn btn-ghost btn-small' }, item.label);
      button.addEventListener('click', () => record({ ...item.entry }));
      quickRow.append(button);
    }

    const more = h('button', { type: 'button', class: 'btn btn-secondary btn-small' }, 'Autre raison…');
    quickRow.append(more);
    container.append(quickRow);

    more.addEventListener('click', () => {
      clear(container);
      const questions = (questionnaire && questionnaire.questions) || [];
      const selects = {};
      const rows = [];

      for (const question of questions) {
        const select = feedbackSelect(question.options, question.label);
        selects[question.key] = select;
        const row = h('label', { class: 'ignore-row' }, h('span', {}, question.label), select);
        row.dataset.key = question.key;
        rows.push(row);
      }

      const syncVisibility = () => {
        for (const question of questions) {
          const row = rows.find((r) => r.dataset.key === question.key);
          if (!row) continue;
          if (!question.showIf) {
            row.hidden = false;
            continue;
          }
          const controller = selects[question.showIf.key];
          row.hidden = !(controller && (question.showIf.in || []).includes(controller.value));
        }
      };
      for (const question of questions) {
        if (question.showIf && selects[question.showIf.key]) {
          selects[question.showIf.key].addEventListener('change', syncVisibility);
        }
      }
      syncVisibility();

      const save = h('button', { type: 'button', class: 'btn btn-primary btn-small' }, 'Enregistrer');
      const cancel = h('button', { type: 'button', class: 'btn btn-ghost btn-small' }, 'Annuler');
      save.addEventListener('click', () => {
        const entry = {};
        for (const question of questions) {
          const row = rows.find((r) => r.dataset.key === question.key);
          if (row && row.hidden) continue;
          entry[question.key] = selects[question.key].value;
        }
        record(entry);
      });
      cancel.addEventListener('click', () => {
        renderPlanner();
        renderProposals();
      });

      container.append(h('div', { class: 'ignore-form' }, ...rows), h('div', { class: 'ignore-form-actions' }, save, cancel));
    });
  }

  /** Applique une proposition (réutilisé par la carte et « Tout valider »). */
  async function sendApply(proposal, dueDateValue, subtasks, preparations) {
    const body = {};
    if (dueDateValue) body.due_date = dueDateValue;
    if (Array.isArray(subtasks)) body.subtasks = subtasks;
    if (Array.isArray(preparations)) body.preparations = preparations;
    return apiJson(`/api/proposals/${encodeURIComponent(proposal.id)}/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
      body: JSON.stringify(body),
    });
  }

  /** Consomme le retour d'une application (maj locale, capacité, render). */
  function consumeApplied(proposal, result) {
    state.applied.set(proposal.id, result);
    state.daySuggestions = state.daySuggestions.filter((item) => item.id !== proposal.id);
    const planDate = state.selectedDate || state.data?.meta?.today;
    const newDueDate = result.effects?.due_date || proposal.action?.due_date || null;
    if (proposal.target?.kind === 'task' && proposal.target.id) {
      markTaskStatus('accepted', proposal.target.id, planDate);
      // La tâche quitte la journée (report) ou est supprimée : on la retire du
      // plan figé et on recale immédiatement tous les horaires.
      const leavesDay =
        (['set_due_date', 'reschedule_overdue'].includes(proposal.type) &&
          newDueDate &&
          newDueDate !== planDate) ||
        proposal.type === 'delete_task';
      if (leavesDay) {
        const taskInPlan = (state.dayPlan?.planned || []).some(
          (task) => task.id === proposal.target.id
        );
        if (state.dayPlan?.planned) {
          state.dayPlan.planned = state.dayPlan.planned.filter(
            (task) => task.id !== proposal.target.id
          );
        }
        if (proposal.size && taskInPlan && state.dayPlan && state.dayPlan.date === planDate) {
          const size = proposal.size;
          if (state.dayPlan.load && typeof state.dayPlan.load[size] === 'number') {
            state.dayPlan.load[size] = Math.max(0, state.dayPlan.load[size] - 1);
          }
          if (
            state.dayPlan.to_remove &&
            typeof state.dayPlan.to_remove[size] === 'number'
          ) {
            state.dayPlan.to_remove[size] = Math.max(0, state.dayPlan.to_remove[size] - 1);
          }
          if (
            state.dayPlan.remaining &&
            typeof state.dayPlan.remaining[size] === 'number'
          ) {
            state.dayPlan.remaining[size] += 1;
          }
          if (
            state.dayPlan.can_add &&
            typeof state.dayPlan.can_add[size] === 'number'
          ) {
            state.dayPlan.can_add[size] += 1;
          }
          if (typeof state.dayPlan.total === 'number') {
            state.dayPlan.total = Math.max(0, state.dayPlan.total - 1);
          }
        }
        removeTaskFromDayPlan(planDate, proposal.target.id);
        scheduleOverviewRefresh();
      } else if (
        ['set_due_date', 'reschedule_overdue'].includes(proposal.type) &&
        newDueDate === planDate
      ) {
        const task = (state.data?.tasks || []).find(
          (item) => item.id === proposal.target.id
        );
        addTaskToDayPlan(
          planDate,
          proposal.target.id,
          planMetaFor(task, proposal)
        );
      }
    }

    if (
      proposal.type === 'create_task' &&
      result.effects?.created &&
      newDueDate === planDate
    ) {
      addTaskToDayPlan(
        planDate,
        result.effects.created,
        planMetaFor(null, proposal)
      );
    }
    if (state.dayPlan) {
      state.dayPlan.proposals = (state.dayPlan.proposals || []).filter((p) => p.id !== proposal.id);
      state.dayPlan.splits = (state.dayPlan.splits || []).filter((p) => p.id !== proposal.id);
    }
    state.data.proposals = (state.data.proposals || []).filter((p) => p.id !== proposal.id);

    const appliedDate = result.effects?.due_date || proposal.action?.due_date;
    if (proposal.type === 'set_due_date' && proposal.size && appliedDate) {
      adjustCapacity(appliedDate, proposal.size, +1);
      if (state.dayPlan && state.dayPlan.date === appliedDate) {
        const size = proposal.size;
        if (state.dayPlan.load && typeof state.dayPlan.load[size] === 'number') {
          state.dayPlan.load[size] += 1;
        }
        if (state.dayPlan.remaining && typeof state.dayPlan.remaining[size] === 'number') {
          state.dayPlan.remaining[size] = Math.max(0, state.dayPlan.remaining[size] - 1);
        }
        if (state.dayPlan.can_add && typeof state.dayPlan.can_add[size] === 'number') {
          state.dayPlan.can_add[size] = Math.max(0, state.dayPlan.can_add[size] - 1);
        }
        if (typeof state.dayPlan.total === 'number') state.dayPlan.total += 1;
      }
    }
  }

  function pendingDayItems() {
    const plan = state.dayPlan;
    const items = [...(plan?.proposals || []), ...(plan?.renames || []), ...(plan?.splits || [])];
    const date = plan?.date;
    return items.filter(
      (p) =>
        !state.ignored.has(p.id) &&
        !state.applied.has(p.id) &&
        !feedbackBlocks(p, date) &&
        !taskIsBlocked(p, date)
    );
  }

  async function validateAllDay() {
    const items = pendingDayItems();
    if (items.length === 0) return;
    const btn = document.getElementById('validate-all-btn');
    if (btn) btn.disabled = true;

    let done = 0;
    for (const proposal of items) {
      try {
        const result = await sendApply(proposal, proposal.action?.due_date);
        consumeApplied(proposal, result);
        done += 1;
      } catch (error) {
        if (error.code === 'SESSION_REQUIRED') return;
        if (error.code === 'PROPOSAL_STALE') {
          toast('Une proposition a expiré — je recharge la journée.', 'ok');
          await selectDay(state.selectedDate || state.data.meta.today, { force: true });
          return;
        }
        toast(error.message || 'Application impossible.', 'error');
        break;
      }
    }
    if (done > 0) toast(`${done} proposition(s) appliquée(s).`, 'ok');
    renderPlanner();
    renderProposals();
    if (btn) btn.disabled = false;
  }

  async function validateProposal(
    proposal,
    dateInput,
    validateBtn,
    ignoreBtn,
    subtasks,
    preparations
  ) {
    validateBtn.disabled = true;
    ignoreBtn.disabled = true;
    const original = validateBtn.textContent;
    validateBtn.textContent = 'Application…';

    try {
      const result = await sendApply(
        proposal,
        dateInput ? dateInput.value : undefined,
        subtasks,
        preparations
      );
      consumeApplied(proposal, result);
      toast(result.message || 'Proposition appliquée.', result.verified === false ? 'error' : 'ok');

      // La préparation crée des sous-tâches : on referme et on relit Todoist.
      if (proposal.type === 'prepare_task') {
        closePrepare();
        await load({ force: true, silent: true });
        return;
      }

      // Nouvelle tâche créée : on relit Todoist pour la voir apparaître.
      if (proposal.type === 'create_task') {
        await load({ force: true, silent: true });
        return;
      }

      // Découpage depuis le détail d'une tâche : on relit et on rafraîchit.
      if (state.taskDetail.open && proposal.type === 'split_task') {
        await load({ force: true, silent: true });
        state.taskDetail.proposals = [];
        state.taskDetail.strategy = null;
        renderTaskDetail();
        return;
      }

      renderPlanner();
      renderProposals();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      if (error.code === 'PROPOSAL_STALE') {
        toast('Cette proposition a expiré — je recharge la journée.', 'ok');
        await selectDay(state.selectedDate || state.data.meta.today, { force: true });
        return;
      }
      validateBtn.disabled = false;
      ignoreBtn.disabled = false;
      validateBtn.textContent = original;
      toast(error.message || 'Application impossible.', 'error');
    }
  }

  // ---------------------------------------------------------------------------
  // Autres propositions (archivage, scission, retards)
  // ---------------------------------------------------------------------------

  function renderCleanupTools() {
    const depth = state.cleanup.depth || 0;
    els.cleanupScanBtn.disabled = Boolean(state.cleanup.loading);
    els.cleanupScanBtn.textContent = state.cleanup.loading
      ? '🔎 Analyse approfondie…'
      : depth === 0
        ? '🔎 Lancer un nettoyage approfondi'
        : `🔎 Approfondir encore (niveau ${Math.min(4, depth + 1)})`;

    const scan = state.cleanup.scan;
    if (!scan) {
      els.cleanupScanInfo.hidden = true;
      return;
    }
    const extras = [];
    if (scan.include_subtasks) extras.push('sous-tâches incluses');
    if (scan.cross_project_duplicates) extras.push('doublons entre projets');
    els.cleanupScanInfo.hidden = false;
    els.cleanupScanInfo.textContent =
      `Niveau ${scan.depth} · fantômes ≥ ${scan.ghost_days} j · ${scan.scanned_tasks} tâche(s) inspectée(s)` +
      (extras.length ? ` · ${extras.join(' · ')}` : '');
  }

  /** Relance un nettoyage en élargissant progressivement la recherche. */
  async function scanCleanup() {
    if (state.cleanup.loading) return;
    const depth = Math.min(4, (state.cleanup.depth || 0) + 1);
    state.cleanup.loading = true;
    renderCleanupTools();

    try {
      const result = await apiJson('/api/cleanup/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({ depth }),
      });
      state.cleanup.depth = result.depth;
      state.cleanup.scan = result.scan;
      state.data.proposals = Array.isArray(result.proposals) ? result.proposals : [];
      if (state.data.summary) {
        state.data.summary.proposals = result.summary || state.data.summary.proposals;
        if (result.project_diagnosis) {
          state.data.summary.project_diagnosis = result.project_diagnosis;
        }
      }
      renderProposals();
      const total = state.data.proposals.length;
      toast(
        `Nettoyage niveau ${result.depth} : ${total} proposition(s), analyse élargie.`,
        'ok'
      );
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      toast(error.message || 'Analyse approfondie impossible.', 'error');
    } finally {
      state.cleanup.loading = false;
      renderCleanupTools();
    }
  }

  function renderProposals() {
    renderCleanupTools();
    const all = Array.isArray(state.data.proposals) ? state.data.proposals : [];
    const summary = state.data.summary.proposals || { total: all.length, truncated: {} };
    const today = state.data.meta.today;
    const visible = all.filter(
      (proposal) =>
        !state.ignored.has(proposal.id) &&
        !state.applied.has(proposal.id) &&
        !feedbackBlocks(proposal, today) &&
        !taskIsBlocked(proposal, today)
    );

    els.proposalsCount.textContent = String(visible.length);
    clear(els.proposalsList);

    const truncatedTotal = Number(summary.truncated?.total || 0);
    if (truncatedTotal > 0) {
      els.proposalsNote.textContent = `${truncatedTotal} proposition(s) supplémentaire(s) masquée(s) par le plafond d’affichage.`;
      els.proposalsNote.hidden = false;
    } else {
      els.proposalsNote.hidden = true;
    }

    if (visible.length === 0) {
      els.proposalsList.append(
        h(
          'p',
          { class: 'empty-line' },
          'Rien à signaler ici : pas de projet à archiver, pas de doublon, pas de tâche abandonnée, aucun retard.'
        )
      );
      return;
    }

    for (const proposal of visible) els.proposalsList.append(proposalCard(proposal));
  }

  function renderTrash() {
    const trash = Array.isArray(state.data.trash) ? state.data.trash : [];
    clear(els.trash);
    if (trash.length === 0) {
      els.trash.hidden = true;
      return;
    }
    els.trash.hidden = false;
    els.trash.append(
      h(
        'details',
        { class: 'trash-list' },
        h('summary', {}, `Corbeille (${trash.length}) — tâches supprimées, récupérables`),
        h(
          'div',
          { class: 'trash-items' },
          trash.map((entry) =>
            h(
              'div',
              { class: 'trash-item' },
              h(
                'span',
                { class: 'trash-title' },
                entry.title,
                entry.project_name ? h('small', {}, ` · ${entry.project_name}`) : null
              ),
              h(
                'button',
                { type: 'button', class: 'btn btn-ghost btn-small', onclick: () => restoreTask(entry.id) },
                'Annuler (restaurer)'
              )
            )
          )
        )
      )
    );
  }

  async function restoreTask(trashId) {
    try {
      const result = await apiJson(`/api/trash/${encodeURIComponent(trashId)}/restore`, {
        method: 'POST',
        headers: { 'X-App-Request': '1' },
      });
      toast(result.title ? `« ${result.title} » restaurée.` : 'Tâche restaurée.', 'ok');
      await load({ silent: true });
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      toast(error.message || 'Restauration impossible.', 'error');
    }
  }

  // ---------------------------------------------------------------------------
  // Insights
  // ---------------------------------------------------------------------------

  function renderInsights() {
    const { projects, summary, meta } = state.data;
    clear(els.insights);
    const activeProjects = projects.filter((project) => !project.is_archived);
    const overdue = activeTasks()
      .filter((task) => task.is_overdue)
      .sort((a, b) => (b.days_overdue || 0) - (a.days_overdue || 0));
    const emptyProjects = activeProjects.filter((project) => project.stats.empty);
    const noProgress = activeProjects
      .filter((project) => project.stats.no_progress)
      .sort((a, b) => b.stats.tasks - a.stats.tasks);

    let blocks = 0;

    if (overdue.length > 0) {
      blocks += 1;
      els.insights.append(
        buildListBlock(
          'En retard',
          `${overdue.length} tâche(s)`,
          overdue.slice(0, 8).map((task) => taskLine(task)),
          'danger',
          overdue.length > 8 ? `Et ${overdue.length - 8} autre(s), visibles dans les projets.` : null
        )
      );
    }

    if (emptyProjects.length > 0) {
      blocks += 1;
      els.insights.append(
        buildListBlock(
          'Projets vides',
          `${emptyProjects.length} projet(s)`,
          emptyProjects.slice(0, 10).map((project) => projectLine(project, 'aucune tâche active')),
          'muted',
          emptyProjects.length > 10 ? `Et ${emptyProjects.length - 10} autre(s).` : null
        )
      );
    }

    if (noProgress.length > 0) {
      blocks += 1;
      els.insights.append(
        buildListBlock(
          'Projets sans progression',
          `${noProgress.length} projet(s)`,
          noProgress.slice(0, 10).map((project) =>
            projectLine(
              project,
              `${project.stats.tasks} tâche(s) · 0 terminée sur ${meta.completed_lookback_days} j`
            )
          ),
          'warn',
          noProgress.length > 10 ? `Et ${noProgress.length - 10} autre(s).` : null
        )
      );
    }

    if (summary.old_undated_total > 0) {
      blocks += 1;
      els.insights.append(
        h(
          'div',
          { class: 'insight-note' },
          h('strong', {}, `${summary.old_undated_total} tâche(s) ancienne(s) sans échéance`),
          h(
            'span',
            {},
            `Créées depuis plus de ${meta.old_task_days || 180} jours et sans date : de bonnes candidates pour une prochaine itération de tri.`
          )
        )
      );
    }

    if (blocks === 0) {
      els.insights.append(
        h(
          'p',
          { class: 'empty-line' },
          'Rien de particulier à signaler. Ton Todoist est peut-être simplement bien rangé.'
        )
      );
    }
  }

  function projectOpenLink(project) {
    return h(
      'a',
      {
        class: 'task-open',
        href: `https://app.todoist.com/app/project/${encodeURIComponent(project.id)}`,
        target: '_blank',
        rel: 'noopener noreferrer',
        'aria-label': `Ouvrir ${project.name} dans Todoist`,
        title: 'Ouvrir dans Todoist',
      },
      '↗'
    );
  }

  function projectLine(project, meta) {
    return h(
      'li',
      { class: 'plain-item' },
      h('span', { class: `project-dot ${colorClass(project.color)}`, 'aria-hidden': 'true' }),
      h(
        'span',
        { class: 'plain-item-body' },
        h('span', { class: 'plain-item-title' }, project.name),
        h('span', { class: 'plain-item-meta' }, meta)
      ),
      projectOpenLink(project)
    );
  }

  // ---------------------------------------------------------------------------
  // Diagnostic des projets (itération 2)
  // ---------------------------------------------------------------------------

  function renderDiagnosis() {
    const { projects, summary } = state.data;
    const plan = summary.project_diagnosis;

    clear(els.diagnosisSummary);
    clear(els.diagnosisFilters);
    clear(els.projectDiagnosis);

    if (!plan || plan.total === 0) {
      els.projectDiagnosis.append(
        h('p', { class: 'empty-line' }, 'Aucun projet actif à analyser.')
      );
      return;
    }

    // Bandeau : combien de projets par nettoyage proposé.
    for (const action of plan.actions) {
      els.diagnosisSummary.append(
        h(
          'div',
          { class: `diag-action tone-${action.tone}` },
          h('strong', {}, action.count),
          h('span', {}, action.label)
        )
      );
    }

    // Filtres (on masque ceux qui ne concernent aucun projet).
    const filters = DIAGNOSIS_FILTERS.filter(
      (filter) => filter.key === 'all' || (plan.counts[filter.key] || 0) > 0
    );
    for (const filter of filters) {
      const active = state.diagnosisFilter === filter.key;
      els.diagnosisFilters.append(
        h(
          'button',
          {
            type: 'button',
            class: `chip${active ? ' is-active' : ''}`,
            'aria-pressed': String(active),
            onclick: () => {
              state.diagnosisFilter = filter.key;
              renderDiagnosis();
            },
          },
          h('span', {}, filter.label),
          h(
            'span',
            { class: 'chip-count' },
            filter.key === 'all' ? plan.counts.all : plan.counts[filter.key]
          )
        )
      );
    }

    // Liste triée : le plus préoccupant d'abord.
    const visible = projects
      .filter((project) => !project.is_archived && project.diagnosis)
      .filter(
        (project) =>
          state.diagnosisFilter === 'all' ||
          bucketForVerdict(project.diagnosis.verdict) === state.diagnosisFilter
      )
      .sort(
        (a, b) =>
          b.diagnosis.score - a.diagnosis.score ||
          b.stats.tasks - a.stats.tasks ||
          a.name.localeCompare(b.name, 'fr-FR')
      );

    if (visible.length === 0) {
      els.projectDiagnosis.append(
        h('p', { class: 'empty-line' }, 'Aucun projet dans ce filtre.')
      );
      return;
    }

    for (const project of visible) els.projectDiagnosis.append(diagnosisCard(project));
  }

  function diagnosisMeta(stats) {
    const parts = [
      `${stats.tasks} tâche(s)`,
      `${stats.overdue} en retard`,
      `${stats.no_due} sans échéance`,
    ];
    if (stats.completed_lookback > 0) {
      parts.push(`${stats.completed_lookback} terminée(s) / 90 j`);
    }
    return parts.join(' · ');
  }

  function diagnosisCard(project) {
    const diagnosis = project.diagnosis;
    const card = h('article', { class: `diag-card tone-${diagnosis.tone}` });

    card.append(
      h(
        'div',
        { class: 'diag-head' },
        h('span', { class: `project-dot ${colorClass(project.color)}`, 'aria-hidden': 'true' }),
        h(
          'div',
          { class: 'diag-title-wrap' },
          h(
            'div',
            { class: 'diag-title-line' },
            h('span', { class: 'diag-name' }, project.name),
            project.is_inbox ? h('span', { class: 'pill pill-soft' }, 'Inbox') : null,
            h('span', { class: `pill verdict-${diagnosis.tone}` }, diagnosis.verdict_label)
          ),
          h('span', { class: 'diag-meta' }, diagnosisMeta(project.stats))
        ),
        projectOpenLink(project)
      )
    );

    if (diagnosis.signals.length > 0) {
      const list = h('ul', { class: 'diag-signals' });
      for (const signal of diagnosis.signals) {
        list.append(
          h(
            'li',
            { class: `diag-signal tone-${signal.tone}` },
            h('span', { class: 'diag-signal-label' }, signal.label),
            h('span', { class: 'diag-signal-detail' }, signal.detail)
          )
        );
      }
      card.append(list);
    }

    if (diagnosis.proposal) {
      card.append(
        h(
          'div',
          { class: `diag-proposal tone-${diagnosis.tone}` },
          h('strong', {}, diagnosis.proposal.title),
          h('span', {}, diagnosis.proposal.detail)
        )
      );
    }

    return card;
  }

  // ---------------------------------------------------------------------------
  // Exploration des projets
  // ---------------------------------------------------------------------------

  function taskMatches(task, query) {
    if (!query) return true;
    const haystack = [
      task.display_title,
      task.content,
      task.description,
      task.priority_label,
      ...(task.labels || []),
      task.due_string || '',
    ]
      .join(' ')
      .toLocaleLowerCase('fr-FR');
    return haystack.includes(query);
  }

  function buildVisibleTaskIds(projectTasks, query) {
    if (!query) return null;
    const byId = new Map(projectTasks.map((task) => [task.id, task]));
    const children = new Map();
    for (const task of projectTasks) {
      if (!task.parent_id || !byId.has(task.parent_id)) continue;
      if (!children.has(task.parent_id)) children.set(task.parent_id, []);
      children.get(task.parent_id).push(task);
    }
    const matched = new Set(
      projectTasks.filter((task) => taskMatches(task, query)).map((task) => task.id)
    );
    const visible = new Set();

    function addWithAncestors(task) {
      let current = task;
      const guard = new Set();
      while (current && !guard.has(current.id)) {
        guard.add(current.id);
        visible.add(current.id);
        current = current.parent_id ? byId.get(current.parent_id) : null;
      }
    }

    function addDescendants(task) {
      const stack = [...(children.get(task.id) || [])];
      const guard = new Set();
      while (stack.length) {
        const current = stack.pop();
        if (guard.has(current.id)) continue;
        guard.add(current.id);
        visible.add(current.id);
        stack.push(...(children.get(current.id) || []));
      }
    }

    for (const id of matched) {
      const task = byId.get(id);
      addWithAncestors(task);
      addDescendants(task);
    }
    return visible;
  }

  function sortTasks(tasks) {
    return tasks.sort((a, b) => {
      const aKey = a.order_key || '';
      const bKey = b.order_key || '';
      if (aKey && bKey && aKey !== bKey) return aKey.localeCompare(bKey);
      const aOrder = Number(a.child_order ?? 0);
      const bOrder = Number(b.child_order ?? 0);
      return aOrder - bOrder || a.display_title.localeCompare(b.display_title, 'fr-FR');
    });
  }

  function renderProjects() {
    const { projects, sections, meta } = state.data;
    const query = state.query.trim().toLocaleLowerCase('fr-FR');
    const activeProjects = projects.filter((project) => !project.is_archived);
    clear(els.projects);

    let visibleCount = 0;
    let visibleProjects = 0;

    for (const project of activeProjects) {
      const projectTasks = state.data.tasks.filter((task) => task.project_id === project.id);
      const projectMatches =
        !query ||
        project.name.toLocaleLowerCase('fr-FR').includes(query) ||
        (project.description || '').toLocaleLowerCase('fr-FR').includes(query);
      const visibleIds = projectMatches
        ? null
        : buildVisibleTaskIds(projectTasks, query);
      const hasVisibleTasks = projectMatches || (visibleIds && visibleIds.size > 0);
      if (!hasVisibleTasks) continue;

      visibleProjects += 1;
      visibleCount += projectMatches
        ? projectTasks.length
        : projectTasks.filter((task) => visibleIds.has(task.id)).length;

      const details = h('details', { class: 'project', open: query ? true : null });
      const summary = h(
        'summary',
        { class: 'project-summary' },
        h('span', { class: `project-dot ${colorClass(project.color)}`, 'aria-hidden': 'true' }),
        h(
          'span',
          { class: 'project-title-wrap' },
          h(
            'span',
            { class: 'project-title-line' },
            h('span', { class: 'project-name' }, project.name),
            project.is_inbox ? h('span', { class: 'pill pill-soft' }, 'Inbox') : null,
            project.stats.overdue > 0
              ? h('span', { class: 'pill pill-danger' }, `${project.stats.overdue} en retard`)
              : null,
            project.stats.no_progress
              ? h('span', { class: 'pill pill-warn' }, 'sans progression')
              : null
          ),
          h(
            'span',
            { class: 'project-meta' },
            `${project.stats.tasks} tâche(s)` +
              (project.stats.sections > 0 ? ` · ${project.stats.sections} section(s)` : '') +
              ` · ${project.stats.completed_lookback} terminée(s) sur ${meta.completed_lookback_days} j`
          )
        ),
        h('span', { class: 'chevron', 'aria-hidden': 'true' }, '⌄')
      );

      const body = h('div', { class: 'project-body' });
      details.append(summary, body);

      let bodyRendered = false;
      const ensureBody = () => {
        if (bodyRendered) return;
        bodyRendered = true;
        renderProjectBody(body, project, sections, projectTasks, visibleIds, query);
      };
      details.addEventListener('toggle', () => {
        if (details.open) ensureBody();
      });
      if (query) ensureBody();

      els.projects.append(details);
    }

    if (visibleProjects === 0) {
      els.projects.append(
        h(
          'p',
          { class: 'empty-line' },
          query ? 'Aucun projet ou tâche ne correspond à cette recherche.' : 'Aucun projet actif.'
        )
      );
    }

    els.searchCount.textContent = query
      ? `${visibleCount} tâche(s) dans ${visibleProjects} projet(s)`
      : '';

    const archived = state.data.summary.projects_archived;
    if (archived > 0) {
      els.archivedNote.textContent = `${archived} projet(s) archivé(s) inclus dans l’export JSON, masqué(s) ici.`;
      els.archivedNote.hidden = false;
    } else {
      els.archivedNote.hidden = true;
    }
  }

  function renderProjectBody(body, project, allSections, projectTasks, visibleIds, query) {
    // Statistiques détaillées du projet.
    body.append(
      h(
        'div',
        { class: 'project-stats' },
        statLine('Sans échéance', project.stats.no_due),
        statLine('Dates dans le titre', project.stats.title_dates),
        statLine('Conflits', project.stats.conflicts),
        project.stats.last_completed_at
          ? h(
              'span',
              { class: 'stat-line' },
              h('span', {}, 'Dernière tâche terminée'),
              h('strong', {}, formatDateOnly(project.stats.last_completed_at))
            )
          : null
      )
    );

    const byId = new Map(projectTasks.map((task) => [task.id, task]));
    const children = new Map();
    const roots = [];
    for (const task of projectTasks) {
      if (task.parent_id && byId.has(task.parent_id)) {
        if (!children.has(task.parent_id)) children.set(task.parent_id, []);
        children.get(task.parent_id).push(task);
      } else {
        roots.push(task);
      }
    }
    for (const list of children.values()) sortTasks(list);
    sortTasks(roots);

    const isVisible = (task) => !visibleIds || visibleIds.has(task.id);
    const visibleRoots = roots.filter(isVisible);

    if (visibleRoots.length === 0) {
      body.append(
        h(
          'p',
          { class: 'empty-line' },
          projectTasks.length === 0
            ? 'Aucune tâche active.'
            : 'Aucune tâche ne correspond à cette recherche.'
        )
      );
      return;
    }

    const projectSections = allSections
      .filter((section) => section.project_id === project.id && !section.is_archived)
      .sort(
        (a, b) =>
          Number(a.section_order ?? 0) - Number(b.section_order ?? 0) ||
          (a.order_key || '').localeCompare(b.order_key || '') ||
          a.name.localeCompare(b.name)
      );
    const sectionIds = new Set(projectSections.map((section) => section.id));
    const groups = new Map();
    groups.set(null, []);
    for (const section of projectSections) groups.set(section.id, []);
    for (const task of visibleRoots) {
      const key = task.section_id && sectionIds.has(task.section_id) ? task.section_id : null;
      groups.get(key).push(task);
    }

    const renderTask = (task, depth, index = 0) => {
      const listItem = h('li', { class: 'task' });
      const row = h('div', { class: `task-row${depth > 0 ? ' is-subtask' : ''}` });

      row.append(h('span', { class: `prio prio-${task.priority}` }, task.priority_label));

      const content = h('div', { class: 'task-content' });
      content.append(
        h(
          'div',
          { class: 'task-head' },
          depth > 0 ? h('span', { class: 'task-order' }, `${index + 1}.`) : null,
          h(
            'span',
            { class: 'task-title' },
            depth > 0 ? cleanTaskTitle(task) : task.display_title || task.content
          )
        )
      );

      const badges = h('div', { class: 'badges' });
      if (task.is_overdue) {
        badges.append(
          h(
            'span',
            { class: 'badge badge-danger' },
            task.days_overdue ? `En retard · ${task.days_overdue} j` : 'En retard'
          )
        );
      } else if (task.is_due_today) {
        badges.append(h('span', { class: 'badge badge-today' }, "Aujourd'hui"));
      } else if (task.due_date) {
        badges.append(h('span', { class: 'badge badge-due' }, `Échéance ${formatDate(task.due_date)}`));
      }

      if (task.due_is_recurring) badges.append(h('span', { class: 'badge' }, '↻ récurrente'));
      if (task.deadline_date) {
        badges.append(h('span', { class: 'badge' }, `Deadline ${formatDate(task.deadline_date)}`));
      }

      if (task.date_convention.valid && !task.due_date) {
        badges.append(
          h(
            'span',
            { class: 'badge badge-title' },
            `Titre → ${formatDate(task.title_due_date)} · à appliquer`
          )
        );
      }
      if (task.conflict) {
        badges.append(
          h(
            'span',
            { class: 'badge badge-warn' },
            `Conflit : titre ${formatDate(task.title_due_date)} / échéance ${formatDate(task.due_date)}`
          )
        );
      }
      if (task.date_convention.detected && !task.date_convention.valid) {
        badges.append(
          h(
            'span',
            { class: 'badge badge-warn' },
            `Date illisible${task.date_convention.reason ? ` · ${task.date_convention.reason}` : ''}`
          )
        );
      }
      for (const label of task.labels) {
        badges.append(h('span', { class: 'badge badge-label' }, `#${label}`));
      }
      if (task.is_old && !task.due_date) {
        badges.append(h('span', { class: 'badge' }, `Ancienne · ${task.age_days} j`));
      }
      if (isPreparationTask(task)) {
        badges.append(h('span', { class: 'badge badge-prep' }, '🧩 Préparation'));
      }
      if (badges.childElementCount > 0) content.append(badges);

      // Détail : voir les sous-tâches à tous les niveaux, en ajouter, découper.
      const tools = h('div', { class: 'task-tools' });
      const detailBtn = h(
        'button',
        { type: 'button', class: 'btn btn-ghost btn-small' },
        task.subtask_count ? `🗂 Voir (${task.subtask_count})` : '🗂 Voir la tâche'
      );
      detailBtn.addEventListener('click', () => openTaskDetail(task));
      tools.append(detailBtn);

      // Préparation : uniquement pour une tâche sans sous-tâches (l'IA propose
      // alors des petites étapes datées, avant ou le jour même).
      if (state.data?.ai?.enabled && !task.subtask_count && task.type !== 'note') {
        const prepareBtn = h(
          'button',
          { type: 'button', class: 'btn btn-ghost btn-small task-prepare' },
          '✨ Préparer'
        );
        prepareBtn.addEventListener('click', () => openPrepare(task));
        tools.append(prepareBtn);
      }
      content.append(tools);

      if (task.description) {
        content.append(
          h(
            'details',
            { class: 'task-note' },
            h('summary', {}, 'Note'),
            h('p', {}, task.description)
          )
        );
      }

      row.append(content, todoistLink(task.id, 'Ouvrir la tâche dans Todoist'));
      listItem.append(row);

      const childTasks = (children.get(task.id) || []).filter(isVisible);
      if (childTasks.length > 0 && depth < 12) {
        const childList = h('ul', { class: 'task-children' });
        for (const [childIndex, child] of childTasks.entries()) {
          childList.append(renderTask(child, depth + 1, childIndex));
        }
        listItem.append(childList);
      }
      return listItem;
    };

    const hasNamedSections = projectSections.length > 0;
    const sectionGroups = [
      { id: null, name: 'Sans section', tasks: groups.get(null) || [] },
      ...projectSections.map((section) => ({
        id: section.id,
        name: section.name,
        tasks: groups.get(section.id) || [],
      })),
    ].filter((group) => group.tasks.length > 0);

    for (const group of sectionGroups) {
      const section = h('section', { class: 'task-section' });
      if (hasNamedSections) {
        section.append(h('h3', { class: 'section-title' }, group.name));
      }
      const list = h('ul', { class: 'task-tree' });
      for (const task of group.tasks) list.append(renderTask(task, 0));
      section.append(list);
      body.append(section);
    }
  }

  function statLine(label, value) {
    return h(
      'span',
      { class: 'stat-line' },
      h('span', {}, label),
      h('strong', {}, value)
    );
  }

  function formatDateOnly(value) {
    const iso = String(value).slice(0, 10);
    return formatDate(iso);
  }

  // ---------------------------------------------------------------------------
  // Préparation d'une tâche (itération 12)
  // ---------------------------------------------------------------------------

  function closePrepare() {
    state.prepare.open = false;
    els.prepare.hidden = true;
  }

  function renderPrepare() {
    clear(els.prepareBody);
    els.prepareSub.textContent = state.prepare.title || '';

    if (state.prepare.loading) {
      els.prepareBody.append(
        h('p', { class: 'day-status' }, '🧠 L’IA cherche des tâches de préparation…')
      );
      return;
    }

    if (state.prepare.error) {
      els.prepareBody.append(h('p', { class: 'day-status is-error' }, state.prepare.error));
      return;
    }

    if (state.prepare.strategy) {
      els.prepareBody.append(h('p', { class: 'day-strategy' }, `🧠 ${state.prepare.strategy}`));
    }

    if (state.prepare.proposals.length === 0) {
      els.prepareBody.append(
        h(
          'p',
          { class: 'empty-line' },
          'Rien à préparer : cette tâche peut se faire telle quelle (ou elle a déjà des sous-tâches).'
        )
      );
      return;
    }

    const list = h('div', { class: 'proposals' });
    for (const proposal of state.prepare.proposals) list.append(proposalCard(proposal));
    els.prepareBody.append(list);
  }

  async function openPrepare(task) {
    state.prepare = {
      open: true,
      loading: true,
      taskId: task.id,
      title: task.display_title || task.content,
      proposals: [],
      strategy: null,
      error: null,
    };
    els.prepare.hidden = false;
    renderPrepare();

    try {
      const result = await apiJson('/api/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({ taskId: task.id }),
      });
      state.prepare.loading = false;
      state.prepare.proposals = Array.isArray(result.proposals) ? result.proposals : [];
      state.prepare.strategy = result.strategy || null;
      renderPrepare();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      state.prepare.loading = false;
      state.prepare.error = error.message || 'Impossible de préparer cette tâche.';
      renderPrepare();
    }
  }

  // ---------------------------------------------------------------------------
  // Détail d'une tâche : sous-tâches, ajout manuel, découpage assisté
  // ---------------------------------------------------------------------------

  function findTaskById(id) {
    return (state.data?.tasks || []).find((task) => task.id === id) || null;
  }

  const PREPARATION_MARKER = 'Préparation créée par Triage';

  /** Une préparation créée par l'app (sous-tâche marquée dans sa note). */
  const AUTO_LABEL = 'triage-auto';
  const FIXED_LABEL = 'triage-fixe';

  function taskLabels(task) {
    return Array.isArray(task?.labels) ? task.labels : [];
  }

  function taskHasClock(task) {
    const date = String(task?.due?.date || '');
    if (/T\d{2}:\d{2}/.test(date)) return true;
    return /\b\d{1,2}:\d{2}\b/.test(String(task?.due_string || ''));
  }

  function taskTimeMode(task) {
    const labels = taskLabels(task);
    if (labels.includes(FIXED_LABEL)) return 'fixed';
    if (labels.includes(AUTO_LABEL)) return 'auto';
    if (taskHasClock(task)) return 'confirm';
    return 'untimed';
  }

  function taskClock(task) {
    const date = String(task?.due?.date || '');
    const inDate = /T(\d{2}:\d{2})/.exec(date);
    if (inDate) return inDate[1];
    const inString = /\b(\d{1,2}:\d{2})\b/.exec(String(task?.due_string || ''));
    return inString ? inString[1].padStart(5, '0') : null;
  }

  /** Tâches principales avec une heure mais aucun label Triage. */
  function pendingTimeConfirmations(date) {
    const today = state.data?.meta?.today;
    if (!date) return [];
    return activeTasks().filter((task) => {
      const onDay =
        task.due_date === date ||
        (date === today && task.is_overdue && task.due_date !== date);
      return onDay && taskTimeMode(task) === 'confirm';
    });
  }

  function renderTimeConfirm() {
    const el = els.timeConfirm;
    if (!el) return;
    const date = currentFocusDate();
    const pending = pendingTimeConfirmations(date);
    clear(el);
    if (pending.length === 0) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.append(h('h3', { class: 'section-title' }, 'Horaires à confirmer'));
    el.append(
      h(
        'p',
        { class: 'day-status' },
        'Ces tâches ont déjà une heure mais pas encore de repère Triage. Puis-je déplacer leur horaire ?'
      )
    );
    const bulk = h(
      'button',
      { type: 'button', class: 'btn btn-secondary btn-small' },
      'Tout rendre modifiable'
    );
    bulk.addEventListener('click', async () => {
      bulk.disabled = true;
      let done = 0;
      for (const task of pending) {
        try {
          await applyTaskTimeMode(task, 'auto');
          done += 1;
        } catch {
          /* on garde la tâche dans la liste */
        }
      }
      renderTimeConfirm();
      renderDayOrder();
      toast(`${done} horaire(s) rendu(s) modifiable(s).`, 'ok');
    });
    el.append(bulk);

    const list = h('div', { class: 'time-confirm-list' });
    for (const task of pending) {
      const autoBtn = h(
        'button',
        { type: 'button', class: 'btn btn-secondary btn-small' },
        'Oui, modifiable'
      );
      const fixedBtn = h(
        'button',
        { type: 'button', class: 'btn btn-ghost btn-small' },
        'Non, horaire fixe'
      );
      autoBtn.addEventListener('click', () => setTaskTimeMode(task, 'auto', autoBtn, fixedBtn));
      fixedBtn.addEventListener('click', () => setTaskTimeMode(task, 'fixed', autoBtn, fixedBtn));
      list.append(
        h(
          'div',
          { class: 'time-confirm-row' },
          h(
            'div',
            { class: 'time-confirm-body' },
            h('span', { class: 'time-confirm-title' }, task.display_title || task.content),
            h(
              'span',
              { class: 'time-confirm-meta' },
              `Horaire actuel : ${taskClock(task) || '—'}`
            )
          ),
          autoBtn,
          fixedBtn
        )
      );
    }
    el.append(list);
  }

  async function applyTaskTimeMode(task, mode) {
    const result = await apiJson(`/api/tasks/${encodeURIComponent(task.id)}/time-mode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
      body: JSON.stringify({ mode }),
    });
    const saved = Array.isArray(result.labels) ? result.labels : [];
    task.labels = saved;
    if (state.dayOrder.data?.tasks) {
      const planned = state.dayOrder.data.tasks.find((item) => item.id === task.id);
      if (planned) planned.labels = saved;
    }
    for (const variant of state.dayOrder.data?.variants || []) {
      const item = (variant.items || []).find((entry) => entry.id === task.id);
      if (!item) continue;
      item.time_mode = mode;
      item.fixed = mode === 'fixed';
      item.fixed_time = mode === 'fixed' ? taskClock(task) : null;
    }
    return result;
  }

  async function setTaskTimeMode(task, mode, ...buttons) {
    for (const button of buttons) button.disabled = true;
    try {
      const result = await applyTaskTimeMode(task, mode);
      toast(result.message || 'Préférence enregistrée.', result.verified === false ? 'error' : 'ok');
      renderTimeConfirm();
      renderDayOrder();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      toast(error.message || 'Enregistrement impossible.', 'error');
      for (const button of buttons) button.disabled = false;
    }
  }

  function isTrainingTitle(value) {
    return /\b(sport|gym|fitness|musculation|entra[iî]nement|s[ée]ance|nonstop|cardio|natation|course [àa] pied)\b/i.test(
      String(value || '')
    );
  }

  /** Remonte jusqu'à la tâche d'entraînement la plus proche. */
  function trainingBranchRoot(task, tasks) {
    const byId = new Map((tasks || []).map((item) => [item.id, item]));
    let current = task;
    while (current) {
      if (isTrainingTitle(current.display_title || current.content || current.title)) {
        return current;
      }
      current = current.parent_id ? byId.get(current.parent_id) : null;
    }
    return task;
  }

  function isPreparationTask(task) {
    if (!task?.parent_id) return false;
    if (String(task.description || '').includes(PREPARATION_MARKER)) return true;
    // Anciennes préparations (avant le marqueur) : sous-tâche numérotée ET datée.
    // Une découpe classique n'a pas de date ; c'est ce qui les distingue.
    return Boolean(
      task.due_date && /^\s*\d+[.)]\s+/.test(String(task.display_title || task.content || ''))
    );
  }

  /** Titre sans le préfixe « 2. » : les numéros affichés sont dynamiques. */
  function cleanTaskTitle(task) {
    return String(task?.display_title || task?.content || '').replace(/^\s*\d+[.)]\s+/, '');
  }

  function hasNumberedTitle(task) {
    return /^\s*\d+[.)]\s+/.test(String(task?.display_title || task?.content || ''));
  }

  function childTasksOf(id) {
    return (state.data?.tasks || []).filter((task) => task.parent_id === id);
  }

  /** Enfants triés : ordre logique de l'IA s'il existe, sinon ordre Todoist. */
  function orderedChildrenOf(id) {
    const children = sortTasks([...childTasksOf(id)]);
    const order = state.taskDetail.orders ? state.taskDetail.orders[id] : null;
    if (!Array.isArray(order) || order.length === 0) return children;

    const byId = new Map(children.map((child) => [child.id, child]));
    const ordered = [];
    for (const childId of order) {
      const child = byId.get(childId);
      if (!child) continue;
      ordered.push(child);
      byId.delete(childId);
    }
    for (const child of children) if (byId.has(child.id)) ordered.push(child);
    return ordered;
  }

  function closeTaskDetail() {
    state.taskDetail.open = false;
    els.taskDetail.hidden = true;
  }

  function openTaskDetail(task) {
    state.taskDetail = {
      open: true,
      taskId: task.id,
      loading: false,
      error: null,
      strategy: null,
      proposals: [],
      orders: {},
      orderSummary: null,
      orderLoading: false,
      orderError: null,
    };
    els.taskDetail.hidden = false;
    renderTaskDetail();
    // L'ordre logique est calculé automatiquement dès qu'il y a plusieurs
    // sous-tâches. L'affichage actuel reste visible pendant l'analyse.
    if (childTasksOf(task.id).length > 1) loadSubtaskOrder(task);
  }

  function renderTaskNode(task, depth, index) {
    const node = h('li', { class: 'task-detail-node' });
    const head = h('div', { class: 'task-detail-node-head' });
    head.append(h('span', { class: 'task-detail-order' }, `${index + 1}.`));
    const link = h(
      'button',
      { type: 'button', class: 'task-detail-link' },
      cleanTaskTitle(task)
    );
    link.addEventListener('click', () => openTaskDetail(task));
    head.append(link);

    if (task.due_date) {
      head.append(h('span', { class: 'badge badge-due' }, formatDate(task.due_date)));
    }
    if (task.subtask_count) {
      head.append(h('span', { class: 'pill pill-soft' }, `${task.subtask_count} sous-tâche(s)`));
    }
    node.append(head);

    if (depth < 12) {
      const children = orderedChildrenOf(task.id);
      if (children.length > 0) {
        const list = h('ul', { class: 'task-detail-children' });
        for (const [childIndex, child] of children.entries()) {
          list.append(renderTaskNode(child, depth + 1, childIndex));
        }
        node.append(list);
      }
    }
    return node;
  }

  async function renumberSubtasks(task) {
    try {
      const result = await apiJson(`/api/tasks/${encodeURIComponent(task.id)}/renumber`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({}),
      });
      toast(
        result.updated > 0
          ? `${result.updated} numéro(s) recollé(s).`
          : 'Les numéros sont déjà à jour.',
        'ok'
      );
      await load({ force: true, silent: true });
      renderTaskDetail();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      toast(error.message || 'Impossible de renuméroter.', 'error');
    }
  }

  async function loadSubtaskOrder(task, { force = false } = {}) {
    if (state.taskDetail.taskId !== task.id) return;
    state.taskDetail.orderLoading = true;
    state.taskDetail.orderError = null;
    renderTaskDetail();

    try {
      const result = await apiJson(`/api/tasks/${encodeURIComponent(task.id)}/order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({ force }),
      });
      if (state.taskDetail.taskId !== task.id) return;
      state.taskDetail.orders = result.orders || {};
      state.taskDetail.orderSummary = result.strategy || null;
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      if (state.taskDetail.taskId !== task.id) return;
      state.taskDetail.orderError = error.message || 'Impossible d’ordonner les sous-tâches.';
    } finally {
      if (state.taskDetail.taskId === task.id) {
        state.taskDetail.orderLoading = false;
        renderTaskDetail();
      }
    }
  }

  function renderTaskDetail() {
    const task = findTaskById(state.taskDetail.taskId);
    clear(els.taskDetailBody);
    if (!task) {
      els.taskDetailTitle.textContent = 'Tâche introuvable';
      els.taskDetailSub.textContent = '';
      els.taskDetailBody.append(
        h('p', { class: 'empty-line' }, 'Cette tâche a peut-être été déplacée. Recharge la page.')
      );
      return;
    }

    els.taskDetailTitle.textContent = cleanTaskTitle(task);
    els.taskDetailSub.textContent = [task.project_name, task.due_date ? `échéance ${formatDate(task.due_date)}` : null]
      .filter(Boolean)
      .join(' · ');

    if (task.description) {
      els.taskDetailBody.append(h('p', { class: 'task-detail-note' }, task.description));
    }

    const children = orderedChildrenOf(task.id);
    const reorderBtn =
      children.length > 1
        ? h(
            'button',
            { type: 'button', class: 'btn btn-ghost btn-small' },
            state.taskDetail.orderLoading ? '🧠 Analyse…' : '🧠 Réordonner'
          )
        : null;
    if (reorderBtn) {
      reorderBtn.disabled = state.taskDetail.orderLoading;
      reorderBtn.addEventListener('click', () => loadSubtaskOrder(task, { force: true }));
    }

    const renumberBtn = children.some(hasNumberedTitle)
      ? h(
          'button',
          { type: 'button', class: 'btn btn-ghost btn-small' },
          '🔄 Renuméroter'
        )
      : null;
    if (renumberBtn) {
      renumberBtn.addEventListener('click', () => renumberSubtasks(task));
    }

    els.taskDetailBody.append(
      h(
        'div',
        { class: 'task-detail-heading-row' },
        h('h3', { class: 'task-detail-heading' }, `Sous-tâches (${children.length})`),
        h('div', { class: 'task-detail-heading-actions' }, renumberBtn, reorderBtn)
      )
    );

    if (state.taskDetail.orderLoading) {
      els.taskDetailBody.append(
        h('p', { class: 'day-status' }, '🧠 Analyse de l’ordre logique de toutes les sous-tâches…')
      );
    } else if (state.taskDetail.orderError) {
      els.taskDetailBody.append(
        h('p', { class: 'day-status is-error' }, state.taskDetail.orderError)
      );
    } else if (state.taskDetail.orderSummary) {
      els.taskDetailBody.append(
        h('p', { class: 'day-strategy' }, `🧠 ${state.taskDetail.orderSummary}`)
      );
    }

    if (children.length > 0) {
      const tree = h('ul', { class: 'task-detail-tree' });
      for (const [index, child] of children.entries()) {
        tree.append(renderTaskNode(child, 1, index));
      }
      els.taskDetailBody.append(tree);
      els.taskDetailBody.append(
        h(
          'p',
          { class: 'fine-print' },
          'Les numéros indiquent l’ordre d’exécution. Clique une sous-tâche pour ouvrir son propre niveau.'
        )
      );
    } else {
      els.taskDetailBody.append(
        h('p', { class: 'empty-line' }, 'Aucune sous-tâche : c’est le dernier niveau.')
      );
      if (state.data?.ai?.enabled) {
        const decomposeBtn = h(
          'button',
          { type: 'button', class: 'btn btn-secondary' },
          state.taskDetail.loading ? '🧠 Découpage en cours…' : '✂️ Découper en petits morceaux'
        );
        decomposeBtn.disabled = state.taskDetail.loading;
        decomposeBtn.addEventListener('click', () => decomposeTask(task));
        els.taskDetailBody.append(h('div', { class: 'task-detail-actions' }, decomposeBtn));
      }
    }

    // Ajout manuel d'une sous-tâche (explorateur).
    const form = h('form', { class: 'task-detail-add' });
    const input = h('input', {
      type: 'text',
      maxlength: '200',
      placeholder: 'Ajouter une sous-tâche…',
      'aria-label': 'Titre de la nouvelle sous-tâche',
    });
    const submit = h('button', { type: 'submit', class: 'btn btn-primary btn-small' }, 'Ajouter');
    form.append(input, submit);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const content = input.value.trim();
      if (content) addSubtask(task, content, submit, input);
    });
    els.taskDetailBody.append(
      h('h3', { class: 'task-detail-heading' }, 'Ajouter une sous-tâche'),
      form
    );

    if (state.taskDetail.error) {
      els.taskDetailBody.append(
        h('p', { class: 'day-status is-error' }, state.taskDetail.error)
      );
    }

    if (state.taskDetail.strategy) {
      els.taskDetailBody.append(
        h('p', { class: 'day-strategy' }, `🧠 ${state.taskDetail.strategy}`)
      );
    }

    if (state.taskDetail.proposals.length > 0) {
      const list = h('div', { class: 'proposals' });
      for (const proposal of state.taskDetail.proposals) list.append(proposalCard(proposal));
      els.taskDetailBody.append(list);
    }
  }

  async function addSubtask(task, content, button, input) {
    button.disabled = true;
    input.disabled = true;
    try {
      const result = await apiJson(`/api/tasks/${encodeURIComponent(task.id)}/subtasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({ content }),
      });
      toast(
        result.verified === false
          ? 'Sous-tâche envoyée, mais la relecture est incomplète.'
          : 'Sous-tâche ajoutée.',
        result.verified === false ? 'error' : 'ok'
      );
      await load({ force: true, silent: true });
      state.taskDetail.proposals = [];
      state.taskDetail.strategy = null;
      renderTaskDetail();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      toast(error.message || 'Impossible d’ajouter la sous-tâche.', 'error');
    } finally {
      if (button.isConnected) button.disabled = false;
      if (input.isConnected) input.disabled = false;
    }
  }

  async function decomposeTask(task) {
    state.taskDetail.loading = true;
    state.taskDetail.error = null;
    state.taskDetail.strategy = null;
    state.taskDetail.proposals = [];
    renderTaskDetail();

    try {
      const result = await apiJson(`/api/tasks/${encodeURIComponent(task.id)}/decompose`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({}),
      });
      state.taskDetail.proposals = Array.isArray(result.proposals) ? result.proposals : [];
      state.taskDetail.strategy = result.strategy || null;
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      state.taskDetail.error = error.message || 'Découpage impossible.';
    } finally {
      state.taskDetail.loading = false;
      renderTaskDetail();
    }
  }

  // ---------------------------------------------------------------------------
  // Assistant « Notes & idées »
  // ---------------------------------------------------------------------------

  function assistantDate(note) {
    const iso = String(note.created_at || '');
    if (!iso) return '';
    const date = iso.slice(0, 10);
    const time = iso.slice(11, 16);
    return time ? `${formatDate(date)} · ${time}` : formatDate(date);
  }

  function renderAssistant() {
    const stats = state.assistant.stats || { pending: 0, total: 0 };
    els.assistantBadge.textContent = String(stats.pending);
    els.assistantBadge.hidden = stats.pending === 0;
    els.assistantSub.textContent =
      stats.pending === 0 ? 'rien en attente' : `${stats.pending} en attente`;

    clear(els.assistantList);
    const notes = state.assistant.notes || [];
    if (notes.length === 0) {
      els.assistantList.append(
        h('li', { class: 'assistant-empty' }, 'Aucune note pour l’instant.')
      );
      return;
    }

    const labels = { amelioration: 'Amélioration', bug: 'Bug', note: 'Note', idee: 'Idée' };
    for (const note of notes) {
      const toggle = h(
        'button',
        {
          type: 'button',
          class: `assistant-check${note.done ? ' is-done' : ''}`,
          'aria-label': note.done ? 'Remettre à faire' : 'Marquer comme fait',
          title: note.done ? 'Remettre à faire' : 'Marquer comme fait',
        },
        note.done ? '✓' : '○'
      );
      toggle.addEventListener('click', () => toggleNote(note));

      const edit = h(
        'button',
        {
          type: 'button',
          class: 'icon-btn assistant-edit',
          'aria-label': 'Modifier la note',
          title: 'Modifier',
        },
        '✎'
      );

      const remove = h(
        'button',
        { type: 'button', class: 'icon-btn assistant-remove', 'aria-label': 'Supprimer la note', title: 'Supprimer' },
        '×'
      );
      remove.addEventListener('click', () => deleteNote(note));

      const item = h(
        'li',
        { class: `assistant-item kind-${note.kind}${note.done ? ' is-done' : ''}` },
        toggle,
        h(
          'div',
          { class: 'assistant-item-body' },
          h(
            'div',
            { class: 'assistant-item-head' },
            h('span', { class: 'assistant-kind-pill' }, labels[note.kind] || note.kind),
            h('span', { class: 'assistant-item-date' }, assistantDate(note))
          ),
          h('p', { class: 'assistant-item-text' }, note.text),
          note.context
            ? h('p', { class: 'assistant-item-context' }, `Contexte : ${note.context}`)
            : null
        ),
        h('div', { class: 'assistant-item-tools' }, edit, remove)
      );
      edit.addEventListener('click', () => renderNoteEditor(item, note));
      els.assistantList.append(item);
    }
  }

  /** Édition en place d'une note : texte + type, sans la supprimer. */
  function renderNoteEditor(item, note) {
    clear(item);
    const labels = { amelioration: 'Amélioration', bug: 'Bug', note: 'Note', idee: 'Idée' };
    const kind = h('select', { class: 'assistant-kind', 'aria-label': 'Type de note' });
    for (const [value, label] of Object.entries(labels)) {
      kind.append(h('option', { value }, label));
    }
    kind.value = note.kind;

    const text = h('textarea', {
      class: 'assistant-text',
      rows: '4',
      maxlength: '4000',
      'aria-label': 'Texte de la note',
    });
    text.value = note.text;

    const save = h('button', { type: 'submit', class: 'btn btn-primary btn-small' }, 'Enregistrer');
    const cancel = h('button', { type: 'button', class: 'btn btn-ghost btn-small' }, 'Annuler');
    cancel.addEventListener('click', () => renderAssistant());

    const form = h(
      'form',
      { class: 'assistant-edit-form' },
      kind,
      text,
      h('div', { class: 'assistant-edit-actions' }, save, cancel)
    );
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const value = text.value.trim();
      if (!value) {
        toast('La note ne peut pas être vide.', 'error');
        return;
      }
      save.disabled = true;
      try {
        await apiJson(`/api/notes/${encodeURIComponent(note.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
          body: JSON.stringify({ text: value, kind: kind.value }),
        });
        toast('Note modifiée.', 'ok');
        await loadAssistantNotes();
      } catch (error) {
        if (error.code === 'SESSION_REQUIRED') return;
        toast(error.message || 'Impossible de modifier la note.', 'error');
        save.disabled = false;
      }
    });

    item.append(form);
    text.focus();
  }

  async function loadAssistantNotes() {
    try {
      const result = await apiJson('/api/notes');
      state.assistant.notes = Array.isArray(result.notes) ? result.notes : [];
      state.assistant.stats = result.stats || { pending: 0, total: 0 };
      renderAssistant();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      /* le carnet reste vide si le serveur ne répond pas */
    }
  }

  function setAssistantOpen(open) {
    state.assistant.open = open;
    els.assistantPanel.hidden = !open;
    els.assistantFab.setAttribute('aria-expanded', String(open));
    if (open) {
      renderAssistant();
      els.assistantText.focus();
    }
  }

  async function addAssistantNote(event) {
    event.preventDefault();
    const text = els.assistantText.value.trim();
    if (!text) return;
    const submit = els.assistantForm.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      await apiJson('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({
          text,
          kind: els.assistantKind.value,
          page: 'triage',
          context: state.selectedDate ? `jour ${state.selectedDate}` : null,
        }),
      });
      els.assistantText.value = '';
      await loadAssistantNotes();
      toast('Note ajoutée. Elle sera relue à la prochaine demande OpenCode.', 'ok');
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      toast(error.message || 'Impossible d’ajouter la note.', 'error');
    } finally {
      submit.disabled = false;
    }
  }

  async function toggleNote(note) {
    try {
      await apiJson(`/api/notes/${encodeURIComponent(note.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-App-Request': '1' },
        body: JSON.stringify({ done: !note.done }),
      });
      await loadAssistantNotes();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      toast(error.message || 'Impossible de modifier la note.', 'error');
    }
  }

  async function deleteNote(note) {
    try {
      await apiJson(`/api/notes/${encodeURIComponent(note.id)}`, {
        method: 'DELETE',
        headers: { 'X-App-Request': '1' },
      });
      await loadAssistantNotes();
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      toast(error.message || 'Impossible de supprimer la note.', 'error');
    }
  }

  async function clearDoneNotes() {
    try {
      const result = await apiJson('/api/notes/clear-done', {
        method: 'POST',
        headers: { 'X-App-Request': '1' },
      });
      await loadAssistantNotes();
      toast(
        result.removed > 0 ? `${result.removed} note(s) faite(s) supprimée(s).` : 'Aucune note faite à vider.',
        'ok'
      );
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
      toast(error.message || 'Impossible de vider les notes faites.', 'error');
    }
  }

  function buildOpencodePrompt() {
    const labels = { amelioration: 'Amélioration', bug: 'Bug', note: 'Note', idee: 'Idée' };
    const pending = (state.assistant.notes || []).filter((note) => !note.done);
    if (pending.length === 0) return null;
    const lines = [
      'Voici mes demandes en attente pour le projet opencode (Triage Todoist) :',
      'Implémente-les toutes, puis liste précisément ce qui a été fait pour que je vérifie.',
      '',
    ];
    for (const note of pending) {
      lines.push(
        `- [${labels[note.kind] || note.kind}] ${note.text}${
          note.context ? ` (${note.context})` : ''
        }`
      );
    }
    return lines.join('\n');
  }

  async function copyForOpencode() {
    const prompt = buildOpencodePrompt();
    if (!prompt) {
      toast('Aucune note en attente à copier.', 'ok');
      return;
    }
    try {
      await navigator.clipboard.writeText(prompt);
      toast('Notes copiées : colle-les dans ta prochaine demande OpenCode.', 'ok');
      return;
    } catch {
      /* clipboard indisponible : on propose le fichier Markdown */
    }
    try {
      const response = await fetch('/api/notes/export');
      if (!response.ok) throw new Error('Export impossible.');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'notes-opencode.md';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      toast('Copie impossible : notes téléchargées en Markdown.', 'ok');
    } catch (error) {
      toast(error.message || 'Impossible de copier les notes.', 'error');
    }
  }

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  async function exportJson() {
    if (!state.data) return;
    const original = els.exportBtn.innerHTML;
    els.exportBtn.disabled = true;
    els.exportBtn.textContent = 'Préparation…';
    try {
      const response = await fetch('/api/export', {
        headers: { Accept: 'application/json' },
      });
      if (response.status === 401) {
        window.location.replace('/login');
        return;
      }
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error?.message || `Erreur ${response.status}.`);
      }
      const blob = await response.blob();
      const disposition = response.headers.get('content-disposition') || '';
      const match = /filename="([^"]+)"/.exec(disposition);
      const fallback = `todoist-export-${state.data.meta.today}.json`;
      const filename = match?.[1] || fallback;

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      toast('Export préparé. Sur iPhone, il arrive dans Fichiers → Téléchargements.', 'ok');
    } catch (error) {
      toast(error.message || 'Export impossible.', 'error');
    } finally {
      els.exportBtn.disabled = false;
      els.exportBtn.innerHTML = original;
    }
  }

  async function logout() {
    try {
      await apiJson('/api/logout', {
        method: 'POST',
        headers: { 'X-App-Request': '1' },
      });
    } catch (error) {
      if (error.code === 'SESSION_REQUIRED') return;
    }
    window.location.replace('/login');
  }

  function toast(message, tone = 'ok') {
    clearTimeout(state.toastTimer);
    els.toast.textContent = message;
    els.toast.className = `toast toast-${tone}`;
    els.toast.hidden = false;
    state.toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 4500);
  }

  // ---------------------------------------------------------------------------
  // Événements
  // ---------------------------------------------------------------------------

  let searchTimer = null;
  els.search.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = els.search.value;
      renderProjects();
    }, 120);
  });

  els.refreshBtn.addEventListener('click', () => load({ force: true }));
  els.retryBtn.addEventListener('click', () => load({ force: true }));
  els.exportBtn.addEventListener('click', exportJson);
  els.logoutBtn.addEventListener('click', logout);
  els.dayOrderBtn.addEventListener('click', loadDayOrder);

  for (const tab of document.querySelectorAll('[data-screen-tab]')) {
    tab.addEventListener('click', () => setScreen(tab.dataset.screenTab));
  }

  els.orderNote?.addEventListener('input', () => {
    saveOrderNote(currentFocusDate(), els.orderNote.value);
  });
  els.softMode?.addEventListener('change', () => {
    try {
      localStorage.setItem(SOFT_MODE_KEY, els.softMode.checked ? '1' : '0');
    } catch {
      /* stockage indisponible */
    }
    toast(
      els.softMode.checked
        ? 'Mode doux activé : 3 tâches max au prochain calcul.'
        : 'Mode doux désactivé.',
      'ok'
    );
  });
  els.planNote?.addEventListener('input', () => {
    saveNoteMap(PLAN_NOTES_KEY, state.planNotes, currentFocusDate(), els.planNote.value);
  });
  els.suggestionNote?.addEventListener('input', () => {
    saveNoteMap(
      SUGGESTION_NOTES_KEY,
      state.suggestionNotes,
      currentFocusDate(),
      els.suggestionNote.value
    );
  });

  for (const input of [
    els.dayStart,
    els.dayOtherStart,
    els.dayEnd,
    els.dayBreak,
    els.dayLunchStart,
    els.dayLunchEnd,
  ]) {
    input?.addEventListener('change', () => {
      readScheduleInputs({
        startChanged: input === els.dayStart || input === els.dayOtherStart,
      });
      if (els.dayOrderHint) {
        els.dayOrderHint.textContent = 'Horaires modifiés — reclique sur Réorganiser.';
      }
    });
  }

  // Assistant « Notes & idées ».
  els.assistantFab.addEventListener('click', () => setAssistantOpen(!state.assistant.open));
  els.assistantClose.addEventListener('click', () => setAssistantOpen(false));
  els.assistantForm.addEventListener('submit', addAssistantNote);
  els.assistantCopy.addEventListener('click', copyForOpencode);
  els.assistantClearDone.addEventListener('click', clearDoneNotes);

  // Nettoyage approfondi.
  els.goalPropose?.addEventListener('click', proposeGoal);
  els.cleanupScanBtn.addEventListener('click', scanCleanup);
  els.reviewCalloutBtn?.addEventListener('click', () => setScreen('review'));
  els.itheorieImportBtn?.addEventListener('click', () => els.itheorieFiles?.click());
  els.itheorieFiles?.addEventListener('change', (event) => {
    handleItheorieFiles(event.target.files);
    event.target.value = '';
  });
  els.itheorieManualBtn?.addEventListener('click', openItheorieManual);
  els.itheorieResetBtn?.addEventListener('click', resetItheorie);

  // Fenêtre de préparation et détail de tâche.
  for (const el of document.querySelectorAll('[data-close="prepare"]')) {
    el.addEventListener('click', closePrepare);
  }
  for (const el of document.querySelectorAll('[data-close="task-detail"]')) {
    el.addEventListener('click', closeTaskDetail);
  }
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (state.taskDetail.open) closeTaskDetail();
    else if (state.prepare.open) closePrepare();
    if (state.assistant.open) setAssistantOpen(false);
  });

  // Démarrage.
  state.ignored = loadIgnoredProposals();
  state.acceptedTasks = loadTaskMap(ACCEPTED_TASKS_KEY);
  state.ignoredTasks = loadTaskMap(IGNORED_TASKS_KEY);
  state.checkins = loadCheckins();
  state.feedback = loadFeedback();
  state.reminderPlans = loadReminderPlans();
  state.orderNotes = loadOrderNotes();
  state.goalState = loadGoalState();
  state.customGoals = loadCustomGoals();
  state.partialCompletions = loadNoteMap(PARTIAL_COMPLETIONS_KEY);
  state.rituals = loadNoteMap(RITUALS_KEY);
  if (els.softMode) {
    try {
      els.softMode.checked = localStorage.getItem(SOFT_MODE_KEY) === '1';
    } catch {
      /* stockage indisponible */
    }
  }
  state.planNotes = loadNoteMap(PLAN_NOTES_KEY);
  state.suggestionNotes = loadNoteMap(SUGGESTION_NOTES_KEY);
  state.scheduleSettings = loadScheduleSettings();
  syncScheduleInputs();
  try {
    const savedScreen = localStorage.getItem('todoist-triage:screen');
    if (SCREENS.includes(savedScreen)) state.screen = savedScreen;
  } catch {
    /* stockage indisponible */
  }
  setScreen(state.screen);
  setInterval(() => {
    if (state.screen === 'order') refreshOrderStartTimes();
  }, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.screen === 'order') refreshOrderStartTimes();
  });
  if ('serviceWorker' in navigator) {
    // `updateViaCache: 'none'` : le navigateur ne réutilise pas un vieux sw.js
    // en cache HTTP, sinon les mises à jour de l'app peuvent rester bloquées.
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((registration) => registration.update())
      .catch(() => {});
  }

  // Auto-mise à jour : si le serveur tourne sur une version plus récente que
  // la page chargée, on recharge une seule fois avec un paramètre qui contourne
  // le cache et le service worker. Évite de rester bloqué sur un ancien onglet.
  const BUILD_VERSION =
    document.querySelector('meta[name="app-version"]')?.getAttribute('content') || null;
  let updateCheckInFlight = false;
  async function checkForUpdate() {
    if (!BUILD_VERSION || updateCheckInFlight) return;
    updateCheckInFlight = true;
    try {
      const response = await fetch('/healthz', { cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json();
      const next = typeof data?.version === 'string' ? data.version : null;
      if (!next || next === BUILD_VERSION) return;
      const key = `todoist-triage:reloaded:${next}`;
      try {
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, '1');
      } catch {
        /* stockage indisponible : on recharge quand même */
      }
      const url = new URL(window.location.href);
      url.searchParams.set('v', next);
      window.location.replace(url.toString());
    } catch {
      /* hors-ligne : on réessaiera plus tard */
    } finally {
      updateCheckInFlight = false;
    }
  }
  setTimeout(checkForUpdate, 2000);
  setInterval(checkForUpdate, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkForUpdate();
  });

  (async () => {
    try {
      const session = await apiJson('/api/session');
      state.checkinQuestions = session.checkin?.questions || [];
      state.checkinDefaults = session.checkin?.defaults || {};
      state.ignoreFeedback = session.ignore_feedback || null;
    } catch {
      /* le questionnaire ne s'affichera pas, le reste fonctionne */
    }
    loadAssistantNotes();
    load({ force: false });
  })();
})();

const DRAFT_KEY = 'carPlannerDraft';
const PLANS_KEY = 'carPlannerPlans';

const PART_DATA = {
  oil: {
    name: '엔진오일 세트',
    limitKm: 10000,
    partCost: 45000,
    diyTasks: [
      '엔진오일 및 오일필터·에어클리너 규격품 구매하기',
      '폐유 수거통 및 렌치 준비 후 셀프 정비소 리프트 예약하기',
      '교체 완료 후 계기판 주행거리 기록 및 레벨게이지 양 점검하기'
    ],
    shopTasks: [
      '인근 정비소 방문 예약 및 엔진오일 재고 확인하기',
      '오일 교체 시 타이어 공기압 및 하부 누유 함께 점검 요청하기',
      '정비 명세서 수령 후 다음 교체 주기(10,000km 뒤) 메모하기'
    ]
  },
  coolant: {
    name: '냉각수·부동액',
    limitKm: 40000,
    partCost: 35000,
    diyTasks: [
      '차량 규격에 맞는 부동액과 정제수 준비하기',
      '엔진이 완전히 식은 상태에서 보조탱크 수위 및 호스 상태 점검하기',
      '주입 후 냉각 라인 에어빼기 작업 및 히터 작동 확인하기'
    ],
    shopTasks: [
      '냉각수 순환식 장비를 보유한 정비소 예약하기',
      '워터펌프 및 써모스탯 주변 누수 여부 함께 점검 요청하기',
      '교체 후 며칠간 냉각수 보조탱크 수위 변화 확인하기'
    ]
  },
  brake: {
    name: '브레이크 패드',
    limitKm: 30000,
    partCost: 60000,
    diyTasks: [
      '차량 연식에 맞는 전륜/후륜 브레이크 패드 및 캘리퍼 자키 준비하기',
      '패드 교체 전 브레이크액 리저버 탱크 넘침 방지 확인하기',
      '교체 직후 출발 전 브레이크 페달을 여러 번 밟아 압력 채우기'
    ],
    shopTasks: [
      '정비소 방문하여 브레이크 디스크 마모도 및 패드 잔량 확인하기',
      '패드 교체와 함께 브레이크액 수분도 테스트 요청하기',
      '주행 테스트로 제동 시 소음이나 떨림이 없는지 확인하기'
    ]
  }
};

const state = {
  step: 1,
  selectedPartKey: '',
  mileage: '',
  urgencyText: '',
  method: 'shop',
  budget: '',
  lastSimResult: null
};

let plans = [];
let currentFilter = 'active';

const draftBanner = document.getElementById('draft-banner');
const statusNotice = document.getElementById('status-notice');

const partSelect = document.getElementById('part-select');
const mileageInput = document.getElementById('mileage-input');
const step1Error = document.getElementById('step1-error');
const step1Result = document.getElementById('step1-result');
const step1ResultTitle = document.getElementById('step1-result-title');
const step1ResultDesc = document.getElementById('step1-result-desc');

const step2Section = document.getElementById('step2-section');
const step2Context = document.getElementById('step2-context');
const methodSelect = document.getElementById('method-select');
const budgetInput = document.getElementById('budget-input');
const step2Error = document.getElementById('step2-error');
const step2Result = document.getElementById('step2-result');
const step2ResultTitle = document.getElementById('step2-result-title');
const step2ResultDesc = document.getElementById('step2-result-desc');
const step2Checklist = document.getElementById('step2-checklist');

const saveActionArea = document.getElementById('save-action-area');
const btnSavePlan = document.getElementById('btn-save-plan');
const saveFeedback = document.getElementById('save-feedback');
const saveCompleteActions = document.getElementById('save-complete-actions');

const plansSection = document.getElementById('plans-section');
const plansHeading = document.getElementById('plans-heading');
const plansCount = document.getElementById('plans-count');
const plansList = document.getElementById('plans-list');
const filterButtons = document.querySelectorAll('.filter-btn');

function loadPlans() {
  try {
    const raw = localStorage.getItem(PLANS_KEY);
    plans = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(plans)) {
      plans = [];
    }
  } catch (e) {
    plans = [];
  }
}

function persistPlans() {
  localStorage.setItem(PLANS_KEY, JSON.stringify(plans));
}

function saveDraft() {
  try {
    const draft = {
      step: state.step,
      selectedPartKey: partSelect.value,
      mileage: mileageInput.value.trim(),
      method: methodSelect.value,
      budget: budgetInput.value.trim()
    };
    if (draft.selectedPartKey !== '' || draft.mileage !== '' || draft.budget !== '') {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } else {
      localStorage.removeItem(DRAFT_KEY);
    }
  } catch (e) {
    return;
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch (e) {
    return;
  }
  draftBanner.classList.add('is-hidden');
}

function updateStep1ResultView(partKey, numMileage) {
  const part = PART_DATA[partKey];
  state.selectedPartKey = partKey;
  state.mileage = numMileage;

  if (numMileage >= part.limitKm) {
    state.urgencyText = '즉시 교체 권장';
    step1ResultTitle.textContent = `[점검 결과] ${part.name} - 즉시 교체가 필요합니다!`;
    step1ResultDesc.textContent = `현재 주행거리(${numMileage.toLocaleString()}km)가 권장 주기(${part.limitKm.toLocaleString()}km)를 초과했습니다. 기본 부품비는 약 ${part.partCost.toLocaleString()}원입니다.`;
  } else {
    const remainKm = part.limitKm - numMileage;
    state.urgencyText = '여유 있음 (사전 예산 점검 가능)';
    step1ResultTitle.textContent = `[점검 결과] ${part.name} - 교체 주기까지 ${remainKm.toLocaleString()}km 남았습니다.`;
    step1ResultDesc.textContent = `아직 권장 주기 이내이지만, 미리 다음 정비를 위한 예산 시뮬레이션을 진행할 수 있습니다. 기본 부품비는 약 ${part.partCost.toLocaleString()}원입니다.`;
  }

  step1Result.classList.remove('is-hidden');
}

function updateStep2ContextBanner() {
  const part = PART_DATA[state.selectedPartKey];
  if (!part) return;
  step2Context.textContent = `1단계 선택 항목: ${part.name} (주행거리 ${Number(state.mileage).toLocaleString()}km / 상태: ${state.urgencyText} / 기본 부품비: ${part.partCost.toLocaleString()}원)`;
}

function restoreDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return;

    const draft = JSON.parse(raw);
    if (!draft) return;

    if (!draft.selectedPartKey && !draft.mileage && !draft.budget) return;

    if (draft.selectedPartKey && PART_DATA[draft.selectedPartKey]) {
      partSelect.value = draft.selectedPartKey;
    }
    if (draft.mileage !== undefined) {
      mileageInput.value = draft.mileage;
    }
    if (draft.method === 'shop' || draft.method === 'diy') {
      methodSelect.value = draft.method;
      state.method = draft.method;
    }
    if (draft.budget !== undefined) {
      budgetInput.value = draft.budget;
      state.budget = draft.budget;
    }

    const numMileage = Number(draft.mileage);
    const validStep1 =
      draft.selectedPartKey &&
      PART_DATA[draft.selectedPartKey] &&
      draft.mileage !== '' &&
      !isNaN(numMileage) &&
      numMileage >= 0 &&
      numMileage <= 200000;

    if (validStep1) {
      updateStep1ResultView(draft.selectedPartKey, numMileage);
      if (draft.step === 2) {
        state.step = 2;
        updateStep2ContextBanner();
        step2Section.classList.remove('is-hidden');
      }
    }

    draftBanner.classList.remove('is-hidden');
  } catch (e) {
    return;
  }
}

function showError(element, message, targetField) {
  element.textContent = message;
  element.classList.remove('is-hidden');
  if (targetField) {
    targetField.setAttribute('aria-invalid', 'true');
  }
}

function hideError(element, fields = []) {
  element.textContent = '';
  element.classList.add('is-hidden');
  fields.forEach((field) => field.removeAttribute('aria-invalid'));
}

function showStatusNotice(message) {
  statusNotice.textContent = message;
  statusNotice.classList.remove('is-hidden');
}

function hideStatusNotice() {
  statusNotice.textContent = '';
  statusNotice.classList.add('is-hidden');
}

function resetFormAll(showResetGuide) {
  state.step = 1;
  state.selectedPartKey = '';
  state.mileage = '';
  state.urgencyText = '';
  state.method = 'shop';
  state.budget = '';
  state.lastSimResult = null;

  partSelect.value = '';
  mileageInput.value = '';
  methodSelect.value = 'shop';
  budgetInput.value = '';

  hideError(step1Error, [partSelect, mileageInput]);
  hideError(step2Error, [budgetInput]);

  step1Result.classList.add('is-hidden');
  step2Result.classList.add('is-hidden');
  step2Section.classList.add('is-hidden');
  saveActionArea.classList.add('is-hidden');
  saveFeedback.classList.add('is-hidden');
  saveCompleteActions.classList.add('is-hidden');

  clearDraft();

  if (showResetGuide) {
    showStatusNotice('처음부터 입력할 수 있어요.');
  } else {
    hideStatusNotice();
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
  partSelect.focus();
}

function setFilter(nextFilter) {
  currentFilter = nextFilter;
  filterButtons.forEach((button) => {
    const selected = button.dataset.filter === nextFilter;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  renderPlans();
}

function saveCurrentPlan() {
  if (!state.lastSimResult) return;

  const newPlan = {
    id: `plan_${Date.now()}`,
    ...state.lastSimResult,
    status: 'active',
    createdAt: new Date().toLocaleString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  };

  try {
    const nextPlans = [newPlan, ...plans];
    localStorage.setItem(PLANS_KEY, JSON.stringify(nextPlans));
    plans = nextPlans;
  } catch (e) {
    saveFeedback.className = 'feedback-msg is-error';
    saveFeedback.textContent = '저장에 실패했습니다. 입력한 내용은 그대로 남아 있으니 잠시 후 다시 눌러 주세요.';
    saveFeedback.classList.remove('is-hidden');
    btnSavePlan.focus();
    return;
  }

  clearDraft();
  currentFilter = 'active';
  filterButtons.forEach((button) => {
    const selected = button.dataset.filter === 'active';
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  renderPlans();

  saveFeedback.className = 'feedback-msg is-success';
  saveFeedback.textContent = '정비 계획이 저장되었습니다. 아래 버튼을 누르면 저장됨 목록에서 바로 볼 수 있습니다.';
  saveFeedback.classList.remove('is-hidden');
  saveCompleteActions.classList.remove('is-hidden');
}

function renderPlans() {
  const filtered = plans.filter((plan) => {
    if (currentFilter === 'all') return true;
    return plan.status === currentFilter;
  });

  const filterLabel =
    currentFilter === 'all' ? '전체' : currentFilter === 'active' ? '저장됨' : '취소됨';
  plansCount.textContent = `${filterLabel} ${filtered.length}건 (전체 ${plans.length}건)`;

  plansList.innerHTML = '';

  if (filtered.length === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'empty-plans';

    const emptyText = document.createElement('p');
    if (plans.length === 0) {
      emptyText.textContent = '저장된 정비 계획이 없습니다. 위에서 점검과 예산 계산을 마친 뒤 저장해 보세요.';
    } else {
      emptyText.textContent = `'${filterLabel}' 상태인 계획이 없습니다.`;
    }
    emptyBox.appendChild(emptyText);

    if (plans.length > 0 && currentFilter !== 'all') {
      const showAllBtn = document.createElement('button');
      showAllBtn.type = 'button';
      showAllBtn.className = 'btn-outline btn-sm';
      showAllBtn.textContent = '전체 보기';
      showAllBtn.addEventListener('click', () => setFilter('all'));
      emptyBox.appendChild(showAllBtn);
    }

    plansList.appendChild(emptyBox);
    return;
  }

  filtered.forEach((plan) => {
    const card = document.createElement('article');
    card.className = `plan-card${plan.status === 'canceled' ? ' is-canceled' : ''}`;

    const header = document.createElement('div');
    header.className = 'plan-card-header';

    const title = document.createElement('h3');
    title.className = 'plan-card-title';
    title.textContent = `${plan.partName} (${plan.methodName})`;

    const tag = document.createElement('span');
    tag.className = `plan-status-tag${plan.status === 'canceled' ? ' is-canceled' : ''}`;
    tag.textContent = plan.status === 'active' ? '저장됨' : '취소됨';

    header.appendChild(title);
    header.appendChild(tag);

    const meta1 = document.createElement('p');
    meta1.className = 'plan-meta';
    meta1.textContent = `주행거리 ${Number(plan.mileage).toLocaleString()}km (${plan.urgencyText})`;

    const meta2 = document.createElement('p');
    meta2.className = 'plan-meta';
    meta2.textContent = `총 비용 ${plan.totalCost.toLocaleString()}원 / 예산 ${plan.budget.toLocaleString()}원 (남는 금액 ${plan.remainBudget.toLocaleString()}원)`;

    const dateEl = document.createElement('p');
    dateEl.className = 'plan-date';
    dateEl.textContent = `저장 일시: ${plan.createdAt}`;

    const btnRow = document.createElement('div');
    btnRow.className = 'btn-group';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn-outline';
    toggleBtn.textContent = plan.status === 'active' ? '계획 취소' : '저장됨으로 복구';
    toggleBtn.addEventListener('click', () => {
      plan.status = plan.status === 'active' ? 'canceled' : 'active';
      try {
        persistPlans();
      } catch (e) {
        return;
      }
      renderPlans();
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn-secondary';
    deleteBtn.textContent = '삭제';
    deleteBtn.addEventListener('click', () => {
      plans = plans.filter((item) => item.id !== plan.id);
      try {
        persistPlans();
      } catch (e) {
        return;
      }
      renderPlans();
    });

    btnRow.appendChild(toggleBtn);
    btnRow.appendChild(deleteBtn);

    card.appendChild(header);
    card.appendChild(meta1);
    card.appendChild(meta2);
    card.appendChild(dateEl);
    card.appendChild(btnRow);

    plansList.appendChild(card);
  });
}

document.getElementById('btn-clear-draft').addEventListener('click', () => {
  resetFormAll(true);
});

partSelect.addEventListener('change', () => {
  hideError(step1Error, [partSelect]);
  hideStatusNotice();
  saveDraft();
});

mileageInput.addEventListener('input', () => {
  hideError(step1Error, [mileageInput]);
  hideStatusNotice();
  saveDraft();
});

mileageInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    document.getElementById('btn-check-step1').click();
  }
});

methodSelect.addEventListener('change', () => {
  state.method = methodSelect.value;
  saveDraft();
});

budgetInput.addEventListener('input', () => {
  hideError(step2Error, [budgetInput]);
  state.budget = budgetInput.value.trim();
  saveDraft();
});

budgetInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    document.getElementById('btn-run-sim').click();
  }
});

document.getElementById('btn-check-step1').addEventListener('click', () => {
  hideStatusNotice();
  const partKey = partSelect.value;
  const rawMileage = mileageInput.value.trim();
  const numMileage = Number(rawMileage);

  if (!partKey) {
    showError(step1Error, '점검할 소모품 종류를 먼저 선택해 주세요.', partSelect);
    step1Result.classList.add('is-hidden');
    partSelect.focus();
    return;
  }

  if (rawMileage === '' || isNaN(numMileage) || numMileage < 0 || numMileage > 200000) {
    showError(
      step1Error,
      '주행거리는 0 이상 200,000 이하의 숫자로 입력한 뒤 다시 확인을 눌러 주세요.',
      mileageInput
    );
    step1Result.classList.add('is-hidden');
    mileageInput.focus();
    return;
  }

  hideError(step1Error, [partSelect, mileageInput]);
  updateStep1ResultView(partKey, numMileage);

  if (!step2Section.classList.contains('is-hidden')) {
    updateStep2ContextBanner();
  }
  saveDraft();
});

document.getElementById('btn-reset-step1').addEventListener('click', () => {
  resetFormAll(true);
});

document.getElementById('btn-go-step2').addEventListener('click', () => {
  if (!state.selectedPartKey) return;
  state.step = 2;
  updateStep2ContextBanner();
  step2Section.classList.remove('is-hidden');
  saveDraft();
  step2Section.scrollIntoView({ behavior: 'smooth' });
  methodSelect.focus();
});

document.getElementById('btn-run-sim').addEventListener('click', () => {
  if (!state.selectedPartKey || !PART_DATA[state.selectedPartKey]) {
    showError(step1Error, '1단계에서 소모품 점검을 먼저 완료해 주세요.', partSelect);
    partSelect.focus();
    return;
  }

  const method = methodSelect.value;
  const rawBudget = budgetInput.value.trim();
  const numBudget = Number(rawBudget);

  if (rawBudget === '' || isNaN(numBudget) || numBudget < 10000 || numBudget > 500000) {
    showError(
      step2Error,
      '입력 오류: 가용 예산 칸에 10,000 이상 500,000 이하의 숫자를 입력한 뒤 [예산 조건 확인 및 계획 생성] 버튼을 다시 눌러 주세요.',
      budgetInput
    );
    step2Result.classList.add('is-hidden');
    budgetInput.focus();
    return;
  }

  hideError(step2Error, [budgetInput]);
  state.method = method;
  state.budget = numBudget;
  saveDraft();

  const part = PART_DATA[state.selectedPartKey];
  const extraCost = method === 'shop' ? 40000 : 10000;
  const methodName = method === 'shop' ? '정비소 방문 교체' : '셀프 정비(DIY)';
  const totalCost = part.partCost + extraCost;

  step2Result.className = 'result-box';
  saveFeedback.classList.add('is-hidden');
  saveCompleteActions.classList.add('is-hidden');

  if (numBudget < totalCost) {
    const shortage = totalCost - numBudget;
    state.lastSimResult = null;
    step2Result.classList.add('status-warning');
    step2ResultTitle.textContent = '조건 미달: 입력한 예산으로 실행 가능한 계획이 없습니다';
    step2ResultDesc.textContent = `선택하신 [${part.name} - ${methodName}]의 총 예상 비용은 ${totalCost.toLocaleString()}원이며, 현재 입력 예산(${numBudget.toLocaleString()}원)보다 ${shortage.toLocaleString()}원이 부족합니다. 아래 [예산·방식 다시 수정]을 눌러 예산을 높이거나 공임비가 적게 드는 '셀프 정비(DIY)'로 변경해 보세요.`;
    step2Checklist.classList.add('is-hidden');
    step2Checklist.innerHTML = '';
    saveActionArea.classList.add('is-hidden');
  } else {
    const remainBudget = numBudget - totalCost;
    const tasks = method === 'shop' ? part.shopTasks : part.diyTasks;

    state.lastSimResult = {
      partKey: state.selectedPartKey,
      partName: part.name,
      mileage: state.mileage,
      urgencyText: state.urgencyText,
      method,
      methodName,
      budget: numBudget,
      totalCost,
      remainBudget,
      tasks
    };

    step2Result.classList.add('status-success');
    step2ResultTitle.textContent = `시뮬레이션 완료: ${part.name} (${methodName}) 실행 가능!`;
    step2ResultDesc.textContent = `총 예상 비용은 ${totalCost.toLocaleString()}원이며, 예산 내에서 진행 후 ${remainBudget.toLocaleString()}원이 남습니다. 아래 체크리스트를 확인하고 계획으로 저장할 수 있습니다.`;

    step2Checklist.innerHTML = '';
    tasks.forEach((task) => {
      const li = document.createElement('li');
      li.textContent = task;
      step2Checklist.appendChild(li);
    });
    step2Checklist.classList.remove('is-hidden');
    saveActionArea.classList.remove('is-hidden');
  }

  step2Result.classList.remove('is-hidden');
});

document.getElementById('btn-cancel-sim').addEventListener('click', () => {
  hideError(step2Error, [budgetInput]);
  state.lastSimResult = null;
  step2Result.className = 'result-box status-canceled';
  step2ResultTitle.textContent = '예산 시뮬레이션이 취소되었습니다';
  step2ResultDesc.textContent = '추가 예산 계획을 세우지 않고 1단계 기본 점검 결과만 유지합니다. 다시 계산하려면 아래 수정 버튼을 누르거나 처음부터 다시 시작할 수 있습니다.';
  step2Checklist.classList.add('is-hidden');
  step2Checklist.innerHTML = '';
  saveActionArea.classList.add('is-hidden');
  saveFeedback.classList.add('is-hidden');
  saveCompleteActions.classList.add('is-hidden');
  step2Result.classList.remove('is-hidden');
});

btnSavePlan.addEventListener('click', saveCurrentPlan);

document.getElementById('btn-view-plans').addEventListener('click', () => {
  plansSection.scrollIntoView({ behavior: 'smooth' });
  plansHeading.focus();
});

document.getElementById('btn-edit-step2').addEventListener('click', () => {
  step2Result.classList.add('is-hidden');
  methodSelect.value = state.method;
  budgetInput.value = state.budget;
  budgetInput.focus();
});

document.getElementById('btn-back-step1').addEventListener('click', () => {
  step2Result.classList.add('is-hidden');
  document.getElementById('step1-section').scrollIntoView({ behavior: 'smooth' });
  partSelect.focus();
});

document.getElementById('btn-reset-all').addEventListener('click', () => {
  resetFormAll(true);
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    setFilter(button.dataset.filter);
  });
});

loadPlans();
restoreDraft();
renderPlans();

'use strict';

const byId = (id) => document.getElementById(id);
const screens = {
  welcome: byId('welcome'),
  quiz: byId('quiz'),
  result: byId('result'),
  naming: byId('naming'),
  home: byId('home'),
  activity: byId('activity'),
  summary: byId('summary')
};

const quizForm = byId('quiz-form');
const brandLink = byId('brand-link');
const optionList = byId('options');
const optionTemplate = byId('option-template');
const quizTitle = byId('quiz-title');
const nextButton = byId('next');
const nameForm = byId('name-form');
const dogNameInput = byId('dog-name');
const conditionUpdate = byId('condition-update');
const dogTreatmentDialog = byId('dog-treatment-dialog');
const homeConfirmDialog = byId('home-confirm-dialog');
const homeConfirmButton = byId('home-confirm-action');
const homeRoom = byId('home-room');
const roomDog = byId('room-dog');
const roomDogArt = byId('room-dog-art');
const roomDogAtlas = byId('room-dog-atlas');
const roomDogRestingAtlas = byId('room-dog-resting-atlas');
const roomBall = byId('room-ball');
const roomBallHint = byId('room-ball-hint');
const homeActivityButtons = [...document.querySelectorAll('#activity-list [data-activity]')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const initialDogCondition = { fullness: 64, cleanliness: 78, mood: 66 };
const dogTreatmentCost = 50_000;
const initialDogSupplyStock = { walk: 1, bath: 1, feed: 1 };
const dogConditionStepMs = 4_000;
const dogCareBySize = {
  small: { mealPacks: 1, fullnessDecay: 6 },
  medium: { mealPacks: 2, fullnessDecay: 7 },
  large: { mealPacks: 3, fullnessDecay: 8 }
};
const dogActivities = {
  walk: {
    label: '간식',
    effects: ({ exercise }) => ({ fullness: -20, cleanliness: -30, mood: exercise === 2 ? 34 : 26 }),
    purchase: { name: '산책 간식', cost: 1000, effects: { mood: 8 } },
    restriction: ({ fullness }) => isDogHungry(fullness) ? '밥을 먼저 주세요' : ''
  },
  bath: {
    label: '샴푸',
    effects: () => ({ cleanliness: 100 }),
    purchase: { name: '샴푸', cost: 2000, effects: { mood: 10 } },
    restriction: ({ cleanliness }) => cleanliness >= 95 ? '이미 깨끗해요' : ''
  },
  feed: {
    label: '사료',
    effects: () => ({ fullness: 100 }),
    purchase: { name: '사료', cost: 3000, effects: { mood: 12 } },
    restriction: ({ fullness }) => fullness >= 95 ? '이미 배불러요' : ''
  },
  play: {
    label: '공 놀이',
    effects: ({ temperament }, condition) => {
      if (isDogHungryOrSick(condition)) return {};
      return { fullness: -10, cleanliness: -3, mood: temperament === 'playful' ? 21 : 15 };
    }
  }
};
const dogMoneyFormat = new Intl.NumberFormat('ko-KR', { useGrouping: false });
const homeActions = {
  finish: {
    title: '플레이를 종료할까요?',
    description: '종료하면 함께한 기록을 볼 수 있어요.',
    buttonLabel: '종료하기',
    run: finishDogSession
  },
  restart: {
    title: '첫 화면으로 돌아갈까요?',
    description: '돌아가면 지금까지의 플레이 기록이 사라져요.',
    buttonLabel: '첫 화면으로',
    run: () => window.location.assign(brandLink.href)
  }
};

let questionIndex = 0;
let answers = {};
let rankedRecommendations = [];
let recommendationIndex = 0;
let recommendedBreed;
let dogCondition;
let dogSession;
let dogConditionUpdatedAt;
let dogConditionTimer;
let roomBallHintDismissed = false;
let dogSteps;

byId('quiz-progress').max = questions.length;

function showScreen(name, heading) {
  const enteringHome = name === 'home' && screens.home.hidden;
  for (const [screenName, screen] of Object.entries(screens)) {
    screen.hidden = screenName !== name;
  }

  window.scrollTo(0, 0);
  heading.focus({ preventScroll: true });
  if (enteringHome) {
    roomBallHintDismissed = false;
    renderActivityAvailability();
  }
  if (name === 'home') showDogTreatmentNotice();
}

function renderQuestion() {
  const question = questions[questionIndex];
  const step = questionIndex + 1;
  const savedAnswer = answers[question.id];

  byId('quiz-topic').textContent = question.topic;
  byId('step-count').textContent = `${step} / ${questions.length}`;
  byId('quiz-progress').value = step;
  byId('quiz-progress').setAttribute('aria-valuetext', `총 ${questions.length}문항 중 ${step}번째 문항`);
  quizTitle.textContent = question.title;

  optionList.replaceChildren();
  for (const option of question.options) {
    const optionNode = optionTemplate.content.cloneNode(true);
    const input = optionNode.querySelector('input');

    input.value = String(option.value);
    input.checked = savedAnswer === option.value;
    optionNode.querySelector('.option-label').textContent = option.label;
    optionList.append(optionNode);
  }

  nextButton.disabled = savedAnswer === undefined;
  byId('next-label').textContent = step === questions.length ? '추천 결과 보기' : '다음 질문';
  showScreen('quiz', quizTitle);
}

function startQuiz() {
  questionIndex = 0;
  answers = {};
  recommendedBreed = undefined;
  clearInterval(dogConditionTimer);
  dogCondition = undefined;
  dogSession = undefined;
  renderQuestion();
}

function renderBreedPhoto(image, fallback, breed, alt = `${breed.name} 사진`) {
  const imagePath = `images/${breed.id}.jpg`;
  if (image.getAttribute('src') === imagePath) return;

  image.alt = alt;
  image.style.objectPosition = breed.photoPosition;
  fallback.hidden = true;
  image.hidden = false;
  image.onerror = () => {
    image.hidden = true;
    fallback.hidden = false;
  };
  image.src = imagePath;
}

function renderResult() {
  const { breed, reasons, notes } = rankedRecommendations[recommendationIndex];
  if (recommendedBreed !== breed) nameForm.reset();
  recommendedBreed = breed;
  const resultName = byId('result-name');
  resultName.textContent = breed.name;
  byId('breed-description').textContent = breed.description;
  byId('breed-size').textContent = sizeLabels[breed.size];
  byId('breed-temperament').textContent = temperamentLabels[breed.temperament];
  byId('breed-activity').textContent = exerciseLabels[breed.exercise];
  byId('breed-care').textContent = breed.care;

  byId('match-detail').hidden = reasons.length === 0;
  byId('match-reasons').textContent = reasons.join(', ');

  const careNotes = byId('care-notes');
  careNotes.replaceChildren();
  for (const note of notes) {
    const item = document.createElement('li');
    item.textContent = note;
    careNotes.append(item);
  }
  careNotes.hidden = notes.length === 0;

  renderBreedPhoto(byId('result-image'), byId('photo-error'), breed);
  showScreen('result', resultName);
}

function renderNaming() {
  dogNameInput.setCustomValidity('');
  renderBreedPhoto(byId('naming-image'), byId('naming-photo-error'), recommendedBreed);
  showScreen('naming', byId('naming-title'));
}

function renderDogCondition() {
  for (const [key, value] of Object.entries(dogCondition)) {
    byId(`${key}-meter`).value = value;
    byId(`${key}-value`).textContent = `${value}%`;
  }
  renderRoomDogPosture();
  renderActivityAvailability();
}

function isDogHungry(fullness) {
  return fullness === 0;
}

function isDogHungryOrSick({ fullness, cleanliness }) {
  return isDogHungry(fullness) || cleanliness === 0;
}

function shouldDogLieDown(condition = dogCondition) {
  return isDogHungryOrSick(condition) || condition.mood === 0;
}

function renderRoomDogPosture() {
  const resting = shouldDogLieDown() && roomDogRestingAtlas.complete && roomDogRestingAtlas.naturalWidth > 0;
  if (resting && !homeRoom.hasAttribute('data-resting')) {
    dogSteps?.cancel();
    dogSteps = undefined;
  }

  homeRoom.toggleAttribute('data-resting', resting);
  let description = '거실에 있는';
  if (resting) {
    if (dogCondition.cleanliness === 0) description = '아파서 엎드려 있는';
    else if (isDogHungry(dogCondition.fullness)) description = '배가 고파 엎드려 있는';
    else description = '기분이 좋지 않아 엎드려 있는';
  }
  const label = `${description} ${dogSession.name}`;
  if (roomDog.getAttribute('aria-label') !== label) roomDog.setAttribute('aria-label', label);
}

function renderActivityAvailability() {
  for (const button of homeActivityButtons) {
    const restriction = getDogActivityRestriction(button.dataset.activity);
    const notice = button.querySelector('.activity-restriction');
    button.setAttribute('aria-disabled', String(Boolean(restriction)));
    notice.textContent = restriction;
    notice.hidden = !restriction;
  }

  roomBall.hidden = !dogSession.hasBall;
  roomBallHint.hidden = roomBallHintDismissed;
}

function formatDogMoney(value) {
  return `${dogMoneyFormat.format(value)}원`;
}

function getDogTotalSpending(session) {
  const treatmentSpending = session.treatmentCount * dogTreatmentCost;
  return Object.values(session.activitySpending).reduce((total, amount) => total + amount, treatmentSpending);
}

function renderHomeSpending() {
  byId('home-budget').textContent = formatDogMoney(getDogTotalSpending(dogSession));
}

function showDogTreatmentNotice() {
  if (screens.home.hidden || !dogSession?.pendingTreatmentNotice || dogTreatmentDialog.open || homeConfirmDialog.open) return;

  byId('dog-treatment-amount').textContent = formatDogMoney(dogTreatmentCost);
  dogTreatmentDialog.showModal();
  dogSession.pendingTreatmentNotice = false;
  playDogSound('notice');
}

function chargeDogTreatment(previousCleanliness) {
  if (previousCleanliness === 0 || dogCondition.cleanliness !== 0) return;

  dogSession.treatmentCount += 1;
  dogSession.pendingTreatmentNotice = true;
  renderHomeSpending();
  showDogTreatmentNotice();
}

function getDogActivityRestriction(activity) {
  return dogActivities[activity].restriction?.(dogCondition) ?? '';
}

function recordDogMood(time, value) {
  const previous = dogSession.moodHistory.at(-1);
  if (previous.value === value) return;
  dogSession.moodHistory.push({ at: Math.max(previous.at, time), value });
}

function recordDogHunger(previousFullness) {
  if (!isDogHungry(previousFullness) && isDogHungry(dogCondition.fullness)) {
    dogSession.hungerCount += 1;
  }
}

function lowerMoodOnLyingDown(wasLyingDown) {
  if (!wasLyingDown && shouldDogLieDown()) {
    dogCondition.mood = Math.max(0, dogCondition.mood - 50);
  }
}

function advanceDogCondition() {
  if (!dogSession || dogSession.endedAt !== null) return;

  const now = Date.now();
  if (now < dogConditionUpdatedAt) dogConditionUpdatedAt = now;
  const steps = Math.floor((now - dogConditionUpdatedAt) / dogConditionStepMs);
  if (steps === 0) return;

  const decay = Object.entries(dogSession.conditionDecay);
  const { fullness: previousFullness, cleanliness: previousCleanliness } = dogCondition;
  for (let step = 1; step <= steps && decay.some(([key, amount]) => amount > 0 && dogCondition[key] > 0); step += 1) {
    const wasLyingDown = shouldDogLieDown();
    for (const [key, amount] of decay) {
      dogCondition[key] = Math.max(0, dogCondition[key] - amount);
    }
    lowerMoodOnLyingDown(wasLyingDown);
    recordDogMood(dogConditionUpdatedAt + step * dogConditionStepMs, dogCondition.mood);
  }
  dogConditionUpdatedAt += steps * dogConditionStepMs;

  recordDogHunger(previousFullness);
  chargeDogTreatment(previousCleanliness);
  renderDogCondition();
}

function canStartDogActivity(activity) {
  if (!dogSession || dogSession.endedAt !== null) return false;
  advanceDogCondition();
  return !dogTreatmentDialog.open && !getDogActivityRestriction(activity);
}

function buyDogSupply(activity) {
  const purchase = dogActivities[activity].purchase;
  if (!dogSession || dogSession.endedAt !== null || !purchase) return false;

  dogSession.purchaseCounts[activity] = (dogSession.purchaseCounts[activity] ?? 0) + 1;
  dogSession.activitySpending[activity] += purchase.cost;
  if (activity in dogSession.supplyStock) dogSession.supplyStock[activity] += 1;
  renderHomeSpending();
  playDogSound('purchase');
  return true;
}

function useDogSupply(activity) {
  if (!dogSession || dogSession.endedAt !== null || !dogSession.supplyStock[activity]) return false;

  dogSession.supplyStock[activity] -= 1;
  return true;
}

function applyDogActivity(activity, suppliesUsed = 0) {
  if (!dogSession || dogSession.endedAt !== null) return;

  advanceDogCondition();
  dogSession.activityCounts[activity] += 1;

  const rules = dogActivities[activity];
  const previousCondition = { ...dogCondition };
  const effects = rules.effects(dogSession.breed, previousCondition);
  const bonus = suppliesUsed ? rules.purchase.effects : {};
  for (const [key, previous] of Object.entries(previousCondition)) {
    const change = (effects[key] ?? 0) + (bonus[key] ?? 0) * suppliesUsed;
    dogCondition[key] = Math.min(100, Math.max(0, previous + change));
  }

  lowerMoodOnLyingDown(shouldDogLieDown(previousCondition));
  recordDogMood(Date.now(), dogCondition.mood);
  recordDogHunger(previousCondition.fullness);
  chargeDogTreatment(previousCondition.cleanliness);
  renderDogCondition();
  const changes = Object.entries(dogCondition)
    .filter(([key, value]) => value !== previousCondition[key])
    .map(([key, value]) => `${byId(`${key}-label`).textContent} ${value}%`);
  conditionUpdate.textContent = changes.length ? changes.join(', ') : '현재 상태가 유지됐어요.';
}

function renderHome(dogName) {
  const homeTitle = byId('home-title');
  homeTitle.textContent = dogName;
  renderBreedPhoto(byId('home-avatar-image'), byId('home-avatar-fallback'), recommendedBreed, '');
  dogSteps?.cancel();
  dogSteps = undefined;
  clearInterval(dogConditionTimer);
  dogCondition = { ...initialDogCondition };
  dogConditionUpdatedAt = Date.now();
  const activityTotals = Object.fromEntries(Object.keys(dogActivities).map((activity) => [activity, 0]));
  const { mealPacks, fullnessDecay } = dogCareBySize[recommendedBreed.size];
  dogSession = {
    name: dogName,
    breed: recommendedBreed,
    mealPacks,
    conditionDecay: {
      fullness: fullnessDecay,
      cleanliness: 2 + recommendedBreed.grooming,
      mood: recommendedBreed.exercise === 2 ? 7 : 4
    },
    startedAt: dogConditionUpdatedAt,
    endedAt: null,
    hungerCount: 0,
    treatmentCount: 0,
    hasBall: false,
    pendingTreatmentNotice: false,
    supplyStock: { ...initialDogSupplyStock },
    activityCounts: { ...activityTotals },
    purchaseCounts: {},
    activitySpending: activityTotals,
    moodHistory: [{ at: dogConditionUpdatedAt, value: dogCondition.mood }]
  };
  dogConditionTimer = setInterval(advanceDogCondition, 1000);
  renderHomeSpending();
  renderDogCondition();
  conditionUpdate.textContent = '';
  homeRoom.dataset.breed = recommendedBreed.id;
  homeRoom.dataset.ballSide = 'right';
  roomDog.dataset.side = 'right';
  showScreen('home', homeTitle);
}

function finishDogSession() {
  if (!dogSession || dogSession.endedAt !== null) return;

  advanceDogCondition();
  if (dogTreatmentDialog.open) return;
  dogSession.endedAt = Math.max(Date.now(), dogSession.moodHistory.at(-1).at);
  clearInterval(dogConditionTimer);
  dogSteps?.cancel();
  renderSessionSummary(dogSession);
  showScreen('summary', byId('summary-title'));
  drawSessionMoodChart();
  playDogSound('finish');
}

function confirmHomeAction(action) {
  if (homeConfirmDialog.open || dogTreatmentDialog.open) return;

  const { title, description, buttonLabel } = homeActions[action];
  byId('home-confirm-title').textContent = title;
  byId('home-confirm-description').textContent = description;
  homeConfirmButton.textContent = buttonLabel;
  homeConfirmButton.value = action;
  homeConfirmDialog.showModal();
}

function rollRoomBall() {
  if (!dogSession?.hasBall || !canStartDogActivity('play')) return;

  roomBallHintDismissed = true;
  applyDogActivity('play');
  homeRoom.dataset.ballSide = homeRoom.dataset.ballSide === 'right' ? 'left' : 'right';
  playDogSound('ball');
  dogSteps?.cancel();
  dogSteps = undefined;
  if (shouldDogLieDown()) return;
  roomDog.dataset.side = homeRoom.dataset.ballSide;
  if (roomDog.hidden || reducedMotion.matches) return;

  dogSteps = roomDogArt.animate(
    [
      { transform: 'translateY(0)' },
      { transform: 'translateY(-3%) rotate(-1.5deg)' },
      { transform: 'translateY(0)' }
    ],
    { duration: 320, iterations: 4, delay: 140, easing: 'ease-in-out' }
  );
}

optionList.addEventListener('change', (event) => {
  const question = questions[questionIndex];
  const option = question.options.find(({ value }) => String(value) === event.target.value);
  answers[question.id] = option.value;
  nextButton.disabled = false;
  playDogSound('select');
});

quizForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const question = questions[questionIndex];
  if (answers[question.id] === undefined) return;

  if (questionIndex === questions.length - 1) {
    rankedRecommendations = rankBreeds(answers);
    recommendationIndex = 0;
    renderResult();
    return;
  }

  questionIndex += 1;
  renderQuestion();
});

byId('previous').addEventListener('click', () => {
  if (questionIndex === 0) {
    showScreen('welcome', byId('welcome-title'));
    return;
  }

  questionIndex -= 1;
  renderQuestion();
});

byId('start').addEventListener('click', () => {
  startQuiz();
  playDogSound('select');
});
byId('change-dog').addEventListener('click', () => {
  recommendationIndex = (recommendationIndex + 1) % rankedRecommendations.length;
  renderResult();
});
byId('choose-dog').addEventListener('click', renderNaming);
byId('back-to-result').addEventListener('click', renderResult);
dogNameInput.addEventListener('input', () => dogNameInput.setCustomValidity(''));
nameForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const dogName = dogNameInput.value.trim();
  if (!dogName) {
    dogNameInput.setCustomValidity('강아지 이름을 입력해 주세요.');
    dogNameInput.reportValidity();
    return;
  }

  dogNameInput.value = dogName;
  renderHome(dogName);
});
roomBall.addEventListener('click', rollRoomBall);
byId('end-session').addEventListener('click', () => confirmHomeAction('finish'));
brandLink.addEventListener('click', (event) => {
  if (screens.home.hidden || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  event.preventDefault();
  confirmHomeAction('restart');
});
homeConfirmDialog.addEventListener('submit', (event) => {
  const action = homeActions[event.submitter?.value];
  if (!action) return;

  event.preventDefault();
  homeConfirmDialog.close();
  action.run();
});
homeConfirmDialog.addEventListener('close', showDogTreatmentNotice);
document.addEventListener('visibilitychange', advanceDogCondition);
roomDogAtlas.addEventListener('error', () => {
  roomDog.hidden = true;
  byId('room-dog-error').hidden = false;
});
roomDogRestingAtlas.addEventListener('load', () => {
  if (dogSession) renderRoomDogPosture();
});
byId('edit-answers').addEventListener('click', () => {
  questionIndex = 0;
  renderQuestion();
});

'use strict';

const careStage = byId('care-stage');
const careTitle = byId('care-title');
const careDog = byId('care-dog');
const careDogArt = careDog.querySelector('.room-dog-art');
const careInstruction = byId('care-instruction');
const careProgress = byId('care-progress');
const careFinish = byId('finish-activity');
const careBuyButton = byId('buy-care-product');
const careProgressIndicators = [...document.querySelectorAll('[data-progress-for]')];
const activityLayers = [...careStage.querySelectorAll('[data-activity-layer]')];
const walkStops = [...careStage.querySelectorAll('.walk-stop')];
const walkBallPickup = byId('walk-ball-pickup');
const walkStockSnacks = byId('walk-stock-snacks');
const bathLayer = careStage.querySelector('[data-activity-layer="bath"]');
const bathSpotOptions = [...bathLayer.querySelectorAll('.bath-spot')];
const bathShower = bathLayer.querySelector('[data-bath-tool="rinse"]');
const bathStockBottles = byId('bath-stock-bottles');
const bathFeedback = byId('bath-feedback');
const feedLayer = careStage.querySelector('[data-activity-layer="feed"]');
const feedStock = byId('feed-stock');
const feedStockPacks = byId('feed-stock-packs');
const feedPackTemplate = byId('feed-pack-template');
const feedBowl = byId('feed-bowl');

const careModes = {
  walk: { title: '산책 가기', finish: '산책 마치기', start: startWalk },
  bath: { title: '목욕하기', finish: '목욕 마치기', start: startBath },
  feed: { title: '밥 주기', finish: '식사 마치기', start: startFeed }
};

let currentCare;
let dogPosition;
let bathDrag;
let walkSnackReaction;

function positionCareDog(x, y) {
  if (dogPosition !== undefined && dogPosition !== x) {
    careStage.style.setProperty('--dog-facing', x > dogPosition ? '1' : '-1');
  }
  dogPosition = x;
  careStage.style.setProperty('--care-dog-x', `${x}%`);
  careStage.style.setProperty('--care-dog-y', `${y}%`);
}

function updateCareStatus(instruction, complete) {
  if (careInstruction.textContent !== instruction) careInstruction.textContent = instruction;
  currentCare.complete = complete;
  const label = complete ? careModes[currentCare.mode].finish : '홈으로';
  if (careFinish.textContent !== label) careFinish.textContent = label;
  careFinish.classList.toggle('button-primary', complete);
  careFinish.classList.toggle('button-outline', !complete);
}

function setCareStep(id, complete) {
  const step = byId(id);
  const status = step.querySelector('.care-step-status');
  const label = complete ? '완료' : (status.dataset.incompleteLabel ?? '');

  step.classList.toggle('is-complete', complete);
  if (status.textContent !== label) status.textContent = label;
  status.hidden = label === '';
}

function renderCarePurchase() {
  const { mode } = currentCare;
  const product = dogActivities[mode].purchase;
  const stock = dogSession.supplyStock[mode];
  careBuyButton.textContent = `${product.name} 구매 ${formatDogMoney(product.cost)}`;

  byId('care-purchase-status').textContent = `재고 ${stock}개`;

  if (mode === 'feed') return;

  const shelf = byId(`${mode}-stock`);
  const item = shelf.querySelector('template').content.firstElementChild;
  const items = shelf.querySelector('.care-stock-items');
  const shelfCount = stock + Number(Boolean(currentCare.shampoo));
  while (items.childElementCount > shelfCount) items.lastElementChild.remove();
  for (let count = items.childElementCount; count < shelfCount; count += 1) {
    const control = item.cloneNode(true);
    if (mode === 'bath') bindBathTool(control);
    items.append(control);
  }
  shelf.querySelector('.care-stock-empty').hidden = shelfCount > 0;
  if (mode === 'bath') updateBathProgress();
  if (mode === 'walk') {
    const { snacksGiven } = currentCare;
    const note = byId('walk-snack-note');
    note.hidden = stock === 0 && snacksGiven === 0;
    const message = snacksGiven > 0 ? `간식을 ${snacksGiven}개 줬어요.` : '간식을 눌러 줄 수 있어요.';
    if (note.textContent !== message) note.textContent = message;
  }
}

function enterCare(mode) {
  if (!canStartDogActivity(mode)) return;

  const activity = careModes[mode];
  dropBathTool();
  currentCare = { mode, usedSupply: false };
  dogPosition = undefined;

  careStage.dataset.mode = mode;
  careStage.dataset.breed = recommendedBreed.id;
  careStage.dataset.served = 'false';
  careStage.style.setProperty('--dog-facing', '1');
  careTitle.textContent = activity.title;
  careDog.setAttribute('aria-label', byId('home-title').textContent);

  byId('walk-stock').hidden = mode !== 'walk';
  feedStock.hidden = mode !== 'feed';
  byId('bath-stock').hidden = mode !== 'bath';

  for (const layer of activityLayers) layer.hidden = layer.dataset.activityLayer !== mode;
  for (const indicator of careProgressIndicators) indicator.hidden = indicator.dataset.progressFor !== mode;
  activity.start();
  renderCarePurchase();
  showScreen('activity', careTitle);
  playDogSound('select');
}

function startWalk() {
  currentCare.visited = new Set();
  currentCare.snacksGiven = 0;
  walkBallPickup.hidden = dogSession.hasBall;
  for (const stop of walkStops) stop.setAttribute('aria-pressed', 'false');
  positionCareDog(15, 86);
  updateWalkProgress();
}

function updateWalkProgress() {
  const visited = currentCare.visited.size;
  const total = walkStops.length;
  const complete = visited === total;
  careProgress.max = total;
  careProgress.value = visited;
  byId('care-count').textContent = `이동한 곳 ${visited} / ${total}`;
  updateCareStatus(complete
    ? '산책길의 세 지점을 모두 둘러봤어요.'
    : '길 위의 세 지점을 선택해 강아지와 산책해 보세요.', complete);
}

for (const stop of walkStops) {
  const x = Number(stop.dataset.x);
  const y = Number(stop.dataset.y);
  stop.style.left = `${x}%`;
  stop.style.top = `${y}%`;
  stop.addEventListener('click', () => {
    if (currentCare?.mode !== 'walk') return;

    positionCareDog(x, y + 30);
    currentCare.visited.add(stop);
    stop.setAttribute('aria-pressed', 'true');
    updateWalkProgress();
    playDogSound('step');
  });
}

walkBallPickup.addEventListener('click', () => {
  if (currentCare?.mode !== 'walk' || dogSession.hasBall) return;

  const keepFocus = document.activeElement === walkBallPickup;
  dogSession.hasBall = true;
  walkBallPickup.hidden = true;
  careInstruction.textContent = '공을 주웠어요. 집에서 굴릴 수 있어요.';
  playDogSound('select');
  if (keepFocus) {
    const nextStop = walkStops.find((stop) => !currentCare.visited.has(stop));
    (nextStop ?? careFinish).focus({ preventScroll: true });
  }
});

walkStockSnacks.addEventListener('click', (event) => {
  const snack = event.target.closest('.walk-snack');
  if (!snack || currentCare?.mode !== 'walk') return;
  if (!useDogSupply('walk')) return;

  const keepFocus = document.activeElement === snack;
  const nextSnack = snack.nextElementSibling ?? snack.previousElementSibling;
  currentCare.snacksGiven += 1;
  snack.remove();
  renderCarePurchase();
  playDogSound('snack');
  if (keepFocus) (nextSnack ?? careBuyButton).focus({ preventScroll: true });

  walkSnackReaction?.cancel();
  if (!reducedMotion.matches) {
    walkSnackReaction = careDogArt.animate(
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(-8%) rotate(-5deg)', offset: .35 },
        { transform: 'translateY(0) rotate(3deg)', offset: .7 },
        { transform: 'translateY(0)' }
      ],
      { duration: 460, easing: 'ease-out' }
    );
  }
});

function startBath() {
  const { size } = dogSession.breed;
  bathLayer.dataset.size = size;
  currentCare.bathSpots = bathSpotOptions.filter((spot) => {
    const sizes = spot.dataset.bathSizes;
    spot.hidden = Boolean(sizes && !sizes.split(' ').includes(size));
    return !spot.hidden;
  });
  currentCare.foamed = new Set();
  currentCare.rinsed = new Set();
  bathStockBottles.replaceChildren();
  bathFeedback.textContent = '';
  positionCareDog(49, 86);
  updateBathProgress();
}

function updateBathProgress() {
  const { bathSpots, foamed, rinsed, shampoo } = currentCare;
  const canSoap = foamed.size < bathSpots.length;
  const hasShampoo = shampoo || dogSession.supplyStock.bath > 0;
  const finished = rinsed.size === bathSpots.length;

  for (const spot of bathSpots) {
    spot.dataset.state = rinsed.has(spot) ? 'clean' : foamed.has(spot) ? 'foam' : 'dirty';
  }

  for (const bottle of bathStockBottles.children) {
    const available = canSoap && (!shampoo || bottle === shampoo);
    bottle.setAttribute('aria-disabled', String(!available));
    bottle.classList.toggle('is-stock-guide', available);
  }
  bathShower.setAttribute('aria-disabled', String(finished));
  bathShower.classList.toggle('is-shower-guide', !canSoap && !finished);

  const instruction = canSoap
    ? `진열대의 샴푸를 끌어 ${bathSpots.length}곳에 거품을 내고 헹궈주세요.`
    : '샤워기를 잡아 끌면서 거품을 헹궈주세요.';
  setCareStep('soap-step', !canSoap);
  setCareStep('rinse-step', finished);
  const status = hasShampoo ? instruction : '샴푸를 구매하면 비누칠을 시작할 수 있어요.';
  updateCareStatus(finished ? '거품을 모두 헹궜어요.' : status, finished);
}

function washBathSpots(spots) {
  if (currentCare?.mode !== 'bath' || !bathDrag) return;

  const { foamed, rinsed } = currentCare;
  const soaping = bathDrag.tool.dataset.bathTool === 'soap';
  const treated = soaping ? foamed : rinsed;
  const changed = spots.filter((spot) => !treated.has(spot) && (soaping || foamed.has(spot)));
  if (!changed.length) return;

  const openingShampoo = soaping && !currentCare.shampoo;
  if (openingShampoo) {
    if (!useDogSupply('bath')) return;
    const bottle = bathDrag.tool;
    currentCare.shampoo = bottle;
    currentCare.usedSupply = true;
    bottle.setAttribute('aria-label', '사용 중인 샴푸로 비누칠하기');
    bottle.querySelector('.bath-bottle-label').hidden = false;
  }
  for (const spot of changed) treated.add(spot);
  if (openingShampoo) renderCarePurchase();
  else updateBathProgress();
  if (soaping) playDogSound('soap');
  const areas = changed.map((spot) => spot.dataset.area).join(', ');
  bathFeedback.textContent = `${areas} ${soaping ? '비누칠' : '헹구기'} 완료`;
}

function bathSpotInStroke(spot, from, to) {
  const bounds = spot.getBoundingClientRect();
  const x = bounds.left + bounds.width / 2 - from.x;
  const y = bounds.top + bounds.height / 2 - from.y;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  const fraction = lengthSquared ? Math.min(1, Math.max(0, (x * dx + y * dy) / lengthSquared)) : 0;
  return Math.hypot(x - dx * fraction, y - dy * fraction) <= bounds.width / 2;
}

function pickUpBathTool(tool, pointerId) {
  if (currentCare?.mode !== 'bath' || bathDrag || tool.getAttribute('aria-disabled') === 'true') return false;

  const bounds = tool.getBoundingClientRect();
  bathDrag = {
    tool,
    pointerId,
    originX: bounds.left + bounds.width / 2,
    originY: bounds.top + bounds.height / 2
  };
  tool.style.width = `${bounds.width}px`;
  tool.classList.add('is-dragging');
  tool.setAttribute('aria-pressed', 'true');
  return true;
}

function moveBathTool(point) {
  const { tool, originX, originY } = bathDrag;
  tool.style.translate = `${point.x - originX}px ${point.y - originY}px`;
  bathDrag.point = point;
  if (tool === bathShower) playDogSound('rinse');
}

function dropBathTool() {
  if (!bathDrag) return;

  const { tool, pointerId } = bathDrag;
  bathDrag = undefined;
  tool.style.removeProperty('width');
  tool.style.removeProperty('translate');
  tool.classList.remove('is-dragging');
  tool.setAttribute('aria-pressed', 'false');
  if (pointerId !== null && tool.hasPointerCapture(pointerId)) tool.releasePointerCapture(pointerId);
}

function endBathPointer(event) {
  if (bathDrag?.pointerId === event.pointerId) dropBathTool();
}

const bathKeySteps = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

function bindBathTool(tool) {
  tool.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    if (bathDrag?.pointerId === null) dropBathTool();
    if (!pickUpBathTool(tool, event.pointerId)) return;

    tool.setPointerCapture(event.pointerId);
    moveBathTool({ x: event.clientX, y: event.clientY });
  });
  tool.addEventListener('pointermove', (event) => {
    if (bathDrag?.pointerId !== event.pointerId) return;
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      dropBathTool();
      return;
    }

    const from = bathDrag.point;
    const to = { x: event.clientX, y: event.clientY };
    moveBathTool(to);
    if (tool.getAttribute('aria-disabled') === 'false') {
      washBathSpots(currentCare.bathSpots.filter((spot) => bathSpotInStroke(spot, from, to)));
    }
  });
  tool.addEventListener('pointerup', endBathPointer);
  tool.addEventListener('pointercancel', endBathPointer);
  tool.addEventListener('lostpointercapture', endBathPointer);
  tool.addEventListener('click', (event) => {
    if (event.detail !== 0) return;

    if (bathDrag?.tool === tool && bathDrag.pointerId === null) dropBathTool();
    else pickUpBathTool(tool, null);
  });
  tool.addEventListener('keydown', (event) => {
    if (bathDrag?.tool !== tool || bathDrag.pointerId !== null) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      dropBathTool();
      return;
    }

    const direction = bathKeySteps[event.key];
    if (!direction) return;

    event.preventDefault();
    const first = direction > 0 ? -1 : 0;
    const { bathSpots } = currentCare;
    const index = ((bathDrag.spotIndex ?? first) + direction + bathSpots.length) % bathSpots.length;
    bathDrag.spotIndex = index;
    const spot = bathSpots[index];
    const bounds = spot.getBoundingClientRect();
    moveBathTool({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
    washBathSpots([spot]);

    if (tool.getAttribute('aria-disabled') === 'true') {
      dropBathTool();
      const next = bathShower.getAttribute('aria-disabled') === 'true' ? careFinish : bathShower;
      next.focus({ preventScroll: true });
    }
  });
  tool.addEventListener('blur', () => {
    if (bathDrag?.tool === tool && bathDrag.pointerId === null) dropBathTool();
  });
}

bindBathTool(bathShower);

function startFeed() {
  currentCare.packsServed = 0;
  feedStockPacks.replaceChildren();
  feedBowl.classList.remove('is-drop-target', 'is-over-drop-target');
  positionCareDog(24, 83);
  updateFeedProgress();
}

function updateFeedProgress() {
  const { packsServed } = currentCare;
  const { mealPacks } = dogSession;
  const remaining = mealPacks - packsServed;
  const served = remaining === 0;
  const stock = dogSession.supplyStock.feed;
  for (let count = feedStockPacks.childElementCount; count < stock; count += 1) {
    const pack = feedPackTemplate.content.firstElementChild.cloneNode(true);
    bindFeedDrag(pack);
    feedStockPacks.append(pack);
  }
  for (const pack of feedStockPacks.children) {
    pack.disabled = served;
    pack.classList.toggle('is-stock-guide', !served);
  }
  byId('feed-stock-empty').hidden = stock > 0;
  feedLayer.dataset.served = String(served);
  careStage.dataset.served = String(served);
  const fillScale = Math.sqrt(packsServed / mealPacks);
  feedBowl.style.setProperty('--feed-fill-scale', String(fillScale));
  byId('feed-progress-count').textContent = `${packsServed} / ${mealPacks}팩`;
  const instruction = stock > 0
    ? `사료팩 ${remaining}개를 밥그릇으로 끌어 놓아주세요.`
    : `사료팩 ${remaining}개를 더 구매해 주세요.`;
  setCareStep('feed-step', served);
  updateCareStatus(served ? '사료를 모두 담았어요.' : instruction, served);
}

function serveFood(pack) {
  if (currentCare?.mode !== 'feed' || currentCare.complete || pack.parentElement !== feedStockPacks) return;
  if (!useDogSupply('feed')) return;

  const keepFocus = document.activeElement === pack;
  currentCare.packsServed += 1;
  currentCare.usedSupply = true;
  pack.remove();
  updateFeedProgress();
  if (currentCare.complete) positionCareDog(34, 81);
  renderCarePurchase();
  playDogSound('kibble');
  if (keepFocus) {
    const next = currentCare.complete ? careFinish : feedStockPacks.firstElementChild ?? careBuyButton;
    next.focus({ preventScroll: true });
  }
}

function pointerIsOverFeedBowl({ clientX, clientY }) {
  const { left, right, top, bottom } = feedBowl.getBoundingClientRect();
  return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
}

function bindFeedDrag(pack) {
  let drag;

  function endDrag() {
    drag = undefined;
    pack.style.removeProperty('translate');
    pack.classList.remove('is-dragging');
    feedBowl.classList.remove('is-drop-target', 'is-over-drop-target');
  }

  pack.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0 || pack.disabled) return;

    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, session: currentCare };
    pack.setPointerCapture(event.pointerId);
  });
  pack.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;

    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(x, y) < 7) return;

    drag.moved = true;
    pack.style.translate = `${x}px ${y}px`;
    pack.classList.add('is-dragging');
    feedBowl.classList.add('is-drop-target');
    feedBowl.classList.toggle('is-over-drop-target', pointerIsOverFeedBowl(event));
  });
  pack.addEventListener('pointerup', (event) => {
    if (drag?.id !== event.pointerId) return;

    const shouldPlace = drag.session === currentCare && drag.moved && pointerIsOverFeedBowl(event);
    endDrag();
    if (shouldPlace) serveFood(pack);
  });
  pack.addEventListener('lostpointercapture', endDrag);
  pack.addEventListener('click', (event) => {
    if (event.detail === 0) serveFood(pack);
  });
}

byId('activity-list').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-activity]');
  if (button) enterCare(button.dataset.activity);
});
careBuyButton.addEventListener('click', () => {
  if (!currentCare) return;
  const { mode } = currentCare;
  if (!buyDogSupply(mode)) return;

  if (mode === 'feed') updateFeedProgress();
  renderCarePurchase();
});
careFinish.addEventListener('click', () => {
  if (!currentCare) return;

  const { mode, usedSupply, complete, packsServed, snacksGiven } = currentCare;
  if (mode === 'feed' && !complete) dogSession.supplyStock.feed += packsServed;
  walkSnackReaction?.cancel();
  walkSnackReaction = undefined;
  dropBathTool();
  currentCare = undefined;
  showScreen('home', byId('home-title'));
  if (complete) {
    applyDogActivity(mode, mode === 'walk' ? snacksGiven : Number(usedSupply));
    if (!dogTreatmentDialog.open) playDogSound('finish');
  }
});

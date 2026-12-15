'use strict';

const summaryMoodChart = byId('summary-mood-chart');
let moodChartSession;

function averageSessionMood(session) {
  const duration = session.endedAt - session.startedAt;
  if (duration === 0) return session.moodHistory.at(-1).value;

  const weightedMood = session.moodHistory.reduce((total, sample, index) => {
    const nextTime = session.moodHistory[index + 1]?.at ?? session.endedAt;
    return total + sample.value * (nextTime - sample.at);
  }, 0);
  return Math.round(weightedMood / duration);
}

function appendSummarySpendingRow(rows, label, count, spending) {
  const row = rows.insertRow();
  const heading = document.createElement('th');
  heading.scope = 'row';
  heading.textContent = label;
  row.append(heading);
  row.insertCell().textContent = `${count}회`;
  row.insertCell().textContent = formatDogMoney(spending);
}

function renderSessionSummary(session) {
  moodChartSession = session;

  const activityRows = byId('summary-activity-rows');
  activityRows.replaceChildren();
  for (const [activity, rule] of Object.entries(dogActivities)) {
    const count = rule.purchase ? (session.purchaseCounts[activity] ?? 0) : session.activityCounts[activity];
    appendSummarySpendingRow(activityRows, rule.label, count, session.activitySpending[activity]);
  }
  if (session.treatmentCount > 0) {
    appendSummarySpendingRow(activityRows, '치료비', session.treatmentCount, session.treatmentCount * dogTreatmentCost);
  }

  const average = averageSessionMood(session);
  const final = session.moodHistory.at(-1).value;
  byId('summary-mood-average').textContent = `${average}%`;
  byId('summary-mood-final').textContent = `${final}%`;
  byId('summary-hunger-count').textContent = `${session.hungerCount}회`;
  byId('summary-illness-count').textContent = `${session.treatmentCount}회`;
  let assessment = '함께 지낸 시간 동안 기분은 대체로 보통이었어요.';
  if (average >= 75) assessment = '함께 지낸 시간 동안 기분이 대체로 좋았어요.';
  if (average < 45) assessment = '함께 지낸 시간 동안 기분 점수가 낮은 편이었어요.';
  byId('summary-mood-assessment').textContent = assessment;
  summaryMoodChart.setAttribute('aria-label', `${session.name}의 기분 변화. 시작 ${session.moodHistory[0].value}%, 평균 ${average}%, 종료 ${final}%`);
}

function drawSessionMoodChart() {
  if (!moodChartSession) return;

  const { width, height } = summaryMoodChart.getBoundingClientRect();
  if (!width || !height) return;

  const ratio = window.devicePixelRatio || 1;
  summaryMoodChart.width = Math.round(width * ratio);
  summaryMoodChart.height = Math.round(height * ratio);
  const context = summaryMoodChart.getContext('2d');
  if (!context) return;
  context.scale(ratio, ratio);

  const left = 42;
  const right = width - 10;
  const top = 12;
  const bottom = height - 10;
  const { startedAt, endedAt, moodHistory } = moodChartSession;
  const duration = Math.max(1, endedAt - startedAt);
  const xAt = (time) => left + (time - startedAt) / duration * (right - left);
  const yAt = (mood) => bottom - mood / 100 * (bottom - top);

  context.font = '12px sans-serif';
  context.textAlign = 'right';
  context.textBaseline = 'middle';
  context.fillStyle = '#576459';
  context.strokeStyle = '#d8ddd1';
  for (const value of [0, 50, 100]) {
    const y = yAt(value);
    context.beginPath();
    context.moveTo(left, y);
    context.lineTo(right, y);
    context.stroke();
    context.fillText(`${value}%`, left - 8, y);
  }

  const line = new Path2D();
  let previous = moodHistory[0];
  line.moveTo(left, yAt(previous.value));
  for (const sample of moodHistory.slice(1)) {
    const x = xAt(sample.at);
    line.lineTo(x, yAt(previous.value));
    line.lineTo(x, yAt(sample.value));
    previous = sample;
  }
  const endY = yAt(previous.value);
  line.lineTo(right, endY);

  const area = new Path2D(line);
  area.lineTo(right, bottom);
  area.lineTo(left, bottom);
  area.closePath();
  context.fillStyle = '#e8eee2';
  context.fill(area);
  context.strokeStyle = '#264e38';
  context.lineWidth = 2.5;
  context.lineJoin = 'round';
  context.stroke(line);
  context.beginPath();
  context.arc(right, endY, 3.5, 0, Math.PI * 2);
  context.fillStyle = '#264e38';
  context.fill();
}

window.addEventListener('resize', drawSessionMoodChart);

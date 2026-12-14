'use strict';

function evaluateBreed(breed, answers) {
  let score = 0;
  const reasons = [];
  const notes = [];

  if (answers.size === breed.size) {
    score += 5;
    reasons.push(`원하는 크기 (${sizeLabels[breed.size]})`);
  } else if (answers.size !== 'any') {
    score -= 1;
    notes.push(`선택한 크기는 ${sizeLabels[answers.size]}이고, 이 견종은 ${sizeLabels[breed.size]}으로 분류했어요.`);
  }

  if (answers.temperament === breed.temperament) {
    score += 4;
    reasons.push(temperamentLabels[breed.temperament]);
  }

  if (answers.exercise >= breed.exercise) {
    score += answers.exercise === breed.exercise ? 3 : 2;
    reasons.push('산책 시간');
  } else {
    score -= 5 * (breed.exercise - answers.exercise);
    notes.push('현재 산책 계획이 짧을 수 있어요. 산책과 놀이 시간을 더 확보할 수 있는지 살펴보세요.');
  }

  if (answers.noise === 'sensitive') {
    if (breed.quiet) {
      score += 2;
      reasons.push('비교적 조용한 편');
    } else {
      score -= 2;
      notes.push('소음이 걱정된다면 입양 전에 실제로 만날 강아지가 언제, 얼마나 자주 짖는지 물어보세요.');
    }
  }

  if (answers.grooming >= breed.grooming) {
    score += 2;
    reasons.push('가능한 털 관리 범위');
  } else {
    score -= 3 * (breed.grooming - answers.grooming);
    notes.push('선택한 것보다 빗질이나 미용에 시간과 비용이 더 들 수 있어요.');
  }

  return { breed, score, reasons, notes };
}

function rankBreeds(answers) {
  return breeds
    .map((breed) => evaluateBreed(breed, answers))
    .sort((first, second) => second.score - first.score);
}

function recommendBreed(answers) {
  return rankBreeds(answers)[0];
}

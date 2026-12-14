'use strict';

const questions = [
  {
    id: 'temperament',
    topic: '성격',
    title: '어떤 성격의 강아지가 좋아요?',
    options: [
      { value: 'independent', label: '자립적이고 가족과 유대가 깊은 강아지' },
      { value: 'affectionate', label: '보호자에게 살갑고 애교가 많은 강아지' },
      { value: 'playful', label: '호기심이 많고 함께 놀기 좋아하는 강아지' },
      { value: 'any', label: '특별히 떠오르는 성격은 없어요' }
    ]
  },
  {
    id: 'size',
    topic: '크기',
    title: '어떤 크기의 강아지를 원해요?',
    options: [
      { value: 'small', label: '소형견' },
      { value: 'medium', label: '중형견' },
      { value: 'large', label: '대형견' },
      { value: 'any', label: '크기는 상관없어요' }
    ]
  },
  {
    id: 'exercise',
    topic: '산책',
    title: '하루에 얼마나 산책할 수 있어요?',
    options: [
      { value: 0, label: '30분 미만' },
      { value: 1, label: '30분 이상 ~ 1시간 미만' },
      { value: 2, label: '1시간 이상' }
    ]
  },
  {
    id: 'noise',
    topic: '주거 환경',
    title: '집에서 짖음이 얼마나 신경 쓰여요?',
    options: [
      { value: 'sensitive', label: '이웃과 가까워서 조용한 편이면 좋겠어요' },
      { value: 'flexible', label: '일상적인 짖음은 괜찮아요' },
      { value: 'any', label: '아직 잘 모르겠어요' }
    ]
  },
  {
    id: 'grooming',
    topic: '털 관리',
    title: '어떤 털 관리가 가능해요?',
    options: [
      { value: 0, label: '간단한 빗질 위주가 좋아요' },
      { value: 1, label: '자주 빗질하고 빠진 털을 청소할 수 있어요' },
      { value: 2, label: '정기적인 미용도 가능해요' }
    ]
  }
];

const sizeLabels = { small: '소형견', medium: '중형견', large: '대형견' };
const temperamentLabels = { independent: '독립적인 편', affectionate: '다정한 편', playful: '놀이를 좋아하는 편' };
const exerciseLabels = { 1: '보통', 2: '높은 편' };

const breeds = [
  {
    id: 'italian-greyhound',
    name: '이탈리안 그레이하운드',
    size: 'small',
    temperament: 'affectionate',
    exercise: 1,
    quiet: true,
    grooming: 0,
    description: '보호자 곁에서 시간을 보내기를 좋아하는 작은 견종이에요. 집에서는 가까이 붙어 쉬고, 밖에서는 가볍게 뛰거나 함께 산책하는 걸 즐기는 편이에요.',
    care: '짧은 털 덕분에 빗질 부담은 적지만 추위를 타는 편이에요. 높은 곳에서 뛰어내리지 않도록 생활 공간을 정리해 주세요.',
    photoPosition: '50% 42%'
  },
  {
    id: 'toy-poodle',
    name: '토이 푸들',
    size: 'small',
    temperament: 'playful',
    exercise: 1,
    quiet: false,
    grooming: 2,
    description: '작은 체구에 호기심이 많고 사람과 함께하는 놀이를 좋아해요. 산책에 더해 간단한 훈련이나 장난감 찾기를 함께 즐기기 좋은 견종이에요.',
    care: '곱슬털이 엉키기 쉬워 자주 빗겨주고 정기적으로 미용해야 해요.',
    photoPosition: '58% 49%'
  },
  {
    id: 'shiba-inu',
    name: '시바견',
    size: 'medium',
    temperament: 'independent',
    exercise: 1,
    quiet: false,
    grooming: 1,
    description: '자기 공간과 속도를 중요하게 여기는 편이에요. 가족과 유대가 깊고 밖에서는 냄새를 맡으며 탐색하는 시간을 좋아해요.',
    care: '이중모라 털갈이 시기에 빗질과 청소가 늘어요. 낯선 상황에 천천히 적응하도록 돕고, 산책에서는 리드줄을 꼼꼼히 챙겨야 해요.',
    photoPosition: '54% 54%'
  },
  {
    id: 'border-collie',
    name: '보더 콜리',
    size: 'medium',
    temperament: 'playful',
    exercise: 2,
    quiet: false,
    grooming: 1,
    description: '새로운 과제를 배우고 사람과 호흡을 맞추는 활동을 좋아해요. 함께 뛰거나 공을 찾고 훈련하는 시간을 자주 갖는 생활과 잘 맞아요.',
    care: '산책과 함께 냄새 찾기나 훈련처럼 머리를 쓰는 놀이도 매일 필요해요. 움직이는 물체에 관심이 큰 개체라면 안전한 공간에서 연습하는 시간도 필요해요.',
    photoPosition: '50% 23%'
  },
  {
    id: 'golden-retriever',
    name: '골든 리트리버',
    size: 'large',
    temperament: 'affectionate',
    exercise: 2,
    quiet: false,
    grooming: 1,
    description: '사람과 교류하고 바깥에서 함께 노는 걸 좋아하는 대형견이에요. 가족과 산책하고 물건을 가져오는 놀이를 즐기는 편이에요.',
    care: '매일 충분히 움직일 시간과 정기적인 빗질이 필요해요. 성견의 몸집을 고려해 산책할 때 힘을 조절하는 연습과 이동 공간도 준비해 주세요.',
    photoPosition: '60% 43%'
  },
  {
    id: 'greyhound',
    name: '그레이하운드',
    size: 'large',
    temperament: 'independent',
    exercise: 1,
    quiet: true,
    grooming: 0,
    description: '밖에서 빠르게 달릴 수 있지만 집에서는 차분히 쉬는 시간을 좋아하는 편이에요. 산책과 휴식을 함께 즐기면서 각자의 시간을 보내기 좋은 견종이에요.',
    care: '움직이는 작은 동물을 쫓을 수 있어 산책할 때 리드줄이 중요해요. 추운 날에는 체온에 신경 쓰고, 몸을 뻗고 쉴 곳도 마련해 주세요.',
    photoPosition: '54% 40%'
  }
];

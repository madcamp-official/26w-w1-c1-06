const animals = [
  '다람쥐',
  '수달',
  '펭귄',
  '너구리',
  '고라니',
  '두루미',
  '고슴도치',
  '토끼',
  '여우',
  '사슴',
  '부엉이',
  '오리',
  '거북이',
  '돌고래',
  '판다',
  '코알라',
  '알파카',
  '햄스터',
  '고양이',
  '강아지',
  '미어캣',
  '카피바라',
  '물개',
  '참새',
];

// 처음 로그인한 사람에게 붙일 별명입니다. 겹쳐도 괜찮습니다.
export function createNickname(): string {
  return `익명의 ${animals[Math.floor(Math.random() * animals.length)]}`;
}

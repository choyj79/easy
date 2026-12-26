# 이지코딩학원 웹사이트

학원 홍보 페이지와 관리자 페이지를 만드는 프로젝트입니다.

## 폴더 구조

```
index.html         홈 (메인 배너 + 메뉴 바로가기)
about.html         학원소개
courses.html       교육과정
setuk.html         세특·내신대비
certificates.html  자격증·대회
teachers.html      강사진
schedule.html      수업시간표
location.html      오시는 길
consult.html       상담신청
login.html         로그인 (2단계에서 연결 예정)
css/style.css      전체 스타일
js/main.js         모바일 메뉴, 시간표 탭, 상담신청 폼
images/            로고 등
supabase/          상담신청 저장 테이블과 알림 함수
```

## 내 컴퓨터에서 보기

`index.html` 파일을 브라우저로 열면 바로 볼 수 있습니다.

## 내용 바꾸기

- 각 화면 내용은 해당 html 파일에 있습니다. 상단 메뉴와 하단 정보는 모든 html 파일에 똑같이 들어 있으니, 바꿀 때는 전부 같이 바꿔 주세요. `OO`로 표시된 곳이 임시 내용입니다.
- 지도는 `location.html`의 `iframe` 주소 `q=` 뒤 위도,경도로 위치를 정합니다.
- 색상은 `css/style.css` 맨 위 `:root`의 `--primary`(검정), `--accent`(노랑) 값을 바꾸면 전체가 바뀝니다. 로고 색에 맞췄습니다.

## 상담신청 알림

상담신청은 Supabase의 `consult` 함수로 보내져 `consultations` 테이블에 저장되고, 학원 휴대폰으로 알림이 갑니다.

1. Supabase SQL Editor에서 `supabase/migrations/20261226000000_consultations.sql` 내용을 실행합니다.
2. Edge Functions에 `consult`라는 이름으로 `supabase/functions/consult/index.ts`를 올리고, JWT 확인(Verify JWT)을 끕니다.
3. Edge Functions의 Secrets에 알림 설정 값을 넣습니다. 필요한 값의 이름은 `index.ts` 맨 위에 있습니다.
4. `js/main.js`의 `CONSULT_URL`에 함수 주소를 넣습니다. 비어 있는 동안에는 접수 대신 전화 안내가 나옵니다.

토큰과 비밀번호는 Secrets에만 넣고, 이 저장소에는 절대 올리지 마세요.
알림이 갔는지는 `consultations` 테이블의 `notify_status`에서 볼 수 있습니다.

## 진행 계획

1. 홍보 페이지 만들기 ✅
2. 로그인 붙이기 (Supabase, 선생님/학생 역할 구분)
3. 관리자 페이지와 공지사항 (관리자 화면에서 시간표를 바꾸면 홍보 페이지에 자동 반영)
4. 추가 게시판 등 기능 추가

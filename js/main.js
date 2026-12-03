// ===== 모바일 메뉴 열기/닫기 =====
const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('.site-nav');

if (menuToggle && siteNav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = siteNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? '메뉴 닫기' : '메뉴 열기');
  });

  // 메뉴 항목을 누르면 메뉴 닫기
  siteNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      siteNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// ===== 수업시간표 학년 탭 =====
const tabs = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.tab-panel');

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    panels.forEach((p) => {
      p.classList.remove('active');
      p.hidden = true;
    });

    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');
    const panel = document.getElementById(tab.dataset.target);
    panel.classList.add('active');
    panel.hidden = false;
  });
});

// ===== 상담신청 폼 =====
// 지금은 입력값 확인만 합니다. 2단계에서 Supabase에 저장하도록 연결할 예정입니다.
const form = document.getElementById('consult-form');

if (form) {
  const errorBox = document.getElementById('form-error');
  const successBox = document.getElementById('form-success');
  const phonePattern = /^01[016789]-?\d{3,4}-?\d{4}$/;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    errorBox.textContent = '';
    form.querySelectorAll('.invalid').forEach((el) => el.classList.remove('invalid'));

    const name = form.name.value.trim();
    const grade = form.grade.value;
    const phone = form.phone.value.trim();
    const agree = form.agree.checked;

    const errors = [];
    if (!name) { errors.push('학생 이름을 입력해 주세요.'); form.name.classList.add('invalid'); }
    if (!grade) { errors.push('학년을 선택해 주세요.'); form.grade.classList.add('invalid'); }
    if (!phonePattern.test(phone)) { errors.push('연락처를 010-0000-0000 형식으로 입력해 주세요.'); form.phone.classList.add('invalid'); }
    if (!agree) { errors.push('개인정보 수집 및 이용에 동의해 주세요.'); }

    if (errors.length > 0) {
      errorBox.textContent = errors[0];
      return;
    }

    const data = {
      name,
      grade,
      phone,
      subjects: [...form.querySelectorAll('input[name="subject"]:checked')].map((c) => c.value),
      message: form.message.value.trim(),
      createdAt: new Date().toISOString(),
    };

    // TODO(2단계): Supabase의 consultations 테이블에 data 저장
    console.log('상담신청 데이터:', data);

    form.reset();
    successBox.hidden = false;
    setTimeout(() => { successBox.hidden = true; }, 6000);
  });
}

// ===== 푸터 연도 =====
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

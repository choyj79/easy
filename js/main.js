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
// Supabase의 consult 함수로 보내면 저장되고 학원 휴대폰으로 알림이 갑니다.
// Supabase 프로젝트를 만든 뒤 주소를 넣습니다. 예: 'https://abcd1234.supabase.co/functions/v1/consult'
// 비어 있는 동안에는 접수되지 않으므로 전화로 안내합니다.
const CONSULT_URL = '';

const form = document.getElementById('consult-form');

if (form) {
  const errorBox = document.getElementById('form-error');
  const successBox = document.getElementById('form-success');
  const submitButton = form.querySelector('button[type="submit"]');
  const phonePattern = /^01[016789]-?\d{3,4}-?\d{4}$/;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.textContent = '';
    successBox.hidden = true;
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
      agree,
    };

    if (!CONSULT_URL) {
      errorBox.textContent = '온라인 접수를 준비 중입니다. 0507-1373-2645로 전화 주시면 바로 상담해 드리겠습니다.';
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = '보내는 중...';
    try {
      const response = await fetch(CONSULT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error(`상담신청 실패: ${response.status}`);
    } catch (error) {
      console.error(error);
      errorBox.textContent = '접수하지 못했습니다. 잠시 후 다시 시도하시거나 0507-1373-2645로 전화해 주세요.';
      return;
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = '상담 신청하기';
    }

    form.reset();
    successBox.hidden = false;
    setTimeout(() => { successBox.hidden = true; }, 6000);
  });
}

// ===== 푸터 연도 =====
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

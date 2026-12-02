/* 창창 — 홈 히어로 전환 (우리 집 / 매장) */
(function () {
  const tabs = document.querySelectorAll('[data-hero]');
  if (!tabs.length) return;
  const pic = document.getElementById('heroPic');
  const img = pic.querySelector('img');
  const src = pic.querySelector('source');
  const DATA = {
    home: {
      wide: '/img/01-01_hero-residence-wide.webp', mobile: '/img/01-03_hero-residence-mobile.webp', alt: '햇살이 드는 거실의 큰 미닫이 창',
      title: '견적서 세 장,<br>이제 <span class="point">같은 기준</span>으로<br>비교하세요',
      lead: '창 종류를 그림으로 고르고 사진 몇 장만 올리면, 검증된 파트너가 항목이 똑같은 표준견적서로 답합니다. 무엇이 포함되고 무엇이 빠졌는지 한눈에 보입니다.',
      cta: '/request?space=apt', a: 'A사 · 효율 1등급', b: '로이 복층 24mm',
    },
    store: {
      wide: '/img/01-02_hero-storefront-wide.webp', mobile: '/img/01-04_hero-door-mobile.webp', alt: '낮빛이 드는 상가의 강화유리 출입문',
      title: '매장 유리문,<br><span class="point">문 닫기 전에</span><br>고쳐 두세요',
      lead: '강화유리문 처짐, 플로어힌지 고장, 자동문 오작동. 증상 사진을 고르면 출입문 전문 파트너가 출동 가능 시간과 견적을 보내 드립니다.',
      cta: '/request?space=store', a: '강화도어 12T 교체', b: '플로어힌지 포함',
    },
  };
  tabs.forEach((t) => t.addEventListener('click', () => {
    const d = DATA[t.dataset.hero];
    tabs.forEach((x) => { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', x === t ? 'true' : 'false'); });
    img.style.opacity = 0;
    setTimeout(() => {
      src.srcset = d.mobile; img.src = d.wide; img.alt = d.alt;
      document.getElementById('heroTitle').innerHTML = d.title;
      document.getElementById('heroLead').textContent = d.lead;
      document.getElementById('heroCta').href = d.cta;
      document.getElementById('hcA').textContent = d.a;
      document.getElementById('hcB').textContent = d.b;
      img.onload = () => { img.style.opacity = 1; };
      setTimeout(() => { img.style.opacity = 1; }, 400);
    }, 180);
  }));
})();

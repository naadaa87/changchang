/* 창창 — 홈 히어로 (우리 집 / 매장 전환 + 브랜드 영상) */
(function () {
  const tabs = document.querySelectorAll('[data-hero]');
  const video = document.getElementById('heroVideo');
  const soundBtn = document.getElementById('heroSound');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (video) {
    if (reduce) { video.removeAttribute('autoplay'); video.pause(); }
    // 화면 밖으로 나가면 멈추고, 돌아오면 다시 재생
    if ('IntersectionObserver' in window && !reduce) {
      new IntersectionObserver((en) => en.forEach((e) => {
        if (e.isIntersecting) { const p = video.play(); if (p && p.catch) p.catch(() => {}); } else video.pause();
      }), { threshold: 0.2 }).observe(video);
    }
  }
  if (soundBtn && video) {
    soundBtn.addEventListener('click', () => {
      video.muted = !video.muted;
      if (!video.muted) { video.volume = 0.8; const p = video.play(); if (p && p.catch) p.catch(() => {}); }
      soundBtn.setAttribute('aria-pressed', video.muted ? 'false' : 'true');
      soundBtn.querySelector('.t').textContent = video.muted ? '소리 켜기' : '소리 끄기';
    });
  }

  if (!tabs.length) return;
  const DATA = {
    home: {
      title: '견적서 세 장,<br>이제 <span class="point">같은 기준</span>으로<br>비교하세요',
      lead: '창 종류를 그림으로 고르고 사진 몇 장만 올리면, 검증된 파트너가 항목이 똑같은 표준견적서로 답합니다. 무엇이 포함되고 무엇이 빠졌는지 한눈에 보입니다.',
      cta: '/request?space=apt', a: 'A사 · 효율 1등급', b: '로이 복층 24mm', t: 0,
    },
    store: {
      title: '매장 유리문,<br><span class="point">문 닫기 전에</span><br>고쳐 두세요',
      lead: '강화유리문 처짐, 플로어힌지 고장, 자동문 오작동. 증상 사진을 고르면 출입문 전문 파트너가 출동 가능 시간과 견적을 보내 드립니다.',
      cta: '/request?space=store', a: '강화도어 12T 교체', b: '플로어힌지 포함', t: 6.2,
    },
  };
  tabs.forEach((t) => t.addEventListener('click', () => {
    const d = DATA[t.dataset.hero];
    tabs.forEach((x) => { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', x === t ? 'true' : 'false'); });
    document.getElementById('heroTitle').innerHTML = d.title;
    document.getElementById('heroLead').textContent = d.lead;
    document.getElementById('heroCta').href = d.cta;
    document.getElementById('hcA').textContent = d.a;
    document.getElementById('hcB').textContent = d.b;
    // 영상도 해당 장면(집 창 / 매장 출입구)으로 이동
    if (video && video.readyState >= 1) { try { video.currentTime = d.t; } catch (e) {} }
  }));
})();

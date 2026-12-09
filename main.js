// ===================================
// Landy LP - Rich Interactions
// ===================================

// 動きを減らす設定（OS の設定）。true のときは、動きと自動切り替えを全て止める
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// --- スクロールで、見出しと段落が下から淡く現れる ---
// IntersectionObserver がない環境・動きを減らす設定のときは、何もしない（最初から表示）
(function initReveal() {
  const items = document.querySelectorAll('[data-reveal]');
  if (!items.length || reduceMotion || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js-reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach((el) => io.observe(el));
})();

// --- Header（アンカーリンクの位置合わせに高さを使う） ---
const header = document.getElementById('header');

// --- Mobile Menu Toggle ---
const mobileToggle = document.getElementById('mobileMenuToggle');
const navMobile = document.getElementById('navMobile');

mobileToggle.addEventListener('click', () => {
  navMobile.classList.toggle('open');
  mobileToggle.classList.toggle('active');
  
  if (navMobile.classList.contains('open')) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
});

// Close mobile menu when clicking nav links
navMobile.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navMobile.classList.remove('open');
    mobileToggle.classList.remove('active');
    document.body.style.overflow = '';
  });
});

// --- Smooth Scroll for anchor links ---
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const href = anchor.getAttribute('href');
    if (href === '#') return;
    e.preventDefault();
    const target = document.querySelector(href);
    if (target) {
      const headerHeight = header.offsetHeight;
      const top = target.getBoundingClientRect().top + window.scrollY - headerHeight;
      window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  });
});

// --- Modal Logic (Legal Documents) ---
window.openModal = function(modalId, event) {
  if (event) event.preventDefault();
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden'; // 背景スクロールの防止
  }
};

window.closeModal = function(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
  clearLegalHash();
};

// モーダル外枠クリックで閉じる
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('active');
    document.body.style.overflow = '';
    clearLegalHash();
  }
});

// URL の #tokushoho / #privacy / #terms で、特商法・プライバシーポリシー・利用規約のモーダルを開く（他サイトからのリンク用）
const LEGAL_HASH_MODALS = { '#tokushoho': 'modal-tokushoho', '#privacy': 'modal-privacy', '#terms': 'modal-tos' };
function openLegalFromHash() {
  const modalId = LEGAL_HASH_MODALS[window.location.hash];
  if (!modalId) return;
  // 別の法務モーダルが開いていれば閉じてから開く
  Object.values(LEGAL_HASH_MODALS).forEach((id) => document.getElementById(id)?.classList.remove('active'));
  window.openModal(modalId);
}
// 閉じたらアドレスバーの #… を消す（同じリンクでもう一度開けるように。履歴は増やさない）
function clearLegalHash() {
  if (LEGAL_HASH_MODALS[window.location.hash]) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}
window.addEventListener('hashchange', openLegalFromHash);
openLegalFromHash();

// ====== Template Selection & Checkout ======
window.buildRegisterUrl = function(templateId) {
  const planType = 'monthly';

  const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  const registerBaseUrl = isLocal ? 'http://localhost:5173' : 'https://register.global-reaches.com';

  const refCode = window.getReferralCode();
  const refParam = refCode ? `&ref=${encodeURIComponent(refCode)}` : '';
  return `${registerBaseUrl}/?theme=${encodeURIComponent(templateId)}&plan=${planType}${refParam}`;
};

window.selectTemplate = function(themeId) {
  localStorage.setItem('landy_selected_template', themeId);

  // Highlight selected card
  document.querySelectorAll('.template-card').forEach(card => {
    card.classList.toggle('selected', card.dataset.theme === themeId);
  });

  // Go straight to the registration page with the chosen theme
  window.location.href = window.buildRegisterUrl(themeId);
};

window.getSelectedTemplate = function() {
  return localStorage.getItem('landy_selected_template') || 'theme1';
};

window.getReferralCode = function() {
  return localStorage.getItem('landy_ref_code') || '';
};

document.addEventListener('DOMContentLoaded', () => {
  // Capture ?ref=<referral code> from the URL and persist it across the session
  const incomingRefCode = new URLSearchParams(window.location.search).get('ref');
  if (incomingRefCode) {
    localStorage.setItem('landy_ref_code', incomingRefCode);
  }

  // Initialize template selection visual state
  const savedTheme = window.getSelectedTemplate();
  document.querySelectorAll('.template-card').forEach(card => {
    card.classList.toggle('selected', card.dataset.theme === savedTheme);
  });

  const checkoutBtns = document.querySelectorAll('#checkout-btn, .checkout-btn-class');
  checkoutBtns.forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      
      btn.style.pointerEvents = 'none';
      btn.style.opacity = '0.7';
      const originalText = btn.innerHTML;
      btn.innerHTML = '処理中... <div class="spinner"></div>';
      
      try {
        const templateId = window.getSelectedTemplate();
        window.location.href = window.buildRegisterUrl(templateId);
      } catch (error) {
        console.error("Transition error:", error);
        alert("エラーが発生しました。");
        btn.innerHTML = originalText;
        btn.style.pointerEvents = 'auto';
        btn.style.opacity = '1';
      }
    });
  });
});

// ====== Contact Form Submission ======
document.addEventListener('DOMContentLoaded', () => {
  const contactForm = document.getElementById('contact-form');
  const submitBtn = document.getElementById('contact-submit-btn');
  const messageEl = document.getElementById('contact-form-message');

  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      // ボタンをローディング状態にする
      submitBtn.style.pointerEvents = 'none';
      submitBtn.style.opacity = '0.7';
      const originalText = submitBtn.innerHTML;
      submitBtn.innerHTML = '送信中...';
      
      try {
        const name = document.getElementById('contact-name').value;
        const email = document.getElementById('contact-email').value;
        const message = document.getElementById('contact-message').value;
        const website = document.getElementById('contact-website').value; // Honeypot

        // LP-Contact-API のURL
        const API_URL = "https://t8hdhfyzn7.execute-api.ap-southeast-2.amazonaws.com/prod/contact";

        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: name,
            email: email,
            subject: "【Landy公式LP】お問い合わせ",
            message: message,
            website: website,
            targetEmail: "hello@neural-seeds.com"
          })
        });

        if (!response.ok) {
          throw new Error("ネットワークエラーが発生しました");
        }
        
        // 成功メッセージを表示
        messageEl.style.display = 'block';
        contactForm.reset();
        
        // 5秒後にメッセージを隠す
        setTimeout(() => {
          messageEl.style.display = 'none';
        }, 5000);
      } catch (error) {
        console.error("Submission error:", error);
        alert("エラーが発生しました。時間をおいて再度お試しください。");
      } finally {
        // ボタンを元に戻す
        submitBtn.innerHTML = originalText;
        submitBtn.style.pointerEvents = 'auto';
        submitBtn.style.opacity = '1';
      }
    });
  }
});

// --- FAQ show-more toggle ---
// faq-extraはHTML上は常に存在しAIクローラーが読める。
// 視覚的にのみJSで初期折りたたみし、ボタンで展開する。
(function initFaqExtra() {
  const extra = document.getElementById('faqExtra');
  if (!extra) return;
  // max-heightを実際の高さにセットしてからcollapseしないと、CSSアニメが壊れる
  // 初期はただちにcollapsed
  extra.style.maxHeight = '0px';
  extra.classList.add('collapsed');
})();

window.toggleFaqMore = function() {
  const extra = document.getElementById('faqExtra');
  const btn   = document.getElementById('faqMoreBtn');
  const trigger = document.getElementById('faqMoreTrigger');
  if (!extra || !btn) return;

  if (extra.classList.contains('collapsed')) {
    // 展開
    extra.classList.remove('collapsed');
    extra.style.maxHeight = extra.scrollHeight + 'px';
    btn.classList.add('expanded');
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m18 15-6-6-6 6"/></svg> 閉じる';
    // 展開後はmax-heightをnoneにして中のdetailsが開けるようにする
    extra.addEventListener('transitionend', () => {
      if (!extra.classList.contains('collapsed')) extra.style.maxHeight = 'none';
    }, { once: true });
  } else {
    // 折りたたみ
    extra.style.maxHeight = extra.scrollHeight + 'px';
    requestAnimationFrame(() => {
      extra.style.maxHeight = '0px';
      extra.classList.add('collapsed');
    });
    btn.classList.remove('expanded');
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6"/></svg> もっと見る（残り8問）';
  }
};

// --- ヒーローの答えのカード：言語のボタンを押すと、その言語の表示例に切り替える ---
// 画面に入ったら、日本語→English→繁體中文→한국어 の順に 3 秒おきに自動で切り替える。
// ボタンを押したら自動切り替えは止める。動きを減らす設定のときは自動切り替えをしない。
(function initApDemo() {
  const root = document.querySelector('.ap-demo');
  if (!root) return;
  const TEXT = {
    ja: { name: '海ぶどうと島豆腐のサラダ', desc: '海ぶどうのプチプチした食感と、沖縄の島豆腐。', lang: 'ja' },
    en: { name: 'Sea Grapes & Tofu Salad', desc: 'Popping sea grapes with Okinawan firm tofu.', lang: 'en' },
    'zh-tw': { name: '海葡萄島豆腐沙拉', desc: '口感Q彈的海葡萄，搭配沖繩島豆腐。', lang: 'zh-Hant' },
    ko: { name: '바다포도 섬두부 샐러드', desc: '톡톡 터지는 식감의 바다포도와 오키나와 섬두부.', lang: 'ko' },
  };
  const nameEl = root.querySelector('.ap-name');
  const descEl = root.querySelector('.ap-desc');
  const card = root.querySelector('.ap-card');
  const chips = Array.from(root.querySelectorAll('.ap-chip'));
  const ORDER = ['ja', 'en', 'zh-tw', 'ko'];

  function show(lang) {
    const t = TEXT[lang];
    if (!t || !nameEl || !descEl) return;
    nameEl.textContent = t.name;
    descEl.textContent = t.desc;
    nameEl.lang = t.lang;
    descEl.lang = t.lang;
    root.dataset.current = lang;
    chips.forEach((c) => {
      const on = c.dataset.lang === lang;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  // 自動切り替え
  let timer = null;
  let stopped = reduceMotion;
  function stopAuto() {
    if (timer) clearInterval(timer);
    timer = null;
  }
  function startAuto() {
    if (stopped || timer) return;
    timer = setInterval(() => {
      const cur = ORDER.indexOf(root.dataset.current || 'en');
      show(ORDER[(cur + 1) % ORDER.length]);
    }, 3000);
  }
  // 自動切り替えをするときは、日本語から始める（JS なし・動きを減らす設定では、HTML のまま English）。
  // 自動で切り替わっている間は、読み上げを止める（3 秒おきに読み上げられないように）
  if (!stopped) {
    show('ja');
    if (card) card.setAttribute('aria-live', 'off');
  }

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      stopped = true;
      stopAuto();
      if (card) card.setAttribute('aria-live', 'polite');
      show(chip.dataset.lang);
    });
  });

  if (!stopped && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => (entry.isIntersecting ? startAuto() : stopAuto()));
    }, { threshold: 0.5 });
    io.observe(root);
  }
})();

// --- テーマ見本：先頭3枚のあとを折りたたむ（FAQ の「もっと見る」と同じ作り。HTMLには常に全部ある） ---
(function initSamplesExtra() {
  const extra = document.getElementById('samplesExtra');
  if (!extra) return;
  extra.style.maxHeight = '0px';
  extra.classList.add('collapsed');
})();

window.toggleSamplesMore = function() {
  const extra = document.getElementById('samplesExtra');
  const btn = document.getElementById('samplesMoreBtn');
  if (!extra || !btn) return;
  const rest = extra.querySelectorAll('.template-card').length;
  if (extra.classList.contains('collapsed')) {
    extra.classList.remove('collapsed');
    extra.style.maxHeight = extra.scrollHeight + 'px';
    btn.classList.add('expanded');
    btn.setAttribute('aria-expanded', 'true');
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m18 15-6-6-6 6"/></svg> 閉じる';
    extra.addEventListener('transitionend', () => {
      if (!extra.classList.contains('collapsed')) extra.style.maxHeight = 'none';
    }, { once: true });
  } else {
    extra.style.maxHeight = extra.scrollHeight + 'px';
    requestAnimationFrame(() => {
      extra.style.maxHeight = '0px';
      extra.classList.add('collapsed');
    });
    btn.classList.remove('expanded');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6"/></svg> ほかのデザインも見る（残り' + rest + '）';
  }
};

// 調査レポート（survey.neural-seeds.com）へのリンクのクリックを計測する（GA4・Clarity）
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-survey-link]');
  if (!link) return;
  const location = link.dataset.surveyLink;
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'survey_report_click', { link_location: location, link_url: link.href, transport_type: 'beacon' });
    }
    if (typeof window.clarity === 'function') {
      window.clarity('event', 'survey_report_click');
    }
  } catch (err) { /* 計測の失敗でリンク遷移を止めない */ }
});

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
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6"/></svg> もっと見る（残り10問）';
  }
};

// --- ヒーローの答えのカード：料理の帯の写真を押すとその料理に、言語のボタンを押すとその言語に切り替える ---
// 最初は 沖縄そば・English（HTML のまま。JS なしでも読める）。
// 画面に入ったら、English→繁體中文→한국어→日本語 の順に 3 秒おきに言語を自動で切り替える。
// 料理か言語のボタンを1回でも押したら、自動切り替えは止める。動きを減らす設定のときは自動切り替えをしない。
(function initApDemo() {
  const root = document.querySelector('.ap-demo');
  if (!root) return;
  // 写真と文章はサンプル（​ は、名前を折り返してよい位置）。料理の番号は、帯の data-dish と画像 /images/food-<番号>-*.webp に合わせる
  const DISHES = {
    1: {
      ja: ['沖縄そば', 'やわらかい三枚肉をのせた、沖縄の郷土そば。かつおだしのやさしいスープ。'],
      en: ['Okinawa Soba', "Okinawa's local noodle soup, topped with tender braised pork belly in a gentle bonito broth."],
      'zh-tw': ['沖繩麵', '沖繩在地湯麵，鋪上軟嫩的三層肉，搭配柴魚高湯的溫和湯頭。'],
      ko: ['오키나와 소바', '부드러운 삼겹살 조림을 올린 오키나와 향토 국수. 가쓰오부시 국물이 순해요.'],
    },
    2: {
      ja: ['ゴーヤー​チャンプルー', 'ゴーヤーと島豆腐、卵を炒めた、沖縄の家庭料理。ほろ苦さが、くせになります。'],
      en: ['Goya Champuru', 'A stir-fry of bitter melon, Okinawan tofu and egg. A home-style classic with a pleasant bitterness.'],
      'zh-tw': ['苦瓜炒什錦', '以苦瓜、島豆腐和雞蛋快炒的沖繩家常菜，微苦的滋味讓人上癮。'],
      ko: ['고야 참프루', '여주, 섬두부, 달걀을 볶은 오키나와 가정식. 은은한 쓴맛이 매력이에요.'],
    },
    3: {
      ja: ['海ぶどう', 'プチプチとはじける食感の、沖縄の海藻。たれをつけて食べます。'],
      en: ['Sea Grapes (Umibudo)', 'Okinawan seaweed with a popping texture. Dip it in the sauce.'],
      'zh-tw': ['海葡萄', '口感Q彈、會在嘴裡爆開的沖繩海藻，沾醬享用。'],
      ko: ['바다포도 (우미부도)', '톡톡 터지는 식감의 오키나와 해초. 소스에 찍어 드세요.'],
    },
    4: {
      ja: ['ラフテー', '泡盛と醤油でじっくり煮込んだ、とろける豚の角煮。'],
      en: ['Rafute (Braised Pork Belly)', 'Pork belly slowly simmered in awamori and soy sauce until melt-in-your-mouth tender.'],
      'zh-tw': ['滷五花肉(Rafute)', '以泡盛與醬油慢火燉煮，入口即化的沖繩滷五花肉。'],
      ko: ['라후테 (오키나와식 돼지고기 조림)', '아와모리와 간장으로 오래 졸여 입에서 녹는 돼지고기 조림.'],
    },
    5: {
      ja: ['タコライス', 'スパイスをきかせたひき肉と野菜をごはんにのせた、沖縄生まれの一皿。'],
      en: ['Taco Rice', 'A dish born in Okinawa: spiced ground meat and fresh vegetables over rice.'],
      'zh-tw': ['塔可飯', '誕生於沖繩的料理，香料絞肉與新鮮蔬菜鋪在白飯上。'],
      ko: ['타코라이스', '향신료로 맛을 낸 다진 고기와 채소를 밥 위에 올린, 오키나와에서 태어난 요리.'],
    },
    6: {
      ja: ['ジーマーミ豆腐', '落花生で作る、もちもちのなめらかな豆腐。甘いたれで食べます。'],
      en: ['Jimami Tofu (Peanut Tofu)', 'Smooth, chewy tofu made from peanuts, served with a sweet sauce.'],
      'zh-tw': ['花生豆腐(Jimami)', '以花生製成、Q彈滑順的豆腐，淋上甜醬享用。'],
      ko: ['지마미 두부 (땅콩 두부)', '땅콩으로 만든 쫀득하고 부드러운 두부. 달콤한 소스와 함께 먹어요.'],
    },
  };
  const LANG_ATTR = { ja: 'ja', en: 'en', 'zh-tw': 'zh-Hant', ko: 'ko' };
  const ORDER = ['ja', 'en', 'zh-tw', 'ko'];

  const nameEl = root.querySelector('.ap-name');
  const descEl = root.querySelector('.ap-desc');
  const photoEl = root.querySelector('.ap-photo img');
  const card = root.querySelector('.ap-card');
  const chips = Array.from(root.querySelectorAll('.ap-chip'));
  const dishBtns = Array.from(document.querySelectorAll('.dish-btn'));
  let curDish = '1';
  let curLang = 'en';

  function render() {
    const t = DISHES[curDish] && DISHES[curDish][curLang];
    if (!t || !nameEl || !descEl) return;
    nameEl.textContent = t[0];
    descEl.textContent = t[1];
    nameEl.lang = LANG_ATTR[curLang];
    descEl.lang = LANG_ATTR[curLang];
    chips.forEach((c) => {
      const on = c.dataset.lang === curLang;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  // 写真は、帯の画像と同じ srcset・sizes にする（同じファイルが選ばれるので、新しくダウンロードしない）
  function setPhoto(btn) {
    const src = btn.querySelector('img');
    if (!photoEl || !src) return;
    photoEl.style.opacity = '';
    photoEl.setAttribute('srcset', src.getAttribute('srcset'));
    photoEl.setAttribute('sizes', src.getAttribute('sizes'));
    photoEl.setAttribute('src', src.getAttribute('src'));
  }

  // 自動切り替え（言語だけ）
  let timer = null;
  let stopped = reduceMotion;
  function stopAuto() {
    if (timer) clearInterval(timer);
    timer = null;
  }
  function startAuto() {
    if (stopped || timer) return;
    timer = setInterval(() => {
      curLang = ORDER[(ORDER.indexOf(curLang) + 1) % ORDER.length];
      render();
    }, 3000);
  }
  // 見る人が押したら、自動切り替えを止めて、読み上げを戻す
  function userTook() {
    stopped = true;
    stopAuto();
    if (card) card.setAttribute('aria-live', 'polite');
  }
  // 自動で切り替わっている間は、読み上げを止める（3 秒おきに読み上げられないように）
  if (!stopped && card) card.setAttribute('aria-live', 'off');

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      userTook();
      curLang = chip.dataset.lang;
      render();
    });
  });

  dishBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      userTook();
      curDish = btn.dataset.dish;
      dishBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      setPhoto(btn);
      render();
      // カードが画面から外れているときだけ、見える位置まで動かす（ヘッダーと下の固定ボタンの分を除く）
      if (!card) return;
      const r = card.getBoundingClientRect();
      const top = header ? header.offsetHeight : 0;
      const cta = document.querySelector('.sp-cta');
      const bottom = window.innerHeight - (cta && getComputedStyle(cta).display !== 'none' ? cta.offsetHeight : 0);
      if (r.top < top || r.bottom > bottom) {
        card.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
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

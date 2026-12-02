// Simple interactions: nav toggle, portfolio filter, reveal on scroll, form submit modal
(function(){
  // Config: вставьте ваш BOT_TOKEN здесь (без слова "bot") или в production замените другим методом
  const BOT_TOKEN = '';
  const TELEGRAM_CHAT = '9209606307';

  // Nav toggle for small screens
  const navToggle = document.getElementById('navToggle');
  const nav = document.getElementById('nav');
  navToggle && navToggle.addEventListener('click', ()=>{
    if(nav.style.display === 'flex') nav.style.display = '';
    else nav.style.display = 'flex';
  });

  // Portfolio filtering with smooth show/hide
  const filters = document.querySelectorAll('.filter');
  const cards = document.querySelectorAll('#portfolioGrid .card');

  function showCard(c){
    c.style.display = '';
    requestAnimationFrame(()=> c.classList.add('reveal'));
  }
  function hideCard(c){
    c.classList.remove('reveal');
    const onEnd = ()=>{
      if(!c.classList.contains('reveal')) c.style.display = 'none';
      c.removeEventListener('transitionend', onEnd);
    };
    c.addEventListener('transitionend', onEnd);
  }

  filters.forEach(btn=>btn.addEventListener('click', ()=>{
    filters.forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    const f = btn.dataset.filter;
    cards.forEach(c=>{
      if(f === 'all' || c.dataset.type === f) showCard(c);
      else hideCard(c);
    });
  }));

  // Make nav links highlight smoothly and track active
  const navLinks = document.querySelectorAll('.nav a');
  navLinks.forEach(a=>{
    a.addEventListener('click', ()=>{
      navLinks.forEach(x=>x.classList.remove('active'));
      a.classList.add('active');
    });
  });

  // Order buttons: scroll to form and set service
  const orderBtns = document.querySelectorAll('.order-btn');
  const taskInput = document.getElementById('taskInput');
  orderBtns.forEach(b=>b.addEventListener('click',()=>{
    const service = b.dataset.service || '';
    if(taskInput) taskInput.value = service;
    const contactSection = document.getElementById('contact');
    contactSection && contactSection.scrollIntoView({behavior:'smooth',block:'start'});
    // focus the task input shortly after scroll
    setTimeout(()=>taskInput && taskInput.focus(),600);
  }));

  // Calculator logic
  const calcForm = document.getElementById('calcForm');
  const calcPriceEl = document.getElementById('calcPrice');
  const fixPriceBtn = document.getElementById('fixPrice');
  const resetCalcBtn = document.getElementById('resetCalc');
  const calcChips = document.querySelectorAll('.calc-chip');

  // Chip interactions: toggle class and keep underlying inputs in sync
  calcChips.forEach(chip=>{
    const input = chip.querySelector('input');
    chip.addEventListener('click', (e)=>{
      // If radio-type: make it sole active in group
      if(input.type === 'radio'){
        const group = chip.parentElement.querySelectorAll('.calc-chip');
        group.forEach(c=>{ c.classList.remove('active'); const inp = c.querySelector('input'); if(inp) inp.checked = false; c.setAttribute('aria-checked','false'); });
        chip.classList.add('active'); input.checked = true; chip.setAttribute('aria-checked','true');
      } else if(input.type === 'checkbox'){
        const isActive = chip.classList.toggle('active'); input.checked = isActive; chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      }
      // trigger recalculation
      calcTotal();
    });
    // keyboard accessibility
    chip.tabIndex = 0;
    chip.addEventListener('keydown', (ev)=>{ if(ev.key === ' ' || ev.key === 'Enter'){ ev.preventDefault(); chip.click(); } });
  });
  function calcTotal(){
    if(!calcForm) return 0;
    const form = new FormData(calcForm);
    const type = form.get('type') || 'landing';
    let total = 0;
    if(type === 'landing') total = 3500;
    if(type === 'bot') total = 3000;
    if(type === 'pack') total = 5500;
    if(form.get('admin')) total += 1000;
    if(form.get('urgent')) total += 1000;
    if(calcPriceEl) calcPriceEl.textContent = total.toLocaleString('ru-RU') + ' ₽';
    return total;
  }
  if(calcForm){
    calcForm.addEventListener('change', calcTotal);
    calcTotal();
  }
  fixPriceBtn && fixPriceBtn.addEventListener('click', ()=>{
    const total = calcTotal();
    // scroll to contact form and insert value
    const contactSection = document.getElementById('contact');
    const taskInput = document.getElementById('taskInput');
    if(contactSection) contactSection.scrollIntoView({behavior:'smooth',block:'start'});
    setTimeout(()=>{
      if(taskInput) taskInput.value = `Цена за проект: ${total.toLocaleString('ru-RU')} ₽`;
      if(taskInput) taskInput.focus();
      showToast('Цена зафиксирована и добавлена в форму');
    }, 600);
  });
  resetCalcBtn && resetCalcBtn.addEventListener('click', ()=>{ calcForm.reset(); calcTotal(); });

  // Reveal on scroll
  const io = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{
      if(e.isIntersecting) e.target.classList.add('reveal');
    });
  },{threshold:0.08});
  document.querySelectorAll('.card, .service, .hero-art').forEach(el=>io.observe(el));

  // Cursor-follow glow (soft neon) - updates a small element's position
  const cursorGlow = document.getElementById('cursorGlow');
  if(cursorGlow){
    let lastX = 0, lastY = 0;
    document.addEventListener('mousemove', (ev)=>{
      lastX = ev.clientX; lastY = ev.clientY;
      cursorGlow.style.left = (lastX) + 'px';
      cursorGlow.style.top = (lastY) + 'px';
      cursorGlow.style.opacity = '1';
      // quick sheen on hovered card
      document.querySelectorAll('.card.hovered').forEach(c=>c.classList.remove('hovered'));
      const el = document.elementFromPoint(ev.clientX, ev.clientY);
      if(el){
        const card = el.closest && el.closest('.card');
        if(card) card.classList.add('hovered');
      }
    });
    document.addEventListener('mouseleave', ()=>{ cursorGlow.style.opacity = '0'; });
  }

  // Scroll to top button behavior
  const scrollTopBtn = document.getElementById('scrollTop');
  if(scrollTopBtn){
    window.addEventListener('scroll', ()=>{
      if(window.scrollY > 280) scrollTopBtn.classList.add('visible');
      else scrollTopBtn.classList.remove('visible');
    });
    scrollTopBtn.addEventListener('click', ()=>{
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Form handling with Telegram send
  const form = document.getElementById('leadForm');
  const modal = document.getElementById('modal');
  const modalClose = document.getElementById('modalClose');
  const modalText = modal && modal.querySelector('p');

  function showModal(title, text, showTelegramBtn){
    if(!modal) return;
    modal.querySelector('strong').textContent = title || 'Готово';
    if(modalText) modalText.textContent = text || '';
    const ghost = modal.querySelector('.btn-ghost');
    if(ghost){
      if(showTelegramBtn) ghost.style.display = 'inline-flex';
      else ghost.style.display = 'none';
    }
    modal.setAttribute('aria-hidden','false');
  }

  async function sendToTelegram(name, task, contact){
    const text = `Заявка с сайта:\nИмя: ${name}\nЗадача: ${task}\nКонтакт: ${contact}`;
    if(!BOT_TOKEN || BOT_TOKEN.trim() === ''){
      // No token provided - show toast and friendly local confirmation
    showToast('Заявка принята. Мы свяжемся с вами в ближайшее время.');
    showModal('Заявка принята', 'Мы свяжемся с вами в течение 15 минут.', false);
      return {ok:true, message:'no-token'};
    }
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
    try{
      const res = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({chat_id: TELEGRAM_CHAT, text, parse_mode: 'HTML'})
      });
      const data = await res.json();
      if(data && data.ok){
        showToast('✅ Заявка принята! Свяжусь с вами в ближайшее время');
        showModal('Заявка отправлена!', 'Я свяжусь с вами в ближайшее время.', false);
      } else {
        showToast('Ошибка отправки заявки. Попробуйте позже.');
        showModal('Ошибка отправки', 'Не удалось отправить заявку. Попробуйте отправить сообщение в Telegram.', true);
      }
      return data;
    } catch(err){
      console.error('Telegram send error', err);
      showToast('⚠️ Сетевая ошибка при отправке. Попробуйте позже.');
      showModal('Ошибка отправки', 'Сетевая ошибка при отправке. Попробуйте позже или напишите в Telegram.', true);
      return {ok:false, error:err};
    }
  }

  // Send form data to formsubmit.co and optionally to Telegram (if BOT_TOKEN set)
  async function sendToFormSubmit(name, task, contact){
    try{
      const res = await fetch("https://formsubmit.co", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          _subject: "Новая заявка с портфолио t4.flow",
          Имя: name,
          Задача: task,
          Контакт: contact
        })
      });
      const data = await res.json().catch(()=>null);
      return { ok: res.ok, status: res.status, data };
    } catch(err){
      console.error('FormSubmit error', err);
      return { ok: false, error: err };
    }
  }

  form && form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const fm = new FormData(form);
    const name = fm.get('name') || '—';
    const task = fm.get('task') || '—';
    const contact = fm.get('contact') || '—';
    // submit button UI
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn ? submitBtn.textContent : '';
    if(submitBtn){ submitBtn.disabled = true; submitBtn.textContent = 'Отправка...'; }

    // Send to formsubmit.co
    const result = await sendToFormSubmit(name, task, contact);
    if(result && result.ok){
      // show nice iOS-like toast
      showToast('✅ Заявка отправлена! Я свяжусь с вами в течение 15 минут', 4500);
      // clear form
      form.reset();
      // optional: also send to Telegram if token provided
      if(BOT_TOKEN && BOT_TOKEN.trim() !== ''){
        // fire-and-forget Telegram notification
        sendToTelegram(name, task, contact).catch(()=>{});
      }
    } else {
      console.warn('Form submit failed', result);
      showToast('Ошибка отправки. Попробуйте ещё раз или напишите в Telegram', 4500);
    }

    if(submitBtn){ submitBtn.disabled = false; submitBtn.textContent = origText; }
  });

  // Toast helper
  function showToast(text, ms = 3200){
    const toast = document.getElementById('toast');
    if(!toast) return;
    toast.textContent = text;
    toast.setAttribute('aria-hidden','false');
    toast.classList.add('show');
    setTimeout(()=>{
      toast.classList.remove('show');
      toast.setAttribute('aria-hidden','true');
    }, ms);
  }

  modalClose && modalClose.addEventListener('click', ()=>{
    modal.setAttribute('aria-hidden','true');
  });

})();

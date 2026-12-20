(() => {
  'use strict';

  const CONFIG = Object.freeze({
    formAction: 'https://docs.google.com/forms/d/e/1FAIpQLSfkSyD6evNYVEnVbAmKyxDWSuRZZw1oDS-19mZWcf-QA1t4IA/formResponse',
    entries: Object.freeze({
      notice: 'entry.233279957',
      name: 'entry.1957496676',
      phone: 'entry.143179219',
      ticket: 'entry.1437519116',
      goodsYn: 'entry.1180580890',
      fanSticker: 'entry.165741185',
      pieceSticker: 'entry.640954633',
      total: 'entry.2104790469',
      paid: 'entry.333935238',
    }),
    prices: Object.freeze({
      ticket: 5000,
      fanSticker: 1500,
      pieceSticker: 1800,
    }),
    ticketMinOther: 3,
    saleOpen: '2026-12-21T00:00:00+09:00',
    saleClose: '2027-01-06T00:00:00+09:00',
  });

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const els = {
    form: $('#reserveForm'),
    closedCard: $('#closedCard'),
    closedTitle: $('#closedTitle'),
    closedMessage: $('#closedMessage'),
    saleStatus: $('#saleStatus'),
    agree: $('#agree'),
    name: $('#name'),
    phone: $('#phone'),
    ticketRadios: $$('input[name="ticket"]'),
    ticketCustom: $('#ticketCustom'),
    ticketCustomWrap: $('#ticketCustomWrap'),
    goodsRadios: $$('input[name="goods"]'),
    goodsPanel: $('#goodsPanel'),
    fanRadios: $$('input[name="fan"]'),
    fanCustom: $('#fanCustom'),
    fanCustomWrap: $('#fanCustomWrap'),
    pieceRadios: $$('input[name="piece"]'),
    pieceCustom: $('#pieceCustom'),
    pieceCustomWrap: $('#pieceCustomWrap'),
    paid: $('#paid'),
    paidWrap: $('#paidWrap'),
    payDetails: $('#payDetails'),
    payZero: $('#payZero'),
    depositorName: $('#depositorName'),
    copyDepositor: $('#copyDepositor'),
    sumTicketLabel: $('#sumTicketLabel'),
    sumTicket: $('#sumTicket'),
    sumFanRow: $('#sumFanRow'),
    sumFanLabel: $('#sumFanLabel'),
    sumFan: $('#sumFan'),
    sumPieceRow: $('#sumPieceRow'),
    sumPieceLabel: $('#sumPieceLabel'),
    sumPiece: $('#sumPiece'),
    totalAmount: $('#totalAmount'),
    submitBtn: $('#submitBtn'),
    submitLabel: $('#submitLabel'),
    submitError: $('#err-submit'),
    successView: $('#successView'),
    successSummary: $('#successSummary'),
    successNotice: $('#successNotice'),
    resetBtn: $('#resetBtn'),
    toast: $('#toast'),
    errors: {
      agree: $('#err-agree'),
      name: $('#err-name'),
      phone: $('#err-phone'),
      ticket: $('#err-ticket'),
      goods: $('#err-goods'),
      fan: $('#err-fan'),
      piece: $('#err-piece'),
      paid: $('#err-paid'),
      submit: $('#err-submit'),
    },
  };

  const state = {
    sale: 'open',
    submitting: false,
    submitted: false,
  };

  const ERROR_FIELD = {
    agree: 'agree',
    name: 'name',
    phone: 'phone',
    ticket: 'ticket',
    ticketCustom: 'ticket',
    goods: 'goods',
    fan: 'fan',
    fanCustom: 'fan',
    piece: 'piece',
    pieceCustom: 'piece',
    paid: 'paid',
  };

  const won = (amount) => `${Number(amount || 0).toLocaleString('ko-KR')}원`;
  const digitsOnly = (value) => String(value || '').replace(/\D/g, '');

  function checkedRadio(name) {
    const input = $(`input[name="${name}"]:checked`, els.form);
    return input ? input.value : null;
  }

  function parsePositiveInt(raw) {
    const text = String(raw || '').trim();
    if (!/^\d+$/.test(text)) return null;
    const value = Number(text);
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }

  function formatPhone(rawDigits) {
    const d = rawDigits.slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 6) return `${d.slice(0, 3)}-${d.slice(3)}`;
    if (d.length <= 9) return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
    if (d.length === 10 && !d.startsWith('010')) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
    return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  }

  function getTicketQuote() {
    const option = checkedRadio('ticket');

    if (!option) {
      return { option: null, count: 0, price: 0, submitValue: null, summaryLabel: '선택 전', error: null };
    }
    if (option === '1매') {
      return { option, count: 1, price: CONFIG.prices.ticket, submitValue: '1매', summaryLabel: '1매', error: null };
    }
    if (option === '2매') {
      return { option, count: 2, price: CONFIG.prices.ticket * 2, submitValue: '2매', summaryLabel: '2매', error: null };
    }
    if (option === '잔디 부원') {
      return { option, count: 0, price: 0, submitValue: '잔디 부원', summaryLabel: '잔디 부원', error: null };
    }

    const raw = els.ticketCustom.value.trim();
    if (!raw) {
      return {
        option, count: null, price: 0, submitValue: null,
        summaryLabel: '기타 (매수 입력)',
        error: '기타 선택 시 매수를 입력해 주세요.',
      };
    }

    const count = parsePositiveInt(raw);
    if (count === null) {
      return {
        option, count: null, price: 0, submitValue: null,
        summaryLabel: '기타 (숫자만 입력)',
        error: '매수는 숫자만 입력해 주세요. (예: 3)',
      };
    }

    const tooSmall = count < CONFIG.ticketMinOther;
    return {
      option,
      count,
      price: count * CONFIG.prices.ticket,
      submitValue: tooSmall ? null : String(count),
      summaryLabel: `기타 ${count}매`,
      error: tooSmall ? `${CONFIG.ticketMinOther}매 이상은 기타에 숫자만 입력해 주세요.` : null,
    };
  }

  function getGoodsQuote(kind) {
    const isFan = kind === 'fan';
    const name = isFan ? '판스티커' : '조각스티커';
    const unit = isFan ? '장' : '세트';
    const unitPrice = isFan ? CONFIG.prices.fanSticker : CONFIG.prices.pieceSticker;
    const customInput = isFan ? els.fanCustom : els.pieceCustom;
    const option = checkedRadio(kind);

    if (!option || option === '구매하지 않음') {
      return {
        option: option || '구매하지 않음', count: 0, price: 0,
        submitValue: '구매하지 않음', summaryLabel: `${name} 미구매`, error: null,
      };
    }

    if (option === `1${unit}` || option === `2${unit}`) {
      const count = option.startsWith('1') ? 1 : 2;
      return {
        option, count, price: count * unitPrice,
        submitValue: option, summaryLabel: `${name} ${count}${unit}`, error: null,
      };
    }

    const raw = customInput.value.trim();
    if (!raw) {
      return {
        option, count: null, price: 0, submitValue: null,
        summaryLabel: `${name} 수량 입력`,
        error: `${name} 수량을 입력해 주세요.`,
      };
    }

    const count = parsePositiveInt(raw);
    if (count === null) {
      return {
        option, count: null, price: 0, submitValue: null,
        summaryLabel: `${name} (숫자만 입력)`,
        error: '수량은 숫자만 입력해 주세요.',
      };
    }

    return {
      option, count, price: count * unitPrice,
      submitValue: String(count), summaryLabel: `${name} ${count}${unit}`, error: null,
    };
  }

  function getQuote() {
    const goodsYn = checkedRadio('goods');
    const ticket = getTicketQuote();
    const fan = getGoodsQuote('fan');
    const piece = getGoodsQuote('piece');
    const isBuyingGoods = goodsYn === '구매';
    const ticketPrice = ticket.price || 0;
    const fanPrice = isBuyingGoods ? (fan.price || 0) : 0;
    const piecePrice = isBuyingGoods ? (piece.price || 0) : 0;

    return {
      goodsYn,
      ticket,
      fan,
      piece,
      isBuyingGoods,
      ticketPrice,
      fanPrice,
      piecePrice,
      total: ticketPrice + fanPrice + piecePrice,
    };
  }

  function getDepositorName() {
    const name = els.name.value.trim();
    const digits = digitsOnly(els.phone.value);
    if (!name || digits.length < 4) return '';
    return `${name}${digits.slice(-4)}`;
  }

  function update() {
    const quote = getQuote();

    els.ticketCustomWrap.hidden = quote.ticket.option !== '기타';
    els.goodsPanel.hidden = quote.goodsYn !== '구매';
    els.fanCustomWrap.hidden = checkedRadio('fan') !== '기타';
    els.pieceCustomWrap.hidden = checkedRadio('piece') !== '기타';

    els.sumTicketLabel.textContent = quote.ticket.option === '잔디 부원'
      ? '잔디 부원 (티켓 0원)'
      : quote.ticket.summaryLabel;
    els.sumTicket.textContent = won(quote.ticketPrice);

    const showFan = quote.isBuyingGoods && quote.fanPrice > 0;
    els.sumFanRow.hidden = !showFan;
    if (showFan) {
      els.sumFanLabel.textContent = quote.fan.summaryLabel;
      els.sumFan.textContent = won(quote.fanPrice);
    }

    const showPiece = quote.isBuyingGoods && quote.piecePrice > 0;
    els.sumPieceRow.hidden = !showPiece;
    if (showPiece) {
      els.sumPieceLabel.textContent = quote.piece.summaryLabel;
      els.sumPiece.textContent = won(quote.piecePrice);
    }

    els.totalAmount.textContent = won(quote.total);

    const isFree = quote.total === 0;
    els.payDetails.hidden = isFree;
    els.paidWrap.hidden = isFree;
    els.payZero.hidden = !isFree;
    if (isFree) {
      els.paid.checked = false;
      clearError('paid');
    }

    const depositor = getDepositorName();
    els.depositorName.textContent = depositor || '이름+전화번호 마지막 4자리';
    els.depositorName.classList.toggle('is-placeholder', !depositor);
    els.copyDepositor.disabled = !depositor;
    els.copyDepositor.dataset.copy = depositor;
  }

  function setError(key, message) {
    const el = els.errors[key];
    if (!el) return;
    el.textContent = message || '';
    el.hidden = !message;
  }

  function clearError(key) {
    setError(key, '');
    if (key === 'name') els.name.removeAttribute('aria-invalid');
    if (key === 'phone') els.phone.removeAttribute('aria-invalid');
    if (key === 'ticket') els.ticketCustom.removeAttribute('aria-invalid');
    if (key === 'fan') els.fanCustom.removeAttribute('aria-invalid');
    if (key === 'piece') els.pieceCustom.removeAttribute('aria-invalid');
  }

  function clearAllErrors() {
    Object.keys(els.errors).forEach(clearError);
  }

  function validate(quote) {
    const errors = {};

    if (!els.agree.checked) errors.agree = '안내사항을 확인해 주세요.';

    if (!els.name.value.trim()) errors.name = '성함을 입력해 주세요.';

    const phoneDigits = digitsOnly(els.phone.value);
    if (!phoneDigits) {
      errors.phone = '연락처를 입력해 주세요.';
    } else if (!/^01(?:0\d{8}|[16789]\d{7,8})$/.test(phoneDigits)) {
      errors.phone = '연락처 형식이 올바르지 않습니다. (예: 010-2027-0106)';
    }

    if (!quote.ticket.option) errors.ticket = '티켓 매수를 선택해 주세요.';
    else if (quote.ticket.error) errors.ticket = quote.ticket.error;

    if (!quote.goodsYn) {
      errors.goods = '굿즈 구매 여부를 선택해 주세요.';
    } else if (quote.goodsYn === '구매') {
      if (quote.fan.error) errors.fan = quote.fan.error;
      if (quote.piece.error) errors.piece = quote.piece.error;
    }

    if (quote.total > 0 && !els.paid.checked) errors.paid = '입금 완료를 확인해 주세요.';

    return errors;
  }

  function showErrors(errors) {
    Object.entries(errors).forEach(([key, message]) => setError(key, message));

    if (errors.name) els.name.setAttribute('aria-invalid', 'true');
    if (errors.phone) els.phone.setAttribute('aria-invalid', 'true');
    if (errors.ticket && checkedRadio('ticket') === '기타') els.ticketCustom.setAttribute('aria-invalid', 'true');
    if (errors.fan && checkedRadio('fan') === '기타') els.fanCustom.setAttribute('aria-invalid', 'true');
    if (errors.piece && checkedRadio('piece') === '기타') els.pieceCustom.setAttribute('aria-invalid', 'true');
  }

  function firstErrorTarget(key) {
    switch (key) {
      case 'agree':
        return els.agree;
      case 'name':
        return els.name;
      case 'phone':
        return els.phone;
      case 'ticket': {
        const value = checkedRadio('ticket');
        if (value === '기타') return els.ticketCustom;
        return els.ticketRadios.find((radio) => radio.value === value) || els.ticketRadios[0];
      }
      case 'goods': {
        const value = checkedRadio('goods');
        return els.goodsRadios.find((radio) => radio.value === value) || els.goodsRadios[0];
      }
      case 'fan': {
        if (checkedRadio('fan') === '기타') return els.fanCustom;
        return els.fanRadios.find((radio) => radio.checked) || els.fanRadios[0];
      }
      case 'piece': {
        if (checkedRadio('piece') === '기타') return els.pieceCustom;
        return els.pieceRadios.find((radio) => radio.checked) || els.pieceRadios[0];
      }
      case 'paid':
        return els.paid;
      default:
        return null;
    }
  }

  function focusFirstError(errors) {
    const order = ['agree', 'name', 'phone', 'ticket', 'goods', 'fan', 'piece', 'paid'];
    const key = order.find((candidate) => errors[candidate]);
    if (!key) return;

    const target = firstErrorTarget(key);
    if (!target) return;

    const scrollTarget = target.closest('.option')
      || target.closest('.inline-qty')
      || target.closest('.field')
      || target.closest('.check')
      || target.closest('.step')
      || target;

    scrollTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
    try {
      target.focus({ preventScroll: true });
    } catch (error) {
      target.focus();
    }
  }

  function handleFormChange(event) {
    const target = event.target;
    const errorKey = ERROR_FIELD[target.name];
    if (errorKey) clearError(errorKey);
    if (target.name === 'ticket' || target.name === 'goods') clearError('submit');

    if (event.type === 'input') {
      if (target === els.phone) {
        els.phone.value = formatPhone(digitsOnly(els.phone.value));
      } else if (target === els.ticketCustom || target === els.fanCustom || target === els.pieceCustom) {
        const cleaned = digitsOnly(target.value).slice(0, 3);
        if (target.value !== cleaned) target.value = cleaned;
      }
    }

    update();
  }

  function buildPayload(quote) {
    const params = new URLSearchParams();
    params.append(CONFIG.entries.notice, '확인했습니다.');
    params.append(CONFIG.entries.name, els.name.value.trim());
    params.append(CONFIG.entries.phone, els.phone.value.trim());
    params.append(CONFIG.entries.ticket, quote.ticket.submitValue);
    params.append(CONFIG.entries.goodsYn, quote.goodsYn);

    if (quote.goodsYn === '구매') {
      params.append(CONFIG.entries.fanSticker, quote.fan.submitValue);
      params.append(CONFIG.entries.pieceSticker, quote.piece.submitValue);
    }

    params.append(CONFIG.entries.total, String(quote.total));
    if (quote.total > 0) params.append(CONFIG.entries.paid, '입금했습니다.');

    return params;
  }

  function setSubmitting(on) {
    state.submitting = on;
    els.submitBtn.disabled = on;
    els.submitLabel.textContent = on ? '제출 중...' : '예매 제출하기';
  }

  function showSuccess(quote) {
    state.submitted = true;

    const name = els.name.value.trim();
    const phone = els.phone.value.trim();
    const depositor = getDepositorName();

    const ticketText = quote.ticket.option === '잔디 부원'
      ? '잔디 부원 (티켓 0원)'
      : quote.ticket.option === '기타'
        ? `기타 ${quote.ticket.count}매`
        : quote.ticket.option;

    let goodsText = '구매하지 않음';
    if (quote.isBuyingGoods) {
      const parts = [];
      if (quote.fan.count > 0) parts.push(`판스티커 ${quote.fan.count}장 (${won(quote.fanPrice)})`);
      if (quote.piece.count > 0) parts.push(`조각스티커 ${quote.piece.count}세트 (${won(quote.piecePrice)})`);
      if (parts.length > 0) goodsText = parts.join(', ');
    }

    const rows = [
      { label: '성함', value: name },
      { label: '연락처', value: phone },
      { label: '티켓', value: `${ticketText} · ${won(quote.ticketPrice)}` },
      { label: '굿즈', value: goodsText },
      { label: '최종 입금 금액', value: won(quote.total), total: true },
    ];

    if (quote.total > 0) {
      rows.push({ label: '입금 계좌', value: '신한 562-181-02386207 (유채린 모임통장)' });
      rows.push({ label: '입금자명', value: depositor });
    }

    const fragment = document.createDocumentFragment();
    rows.forEach((row) => {
      const wrap = document.createElement('div');
      wrap.className = `success__row${row.total ? ' success__row--total' : ''}`;
      const dt = document.createElement('dt');
      dt.textContent = row.label;
      const dd = document.createElement('dd');
      dd.textContent = row.value;
      wrap.append(dt, dd);
      fragment.append(wrap);
    });
    els.successSummary.replaceChildren(fragment);

    const kakaoLink = '<a class="text-link" href="https://open.kakao.com/o/sQKWsGfi" target="_blank" rel="noopener">오픈채팅방</a>';
    els.successNotice.innerHTML = quote.total > 0
      ? `입금자명이 다르면 확인이 지연될 수 있습니다. 문의는 카카오톡 ${kakaoLink}으로 부탁드립니다.`
      : `입금하실 금액이 없어 바로 접수되었습니다. 문의는 카카오톡 ${kakaoLink}으로 부탁드립니다.`;

    els.form.hidden = true;
    els.closedCard.hidden = true;
    els.successView.hidden = false;
    try {
      els.successView.focus({ preventScroll: true });
    } catch (error) {
      els.successView.focus();
    }
    els.successView.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  let toastTimer = 0;

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.toast.classList.remove('is-show'), 2200);
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        // fall through to execCommand fallback
      }
    }

    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  function computeSaleState(now = Date.now()) {
    if (now < Date.parse(CONFIG.saleOpen)) return 'before';
    if (now >= Date.parse(CONFIG.saleClose)) return 'closed';
    return 'open';
  }

  function syncSaleState() {
    const sale = computeSaleState();
    state.sale = sale;
    document.body.dataset.sale = sale;

    if (sale === 'open') {
      els.saleStatus.textContent = '2차 사전예매 진행 중';
      els.closedCard.hidden = true;
      if (!state.submitted) els.form.hidden = false;
      return;
    }

    const before = sale === 'before';
    els.saleStatus.textContent = before ? '2차 사전예매 오픈 전' : '2차 사전예매 마감';
    els.closedTitle.textContent = before ? '2차 사전예매 오픈 전입니다' : '2차 사전예매가 마감되었습니다';
    els.closedMessage.textContent = before
      ? '2차 사전예매는 2026년 12월 21일(월) 00:00에 시작됩니다. 잠시만 기다려 주세요.'
      : '현장 판매로 전환합니다. 공연 당일(2027. 1. 6.) 오후 5시 30분부터 티켓부스에서 구매하실 수 있습니다.';

    if (!state.submitted) {
      els.form.hidden = true;
      els.successView.hidden = true;
      els.closedCard.hidden = false;
    }
  }

  els.form.addEventListener('input', handleFormChange);
  els.form.addEventListener('change', handleFormChange);

  els.form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (state.submitting || state.submitted) return;

    if (state.sale !== 'open') {
      syncSaleState();
      return;
    }

    clearAllErrors();
    const quote = getQuote();
    const errors = validate(quote);
    if (Object.keys(errors).length > 0) {
      showErrors(errors);
      focusFirstError(errors);
      return;
    }

    setSubmitting(true);
    try {
      const body = buildPayload(quote);
      await fetch(CONFIG.formAction, {
        method: 'POST',
        mode: 'no-cors',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: body.toString(),
      });
      showSuccess(quote);
    } catch (error) {
      setError('submit', '제출에 실패했습니다. 네트워크 연결을 확인한 뒤 다시 시도해 주세요.');
      els.submitError.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      setSubmitting(false);
    }
  });

  els.resetBtn.addEventListener('click', () => {
    els.form.reset();
    clearAllErrors();
    state.submitted = false;
    els.successView.hidden = true;
    els.successSummary.replaceChildren();
    update();
    syncSaleState();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $$('.copy-btn').forEach((button) => {
    button.addEventListener('click', async () => {
      if (button.disabled) return;
      const text = button.dataset.copy || '';
      if (!text) return;
      const ok = await copyText(text);
      showToast(ok ? '복사되었습니다.' : '복사에 실패했습니다. 직접 선택해 복사해 주세요.');
    });
  });

  update();
  syncSaleState();
  window.setInterval(syncSaleState, 30000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncSaleState();
  });
})();

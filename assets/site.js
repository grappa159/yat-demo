'use strict';

const toggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('#main-nav');
const mobileNav = window.matchMedia('(max-width: 850px)');

function setNavigationOpen(open) {
  toggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}

document.querySelector('.site-header').classList.add('nav-enhanced');
toggle.hidden = false;
toggle.addEventListener('click', () => setNavigationOpen(!nav.classList.contains('open')));

nav.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || !nav.classList.contains('open')) return;

  setNavigationOpen(false);
  const section = document.getElementById(link.hash.slice(1));
  if (section) {
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !nav.classList.contains('open')) return;
  setNavigationOpen(false);
  toggle.focus();
});

document.addEventListener('click', (event) => {
  if (!nav.contains(event.target) && !toggle.contains(event.target)) setNavigationOpen(false);
});

mobileNav.addEventListener('change', () => setNavigationOpen(false));

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });

  document.querySelectorAll('.reveal').forEach((section) => observer.observe(section));
  document.documentElement.classList.add('reveal-ready');
}

const filters = document.querySelector('.filters');
const dishList = document.querySelector('#dish-list');
const menuStatus = document.querySelector('#menu-status');
const buttons = [...filters.querySelectorAll('button')];
const panels = [...dishList.querySelectorAll('.menu-panel')];

dishList.classList.add('menu-enhanced');
panels.slice(1).forEach((panel) => { panel.hidden = true; });
filters.hidden = false;

filters.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-filter]');
  if (!button || button.getAttribute('aria-pressed') === 'true') return;

  const selectedPanel = panels.find((panel) => panel.dataset.category === button.dataset.filter);
  for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
  for (const panel of panels) panel.hidden = panel !== selectedPanel;

  menuStatus.textContent = `Категория «${button.textContent.trim()}». Позиций: ${selectedPanel.querySelectorAll('.dish').length}.`;
  selectedPanel.classList.add('is-changing');
});

dishList.addEventListener('animationend', (event) => event.target.classList.remove('is-changing'));

const eventList = document.querySelector('.event-list');
const eventCards = [...eventList.querySelectorAll('.event')];
const eventFallback = document.querySelector('.events-empty');
for (const card of eventCards) card.hidden = Date.parse(card.dataset.until) <= Date.now();
eventList.hidden = eventCards.every((card) => card.hidden);
eventFallback.hidden = !eventList.hidden;

const form = document.querySelector('#booking-form');
const visitDate = document.querySelector('#visit-date');
const visitTime = document.querySelector('#visit-time');
const visitGuests = document.querySelector('#visit-guests');
const result = document.querySelector('#booking-result');
const summary = document.querySelector('#booking-summary');
const samara = 'Europe/Samara';
const calendarDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: samara, year: 'numeric', month: '2-digit', day: '2-digit',
});
const visitDateLabel = new Intl.DateTimeFormat('ru-RU', {
  timeZone: samara, day: 'numeric', month: 'long', year: 'numeric',
});

// Each closing time belongs to the evening when service began.
const serviceClose = { 0: 120, 4: 120, 5: 240, 6: 240 };

function isWithinService(date, time) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  const [hours, minutes] = time.split(':').map(Number);
  const minute = hours * 60 + minutes;
  const previousDay = (day + 6) % 7;
  return (minute >= 16 * 60 && Boolean(serviceClose[day])) || minute < serviceClose[previousDay];
}

visitDate.min = calendarDate.format();
form.noValidate = true;
form.hidden = false;

form.addEventListener('input', () => {
  visitTime.setCustomValidity('');
  result.hidden = true;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  visitDate.min = calendarDate.format();
  visitTime.setCustomValidity('');
  result.hidden = true;
  if (!form.reportValidity()) return;

  const requestedTime = new Date(`${visitDate.value}T${visitTime.value}:00+04:00`);
  if (requestedTime.getTime() <= Date.now()) {
    visitTime.setCustomValidity('Выберите время, которое ещё не наступило в Самаре.');
  } else if (!isWithinService(visitDate.value, visitTime.value)) {
    visitTime.setCustomValidity('Выберите время в часы работы: чт и вс с 16:00 до 02:00, пт и сб с 16:00 до 04:00.');
  }
  if (!form.reportValidity()) return;

  const guestLabel = visitGuests.selectedOptions[0].textContent;
  summary.textContent = `${visitDateLabel.format(requestedTime)}, ${visitTime.value} · ${guestLabel}. Позвоните в рестобар, чтобы узнать, есть ли свободный стол.`;
  result.hidden = false;
  summary.focus();
});

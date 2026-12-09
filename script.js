const desktop = document.querySelector('.desktop');
const windows = [...document.querySelectorAll('.app-window')];
const taskButtons = document.querySelector('.task-buttons');
const startButton = document.querySelector('#start-button');
const startMenu = document.querySelector('#start-menu');
let topZIndex = 10;
let activeWindow = document.querySelector('#welcome');
const openWindows = new Set([activeWindow]);

function renderTaskbar() {
  taskButtons.replaceChildren();
  for (const appWindow of openWindows) {
    const button = document.createElement('button');
    button.className = 'task-button';
    button.classList.toggle('active', appWindow === activeWindow && !appWindow.hidden);
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.classList.add('chrome-icon');
    icon.setAttribute('aria-hidden', 'true');
    const symbol = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    symbol.setAttribute('href', `#icon-${appWindow.id}`);
    icon.append(symbol);
    button.append(icon, document.createTextNode(appWindow.dataset.label));
    button.setAttribute('aria-label', `${appWindow.hidden ? 'Restore' : 'Show'} ${appWindow.dataset.label}`);
    button.addEventListener('click', () => {
      if (appWindow === activeWindow && !appWindow.hidden) {
        minimizeWindow(appWindow);
      } else {
        showWindow(appWindow);
      }
    });
    taskButtons.append(button);
  }
}

function focusWindow(appWindow) {
  activeWindow = appWindow;
  appWindow.style.zIndex = ++topZIndex;
  renderTaskbar();
}

function showWindow(appWindow) {
  appWindow.hidden = false;
  openWindows.add(appWindow);
  focusWindow(appWindow);
}

function focusTopWindow() {
  activeWindow = windows.filter((appWindow) => !appWindow.hidden)
    .sort((a, b) => Number(b.style.zIndex || 0) - Number(a.style.zIndex || 0))[0] || null;
  renderTaskbar();
}

function minimizeWindow(appWindow) {
  appWindow.hidden = true;
  focusTopWindow();
}

function closeStartMenu() {
  startMenu.hidden = true;
  startButton.setAttribute('aria-expanded', 'false');
}

document.querySelectorAll('[data-open]').forEach((button) => {
  button.addEventListener('click', () => {
    showWindow(document.getElementById(button.dataset.open));
    closeStartMenu();
  });
});

windows.forEach((appWindow) => {
  appWindow.addEventListener('pointerdown', () => {
    if (activeWindow !== appWindow) focusWindow(appWindow);
  });
  appWindow.addEventListener('focusin', () => {
    if (activeWindow !== appWindow) focusWindow(appWindow);
  });
  appWindow.querySelector('[data-close]').addEventListener('click', () => {
    appWindow.hidden = true;
    openWindows.delete(appWindow);
    focusTopWindow();
  });
  appWindow.querySelector('[data-minimize]').addEventListener('click', () => minimizeWindow(appWindow));
  appWindow.querySelector('[data-maximize]').addEventListener('click', (event) => {
    const maximized = appWindow.classList.toggle('maximized');
    event.currentTarget.setAttribute('aria-label', `${maximized ? 'Restore' : 'Maximize'} ${appWindow.dataset.label}`);
    event.currentTarget.textContent = maximized ? '❐' : '□';
  });

  const titleBar = appWindow.querySelector('.title-bar');
  titleBar.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.target.closest('button') || appWindow.classList.contains('maximized') || window.innerWidth <= 700) return;
    const rect = appWindow.getBoundingClientRect();
    const desktopRect = desktop.getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    const offsetY = event.clientY - rect.top;
    titleBar.setPointerCapture(event.pointerId);
    appWindow.style.transform = 'none';
    appWindow.style.left = `${rect.left - desktopRect.left}px`;
    appWindow.style.top = `${rect.top - desktopRect.top}px`;
    const move = (moveEvent) => {
      const left = Math.max(0, Math.min(moveEvent.clientX - desktopRect.left - offsetX, desktopRect.width - rect.width));
      const top = Math.max(0, Math.min(moveEvent.clientY - desktopRect.top - offsetY, desktopRect.height - rect.height));
      appWindow.style.left = `${left}px`;
      appWindow.style.top = `${top}px`;
    };
    const stop = () => {
      titleBar.removeEventListener('pointermove', move);
      titleBar.removeEventListener('pointerup', stop);
      titleBar.removeEventListener('pointercancel', stop);
    };
    titleBar.addEventListener('pointermove', move);
    titleBar.addEventListener('pointerup', stop);
    titleBar.addEventListener('pointercancel', stop);
  });
});

startButton.addEventListener('click', () => {
  const isOpening = startMenu.hidden;
  startMenu.hidden = !isOpening;
  startButton.setAttribute('aria-expanded', String(isOpening));
});
document.addEventListener('pointerdown', (event) => {
  if (!startMenu.contains(event.target) && !startButton.contains(event.target)) closeStartMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !startMenu.hidden) {
    closeStartMenu();
    startButton.focus();
  }
});

document.querySelectorAll('.service-select').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelector('#service').value = button.dataset.service;
    showWindow(document.querySelector('#booking'));
    document.querySelector('#service').focus();
  });
});

const form = document.querySelector('#booking-form');
const date = document.querySelector('#date');
const message = document.querySelector('#form-message');
const today = new Date();
date.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const request = Object.fromEntries(new FormData(form).entries());
  try {
    const stored = JSON.parse(localStorage.getItem('nailclub-requests') || '[]');
    if (!Array.isArray(stored)) throw new Error('Invalid saved requests');
    stored.push(request);
    localStorage.setItem('nailclub-requests', JSON.stringify(stored));
    message.textContent = `Your ${request.service} request for ${request.date} at ${request.time} is saved on this device. It has not been sent to a salon.`;
    form.reset();
  } catch (error) {
    console.error('Unable to save appointment request:', error);
    message.textContent = 'We could not save your request on this device. Please check your browser storage settings and try again.';
  }
});

function updateClock() {
  document.querySelector('#clock').textContent = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date());
}
updateClock();
setInterval(updateClock, 30000);
focusWindow(activeWindow);

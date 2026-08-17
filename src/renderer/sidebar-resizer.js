const handle = document.querySelector('#resize-handle');
let isResizing = false;

function setSidebarWidth(width) {
  window.sidebarLayout.setWidth(width);
}

function stopResizing() {
  isResizing = false;
  document.body.classList.remove('is-resizing');
}

handle.addEventListener('pointerdown', (event) => {
  isResizing = true;
  handle.setPointerCapture(event.pointerId);
  document.body.classList.add('is-resizing');
  setSidebarWidth(event.clientX);
});

handle.addEventListener('pointermove', (event) => {
  if (isResizing) {
    setSidebarWidth(event.clientX);
  }
});

handle.addEventListener('pointerup', stopResizing);
handle.addEventListener('pointercancel', stopResizing);
window.addEventListener('blur', stopResizing);

window.sidebarLayout.onWidthChange((width) => {
  document.documentElement.style.setProperty('--sidebar-width', `${width}px`);
});

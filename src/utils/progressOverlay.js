const OVERLAY_STYLE = {
  position: 'fixed',
  top: '16px',
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: '2147483647',
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  padding: '10px 16px',
  borderRadius: '10px',
  background: '#202123',
  color: '#fff',
  font: '14px/1.4 system-ui, sans-serif',
  boxShadow: '0 4px 16px rgba(0, 0, 0, 0.35)',
};

const BUTTON_STYLE = {
  padding: '4px 10px',
  border: '1px solid rgba(255, 255, 255, 0.5)',
  borderRadius: '6px',
  background: 'transparent',
  color: 'inherit',
  font: 'inherit',
  cursor: 'pointer',
};

/** Show a message on top of the page while the extension is scrolling. */
function createProgressOverlay() {
  let isCancelled = false;

  const overlay = document.createElement('div');
  Object.assign(overlay.style, OVERLAY_STYLE);
  overlay.setAttribute('role', 'status');

  const label = document.createElement('span');
  label.textContent = 'Reading the conversation…';

  const button = document.createElement('button');
  Object.assign(button.style, BUTTON_STYLE);
  button.type = 'button';
  button.textContent = 'Cancel';
  button.addEventListener('click', () => {
    isCancelled = true;
  });

  overlay.append(label, button);
  document.body.append(overlay);

  return {
    update(turnCount) {
      label.textContent = `Reading the conversation… (${turnCount} found)`;
    },
    isCancelled() {
      return isCancelled;
    },
    remove() {
      overlay.remove();
    },
  };
}

module.exports = createProgressOverlay;

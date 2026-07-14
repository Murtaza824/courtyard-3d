// Wires the HUD (mode button, hints, click-to-walk overlay) to the controls.

export function createUI(controls) {
  const modeBtn = document.getElementById('modeBtn');
  const hintText = document.getElementById('hintText');
  const walkOverlay = document.getElementById('walkOverlay');

  function refresh(mode) {
    if (mode === 'walk') {
      modeBtn.innerHTML = 'Orbit view&ensp;·&ensp;V';
      hintText.textContent = 'W A S D to move · mouse to look · shift to hurry';
      if (!controls.lock.isLocked) walkOverlay.classList.add('visible');
    } else {
      modeBtn.innerHTML = 'Enter walk mode&ensp;·&ensp;V';
      hintText.textContent = 'drag to orbit · scroll to zoom';
      walkOverlay.classList.remove('visible');
    }
  }

  modeBtn.addEventListener('click', () => {
    modeBtn.blur(); // so Space/Enter doesn't re-trigger while walking
    controls.toggle();
  });

  walkOverlay.addEventListener('click', () => {
    walkOverlay.classList.remove('visible');
    controls.lock.lock();
  });

  controls.lock.addEventListener('unlock', () => {
    if (controls.mode === 'walk') walkOverlay.classList.add('visible');
  });
  controls.lock.addEventListener('lock', () => {
    walkOverlay.classList.remove('visible');
  });

  return { refresh };
}

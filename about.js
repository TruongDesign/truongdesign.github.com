const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

const configs = {
  GitHub: {
    tx: -1,
    ty: 1,
    color: () => (darkQuery.matches ? 'rgba(255, 255, 255, 0.55)' : 'rgba(0, 0, 0, 0.5)')
  },
  YouTube: {
    tx: 1,
    ty: 1,
    color: () => 'rgba(255, 0, 51, 0.55)'
  },
  Printables: {
    tx: 0,
    ty: 1.4142,
    color: () => 'rgba(253, 80, 0, 0.55)'
  }
};

let lastX = null;
let lastY = null;
let cursorVx = 0;
let cursorVy = 0;

document.addEventListener('mousemove', (e) => {
  if (lastX !== null) {
    cursorVx = (e.clientX - lastX) * 0.7 + cursorVx * 0.3;
    cursorVy = (e.clientY - lastY) * 0.7 + cursorVy * 0.3;
  }
  lastX = e.clientX;
  lastY = e.clientY;
});

document.querySelectorAll('.svg a').forEach((link) => {
  const label = link.getAttribute('aria-label');
  const cfg = configs[label];
  const imgs = link.querySelectorAll('img');
  if (!cfg || !imgs.length) return;

  let sx = 0, sy = 0;
  let svx = 0, svy = 0;
  let targetSx = 0, targetSy = 0;

  let scale = 1, vScale = 0, targetScale = 1;
  let ix = 0, iy = 0, ivx = 0, ivy = 0;

  let hovering = false;
  let pressing = false;
  let rafId = null;

  function setShadow(value) {
    imgs.forEach((img) => {
      img.style.filter = value;
    });
  }

  function tick() {
    const stiffness = 0.16;
    const damping = 0.74;

    svx = (svx + (targetSx - sx) * stiffness) * damping;
    svy = (svy + (targetSy - sy) * stiffness) * damping;
    sx += svx;
    sy += svy;

    vScale = (vScale + (targetScale - scale) * 0.2) * 0.72;
    scale += vScale;

    ivx = (ivx + (0 - ix) * 0.18) * 0.72;
    ivy = (ivy + (0 - iy) * 0.18) * 0.72;
    ix += ivx;
    iy += ivy;

    const width = imgs[0].offsetWidth || link.offsetWidth || 100;
    const baseOffset = width * 0.025;

    const px = (sx * baseOffset).toFixed(2);
    const py = (sy * baseOffset).toFixed(2);
    const iconPx = (ix * baseOffset * 0.6).toFixed(2);
    const iconPy = (iy * baseOffset * 0.6).toFixed(2);

    const isSettled =
      !hovering &&
      Math.hypot(sx, sy) < 0.01 &&
      Math.hypot(svx, svy) < 0.01 &&
      Math.abs(scale - 1) < 0.002 &&
      Math.hypot(ix, iy) < 0.01;

    if (isSettled) {
      setShadow('none');
      link.style.transform = '';
      rafId = null;
      return;
    }

    link.style.transform = `translate(${iconPx}px, ${iconPy}px) scale(${scale.toFixed(4)})`;
    setShadow(`drop-shadow(${px}px ${py}px 0 ${cfg.color()})`);
    rafId = requestAnimationFrame(tick);
  }

  link.addEventListener('mouseenter', (e) => {
    hovering = true;
    targetScale = pressing ? 0.96 : 1.1;
    targetSx = cfg.tx;
    targetSy = cfg.ty;

    let dirX = cursorVx;
    let dirY = cursorVy;
    const rawSpeed = Math.hypot(dirX, dirY);

    if (rawSpeed < 0.5) {
      const rect = link.getBoundingClientRect();
      dirX = (rect.left + rect.width / 2) - e.clientX;
      dirY = (rect.top + rect.height / 2) - e.clientY;
    }

    const len = Math.hypot(dirX, dirY) || 1;
    const speedFactor = Math.min(Math.max(rawSpeed / 12, 1.3), 3.0);

    svx = (dirX / len) * speedFactor;
    svy = (dirY / len) * speedFactor;
    ivx = (dirX / len) * (speedFactor * 0.45);
    ivy = (dirY / len) * (speedFactor * 0.45);

    if (!rafId) rafId = requestAnimationFrame(tick);
  });

  link.addEventListener('mousemove', (e) => {
    if (!hovering) return;
    const rect = link.getBoundingClientRect();
    const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);

    targetSx = cfg.tx - nx * 0.35;
    targetSy = cfg.ty - ny * 0.35;
  });

  link.addEventListener('mousedown', () => {
    pressing = true;
    targetScale = 0.96;
    targetSx = cfg.tx * 0.3;
    targetSy = cfg.ty * 0.3;
    if (!rafId) rafId = requestAnimationFrame(tick);
  });

  window.addEventListener('mouseup', () => {
    if (!pressing) return;
    pressing = false;
    targetScale = hovering ? 1.1 : 1;
    targetSx = hovering ? cfg.tx : 0;
    targetSy = hovering ? cfg.ty : 0;
    if (!rafId) rafId = requestAnimationFrame(tick);
  });

  link.addEventListener('mouseleave', () => {
    hovering = false;
    targetScale = 1;
    targetSx = 0;
    targetSy = 0;
    if (!rafId) rafId = requestAnimationFrame(tick);
  });
});
const openDegree = document.getElementById('open-degree');
const degreeModal = document.getElementById('degree-modal');
const closeDegree = document.getElementById('close-degree');

if (openDegree && degreeModal && closeDegree) {
  openDegree.addEventListener('click', (e) => {
    e.preventDefault();
    degreeModal.showModal();
  });

  closeDegree.addEventListener('click', () => {
    degreeModal.close();
  });

  degreeModal.addEventListener('click', (e) => {
    if (e.target === degreeModal) {
      degreeModal.close();
    }
  });
}
const bioGroup = document.querySelector('.bio-group');

if (bioGroup) {
  let sx = 0, sy = 0;
  let svx = 0, svy = 0;
  let targetSx = 0, targetSy = 0;

  let ix = 0, iy = 0;
  let ivx = 0, ivy = 0;
  let hovering = false;
  let rafId = null;

  function getShadowColor() {
    return darkQuery.matches ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.25)';
  }

  function tickBio() {
    const stiffness = 0.14;
    const damping = 0.74;

    svx = (svx + (targetSx - sx) * stiffness) * damping;
    svy = (svy + (targetSy - sy) * stiffness) * damping;
    sx += svx;
    sy += svy;

    ivx = (ivx + (0 - ix) * 0.18) * 0.72;
    ivy = (ivy + (0 - iy) * 0.18) * 0.72;
    ix += ivx;
    iy += ivy;

    const baseOffset = 10;
    const px = (sx * baseOffset).toFixed(2);
    const py = (sy * baseOffset).toFixed(2);
    const boxPx = (ix * baseOffset * 0.35).toFixed(2);
    const boxPy = (iy * baseOffset * 0.35).toFixed(2);

    const isSettled =
      !hovering &&
      Math.hypot(sx, sy) < 0.01 &&
      Math.hypot(svx, svy) < 0.01 &&
      Math.hypot(ix, iy) < 0.01 &&
      Math.hypot(ivx, ivy) < 0.01;

    if (isSettled) {
      bioGroup.style.boxShadow = 'none';
      bioGroup.style.transform = '';
      rafId = null;
      return;
    }

    bioGroup.style.transform = `translate(${boxPx}px, ${boxPy}px)`;
    bioGroup.style.boxShadow = `${px}px ${py}px 0 ${getShadowColor()}`;
    rafId = requestAnimationFrame(tickBio);
  }

  bioGroup.addEventListener('mouseenter', (e) => {
    hovering = true;
    targetSx = 0;
    targetSy = 0;

    let dirX = cursorVx;
    let dirY = cursorVy;
    const rawSpeed = Math.hypot(dirX, dirY);

    if (rawSpeed < 0.5) {
      const rect = bioGroup.getBoundingClientRect();
      dirX = (rect.left + rect.width / 2) - e.clientX;
      dirY = (rect.top + rect.height / 2) - e.clientY;
    }

    const len = Math.hypot(dirX, dirY) || 1;
    const speedFactor = Math.min(Math.max(rawSpeed / 8, 2.2), 3.6);

    svx = (dirX / len) * speedFactor;
    svy = (dirY / len) * speedFactor;
    ivx = (dirX / len) * (speedFactor * 0.3);
    ivy = (dirY / len) * (speedFactor * 0.3);

    if (!rafId) rafId = requestAnimationFrame(tickBio);
  });

  bioGroup.addEventListener('mousemove', (e) => {
    if (!hovering) return;
    const rect = bioGroup.getBoundingClientRect();
    const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);

    targetSx = -nx * 0.45;
    targetSy = -ny * 0.45;
  });

  bioGroup.addEventListener('mouseleave', () => {
    hovering = false;
    targetSx = 0;
    targetSy = 0;
    if (!rafId) rafId = requestAnimationFrame(tickBio);
  });
}
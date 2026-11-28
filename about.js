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

  let spread = 0, vSpread = 0, targetSpread = 0;
  let scale = 1, vScale = 0, targetScale = 1;
  let ix = 0, iy = 0, ivx = 0, ivy = 0;

  let hovering = false;
  let pressing = false;
  let rafId = null;

  function getShadowColor() {
    return darkQuery.matches ? 'rgba(255, 255, 255, 0.35)' : 'rgba(0, 0, 0, 0.35)';
  }

  function tickBio() {
    const stiffness = 0.16;
    // Slightly tighter damping when leaving so it settles cleanly without snapping
    const damping = hovering ? 0.74 : 0.65;

    svx = (svx + (targetSx - sx) * stiffness) * damping;
    svy = (svy + (targetSy - sy) * stiffness) * damping;
    sx += svx;
    sy += svy;

    vSpread = (vSpread + (targetSpread - spread) * 0.18) * damping;
    spread += vSpread;

    vScale = (vScale + (targetScale - scale) * 0.2) * 0.72;
    scale += vScale;

    ivx = (ivx + (0 - ix) * 0.18) * 0.72;
    ivy = (ivy + (0 - iy) * 0.18) * 0.72;
    ix += ivx;
    iy += ivy;

    const baseOffset = 14;
    const px = (sx * baseOffset).toFixed(2);
    const py = (sy * baseOffset).toFixed(2);
    const sp = Math.max(0, spread).toFixed(2);
    const boxPx = (ix * baseOffset * 0.35).toFixed(2);
    const boxPy = (iy * baseOffset * 0.35).toFixed(2);

    const isSettled =
      !hovering &&
      Math.hypot(sx, sy) < 0.01 &&
      Math.hypot(svx, svy) < 0.01 &&
      spread < 0.05 &&
      Math.abs(scale - 1) < 0.001 &&
      Math.hypot(ix, iy) < 0.01;

    if (isSettled) {
      bioGroup.style.boxShadow = 'none';
      bioGroup.style.transform = '';
      rafId = null;
      return;
    }

    bioGroup.style.transform = `translate(${boxPx}px, ${boxPy}px) scale(${scale.toFixed(4)})`;
    bioGroup.style.boxShadow = `${px}px ${py}px 0 ${sp}px ${getShadowColor()}`;
    rafId = requestAnimationFrame(tickBio);
  }

  bioGroup.addEventListener('mouseenter', (e) => {
    hovering = true;
    targetScale = pressing ? 0.99 : 1.02;
    targetSpread = 6;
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
    const speedFactor = Math.min(Math.max(rawSpeed / 12, 1.3), 3.0);

    svx = (dirX / len) * speedFactor;
    svy = (dirY / len) * speedFactor;
    ivx = (dirX / len) * (speedFactor * 0.45);
    ivy = (dirY / len) * (speedFactor * 0.45);

    if (!rafId) rafId = requestAnimationFrame(tickBio);
  });

  bioGroup.addEventListener('mousemove', (e) => {
    if (!hovering || pressing) return;
    const rect = bioGroup.getBoundingClientRect();
    const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);

    targetSx = -nx * 0.85;
    targetSy = -ny * 0.85;
  });

  bioGroup.addEventListener('mousedown', () => {
    pressing = true;
    targetScale = 0.99;
    targetSpread = 2;
    targetSx = 0;
    targetSy = 0;
    if (!rafId) rafId = requestAnimationFrame(tickBio);
  });

  window.addEventListener('mouseup', () => {
    if (!pressing) return;
    pressing = false;
    targetScale = hovering ? 1.02 : 1;
    targetSpread = hovering ? 6 : 0;
  });

  bioGroup.addEventListener('mouseleave', () => {
    hovering = false;
    targetScale = 1;
    targetSpread = 0;
    targetSx = 0;
    targetSy = 0;
    if (!rafId) rafId = requestAnimationFrame(tickBio);
  });
}

function attachTactileSpring(elements, options = {}) {
  const {
    hoverScale = 1.06,
    pressScale = 0.95,
    baseOffset = 7,
    getTarget = () => ({ tx: 0.65, ty: 0.65 }),
    getColor = () => (darkQuery.matches ? 'rgba(255, 255, 255, 0.45)' : 'rgba(0, 0, 0, 0.75)')
  } = options;

  elements.forEach((el, index) => {
    const rest = getTarget(el, index);

    let sx = 0, sy = 0;
    let svx = 0, svy = 0;
    let targetSx = 0, targetSy = 0;

    let scale = 1, vScale = 0, targetScale = 1;
    let ix = 0, iy = 0, ivx = 0, ivy = 0;

    let hovering = false;
    let pressing = false;
    let rafId = null;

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

      const px = (sx * baseOffset).toFixed(2);
      const py = (sy * baseOffset).toFixed(2);
      const elPx = (ix * baseOffset * 0.45).toFixed(2);
      const elPy = (iy * baseOffset * 0.45).toFixed(2);

      const isSettled =
        !hovering &&
        Math.hypot(sx, sy) < 0.01 &&
        Math.hypot(svx, svy) < 0.01 &&
        Math.abs(scale - 1) < 0.002 &&
        Math.hypot(ix, iy) < 0.01;

      if (isSettled) {
        el.style.boxShadow = 'none';
        el.style.transform = '';
        rafId = null;
        return;
      }

      el.style.transform = `translate(${elPx}px, ${elPy}px) scale(${scale.toFixed(4)})`;
      el.style.boxShadow = `${px}px ${py}px 0 ${getColor(el)}`;
      rafId = requestAnimationFrame(tick);
    }

el.addEventListener('mouseenter', (e) => {
hovering = true;
targetScale = pressing ? pressScale : hoverScale;
targetSx = rest.tx;
targetSy = rest.ty;
let dirX = cursorVx;
let dirY = cursorVy;
const rawSpeed = Math.hypot(dirX, dirY);
if (rawSpeed < 0.5) {
const rect = el.getBoundingClientRect();
dirX = (rect.left + rect.width / 2) - e.clientX;
dirY = (rect.top + rect.height / 2) - e.clientY;
}
const len = Math.hypot(dirX, dirY) || 1;
const speedFactor = Math.min(Math.max(rawSpeed / 12, 1.3), 2.8);
svx = (dirX / len) * speedFactor;
svy = (dirY / len) * speedFactor;
ivx = (dirX / len) * (speedFactor * 0.45);
ivy = (dirY / len) * (speedFactor * 0.45);
if (!rafId) rafId = requestAnimationFrame(tick);
});
el.addEventListener('mousemove', (e) => {
if (!hovering || pressing) return;
const rect = el.getBoundingClientRect();
const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
targetSx = rest.tx - nx * 0.35;
targetSy = rest.ty - ny * 0.35;
});
el.addEventListener('mousedown', () => {
pressing = true;
targetScale = pressScale;
targetSx = rest.tx * 0.3;
targetSy = rest.ty * 0.3;
if (!rafId) rafId = requestAnimationFrame(tick);
});
window.addEventListener('mouseup', () => {
if (!pressing) return;
pressing = false;
targetScale = hovering ? hoverScale : 1;
targetSx = hovering ? rest.tx : 0;
targetSy = hovering ? rest.ty : 0;
if (!rafId) rafId = requestAnimationFrame(tick);
});
el.addEventListener('mouseleave', () => {
hovering = false;
targetScale = 1;
targetSx = 0;
targetSy = 0;
if (!rafId) rafId = requestAnimationFrame(tick);
});
});
}
// Radial upward-and-outward fan matching the bottom SVGs' symmetry
const navTargets = [
{ tx: -0.92, ty: -0.39 }, // 1. Machinist: far up-left
{ tx: -0.39, ty: -0.92 }, // 2. Maker: inner up-left
{ tx:  0.39, ty: -0.92 }, // 3. Mouth: inner up-right
{ tx:  0.92, ty: -0.39 }  // 4. Musician: far up-right
];
attachTactileSpring(document.querySelectorAll('.about .subtitle a'), {
baseOffset: 7,
getTarget: (_, index) => navTargets[index] || { tx: 0, ty: -1 }
});
attachTactileSpring(document.querySelectorAll('.modal-btn'), {
baseOffset: 4,
getTarget: () => ({ tx: 0.65, ty: 0.65 }),
getColor: (btn) => {
if (btn.classList.contains('modal-btn-close')) {
return 'rgba(255, 0, 51, 0.55)';
}
return 'rgba(253, 80, 0, 0.55)';
}
});
document.addEventListener('mousemove', (e) => {
	if (lastX !== null) {
		cursorVx = (e.clientX - lastX) * 0.7 + cursorVx * 0.3;
		cursorVy = (e.clientY - lastY) * 0.7 + cursorVy * 0.3;
	}
	lastX = e.clientX;
	lastY = e.clientY;
	
	document.documentElement.style.setProperty('--mx', `${e.clientX}px`);
	document.documentElement.style.setProperty('--my', `${e.clientY}px`);
});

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

const navTargets = [
	{ tx: -0.92, ty: -0.39, color: 'rgba(0, 140, 255, 0.55)' },
	{ tx: -0.39, ty: -0.92, color: 'rgba(0, 195, 105, 0.55)' },
	{ tx:  0.39, ty: -0.92, color: 'rgba(255, 0, 51, 0.55)' },
	{ tx:  0.92, ty: -0.39, color: 'rgba(253, 80, 0, 0.55)' }
];

attachTactileSpring(document.querySelectorAll('.about .subtitle a'), {
	baseOffset: 7,
	getTarget: (_, index) => navTargets[index] || { tx: 0, ty: -1 },
	getColor: (el) => {
		const index = Array.from(document.querySelectorAll('.about .subtitle a')).indexOf(el);
		return navTargets[index]?.color || 'rgba(0, 140, 255, 0.55)';
	}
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

const logoHeader = document.querySelector('.logo-header');

if (logoHeader) {
	const logoImgs = logoHeader.querySelectorAll('img');
	let sx = 0, sy = 0;
	let svx = 0, svy = 0;
	let targetSx = 0, targetSy = 0;
	let rx = 0, ry = 0;
	let vrx = 0, vry = 0;
	let targetRx = 0, targetRy = 0;
	let scale = 1, vScale = 0, targetScale = 1;
	let pointerOnPage = false;
	let rafId = null;
	function setLogoShadow(value) {
		logoImgs.forEach((img) => {
			img.style.filter = value;
		});
	}
	
	function tickLogo() {
		const stiffness = 0.12;
		const damping = 0.76;
		svx = (svx + (targetSx - sx) * stiffness) * damping;
		svy = (svy + (targetSy - sy) * stiffness) * damping;
		sx += svx;
		sy += svy;
		vrx = (vrx + (targetRx - rx) * stiffness) * damping;
		vry = (vry + (targetRy - ry) * stiffness) * damping;
		rx += vrx;
		ry += vry;
		vScale = (vScale + (targetScale - scale) * 0.18) * 0.74;
		scale += vScale;
		const baseOffset = 7;
		const px = (sx * baseOffset).toFixed(2);
		const py = (sy * baseOffset).toFixed(2);
		const px2 = (-sx * baseOffset * 0.65).toFixed(2);
		const py2 = (-sy * baseOffset * 0.65).toFixed(2);
		const isSettled =
		!pointerOnPage &&
		Math.hypot(sx, sy) < 0.01 &&
		Math.hypot(svx, svy) < 0.01 &&
		Math.hypot(rx, ry) < 0.02 &&
		Math.abs(scale - 1) < 0.001;
		if (isSettled) {
			setLogoShadow('none');
			logoHeader.style.transform = '';
			rafId = null;
			return;
		}
		
		logoHeader.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
		setLogoShadow(
			`drop-shadow(${px}px ${py}px 0 rgba(253, 80, 0, 0.5)) drop-shadow(${px2}px ${py2}px 0 rgba(255, 0, 51, 0.45))`
		);
		rafId = requestAnimationFrame(tickLogo);
	}
	
	document.addEventListener('mousemove', (e) => {
		pointerOnPage = true;
		const rect = logoHeader.getBoundingClientRect();
		const centerX = rect.left + rect.width / 2;
		const centerY = rect.top + rect.height / 2;
		
		const nx = Math.max(-1, Math.min(1, (e.clientX - centerX) / (window.innerWidth / 2)));
		const ny = Math.max(-1, Math.min(1, (e.clientY - centerY) / (window.innerHeight / 2)));
		
		targetRy = nx * 6;
		targetRx = -ny * 5;
		targetSx = -nx * 1.1;
		targetSy = -ny * 1.1;
		
		if (!rafId) rafId = requestAnimationFrame(tickLogo);
	});
	
	logoHeader.addEventListener('mouseenter', () => {
		targetScale = 1.015;
		if (!rafId) rafId = requestAnimationFrame(tickLogo);
	});
	
	logoHeader.addEventListener('mouseleave', () => {
		targetScale = 1;
		if (!rafId) rafId = requestAnimationFrame(tickLogo);
	});
	
	document.addEventListener('mouseleave', () => {
		pointerOnPage = false;
		targetScale = 1;
		targetSx = 0;
		targetSy = 0;
		targetRx = 0;
		targetRy = 0;
		if (!rafId) rafId = requestAnimationFrame(tickLogo);
	});
}

const canvas = document.getElementById('grid-canvas');

if (canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;

  let currentDist = 0;

  let mouseX = -9999;
  let mouseY = -9999;
  let smoothX = -9999;
  let smoothY = -9999;
  let pointerActive = 0;
  let targetActive = 0;

  function sampleRoundedRect(t, rx, ry, cornerR) {
    const straightX = Math.max(0, rx - cornerR);
    const straightY = Math.max(0, ry - cornerR);
    const arcLen = 0.5 * Math.PI * cornerR;
    const topLen = 2 * straightX;
    const sideLen = 2 * straightY;
    const perim = 2 * topLen + 2 * sideLen + 4 * arcLen;

    let d = (t % 1) * perim;

    if (d < topLen) return { x: -straightX + d, y: -ry };
    d -= topLen;

    if (d < arcLen) {
      const a = -Math.PI / 2 + (d / arcLen) * (Math.PI / 2);
      return { x: straightX + Math.cos(a) * cornerR, y: -straightY + Math.sin(a) * cornerR };
    }
    d -= arcLen;

    if (d < sideLen) return { x: rx, y: -straightY + d };
    d -= sideLen;

    if (d < arcLen) {
      const a = (d / arcLen) * (Math.PI / 2);
      return { x: straightX + Math.cos(a) * cornerR, y: straightY + Math.sin(a) * cornerR };
    }
    d -= arcLen;

    if (d < topLen) return { x: straightX - d, y: ry };
    d -= topLen;

    if (d < arcLen) {
      const a = Math.PI / 2 + (d / arcLen) * (Math.PI / 2);
      return { x: -straightX + Math.cos(a) * cornerR, y: straightY + Math.sin(a) * cornerR };
    }
    d -= arcLen;

    if (d < sideLen) return { x: -rx, y: straightY - d };
    d -= sideLen;

    const a = Math.PI + (d / arcLen) * (Math.PI / 2);
    return { x: -straightX + Math.cos(a) * cornerR, y: -straightY + Math.sin(a) * cornerR };
  }

  const rawPoints = [];
  const totalPasses = 7;
  const samplesPerPass = 80;
  const halfSamples = totalPasses * samplesPerPass;

  for (let i = 0; i < halfSamples; i++) {
    const progress = i / halfSamples;
    const t = (i % samplesPerPass) / samplesPerPass;
    const rx = 0.92 - progress * 0.70;
    const ry = 0.88 - progress * 0.66;
    const r = Math.max(0.06, 0.16 - progress * 0.10);
    rawPoints.push(sampleRoundedRect(t, rx, ry, r));
  }

  for (let i = 0; i < halfSamples; i++) {
    const progress = 1 - i / halfSamples;
    const t = (i % samplesPerPass) / samplesPerPass;
    const interleave = (0.70 / totalPasses) * 0.45 * Math.sin(progress * Math.PI);
    const rx = 0.92 - progress * 0.70 + interleave;
    const ry = 0.88 - progress * 0.66 + interleave;
    const r = Math.max(0.06, 0.16 - progress * 0.10);
    rawPoints.push(sampleRoundedRect(t, rx, ry, r));
  }

  const numPts = rawPoints.length;
  const normX = new Float32Array(numPts);
  const normY = new Float32Array(numPts);
  const cumDist = new Float32Array(numPts);
  const speedArr = new Float32Array(numPts);
  const screenX = new Float32Array(numPts);
  const screenY = new Float32Array(numPts);

  let totalNormLen = 0;

  for (let i = 0; i < numPts; i++) {
    const curr = rawPoints[i];
    if (i > 0) {
      totalNormLen += Math.hypot(curr.x - rawPoints[i - 1].x, curr.y - rawPoints[i - 1].y);
    }

    const prev = rawPoints[(i - 2 + numPts) % numPts];
    const next = rawPoints[(i + 2) % numPts];
    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const m1 = Math.hypot(v1x, v1y) || 1;
    const m2 = Math.hypot(v2x, v2y) || 1;
    const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (m1 * m2)));
    const angle = Math.acos(dot);

    normX[i] = curr.x;
    normY[i] = curr.y;
    cumDist[i] = totalNormLen;
    speedArr[i] = Math.max(0.25, 1 - (angle / Math.PI) * 3.2);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
  }

  window.addEventListener('resize', resize);
  resize();

  document.addEventListener('mousemove', (e) => {
    if (pointerActive < 0.01) {
      smoothX = e.clientX;
      smoothY = e.clientY;
    }
    mouseX = e.clientX;
    mouseY = e.clientY;
    targetActive = 1;
  });

  document.addEventListener('mouseleave', () => {
    targetActive = 0;
  });

  function findIndexAtDist(targetDist) {
    let lo = 0;
    let hi = numPts - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cumDist[mid] <= targetDist) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    return lo;
  }

  function traceSmoothClosed() {
    ctx.moveTo(screenX, screenY);
    const tension = 0.125;

    for (let i = 0; i < numPts; i++) {
      const i0 = (i - 1 + numPts) % numPts;
      const i2 = (i + 1) % numPts;
      const i3 = (i + 2) % numPts;

      const p1x = screenX[i], p1y = screenY[i];
      const p2x = screenX[i2], p2y = screenY[i2];

      const cp1x = p1x + (p2x - screenX[i0]) * tension;
      const cp1y = p1y + (p2y - screenY[i0]) * tension;
      const cp2x = p2x - (screenX[i3] - p1x) * tension;
      const cp2y = p2y - (screenY[i3] - p1y) * tension;

      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2x, p2y);
    }
  }

  function renderToolpath() {
    if (degreeModal && degreeModal.open) {
      requestAnimationFrame(renderToolpath);
      return;
    }

    smoothX += (mouseX - smoothX) * 0.05;
    smoothY += (mouseY - smoothY) * 0.05;
    pointerActive += (targetActive - pointerActive) * 0.04;

    ctx.clearRect(0, 0, width, height);

    const isDark = darkQuery.matches;
    const baseStroke = isDark ? 'rgba(255, 255, 255, 0.065)' : 'rgba(0, 0, 0, 0.065)';

    const headIdx = findIndexAtDist(currentDist);
    const nextIdx = (headIdx + 1) % numPts;

    const feedRate = 0.0065 * speedArr[headIdx];
    currentDist = (currentDist + feedRate) % totalNormLen;

    const halfW = width * 0.5;
    const halfH = height * 0.5;
    const scaleX = width * 0.47;
    const scaleY = height * 0.46;
    const hasPointer = pointerActive > 0.002;
    const sigma = Math.max(width, height) * 0.35;
    const invTwoSigmaSq = 1 / (2 * sigma * sigma);
    const amp = 0.025 * pointerActive;

    for (let i = 0; i < numPts; i++) {
      let x = halfW + normX[i] * scaleX;
      let y = halfH + normY[i] * scaleY;

      if (hasPointer) {
        const dx = x - smoothX;
        const dy = y - smoothY;
        const distSq = dx * dx + dy * dy;
        const inf = amp / (1 + distSq * invTwoSigmaSq);
        x += dx * inf;
        y += dy * inf;
      }

      screenX[i] = x;
      screenY[i] = y;
    }

    ctx.beginPath();
    ctx.strokeStyle = baseStroke;
    ctx.lineWidth = 1;
    traceSmoothClosed();
    ctx.closePath();
    ctx.stroke();

    const d0 = cumDist[headIdx];
    const d1 = cumDist[nextIdx];
    const segLen = Math.abs(d1 - d0) || 1e-5;
    const segFrac = Math.max(0, Math.min(1, (currentDist - d0) / segLen));
    const headX = screenX[headIdx] + (screenX[nextIdx] - screenX[headIdx]) * segFrac;
    const headY = screenY[headIdx] + (screenY[nextIdx] - screenY[headIdx]) * segFrac;
    const trailSteps = 34;
    const tailIdx = (headIdx - trailSteps + numPts) % numPts;
    const grad = ctx.createLinearGradient(headX, headY, screenX[tailIdx], screenY[tailIdx]);
    grad.addColorStop(0, 'rgba(253, 80, 0, 0.55)');
    grad.addColorStop(1, 'rgba(253, 80, 0, 0)');
    ctx.beginPath();
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.moveTo(headX, headY);
	
    for (let i = 0; i <= trailSteps; i++) {
      const idx = (headIdx - i + numPts) % numPts;
      ctx.lineTo(screenX[idx], screenY[idx]);
    }
	
    ctx.stroke();
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(253, 80, 0, 0.45)';
    ctx.lineWidth = 1.25;
    ctx.arc(headX, headY, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.fillStyle = '#fd5000';
    ctx.arc(headX, headY, 2.2, 0, Math.PI * 2);
    ctx.fill();
    requestAnimationFrame(renderToolpath);
  }

  renderToolpath();
}

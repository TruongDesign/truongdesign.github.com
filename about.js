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
let isTouchActive = false;

const touchTargets = [];
let activeTouchEl = null;

function updatePointerVelocity(x, y) {
	if (lastX !== null) {
		cursorVx = (x - lastX) * 0.7 + cursorVx * 0.3;
		cursorVy = (y - lastY) * 0.7 + cursorVy * 0.3;
	}
	lastX = x;
	lastY = y;
}

function hitTestTouch(x, y) {
	const hit = document.elementFromPoint(x, y);
	const matched = hit
    ? touchTargets.find((item) => item.el === hit || item.el.contains(hit))
    : null;
	
	if (matched && matched.el !== activeTouchEl) {
		if (activeTouchEl) {
			const prev = touchTargets.find((item) => item.el === activeTouchEl);
			if (prev) prev.onLeave();
		}
		activeTouchEl = matched.el;
		matched.onEnter(x, y);
		} else if (!matched && activeTouchEl) {
		const prev = touchTargets.find((item) => item.el === activeTouchEl);
		if (prev) prev.onLeave();
		activeTouchEl = null;
	}
	
	if (matched) {
		matched.onMove(x, y);
	}
}

document.addEventListener('mousemove', (e) => {
	if (isTouchActive) return;
	updatePointerVelocity(e.clientX, e.clientY);
});

document.addEventListener('touchstart', (e) => {
	const touch = e.touches.item(0);
	if (!touch) return;
	isTouchActive = true;
	lastX = touch.clientX;
	lastY = touch.clientY;
	cursorVx = 0;
	cursorVy = 0;
	hitTestTouch(touch.clientX, touch.clientY);
}, { passive: true });

document.addEventListener('touchmove', (e) => {
	const touch = e.touches.item(0);
	if (!touch) return;
	updatePointerVelocity(touch.clientX, touch.clientY);
	hitTestTouch(touch.clientX, touch.clientY);
}, { passive: true });

function endTouchInteraction() {
	if (activeTouchEl) {
		const prev = touchTargets.find((item) => item.el === activeTouchEl);
		if (prev) prev.onLeave();
		activeTouchEl = null;
	}
	lastX = null;
	lastY = null;
	setTimeout(() => {
		isTouchActive = false;
	}, 300);
}

document.addEventListener('touchend', endTouchInteraction, { passive: true });
document.addEventListener('touchcancel', endTouchInteraction, { passive: true });

// 1. Bottom Social SVGs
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
		
		const firstImg = imgs.item(0);
		const width = (firstImg && firstImg.offsetWidth) || link.offsetWidth || 100;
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
	
	function handleEnter(clientX, clientY) {
		hovering = true;
		targetScale = pressing ? 0.96 : 1.1;
		targetSx = cfg.tx;
		targetSy = cfg.ty;
		
		let dirX = cursorVx;
		let dirY = cursorVy;
		const rawSpeed = Math.hypot(dirX, dirY);
		
		if (rawSpeed < 0.5) {
			const rect = link.getBoundingClientRect();
			dirX = (rect.left + rect.width / 2) - clientX;
			dirY = (rect.top + rect.height / 2) - clientY;
		}
		
		const len = Math.hypot(dirX, dirY) || 1;
		const speedFactor = Math.min(Math.max(rawSpeed / 12, 1.3), 3.0);
		
		svx = (dirX / len) * speedFactor;
		svy = (dirY / len) * speedFactor;
		ivx = (dirX / len) * (speedFactor * 0.45);
		ivy = (dirY / len) * (speedFactor * 0.45);
		
		if (!rafId) rafId = requestAnimationFrame(tick);
	}
	
	function handleMove(clientX, clientY) {
		if (!hovering) return;
		const rect = link.getBoundingClientRect();
		const nx = (clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
		const ny = (clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
		
		targetSx = cfg.tx - nx * 0.35;
		targetSy = cfg.ty - ny * 0.35;
	}
	
	function handleLeave() {
		hovering = false;
		pressing = false;
		targetScale = 1;
		targetSx = 0;
		targetSy = 0;
		if (!rafId) rafId = requestAnimationFrame(tick);
	}
	
	link.addEventListener('mouseenter', (e) => {
		if (!isTouchActive) handleEnter(e.clientX, e.clientY);
	});
	link.addEventListener('mousemove', (e) => {
		if (!isTouchActive) handleMove(e.clientX, e.clientY);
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
		if (!isTouchActive) handleLeave();
	});
	
	touchTargets.push({ el: link, onEnter: handleEnter, onMove: handleMove, onLeave: handleLeave });
});

// 2. PDF Modal Controls & Universal In-Browser PDF Renderer
const openDegree = document.getElementById('open-degree');
const degreeModal = document.getElementById('degree-modal');
const closeDegree = document.getElementById('close-degree');
const pdfViewer = document.getElementById('pdf-viewer');

if (openDegree && degreeModal && closeDegree && pdfViewer) {
	let pdfDoc = null;
	let renderedWidth = 0;
	let isRendering = false;
	
	async function renderPdfPages() {
		if (!pdfDoc || isRendering) return;
		const style = getComputedStyle(pdfViewer);
		const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
		const targetWidth = Math.max(240, pdfViewer.clientWidth - padX);
		
		if (Math.abs(targetWidth - renderedWidth) < 8) return;
		isRendering = true;
		renderedWidth = targetWidth;
		
		const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
		const fragment = document.createDocumentFragment();
		
		for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
			const page = await pdfDoc.getPage(pageNum);
			const unscaled = page.getViewport({ scale: 1 });
			const cssScale = targetWidth / unscaled.width;
			const viewport = page.getViewport({ scale: cssScale * dpr });
			
			const pageCanvas = document.createElement('canvas');
			pageCanvas.width = Math.floor(viewport.width);
			pageCanvas.height = Math.floor(viewport.height);
			pageCanvas.style.width = Math.floor(unscaled.width * cssScale) + 'px';
			pageCanvas.style.height = Math.floor(unscaled.height * cssScale) + 'px';
			
			await page.render({
				canvasContext: pageCanvas.getContext('2d'),
				viewport
			}).promise;
			
			fragment.appendChild(pageCanvas);
		}
		
		pdfViewer.innerHTML = '';
		pdfViewer.appendChild(fragment);
		isRendering = false;
	}
	
	async function loadAndShowPdf() {
		degreeModal.showModal();
		if (pdfDoc) {
			renderPdfPages();
			return;
		}
		
		pdfViewer.innerHTML = '<p class="pdf-status">Loading document...</p>';
		
		try {
			if (!window.pdfjsLib) {
				await new Promise((resolve, reject) => {
					const script = document.createElement('script');
					script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
					script.onload = resolve;
					script.onerror = () => reject(new Error('Failed to load PDF.js'));
					document.head.appendChild(script);
				});
			}
			
			pdfDoc = await window.pdfjsLib.getDocument({
				url: 'media/document/Degree.pdf',
				disableWorker: true
			}).promise;
			
			await renderPdfPages();
			} catch (err) {
			console.error('PDF.js fallback triggered:', err);
			pdfViewer.innerHTML =
			'<iframe src="media/document/Degree.pdf#toolbar=0&navpanes=0&view=FitH" title="Degree" style="width:100%;height:100%;border:none;"></iframe>';
		}
	}
	
	
	openDegree.addEventListener('click', (e) => {
		e.preventDefault();
		loadAndShowPdf();
	});
	
	closeDegree.addEventListener('click', () => {
		degreeModal.close();
	});
	
	degreeModal.addEventListener('click', (e) => {
		if (e.target === degreeModal) {
			degreeModal.close();
		}
	});
	
	window.addEventListener('resize', () => {
		if (degreeModal.open && pdfDoc) {
			renderPdfPages();
		}
	});
}


// 3. Bio Group Card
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
	
	function handleEnter(clientX, clientY) {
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
			dirX = (rect.left + rect.width / 2) - clientX;
			dirY = (rect.top + rect.height / 2) - clientY;
		}
		
		const len = Math.hypot(dirX, dirY) || 1;
		const speedFactor = Math.min(Math.max(rawSpeed / 12, 1.3), 3.0);
		
		svx = (dirX / len) * speedFactor;
		svy = (dirY / len) * speedFactor;
		ivx = (dirX / len) * (speedFactor * 0.45);
		ivy = (dirY / len) * (speedFactor * 0.45);
		
		if (!rafId) rafId = requestAnimationFrame(tickBio);
	}
	
	function handleMove(clientX, clientY) {
		if (!hovering || pressing) return;
		const rect = bioGroup.getBoundingClientRect();
		const nx = (clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
		const ny = (clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
		targetSx = -nx * 0.85;
		targetSy = -ny * 0.85;
	}
	function handleLeave() {
		hovering = false;
		pressing = false;
		targetScale = 1;
		targetSpread = 0;
		targetSx = 0;
		targetSy = 0;
		if (!rafId) rafId = requestAnimationFrame(tickBio);
	}
	bioGroup.addEventListener('mouseenter', (e) => {
		if (!isTouchActive) handleEnter(e.clientX, e.clientY);
	});
	bioGroup.addEventListener('mousemove', (e) => {
		if (!isTouchActive) handleMove(e.clientX, e.clientY);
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
		if (!isTouchActive) handleLeave();
	});
	touchTargets.push({ el: bioGroup, onEnter: handleEnter, onMove: handleMove, onLeave: handleLeave });
}
// 4. Tactile Spring Helper (Nav Links & PDF Modal Buttons)
function attachTactileSpring(elements, options = {}) {
	const {
		hoverScale = 1.06,
		pressScale = 0.95,
		baseOffset = 7,
		getTarget = () => ({ tx: 0.65, ty: 0.65 }),
		getColor = () => (darkQuery.matches ? 'rgba(255, 255, 255, 0.45)' : 'rgba(0, 0, 0, 0.75)'),
		getBorderColor = null
	} = options;
	
	elements.forEach((el, index) => {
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
			el.style.boxShadow = `${px}px ${py}px 0 ${getColor(el, index)}`;
			rafId = requestAnimationFrame(tick);
		}
		
		function handleEnter(clientX, clientY) {
			hovering = true;
			targetScale = pressing ? pressScale : hoverScale;
			const currentRest = getTarget(el, index);
			targetSx = currentRest.tx;
			targetSy = currentRest.ty;
			
			if (isTouchActive && getBorderColor) {
				el.style.backgroundColor = 'var(--surface)';
				el.style.borderColor = getBorderColor(el, index);
			}
			
			let dirX = cursorVx;
			let dirY = cursorVy;
			const rawSpeed = Math.hypot(dirX, dirY);
			if (rawSpeed < 0.5) {
				const rect = el.getBoundingClientRect();
				dirX = (rect.left + rect.width / 2) - clientX;
				dirY = (rect.top + rect.height / 2) - clientY;
			}
			
			const len = Math.hypot(dirX, dirY) || 1;
			const speedFactor = Math.min(Math.max(rawSpeed / 12, 1.3), 2.8);
			svx = (dirX / len) * speedFactor;
			svy = (dirY / len) * speedFactor;
			ivx = (dirX / len) * (speedFactor * 0.45);
			ivy = (dirY / len) * (speedFactor * 0.45);
			
			if (!rafId) rafId = requestAnimationFrame(tick);
		}
		
		function handleMove(clientX, clientY) {
			if (!hovering || pressing) return;
			const currentRest = getTarget(el, index);
			const rect = el.getBoundingClientRect();
			const nx = (clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
			const ny = (clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
			targetSx = currentRest.tx - nx * 0.35;
			targetSy = currentRest.ty - ny * 0.35;
		}
		
		function handleLeave() {
			hovering = false;
			pressing = false;
			targetScale = 1;
			targetSx = 0;
			targetSy = 0;
			if (getBorderColor) {
				el.style.backgroundColor = '';
				el.style.borderColor = '';
			}
			if (!rafId) rafId = requestAnimationFrame(tick);
		}
		
		el.addEventListener('mouseenter', (e) => {
			if (!isTouchActive) handleEnter(e.clientX, e.clientY);
		});
		el.addEventListener('mousemove', (e) => {
			if (!isTouchActive) handleMove(e.clientX, e.clientY);
		});
		el.addEventListener('mousedown', () => {
			const currentRest = getTarget(el, index);
			pressing = true;
			targetScale = pressScale;
			targetSx = currentRest.tx * 0.3;
			targetSy = currentRest.ty * 0.3;
			if (!rafId) rafId = requestAnimationFrame(tick);
		});
		window.addEventListener('mouseup', () => {
			if (!pressing) return;
			const currentRest = getTarget(el, index);
			pressing = false;
			targetScale = hovering ? hoverScale : 1;
			targetSx = hovering ? currentRest.tx : 0;
			targetSy = hovering ? currentRest.ty : 0;
			if (!rafId) rafId = requestAnimationFrame(tick);
		});
		el.addEventListener('mouseleave', () => {
			if (!isTouchActive) handleLeave();
		});
		
		touchTargets.push({ el, onEnter: handleEnter, onMove: handleMove, onLeave: handleLeave });
	});
}

const navTargets = [
	{
		row: { tx: -0.92, ty: -0.39 },
		grid: { tx: -0.85, ty: -0.55 },
		col: { tx: -0.95, ty: -0.3 },
		color: 'rgba(0, 140, 255, 0.55)',
		border: 'rgb(0, 140, 255)'
	},
	{
		row: { tx: -0.39, ty: -0.92 },
		grid: { tx: 0.85, ty: -0.55 },
		col: { tx: 0.95, ty: -0.1 },
		color: 'rgba(0, 195, 105, 0.55)',
		border: 'rgb(0, 195, 105)'
	},
	{
		row: { tx: 0.39, ty: -0.92 },
		grid: { tx: -0.85, ty: 0.55 },
		col: { tx: -0.95, ty: 0.1 },
		color: 'rgba(255, 0, 51, 0.55)',
		border: 'rgb(255, 0, 51)'
	},
	{
		row: { tx: 0.92, ty: -0.39 },
		grid: { tx: 0.85, ty: 0.55 },
		col: { tx: 0.95, ty: 0.3 },
		color: 'rgba(253, 80, 0, 0.55)',
		border: 'rgb(253, 80, 0)'
	}
];

const navLinks = Array.from(document.querySelectorAll('.about .subtitle a'));

function getNavVector(index) {
	const item = navTargets.at(index);
	if (!item) return { tx: 0, ty: -1 };
	const w = window.innerWidth;
	if (w <= 380) return item.col;
	if (w <= 679) return item.grid;
	return item.row;
}

attachTactileSpring(navLinks, {
	baseOffset: 7,
	getTarget: (_, index) => getNavVector(index),
	getColor: (_, index) => navTargets.at(index)?.color || 'rgba(0, 140, 255, 0.55)',
	getBorderColor: (_, index) => navTargets.at(index)?.border || 'var(--border)'
});

attachTactileSpring(document.querySelectorAll('.modal-btn'), {
	baseOffset: 4,
	getTarget: () => ({ tx: 0.65, ty: 0.65 }),
	getColor: (btn) => {
		if (btn.classList.contains('modal-btn-close')) {
			return 'rgba(255, 0, 51, 0.55)';
		}
		if (btn.classList.contains('modal-btn-download')) {
			return 'rgba(0, 140, 255, 0.55)';
		}
		return 'rgba(253, 80, 0, 0.55)';
	}
});
// 5. 3D Header Logo Tilt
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
		logoHeader.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(' + scale.toFixed(4) + ')';
		setLogoShadow(
			'drop-shadow(' + px + 'px ' + py + 'px 0 rgba(253, 80, 0, 0.5)) drop-shadow(' + px2 + 'px ' + py2 + 'px 0 rgba(255, 0, 51, 0.45))'
		);
		
		rafId = requestAnimationFrame(tickLogo);
	}
	function updateLogoTarget(clientX, clientY) {
		pointerOnPage = true;
		const rect = logoHeader.getBoundingClientRect();
		const centerX = rect.left + rect.width / 2;
		const centerY = rect.top + rect.height / 2;
		const nx = Math.max(-1, Math.min(1, (clientX - centerX) / (window.innerWidth / 2)));
		const ny = Math.max(-1, Math.min(1, (clientY - centerY) / (window.innerHeight / 2)));
		targetRy = nx * 6;
		targetRx = -ny * 5;
		targetSx = -nx * 1.1;
		targetSy = -ny * 1.1;
		if (!rafId) rafId = requestAnimationFrame(tickLogo);
	}
	function resetLogoTarget() {
		pointerOnPage = false;
		targetScale = 1;
		targetSx = 0;
		targetSy = 0;
		targetRx = 0;
		targetRy = 0;
		if (!rafId) rafId = requestAnimationFrame(tickLogo);
	}
	document.addEventListener('mousemove', (e) => {
		if (!isTouchActive) updateLogoTarget(e.clientX, e.clientY);
	});
	document.addEventListener('touchstart', (e) => {
		const touch = e.touches.item(0);
		if (touch) updateLogoTarget(touch.clientX, touch.clientY);
	}, { passive: true });
	document.addEventListener('touchmove', (e) => {
		const touch = e.touches.item(0);
		if (touch) updateLogoTarget(touch.clientX, touch.clientY);
	}, { passive: true });
	document.addEventListener('touchend', resetLogoTarget, { passive: true });
	document.addEventListener('touchcancel', resetLogoTarget, { passive: true });
	document.addEventListener('mouseleave', resetLogoTarget);
	logoHeader.addEventListener('mouseenter', () => {
		if (!isTouchActive) {
			targetScale = 1.015;
			if (!rafId) rafId = requestAnimationFrame(tickLogo);
		}
	});
	logoHeader.addEventListener('mouseleave', () => {
		if (!isTouchActive) {
			targetScale = 1;
			if (!rafId) rafId = requestAnimationFrame(tickLogo);
		}
	});
}
// 6. Background CNC Toolpath Canvas
const canvas = document.getElementById('grid-canvas');
if (canvas) {
	const ctx = canvas.getContext('2d');
	let width = 0;
	let height = 0;
	let currentDist = 0;
	let toolAngle = 0;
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
		const curr = rawPoints.at(i);
		if (i > 0) {
			const prevRaw = rawPoints.at(i - 1);
			totalNormLen += Math.hypot(curr.x - prevRaw.x, curr.y - prevRaw.y);
		}
		const prev = rawPoints.at((i - 2 + numPts) % numPts);
		const next = rawPoints.at((i + 2) % numPts);
		const v1x = curr.x - prev.x;
		const v1y = curr.y - prev.y;
		const v2x = next.x - curr.x;
		const v2y = next.y - curr.y;
		const m1 = Math.hypot(v1x, v1y) || 1;
		const m2 = Math.hypot(v2x, v2y) || 1;
		const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (m1 * m2)));
		const angle = Math.acos(dot);
		normX.set([curr.x], i);
		normY.set([curr.y], i);
		cumDist.set([totalNormLen], i);
		speedArr.set([Math.max(0.25, 1 - (angle / Math.PI) * 3.2)], i);
	}
	function resize() {
		width = window.innerWidth;
		height = window.innerHeight;
		canvas.width = width;
		canvas.height = height;
	}
	window.addEventListener('resize', resize);
	resize();
	function setCanvasPointer(x, y) {
		if (pointerActive < 0.01) {
			smoothX = x;
			smoothY = y;
		}
		mouseX = x;
		mouseY = y;
		targetActive = 1;
	}
	document.addEventListener('mousemove', (e) => {
		if (!isTouchActive) setCanvasPointer(e.clientX, e.clientY);
	});
	document.addEventListener('touchstart', (e) => {
		const touch = e.touches.item(0);
		if (touch) setCanvasPointer(touch.clientX, touch.clientY);
	}, { passive: true });
	document.addEventListener('touchmove', (e) => {
		const touch = e.touches.item(0);
		if (touch) setCanvasPointer(touch.clientX, touch.clientY);
	}, { passive: true });
	document.addEventListener('touchend', () => {
		targetActive = 0;
	}, { passive: true });
	document.addEventListener('touchcancel', () => {
		targetActive = 0;
	}, { passive: true });
	document.addEventListener('mouseleave', () => {
		targetActive = 0;
	});
	function findIndexAtDist(targetDist) {
		let lo = 0;
		let hi = numPts - 2;
		while (lo < hi) {
			const mid = (lo + hi + 1) >> 1;
			if (cumDist.at(mid) <= targetDist) {
				lo = mid;
				} else {
				hi = mid - 1;
			}
		}
		return lo;
	}
	function traceSmoothClosed() {
		ctx.moveTo(screenX.at(0), screenY.at(0));
		const tension = 0.125;
		for (let i = 0; i < numPts; i++) {
			const i0 = (i - 1 + numPts) % numPts;
			const i2 = (i + 1) % numPts;
			const i3 = (i + 2) % numPts;
			const p1x = screenX.at(i), p1y = screenY.at(i);
			const p2x = screenX.at(i2), p2y = screenY.at(i2);
			const cp1x = p1x + (p2x - screenX.at(i0)) * tension;
			const cp1y = p1y + (p2y - screenY.at(i0)) * tension;
			const cp2x = p2x - (screenX.at(i3) - p1x) * tension;
			const cp2y = p2y - (screenY.at(i3) - p1y) * tension;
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
		const feedRate = 0.0065 * speedArr.at(headIdx);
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
			let x = halfW + normX.at(i) * scaleX;
			let y = halfH + normY.at(i) * scaleY;
			if (hasPointer) {
				const dx = x - smoothX;
				const dy = y - smoothY;
				const distSq = dx * dx + dy * dy;
				const inf = amp / (1 + distSq * invTwoSigmaSq);
				x += dx * inf;
				y += dy * inf;
			}
			screenX.set([x], i);
			screenY.set([y], i);
		}
		ctx.beginPath();
		ctx.strokeStyle = baseStroke;
		ctx.lineWidth = 1;
		traceSmoothClosed();
		ctx.stroke();
		
		const d0 = cumDist.at(headIdx);
		const d1 = cumDist.at(nextIdx);
		const segLen = Math.abs(d1 - d0) || 1e-5;
		const segFrac = Math.max(0, Math.min(1, (currentDist - d0) / segLen));
		const headX = screenX.at(headIdx) + (screenX.at(nextIdx) - screenX.at(headIdx)) * segFrac;
		const headY = screenY.at(headIdx) + (screenY.at(nextIdx) - screenY.at(headIdx)) * segFrac;
		const trailSteps = 34;
		const tailIdx = (headIdx - trailSteps + numPts) % numPts;
		const grad = ctx.createLinearGradient(headX, headY, screenX.at(tailIdx), screenY.at(tailIdx));
		grad.addColorStop(0, 'rgba(253, 80, 0, 0.55)');
		grad.addColorStop(1, 'rgba(253, 80, 0, 0)');
		
		ctx.beginPath();
		ctx.strokeStyle = grad;
		ctx.lineWidth = 2;
		ctx.lineCap = 'round';
		ctx.moveTo(headX, headY);
		for (let i = 0; i <= trailSteps; i++) {
			const idx = (headIdx - i + numPts) % numPts;
			ctx.lineTo(screenX.at(idx), screenY.at(idx));
		}
		ctx.stroke();
		
		// Spinning 3-flute end mill (bottom view)
		toolAngle -= 0.14;
		const flutes = 3;
		const rOuter = 8.5;
		const rWeb = 2.6;
		
		ctx.save();
		ctx.translate(headX, headY);
		ctx.rotate(toolAngle);
		
		ctx.beginPath();
		ctx.strokeStyle = 'rgba(253, 80, 0, 0.25)';
		ctx.lineWidth = 1;
		ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
		ctx.stroke();
		
		ctx.beginPath();
		ctx.strokeStyle = 'rgba(253, 80, 0, 0.85)';
		ctx.fillStyle = 'rgba(253, 80, 0, 0.18)';
		ctx.lineWidth = 1.25;
		
		for (let f = 0; f < flutes; f++) {
			const a0 = (f * Math.PI * 2) / flutes;
			const aLead = a0 + 0.35;
			const aGullet = a0 + 1.15;
			const aNext = ((f + 1) * Math.PI * 2) / flutes;
			
			const x0 = Math.cos(a0) * rOuter;
			const y0 = Math.sin(a0) * rOuter;
			const xLand = Math.cos(aLead) * (rOuter * 0.92);
			const yLand = Math.sin(aLead) * (rOuter * 0.92);
			const xGullet = Math.cos(aGullet) * rWeb;
			const yGullet = Math.sin(aGullet) * rWeb;
			const xNext = Math.cos(aNext) * rOuter;
			const yNext = Math.sin(aNext) * rOuter;
			
			if (f === 0) ctx.moveTo(x0, y0);
			ctx.lineTo(xLand, yLand);
			ctx.quadraticCurveTo(
				Math.cos(a0 + 0.75) * (rWeb * 1.1),
				Math.sin(a0 + 0.75) * (rWeb * 1.1),
				xGullet,
				yGullet
			);
			ctx.quadraticCurveTo(
				Math.cos(aNext - 0.35) * (rOuter * 0.55),
				Math.sin(aNext - 0.35) * (rOuter * 0.55),
				xNext,
				yNext
			);
		}
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
		
		ctx.restore();
		
		requestAnimationFrame(renderToolpath);
	}
	renderToolpath();
}
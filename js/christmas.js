(function () {
	// Official release: December 22, 2026, 12:00 PM EST (UTC-5).
	var RELEASE = new Date("2026-12-22T17:00:00.000Z");

	// Later drop-in:
	// 1. Set data-download on #v4-release to the jar path, for example downloads/CarpetMod-Plus-V4.jar
	// 2. Set data-video on #v4-release to an mp4 path or a YouTube embed URL.
	// Leave both empty until those files exist. No stand-in video is shown.

	var audio = null;
	var soundOn = true;
	var fanfarePlayed = false;
	try { soundOn = sessionStorage.getItem("carpetplus-countdown-sound") !== "off"; } catch (e) {}

	decorate();
	startSnow();
	bindHoverSnow();

	var root = document.getElementById("v4-countdown");
	if (!root) return;
	var live = document.getElementById("v4-live");
	var done = document.getElementById("v4-release");
	var local = document.getElementById("v4-local");
	var endsAt = RELEASE.getTime();
	var timer = null;
	if (local) local.textContent = localLine();
	mountSound(root);
	syncCopy();
	window.addEventListener("hashchange", syncCopy);

	function paint() {
		var left = endsAt - Date.now();
		if (left <= 0) {
			if (live) live.hidden = true;
			if (done) {
				done.hidden = false;
				mountRelease(done);
			}
			if (!fanfarePlayed) {
				fanfarePlayed = true;
				fanfare();
			}
			return true;
		}
		var total = Math.floor(left / 1000);
		var seconds = pad(total % 60);
		setNum("v4-days", String(Math.floor(total / 86400)));
		setNum("v4-hours", pad(Math.floor(total / 3600) % 24));
		setNum("v4-minutes", pad(Math.floor(total / 60) % 60));
		var changed = setNum("v4-seconds", seconds);
		if (changed) chime(seconds === "00" ? 988 : 784, seconds === "00" ? 0.07 : 0.045);
		return false;
	}

	function runTimer() {
		if (timer) clearInterval(timer);
		if (paint()) return;
		timer = setInterval(function () {
			if (paint()) clearInterval(timer);
		}, 1000);
	}

	function syncCopy() {
		if (location.hash.toLowerCase() !== "#copyofthis") return;
		if (document.getElementById("v4-demo")) return;
		var bar = document.createElement("div");
		bar.className = "v4-demo";
		bar.id = "v4-demo";
		var button = document.createElement("button");
		button.type = "button";
		button.className = "btn btn-solid";
		button.textContent = "Start 10 second countdown";
		button.addEventListener("click", function () {
			endsAt = Date.now() + 10999;
			fanfarePlayed = false;
			if (live) live.hidden = false;
			if (done) done.hidden = true;
			runTimer();
			root.scrollIntoView({ block: "center" });
		});
		bar.appendChild(button);
		root.parentNode.insertBefore(bar, root);
	}

	runTimer();

	function localLine() {
		var zone = "your timezone";
		try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || zone; } catch (e) {}
		var when = RELEASE.toLocaleString(undefined, {
			month: "long",
			day: "numeric",
			year: "numeric",
			hour: "numeric",
			minute: "2-digit",
			timeZoneName: "short"
		});
		return "Releasing December 22, 2026 at 12:00 PM EST (your local time: " + when + ", " + zone + ").";
	}

	function setNum(id, value) {
		var node = document.getElementById(id);
		if (!node || node.textContent === value) return false;
		node.textContent = value;
		node.classList.remove("tick");
		void node.offsetWidth;
		node.classList.add("tick");
		return true;
	}

	function pad(value) {
		return value < 10 ? "0" + value : String(value);
	}

	function mountRelease(panel) {
		if (panel.getAttribute("data-ready") === "true") return;
		panel.setAttribute("data-ready", "true");
		var slot = panel.querySelector(".v4-video-slot");
		var video = panel.getAttribute("data-video");
		var download = panel.getAttribute("data-download");
		if (download && !panel.querySelector(".v4-download")) {
			var link = document.createElement("a");
			link.className = "btn btn-solid v4-download";
			link.href = download;
			link.textContent = "Download CarpetMod+ V4";
			link.setAttribute("download", "");
			panel.insertBefore(link, slot);
		}
		if (!slot || !video) return;
		slot.textContent = "";
		if (/\.mp4($|\?)/i.test(video)) {
			var file = document.createElement("video");
			file.controls = true;
			file.src = video;
			slot.appendChild(file);
			return;
		}
		var frame = document.createElement("iframe");
		frame.src = video;
		frame.title = "CarpetMod+ V4 showcase";
		frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
		frame.allowFullscreen = true;
		slot.appendChild(frame);
	}

	function mountSound(section) {
		var row = document.createElement("div");
		row.className = "v4-sound-row";
		var button = document.createElement("button");
		button.type = "button";
		button.className = "v4-sound";
		button.setAttribute("aria-pressed", soundOn ? "true" : "false");
		button.textContent = soundOn ? "Sound on" : "Sound off";
		button.addEventListener("click", function () {
			soundOn = !soundOn;
			try { sessionStorage.setItem("carpetplus-countdown-sound", soundOn ? "on" : "off"); } catch (e) {}
			button.setAttribute("aria-pressed", soundOn ? "true" : "false");
			button.textContent = soundOn ? "Sound on" : "Sound off";
			if (soundOn) {
				ensureAudio().then(function () { chime(880, 0.06); });
			}
		});
		row.appendChild(button);
		section.appendChild(row);
		document.addEventListener("pointerdown", function () {
			if (soundOn) ensureAudio();
		}, { once: true });
	}

	function ensureAudio() {
		var AC = window.AudioContext || window.webkitAudioContext;
		if (!AC) return Promise.resolve(null);
		if (!audio) audio = new AC();
		if (audio.state === "running") return Promise.resolve(audio);
		return audio.resume().then(function () { return audio; }).catch(function () { return null; });
	}

	function chime(freq, volume) {
		if (!soundOn || document.hidden || !audio || audio.state !== "running") return;
		playBell(audio, freq, volume);
	}

	function playBell(ctx, freq, volume) {
		var partials = [1, 2, 2.52, 3.86];
		var weights = [1, 0.45, 0.22, 0.1];
		var now = ctx.currentTime;
		partials.forEach(function (mult, index) {
			var osc = ctx.createOscillator();
			var gain = ctx.createGain();
			osc.type = "sine";
			osc.frequency.value = freq * mult;
			var peak = Math.max(0.0002, volume * weights[index]);
			gain.gain.setValueAtTime(0.0001, now);
			gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
			gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
			osc.connect(gain);
			gain.connect(ctx.destination);
			osc.start(now);
			osc.stop(now + 0.5);
		});
	}

	function fanfare() {
		if (!soundOn) return;
		ensureAudio();
		[523, 659, 784, 1046].forEach(function (freq, index) {
			setTimeout(function () { chime(freq, 0.07); }, index * 160);
		});
	}

	function reduced() {
		return document.documentElement.getAttribute("data-motion") === "off";
	}

	function startSnow() {
		if (document.querySelector(".xmas-snow")) return;
		var canvas = document.createElement("canvas");
		canvas.className = "xmas-snow";
		canvas.setAttribute("aria-hidden", "true");
		document.body.appendChild(canvas);
		var ctx = canvas.getContext("2d");
		var flakes = [];
		var stars = [];
		var running = false;

		function resize() {
			var ratio = Math.min(window.devicePixelRatio || 1, 2);
			canvas.width = Math.floor(window.innerWidth * ratio);
			canvas.height = Math.floor(window.innerHeight * ratio);
			ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
			var count = Math.max(110, Math.min(220, Math.floor(window.innerWidth / 7)));
			flakes = [];
			for (var i = 0; i < count; i++) flakes.push(makeFlake(true));
			stars = [];
			var starCount = Math.max(10, Math.min(22, Math.floor(window.innerWidth / 80)));
			for (var s = 0; s < starCount; s++) {
				stars.push({
					x: Math.random() * window.innerWidth,
					y: Math.random() * window.innerHeight * 0.42,
					p: Math.random() * Math.PI * 2,
					r: 1 + Math.random() * 1.6
				});
			}
		}

		function makeFlake(anywhere) {
			return {
				x: Math.random() * window.innerWidth,
				y: anywhere ? Math.random() * window.innerHeight : -12,
				r: Math.random() > 0.72 ? 4.5 + Math.random() * 3.5 : 2.2 + Math.random() * 2.4,
				speed: 0.45 + Math.random() * 1.7,
				drift: 0.35 + Math.random() * 1.15,
				phase: Math.random() * Math.PI * 2,
				rot: Math.random() * Math.PI,
				spin: (Math.random() - 0.5) * 0.03,
				crystal: Math.random() > 0.62
			};
		}

		var queued = false;
		function kick() {
			if (queued || !running || document.hidden || reduced()) return;
			queued = true;
			requestAnimationFrame(frame);
		}

		function frame(time) {
			if (!running || document.hidden || reduced()) {
				queued = false;
				return;
			}
			var light = document.documentElement.getAttribute("data-theme") === "light";
			ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
			stars.forEach(function (star) {
				var glow = 0.25 + Math.abs(Math.sin(time / 700 + star.p)) * 0.75;
				ctx.fillStyle = light ? "rgba(186, 148, 64, " + (glow * 0.45) + ")" : "rgba(255, 236, 180, " + glow + ")";
				ctx.beginPath();
				ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
				ctx.fill();
			});
			flakes.forEach(function (flake) {
				flake.phase += 0.012;
				flake.y += flake.speed;
				flake.x += Math.sin(flake.phase) * flake.drift;
				flake.rot += flake.spin;
				if (flake.y > window.innerHeight + 8) {
					flake.y = -10;
					flake.x = Math.random() * window.innerWidth;
				}
				if (flake.x < -20) flake.x = window.innerWidth + 10;
				if (flake.x > window.innerWidth + 20) flake.x = -10;
				ctx.save();
				ctx.translate(flake.x, flake.y);
				ctx.rotate(flake.rot);
				ctx.strokeStyle = light ? "rgba(70, 98, 125, 0.9)" : "rgba(255, 255, 255, 0.95)";
				ctx.fillStyle = ctx.strokeStyle;
				ctx.beginPath();
				ctx.arc(0, 0, flake.r * 0.55, 0, Math.PI * 2);
				ctx.fill();
				if (flake.crystal) drawCrystal(ctx, flake.r);
				ctx.restore();
			});
			queued = false;
			kick();
		}

		function drawCrystal(context, radius) {
			context.lineWidth = Math.max(1.4, radius * 0.34);
			context.beginPath();
			for (var arm = 0; arm < 6; arm++) {
				var angle = (Math.PI / 3) * arm;
				context.moveTo(0, 0);
				context.lineTo(Math.cos(angle) * radius * 2.4, Math.sin(angle) * radius * 2.4);
			}
			context.stroke();
		}

		resize();
		window.addEventListener("resize", resize);
		document.addEventListener("visibilitychange", kick);
		running = true;
		kick();
		new MutationObserver(kick).observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
	}

	function bindHoverSnow() {
		document.addEventListener("mouseover", function (event) {
			if (reduced()) return;
			var target = event.target.closest(".btn, .tabs button, .who-link");
			if (!target || target.classList.contains("btn-locked") || target.dataset.snowing === "1") return;
			if (document.querySelectorAll(".xmas-burst").length > 20) return;
			target.dataset.snowing = "1";
			var rect = target.getBoundingClientRect();
			for (var i = 0; i < 7; i++) {
				var flake = document.createElement("span");
				flake.className = "xmas-burst";
				var size = 3 + Math.random() * 4;
				flake.style.width = size + "px";
				flake.style.height = size + "px";
				flake.style.left = (rect.left + 8 + Math.random() * Math.max(12, rect.width - 16)) + "px";
				flake.style.top = (rect.top - 8) + "px";
				flake.style.setProperty("--dx", ((Math.random() - 0.5) * 28) + "px");
				document.body.appendChild(flake);
				setTimeout(function (node) { node.remove(); }, 950, flake);
			}
			setTimeout(function () { target.dataset.snowing = ""; }, 650);
		});
	}

	function treeSvg() {
		return '<svg viewBox="0 0 120 180" aria-hidden="true"><rect x="52" y="150" width="16" height="30" rx="2" fill="#6b3a22"/><polygon points="60,10 104,64 88,64 116,110 92,110 120,158 0,158 28,110 4,110 32,64 16,64" fill="#176b32"/><polygon points="60,24 90,64 30,64" fill="#218a3e"/><polygon points="60,2 70,18 50,18" fill="#e6c56a"/><circle cx="42" cy="86" r="5" fill="#e23b3b"/><circle cx="78" cy="102" r="5" fill="#e6c56a"/><circle cx="54" cy="124" r="5" fill="#fff6e8"/><circle cx="90" cy="136" r="4" fill="#7ec8ff"/><circle cx="30" cy="142" r="4" fill="#e23b3b"/></svg>';
	}

	function wreathSvg() {
		return '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="30" r="16" fill="none" stroke="#1e7a38" stroke-width="8"/><circle cx="20" cy="20" r="3" fill="#e23b3b"/><circle cx="42" cy="18" r="3" fill="#e6c56a"/><circle cx="44" cy="36" r="3" fill="#fff6e8"/><circle cx="22" cy="38" r="3" fill="#e23b3b"/><path d="M32 42 l-5 14 h10 z" fill="#c43030"/></svg>';
	}

	function decorate() {
		if (document.querySelector(".xmas-lights")) return;
		document.body.insertBefore(lightString(), document.body.firstChild);

		["left", "right"].forEach(function (side) {
			var tree = document.createElement("div");
			tree.className = "xmas-tree " + side;
			tree.setAttribute("aria-hidden", "true");
			tree.innerHTML = treeSvg();
			document.body.appendChild(tree);
		});

		var dash = document.querySelector(".dash");
		if (dash) {
			["left", "right"].forEach(function (side) {
				var wreath = document.createElement("div");
				wreath.className = "xmas-wreath " + side;
				wreath.setAttribute("aria-hidden", "true");
				wreath.innerHTML = wreathSvg();
				dash.appendChild(wreath);
			});
		}

		var countdown = document.getElementById("v4-countdown");
		if (!countdown) return;
		["left", "right"].forEach(function (side) {
			var tree = document.createElement("div");
			tree.className = "v4-scene-tree " + side;
			tree.setAttribute("aria-hidden", "true");
			tree.innerHTML = treeSvg();
			countdown.appendChild(tree);
		});
		var spots = [[12, 18], [22, 46], [78, 14], [88, 40], [48, 8], [36, 62], [64, 58], [18, 72], [82, 70]];
		spots.forEach(function (spot, index) {
			var spark = document.createElement("span");
			spark.className = "xmas-spark";
			spark.style.left = spot[0] + "%";
			spark.style.top = spot[1] + "%";
			spark.style.animationDelay = (index * 0.28) + "s";
			countdown.appendChild(spark);
		});
	}

	function lightString() {
		var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		svg.setAttribute("class", "xmas-lights");
		svg.setAttribute("viewBox", "0 0 1200 52");
		svg.setAttribute("preserveAspectRatio", "none");
		svg.setAttribute("aria-hidden", "true");
		var wire = document.createElementNS("http://www.w3.org/2000/svg", "path");
		var d = "M0 8";
		for (var i = 0; i <= 24; i++) {
			var x = i * 50;
			var y = i % 2 === 0 ? 10 : 24;
			var cx = x - 25;
			var cy = i % 2 === 0 ? 28 : 4;
			d += " Q " + cx + " " + cy + " " + x + " " + y;
		}
		wire.setAttribute("d", d);
		wire.setAttribute("class", "wire");
		svg.appendChild(wire);
		for (var bulb = 0; bulb <= 24; bulb++) {
			var circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
			circle.setAttribute("class", "bulb");
			circle.setAttribute("cx", String(bulb * 50));
			circle.setAttribute("cy", bulb % 2 === 0 ? "18" : "32");
			circle.setAttribute("r", "6");
			svg.appendChild(circle);
		}
		return svg;
	}
})();

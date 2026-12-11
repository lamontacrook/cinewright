/* Cinewright: reveal when seen, stat count-up, video facade. No libraries; the page works without it. */
(function (d, w) {
	var hosts = {
		vimeo: [/^\d+$/, 'https://player.vimeo.com/video/', '?autoplay=1&dnt=1'],
		youtube: [/^[\w-]{11}$/, 'https://www.youtube-nocookie.com/embed/', '?autoplay=1']
	};

	// Facade link to player: click, Enter or Space. Modified clicks and unchecked ids keep the link.
	function play(e) {
		var a = e.target.closest('a[data-vimeo],a[data-youtube]'), k, id, f;
		if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || (e.type == 'keydown' && e.key != ' ')) return;
		for (k in hosts) {
			id = a.dataset[k];
			if (id && hosts[k][0].test(id)) {
				f = d.createElement('iframe');
				f.src = hosts[k][1] + id + hosts[k][2];
				f.title = a.textContent.trim() || 'Video';
				f.allow = 'autoplay; fullscreen; picture-in-picture';
				f.allowFullscreen = true;
				f.className = a.className;
				f.referrerPolicy = 'strict-origin-when-cross-origin';
				e.preventDefault();
				a.replaceWith(f);
				f.focus();
				return;
			}
		}
	}
	d.addEventListener('click', play);
	d.addEventListener('keydown', play);

	// Escape closes the menu, focus back on its toggle.
	d.addEventListener('keydown', function (e) {
		var m = d.querySelector('.nav-menu[open]');
		if (e.key == 'Escape' && m) { m.open = false; m.firstElementChild.focus(); }
	});

	// Stats: the final text stays for screen readers; others see 0 count up.
	function count(el) {
		var t = el.textContent, m = /^(\D*)(\d[\d,]*)(\D*)$/.exec(t.trim()), n, s, r, t0;
		if (!m) return;
		n = +m[2].replace(/,/g, '');
		s = d.createElement('span');
		s.setAttribute('aria-hidden', 'true');
		r = d.createElement('span');
		r.className = 'screen-reader-text';
		r.textContent = t;
		el.textContent = '';
		el.append(r, s);
		w.requestAnimationFrame(function step(now) {
			var p = Math.min(((now - (t0 = t0 || now)) / 1200), 1), v = Math.round(n * (1 - Math.pow(1 - p, 3)));
			s.textContent = m[1] + (m[2].indexOf(',') < 0 ? v : v.toLocaleString('en-US')) + m[3];
			if (p < 1) w.requestAnimationFrame(step);
			else el.textContent = t;
		});
	}

	// One observer for both. Content shows by default: only elements that start off screen get is-pending
	// (hidden by CSS) until they enter. Without the observer, or with reduced motion, nothing is hidden.
	var els = d.querySelectorAll('[data-reveal],.stat__n'), io, first = true;
	if (!els.length || !w.IntersectionObserver || w.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	io = new w.IntersectionObserver(function (list) {
		list.forEach(function (x) {
			var el = x.target;
			if (!x.isIntersecting) {
				if (first && !el.matches('.stat__n')) el.classList.add('is-pending');
				return;
			}
			io.unobserve(el);
			if (el.matches('.stat__n')) count(el);
			else if (el.classList.contains('is-pending')) {
				el.classList.remove('is-pending');
				el.classList.add('is-visible');
			}
		});
		first = false;
	});
	[].forEach.call(els, function (el) { io.observe(el); });
})(document, window);

/* Cinewright: reveal when seen, stat count-up, video facade. No libraries; the page works without it. */
(function (d, w) {
	var root = d.documentElement;
	var hosts = {
		vimeo: [/^\d+$/, 'https://player.vimeo.com/video/', '?autoplay=1&dnt=1'],
		youtube: [/^[\w-]{11}$/, 'https://www.youtube-nocookie.com/embed/', '?autoplay=1']
	};

	// Facade link to player: click, Enter (a click) or Space. Modified clicks and unchecked ids keep the link.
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
				f.style.border = 0;
				e.preventDefault();
				a.replaceWith(f);
				f.focus();
				return;
			}
		}
	}
	d.addEventListener('click', play);
	d.addEventListener('keydown', play);

	// Stats: the final text stays for screen readers; sighted users see 0 up to the value.
	function count(el) {
		var t = el.textContent, m = /^(\D*)(\d[\d,]*)(.*)$/.exec(t.trim()), n, s, r, t0;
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

	// One observer for both. Reduced motion: nothing runs and CSS shows everything.
	var els = d.querySelectorAll('[data-reveal],.stat__n'), io, first = true;
	if (!els.length || w.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	if (!w.IntersectionObserver) {
		[].forEach.call(els, function (el) { el.classList.add('is-visible'); });
		return;
	}
	root.classList.add('motion');
	io = new w.IntersectionObserver(function (list) {
		list.forEach(function (x) {
			var el = x.target;
			if (!x.isIntersecting) return;
			io.unobserve(el);
			if (el.matches('.stat__n')) count(el);
			else {
				if (first) el.style.transition = 'none'; // already in view at load: no fade
				el.classList.add('is-visible');
			}
		});
		first = false;
	});
	[].forEach.call(els, function (el) { io.observe(el); });
})(document, window);

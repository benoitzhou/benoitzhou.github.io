/* What the page does beyond its links and styles. The pieces are listed in videos.js. */
{
  const [piano, about, mail, player] = ["#piano", "#about", "#mail", "dialog"].map(s => document.querySelector(s));
  const here = () => document.getElementById(location.hash.slice(1));   /* what the address names: a section, a piece, or nothing */
  const enlarged = () => visualViewport.scale > 1.1;                    /* with two fingers; moving about is then up to the browser */

  /* The mail address is put together here, so that robots do not find it in the page. */
  const address = ["benoitzhou.contact", "gmail.com"].join("@");
  mail.href = "mailto:" + address;
  mail.lastElementChild.textContent = address;


  /* ---------- The list of pieces: a wheel with no beginning and no end ---------- */

  piano.innerHTML = VIDEOS.map(v =>
    `<a class="row" href="#${v.id}"><span id="${v.id}">${v.composer}</span> <span>${v.title}</span></a>`).join("");
  const rows = [...piano.children], n = rows.length;
  const wrap = d => d - n * Math.round(d / n);                          /* the shortest way round */
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let at = 0, to = 0, slow;               /* the title in the middle, the one the wheel is turning to, and how slowly */
  let frame, last = 0;

  const draw = now => {
    at = to - (to - at) * Math.exp((last ? last - now : -16) / slow);
    if (Math.abs(to - at) < .001) at = to;
    rows.forEach((row, i) => {
      const d = wrap(i - at);
      row.style.top = d * 100 + "%";                                    /* not a transform: browsers would not notice that another title is under the mouse */
      row.classList.toggle("lit", Math.abs(d) < .5);
    });
    last = at === to ? 0 : now;
    if (last) frame = requestAnimationFrame(draw);
  };
  const turn = (row, time = 100) => {
    to = row; slow = calm ? 1 : time;
    cancelAnimationFrame(frame); frame = requestAnimationFrame(draw);
  };
  const seek = i => turn(i + n * Math.round((to - i) / n));             /* title number i, the shortest way round */

  /* With the mouse wheel or two fingers. A movement counts only on the page where it began,
     so what is left of the one that opened the list does not turn it. */
  let roll, timer;
  addEventListener("wheel", e => {
    if (e.ctrlKey || enlarged() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;   /* enlarging the page, moving about on it, or going back a page */
    clearTimeout(timer); timer = setTimeout(rest, 130);
    roll ??= { page: here(), from: to, by: 0 };
    if (roll.page !== here()) return;
    roll.by += e.deltaY;
    if (roll.page === piano) turn(to + Math.max(-1, Math.min(1, e.deltaY / rows[0].offsetHeight)));
    else if (!roll.page && roll.by > 40) location.hash = "piano";       /* there is nothing to scroll on the first page */
  });
  const rest = () => {
    const way = to - roll.from, small = Math.abs(way) < .5 && Math.abs(way) > .06;
    turn(small ? roll.from + Math.sign(way) : Math.round(to));          /* a slow notch of a mouse wheel is only 4 pixels on a Mac, but means the next title */
    if (piano.contains(document.activeElement)) rows.at(to % n).focus();
    roll = null;
  };

  /* With a finger: the list follows it, and goes on at its speed when it lets go. */
  let finger;
  piano.addEventListener("touchstart", e => {
    if (Math.abs(to - at) > .5) e.preventDefault();                     /* a list that is still turning is only stopped */
    finger = e.touches[1] || enlarged() ? null : { from: at, y: e.touches[0].clientY, trail: [] };
    turn(finger ? at : Math.round(at));
  });
  piano.addEventListener("touchmove", e => {
    if (!finger) return;
    turn(finger.from + (finger.y - e.touches[0].clientY) / rows[0].offsetHeight, 1);
    finger.trail.push({ to, time: e.timeStamp });
  });
  const release = e => {
    if (!finger) return;
    const then = finger.trail.find(p => e.timeStamp - p.time < 70) ?? { to, time: 0 };
    turn(Math.round(to + (to - then.to) / Math.max(16, e.timeStamp - then.time) * 260), 260);
    finger = null;
  };
  piano.addEventListener("touchend", release);
  piano.addEventListener("touchcancel", release);

  /* One finger moves an enlarged page, not the list. */
  const hand = () => { piano.style.touchAction = enlarged() ? "auto" : ""; };
  visualViewport.addEventListener("resize", hand); hand();

  /* On the first page a finger that moves up leads to the music, too. */
  let start;
  addEventListener("touchstart", e => { start = here() || e.touches[1] || enlarged() ? NaN : e.touches[0].clientY; });
  addEventListener("touchmove", e => { if (start - e.touches[0].clientY > 50) location.hash = "piano"; });

  /* With the keys: the title that has the focus is the one in the middle. */
  addEventListener("keydown", e => {
    const by = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (by && here() === piano) {
      turn(Math.round(to) + by);
      rows.at(to % n).focus();
    }
    if (e.key === "Escape" && !e.repeat && here() && !player.open) location.hash = "";
  });
  piano.addEventListener("focusin", e => {
    if (e.target.matches(":focus-visible")) seek(rows.indexOf(e.target));
  });


  /* ---------- The address says what is open, so that Back, Forward and Reload work ---------- */

  const [piece, opus] = player.querySelectorAll("span");
  let video, since, clicked;              /* the piece that is open, when it was opened or closed, and whether by a click on its title */

  const show = () => {
    const section = here()?.closest("section"), before = video;
    for (const a of document.querySelectorAll("nav a")) a.ariaCurrent = a.hash === "#" + section?.id ? "true" : null;
    rows.forEach((row, i) => row.style.setProperty("--far", Math.abs(wrap(i - to))));

    video = VIDEOS.find(v => "#" + v.id === location.hash);
    player.querySelector("iframe")?.remove();
    if (video) {
      seek(VIDEOS.indexOf(video));                                      /* so that it is in the middle when it is closed again */
      piece.textContent = `${video.composer}, ${video.title}`;
      opus.textContent = video.opus ?? "";
      player.prepend(Object.assign(document.createElement("iframe"), {
        src: `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`, allow: "autoplay; fullscreen", title: "Video"
      }));
      if (!player.open) player.showModal();
      since = performance.now();
      if (clicked) history.replaceState("list", "");                    /* the list is one step back */
    } else if (before) {
      player.close();
      requestAnimationFrame(() => rows.at(to % n).focus());             /* a step back takes the focus away */
    }
    clicked = false;
  };
  addEventListener("hashchange", show);

  /* The second half of a double click that opened or closed a video does nothing. */
  addEventListener("click", e => { if (e.timeStamp - since < 400) e.preventDefault(); }, true);
  piano.addEventListener("click", e => { clicked = !e.defaultPrevented; });
  player.addEventListener("click", e => {
    if (e.target === player && !e.defaultPrevented && getSelection().isCollapsed) player.close();    /* beside the video */
  });
  player.addEventListener("close", () => {
    since = performance.now();
    if (video) history.state ? history.back() : location.replace("#piano");            /* otherwise it was Back that closed it */
  });


  /* ---------- About has the size in the style sheet, or as much less as it takes to fit ---------- */

  const fit = () => {
    about.style.fontSize = "";
    let size = parseFloat(getComputedStyle(about).fontSize);
    while (size > 14 && (about.scrollHeight > about.clientHeight || about.scrollWidth > about.clientWidth))
      about.style.fontSize = (size -= .5) + "px";
  };
  addEventListener("resize", fit);

  fit(); document.fonts.ready.then(fit);                                /* the typeface may come later */
  turn(0); show();                                                      /* the list begins with the first piece, or with the one in the address */
}

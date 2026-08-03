(function () {
  "use strict";

  // 与原站一致的影片数据（取自原组件源码）
  var films = [
    { id: "kimi",   vendor: "Moonshot AI", title: "Kimi K3",
      caption: "Moonshot AI · material studies / 36 sec film",
      tone: "light", start: 0, span: 36.096 },
    { id: "gemini", vendor: "Google", title: "Gemini 3",
      caption: "Google DeepMind · build anything / 52 sec film",
      tone: "dark", start: 0, span: 51.896 },
    { id: "claude", vendor: "Anthropic", title: "Claude Fable 5",
      caption: "Anthropic · archive of imagination / 20 sec film",
      tone: "light", start: 0, span: 20.48 },
    { id: "openai", vendor: "OpenAI", title: "OpenAI: The Intelligence Age",
      caption: "OpenAI · pointillist history / 60 sec film",
      tone: "dark", start: 0, span: 60.01 }
  ];

  var root = document.getElementById("filmHome");
  var stack = document.getElementById("filmStack");
  var videos = Array.prototype.slice.call(stack.querySelectorAll("video"));
  var tabsWrap = document.getElementById("filmTabs");
  var noteIndex = document.getElementById("noteIndex");
  var noteTitle = document.getElementById("noteTitle");
  var noteCaption = document.getElementById("noteCaption");
  var soundBtn = document.getElementById("soundBtn");
  var playBtn = document.getElementById("playBtn");
  var playTime = document.getElementById("playTime");
  var copyBtn = document.getElementById("copyEndpoint");
  var endpointText = document.getElementById("endpointText");

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var soundOn = localStorage.getItem("faro-sound") !== "off";

  var current = 0;
  var paused = reducedMotion;      // 用户点击暂停按钮控制的整体播放状态
  var muted = !soundOn;            // 声音开关按钮控制的静音状态
  var forcedMute = false;          // 浏览器自动播放策略强制静音时置位
  var copyTimer = null;
  var rafId = null;

  // 构建底部影片切换标签
  films.forEach(function (f, i) {
    var btn = document.createElement("button");
    btn.className = "faro-film-tab" + (i === 0 ? " is-active" : "");
    btn.type = "button";
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", i === 0 ? "true" : "false");
    btn.dataset.index = i;
    btn.innerHTML = "<strong></strong><span></span>";
    btn.querySelector("strong").textContent = f.vendor;
    btn.querySelector("span").textContent = f.title;
    btn.addEventListener("click", function () { goTo(i); });
    tabsWrap.appendChild(btn);
  });
  var tabs = Array.prototype.slice.call(tabsWrap.querySelectorAll(".faro-film-tab"));

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    return "00:" + String(sec).padStart(2, "0");
  }

  function applyMuteAndVolume() {
    videos.forEach(function (v) { v.muted = muted; v.volume = 0.72; });
  }

  function tryPlayCurrent() {
    var v = videos[current];
    if (!v || paused || reducedMotion) { if (v) v.pause(); return; }
    var p = v.play();
    if (p && p.catch) {
      p.catch(function () {
        // 自动播放被拦截：强制静音后重试一次
        if (!v.muted) {
          v.muted = true;
          forcedMute = true;
          v.play().catch(function () { paused = true; updatePlayButton(); });
        } else {
          paused = true;
          updatePlayButton();
        }
      });
    }
  }

  function updatePlayButton() {
    playBtn.title = paused ? "播放背景影片" : "暂停背景影片";
    playBtn.setAttribute("aria-label", playBtn.title);
    playBtn.innerHTML = paused
      ? '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"></polygon></svg>'
      : '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="4" width="4" height="16" rx="1"></rect><rect x="6" y="4" width="4" height="16" rx="1"></rect></svg>';
  }

  function updateSoundButton() {
    soundBtn.title = muted ? "开启声音" : "静音";
    soundBtn.setAttribute("aria-label", soundBtn.title);
    soundBtn.innerHTML = muted
      ? '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"></path><line x1="22" x2="16" y1="9" y2="15"></line><line x1="16" x2="22" y1="9" y2="15"></line></svg>'
      : '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"></path><path d="M16 9a5 5 0 0 1 0 6"></path><path d="M19.364 18.364a9 9 0 0 0 0-12.728"></path></svg>';
  }

  function updateNote() {
    var f = films[current];
    noteIndex.textContent = String(current + 1).padStart(2, "0") + " / " + String(films.length).padStart(2, "0");
    noteTitle.textContent = f.title;
    noteCaption.textContent = f.caption;
    root.dataset.tone = f.tone;
    root.dataset.film = f.id;
  }

  function goTo(index) {
    if (index === current) return;
    videos[current].classList.remove("is-active");
    videos[current].pause();
    tabs[current].classList.remove("is-active");
    tabs[current].setAttribute("aria-selected", "false");
    tabs[current].style.setProperty("--progress", "0%");

    current = index;
    videos[current].currentTime = films[current].start || 0;
    videos[current].classList.add("is-active");
    tabs[current].classList.add("is-active");
    tabs[current].setAttribute("aria-selected", "true");

    updateNote();
    applyMuteAndVolume();
    tryPlayCurrent();
  }

  // rAF 驱动的进度条 + 计时（与原站一致的表现）
  function tick() {
    var f = films[current];
    var v = videos[current];
    if (v) {
      var elapsed = Math.max(0, v.currentTime - (f.start || 0));
      var pct = Math.min(100, (elapsed / f.span) * 100);
      tabs[current].style.setProperty("--progress", pct + "%");
      playTime.textContent = fmtTime(elapsed);
      if (!paused && elapsed >= f.span) {
        goTo((current + 1) % films.length);
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  // 事件绑定
  videos.forEach(function (v, i) {
    v.addEventListener("ended", function () {
      if (current === i) goTo((i + 1) % films.length);
    });
  });

  soundBtn.addEventListener("click", function () {
    forcedMute = false;
    muted = !muted;
    localStorage.setItem("faro-sound", muted ? "off" : "on");
    applyMuteAndVolume();
    updateSoundButton();
    if (!muted) tryPlayCurrent();
  });

  playBtn.addEventListener("click", function () {
    paused = !paused;
    updatePlayButton();
    if (paused) {
      videos[current].pause();
    } else {
      tryPlayCurrent();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") goTo((current + 1) % films.length);
    if (e.key === "ArrowLeft") goTo((current - 1 + films.length) % films.length);
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      videos[current].pause();
    } else if (!paused && !reducedMotion) {
      tryPlayCurrent();
    }
  });

  copyBtn.addEventListener("click", function () {
    var text = "https://bolg.mohua.us.ci";
    var done = function () {
      endpointText.textContent = "已复制 " + text;
      copyBtn.classList.add("is-copied");
      window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(function () {
        endpointText.textContent = text;
        copyBtn.classList.remove("is-copied");
      }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {});
    } else {
      done();
    }
  });

  // 初始化
  applyMuteAndVolume();
  updateSoundButton();
  updatePlayButton();
  updateNote();
  if (!reducedMotion) {
    tryPlayCurrent();
    rafId = requestAnimationFrame(tick);
  }
})();

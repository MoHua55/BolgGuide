(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = Boolean(window.gsap && window.ScrollTrigger);

  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
  }

  let smoothScroll = null;
  let smoothScrollRaf = null;
  const canUseSmoothWheel =
    hasGsap &&
    !prefersReducedMotion &&
    window.matchMedia("(min-width: 761px) and (pointer: fine)").matches &&
    typeof window.Lenis !== "undefined";

  if (canUseSmoothWheel) {
    smoothScroll = new window.Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      smoothTouch: false,
    });
    smoothScroll.on("scroll", window.ScrollTrigger.update);
    smoothScrollRaf = (time) => smoothScroll?.raf(time * 1000);
    window.gsap.ticker.add(smoothScrollRaf);
    window.gsap.ticker.lagSmoothing(0);
  }

  window.__portfolioLenis = smoothScroll;

  if (smoothScroll) {
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const hash = link.getAttribute("href");
        if (!hash || hash === "#") return;
        const target = document.querySelector(hash);
        if (!target) return;

        event.preventDefault();
        const headerHeight = document.querySelector(".system-header")?.offsetHeight || 0;
        smoothScroll.scrollTo(target, {
          offset: -headerHeight,
          duration: 1.05,
        });
        window.history.pushState(null, "", hash);
      });
    });
  }

  const boot = document.querySelector(".boot-screen");
  const bootCount = document.querySelector(".boot-count");

  const finishBoot = () => {
    if (!boot) return;
    boot.style.display = "none";
  };

  if (boot && hasGsap && !prefersReducedMotion) {
    const compactIntro = window.matchMedia("(max-width: 760px)").matches;
    const state = { value: 0 };
    const countDuration = compactIntro ? 0.5 : 0.66;
    const introTargets = ".system-header, .hero-code > span, .hero-role, .hero-title-wrap h1 span, .hero-side, .hero-bottom > *";
    const intro = gsap.timeline({
      defaults: { ease: "power3.out" },
      onComplete: () => {
        finishBoot();
        gsap.set(introTargets, { clearProps: "transform,opacity,visibility" });
      },
    });

    intro
      .to(state, {
        value: 100,
        duration: countDuration,
        ease: "power2.inOut",
        onUpdate: () => {
          if (bootCount) bootCount.textContent = String(Math.round(state.value)).padStart(2, "0");
        },
      }, 0)
      .to(".boot-mark", { xPercent: -105, duration: compactIntro ? 0.48 : 0.6, ease: "power4.inOut" }, countDuration - 0.08)
      .to(".boot-copy", { xPercent: 105, duration: compactIntro ? 0.48 : 0.6, ease: "power4.inOut" }, "<")
      .to(boot, { yPercent: -101, duration: compactIntro ? 0.58 : 0.72, ease: "power4.inOut" }, countDuration - 0.02)
      .fromTo(".system-header", { yPercent: -100 }, { yPercent: 0, duration: 0.52 }, countDuration + 0.08)
      .fromTo(".hero-code > span", { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.38, stagger: 0.05 }, "<0.08")
      .fromTo(".hero-role", { y: compactIntro ? 12 : 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: compactIntro ? 0.42 : 0.52 }, "<0.02")
      .fromTo(".hero-title-wrap h1 span", { yPercent: 104, autoAlpha: 0 }, {
        yPercent: 0,
        autoAlpha: 1,
        stagger: compactIntro ? 0.055 : 0.075,
        duration: compactIntro ? 0.58 : 0.74,
        ease: "power4.out",
      }, "<0.08")
      .fromTo(".hero-side", {
        x: compactIntro ? 0 : 24,
        y: compactIntro ? 14 : 0,
        autoAlpha: 0,
      }, {
        x: 0,
        y: 0,
        autoAlpha: 1,
        duration: compactIntro ? 0.5 : 0.68,
      }, "<0.12")
      .fromTo(".hero-bottom > *", { y: 14, autoAlpha: 0 }, {
        y: 0,
        autoAlpha: 1,
        stagger: compactIntro ? 0.035 : 0.055,
        duration: compactIntro ? 0.34 : 0.42,
      }, "<0.18");
  } else {
    window.setTimeout(finishBoot, 240);
  }

  window.setTimeout(finishBoot, 2600);

  const meter = document.querySelector(".scroll-meter span");
  let meterFrame = 0;
  const renderMeter = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    if (meter) meter.style.transform = `scaleX(${progress})`;
    meterFrame = 0;
  };

  const updateMeter = () => {
    if (!meterFrame) meterFrame = window.requestAnimationFrame(renderMeter);
  };

  updateMeter();
  window.addEventListener("scroll", updateMeter, { passive: true });
  window.addEventListener("resize", updateMeter);

  const cursor = document.querySelector(".system-cursor");
  const cursorLabel = cursor?.querySelector("span");
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  if (cursor && finePointer) {
    let cursorX = window.innerWidth / 2;
    let cursorY = window.innerHeight / 2;
    let targetX = cursorX;
    let targetY = cursorY;

    window.addEventListener("pointermove", (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      cursor.classList.add("is-visible");
    });

    const renderCursor = () => {
      cursorX += (targetX - cursorX) * 0.18;
      cursorY += (targetY - cursorY) * 0.18;
      cursor.style.left = `${cursorX}px`;
      cursor.style.top = `${cursorY}px`;
      requestAnimationFrame(renderCursor);
    };
    renderCursor();
  }

  const preview = document.querySelector(".project-preview");
  const previewImage = preview?.querySelector("img");
  const previewTitle = preview?.querySelector(":scope > strong");
  const projectRows = document.querySelectorAll(".project-row");

  if (preview && finePointer) {
    let previewX = window.innerWidth / 2;
    let previewY = window.innerHeight / 2;
    let targetPreviewX = previewX;
    let targetPreviewY = previewY;

    window.addEventListener("pointermove", (event) => {
      const previewWidth = preview.offsetWidth || 480;
      targetPreviewX = Math.min(window.innerWidth - previewWidth / 2 - 20, Math.max(previewWidth / 2 + 20, event.clientX));
      targetPreviewY = Math.min(window.innerHeight - 210, Math.max(210, event.clientY));
    });

    const renderPreview = () => {
      previewX += (targetPreviewX - previewX) * 0.12;
      previewY += (targetPreviewY - previewY) * 0.12;
      preview.style.left = `${previewX}px`;
      preview.style.top = `${previewY}px`;
      requestAnimationFrame(renderPreview);
    };
    renderPreview();
  }

  projectRows.forEach((row) => {
    row.addEventListener("pointerenter", () => {
      const src = row.dataset.preview;
      const title = row.dataset.project || "VIEW CASE";
      if (previewImage && src) previewImage.src = src;
      if (previewTitle) previewTitle.textContent = title;
      preview?.classList.add("is-visible");
      cursor?.classList.add("is-project");
      if (cursorLabel) cursorLabel.textContent = "VIEW";
    });

    row.addEventListener("pointerleave", () => {
      preview?.classList.remove("is-visible");
      cursor?.classList.remove("is-project");
      if (cursorLabel) cursorLabel.textContent = "OPEN";
    });
  });

  // 卡片本身就是 <a> 标签，点击直接跳转到 href 指向的网页（不再拦截，不再打开详情抽屉）。
  projectRows.forEach((row) => {
    row.addEventListener("click", () => {
      preview?.classList.remove("is-visible");
      cursor?.classList.remove("is-project");
    });
  });

  const skillGraph = document.querySelector("[data-skill-graph]");
  const skillGroups = [...document.querySelectorAll("[data-skill-group]")];
  const skillNodes = [...document.querySelectorAll("[data-skill-node]")];
  const skillLines = [...document.querySelectorAll("[data-skill-line]")];
  const skillStatusGroup = document.querySelector(".skill-status-group");
  const skillStatusTitle = document.querySelector(".skill-status-title");
  const skillStatusDetail = document.querySelector(".skill-status-detail");
  const skillLabels = {
    visual: "VISUAL",
    motion: "MOTION",
    realtime: "3D & REALTIME",
    digital: "DIGITAL BUILD",
    workflow: "WORKFLOW",
  };
  const skillDefaults = {
    visual: "图像、品牌与界面视觉",
    motion: "剪辑、节奏与网页动效",
    realtime: "三维内容与实时场景",
    digital: "代码辅助的原型与交互实现",
    workflow: "提案、文档与项目交付",
  };
  let lockedSkillGroup = null;
  let lockedSkillNode = null;

  const renderSkillMap = (group = null, activeNode = null) => {
    if (!skillGraph) return;
    const hasGroup = Boolean(group && skillLabels[group]);
    skillGraph.dataset.activeGroup = hasGroup ? group : "all";

    skillGroups.forEach((button) => {
      const isActive = hasGroup && button.dataset.skillGroup === group;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-selected", String(isActive));
    });

    skillNodes.forEach((node) => {
      const isActive = hasGroup && node.dataset.skillNode === group;
      node.classList.toggle("is-active", isActive);
      node.classList.toggle("is-muted", hasGroup && !isActive);
      node.classList.toggle("is-hovered", hasGroup && node === activeNode);
    });

    skillLines.forEach((line) => {
      const isActive = hasGroup && line.dataset.skillLine === group;
      line.classList.toggle("is-active", isActive);
      line.classList.toggle("is-muted", hasGroup && !isActive);
    });

    if (skillStatusGroup) skillStatusGroup.textContent = hasGroup ? skillLabels[group] : "ALL TOOLS";
    if (skillStatusTitle) {
      skillStatusTitle.textContent = activeNode?.querySelector("strong")?.textContent || (hasGroup ? "SELECT A TOOL" : "SELECT A FIELD");
    }
    if (skillStatusDetail) {
      skillStatusDetail.textContent = activeNode?.dataset.skillDetail || (hasGroup ? skillDefaults[group] : "悬浮或点击左侧分类，查看对应工具组合");
    }
  };

  skillGroups.forEach((button) => {
    const group = button.dataset.skillGroup;
    button.addEventListener("pointerenter", () => renderSkillMap(group));
    button.addEventListener("focus", () => renderSkillMap(group));
    button.addEventListener("pointerleave", () => renderSkillMap(lockedSkillGroup, lockedSkillNode));
    button.addEventListener("blur", () => renderSkillMap(lockedSkillGroup, lockedSkillNode));
    button.addEventListener("click", () => {
      lockedSkillGroup = lockedSkillGroup === group && !lockedSkillNode ? null : group;
      lockedSkillNode = null;
      renderSkillMap(lockedSkillGroup);
    });
  });

  skillNodes.forEach((node) => {
    const group = node.dataset.skillNode;
    node.addEventListener("pointerenter", () => renderSkillMap(group, node));
    node.addEventListener("focus", () => renderSkillMap(group, node));
    node.addEventListener("pointerleave", () => renderSkillMap(lockedSkillGroup, lockedSkillNode));
    node.addEventListener("blur", () => renderSkillMap(lockedSkillGroup, lockedSkillNode));
    node.addEventListener("click", () => {
      const shouldClear = lockedSkillNode === node;
      lockedSkillGroup = shouldClear ? null : group;
      lockedSkillNode = shouldClear ? null : node;
      renderSkillMap(lockedSkillGroup, lockedSkillNode);
    });
  });

  renderSkillMap();

  const profileNav = document.querySelector('[data-nav="profile"]');
  const sections = [
    { element: document.querySelector("#works"), nav: document.querySelector('[data-nav="works"]') },
    { element: document.querySelector("#profile"), nav: profileNav },
    { element: document.querySelector("#skills"), nav: profileNav },
    { element: document.querySelector("#contact"), nav: document.querySelector('[data-nav="contact"]') },
  ];

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      sections.forEach(({ nav }) => nav?.classList.remove("is-active"));
      sections.find(({ element }) => element === entry.target)?.nav?.classList.add("is-active");
    });
  }, { rootMargin: "-35% 0px -55%", threshold: 0 });

  sections.forEach(({ element }) => element && sectionObserver.observe(element));

  if (hasGsap) {
    const motionMedia = gsap.matchMedia();

    motionMedia.add({
      desktop: "(min-width: 761px)",
      mobile: "(max-width: 760px)",
      reduceMotion: "(prefers-reduced-motion: reduce)",
    }, (context) => {
      const { desktop, mobile, reduceMotion } = context.conditions;
      const disposers = [];
      const listen = (element, event, handler) => {
        element.addEventListener(event, handler);
        disposers.push(() => element.removeEventListener(event, handler));
      };

      if (reduceMotion) {
        gsap.set(".section-command > *, .project-row", { clearProps: "transform,opacity,visibility" });
        return undefined;
      }

      gsap.utils.toArray(".section-command").forEach((block) => {
        if (block.getBoundingClientRect().bottom <= 0) return;
        const children = [...block.children];
        gsap.fromTo(children, {
          y: mobile ? 18 : 34,
          autoAlpha: 0,
        }, {
          y: 0,
          autoAlpha: 1,
          stagger: mobile ? 0.045 : 0.075,
          duration: mobile ? 0.48 : 0.68,
          ease: "power3.out",
          onStart: () => children.forEach((item) => { item.style.willChange = "transform, opacity"; }),
          onComplete: () => {
            children.forEach((item) => item.style.removeProperty("will-change"));
            gsap.set(children, { clearProps: "transform,opacity,visibility" });
          },
          scrollTrigger: {
            trigger: block,
            start: mobile ? "top 92%" : "top 84%",
            once: true,
          },
        });
      });

      const rows = gsap.utils.toArray(".project-row");
      const pendingRows = rows.filter((row) => row.getBoundingClientRect().bottom > 0);
      gsap.set(pendingRows, { y: mobile ? 14 : 28, autoAlpha: 0 });
      ScrollTrigger.batch(pendingRows, {
        start: mobile ? "top 94%" : "top 89%",
        once: true,
        interval: mobile ? 0.05 : 0.08,
        batchMax: mobile ? 2 : 3,
        onEnter: (batch) => {
          batch.forEach((row) => { row.style.willChange = "transform, opacity"; });
          gsap.to(batch, {
            y: 0,
            autoAlpha: 1,
            duration: mobile ? 0.42 : 0.58,
            stagger: mobile ? 0.045 : 0.07,
            ease: "power3.out",
            overwrite: "auto",
            onComplete: () => {
              batch.forEach((row) => row.style.removeProperty("will-change"));
              gsap.set(batch, { clearProps: "transform,opacity,visibility" });
            },
          });
        },
      });

      if (desktop && finePointer) {
        const tilt = document.querySelector("[data-tilt]");
        if (tilt) {
          gsap.set(tilt, { transformPerspective: 900, transformOrigin: "center" });
          const rotationYTo = gsap.quickTo(tilt, "rotationY", { duration: 0.42, ease: "power3.out" });
          const rotationXTo = gsap.quickTo(tilt, "rotationX", { duration: 0.42, ease: "power3.out" });
          const moveTilt = (event) => {
            const rect = tilt.getBoundingClientRect();
            rotationYTo(((event.clientX - rect.left) / rect.width - 0.5) * 4);
            rotationXTo(-((event.clientY - rect.top) / rect.height - 0.5) * 4);
          };
          const resetTilt = () => {
            rotationYTo(0);
            rotationXTo(0);
          };
          listen(tilt, "pointermove", moveTilt);
          listen(tilt, "pointerleave", resetTilt);
        }

        rows.forEach((row) => {
          const name = row.querySelector(".project-name");
          const number = row.querySelector(".project-no");
          const open = row.querySelector(".project-open");
          if (!name || !number || !open) return;

          const nameX = gsap.quickTo(name, "x", { duration: 0.28, ease: "power2.out" });
          const numberX = gsap.quickTo(number, "x", { duration: 0.28, ease: "power2.out" });
          const openX = gsap.quickTo(open, "x", { duration: 0.28, ease: "power2.out" });
          const enterRow = () => {
            nameX(8);
            numberX(4);
            openX(-6);
          };
          const leaveRow = () => {
            nameX(0);
            numberX(0);
            openX(0);
          };
          listen(row, "pointerenter", enterRow);
          listen(row, "pointerleave", leaveRow);
        });

        document.querySelectorAll(".hero-actions a").forEach((button) => {
          const buttonX = gsap.quickTo(button, "x", { duration: 0.3, ease: "power3.out" });
          const buttonY = gsap.quickTo(button, "y", { duration: 0.3, ease: "power3.out" });
          const moveButton = (event) => {
            const rect = button.getBoundingClientRect();
            buttonX(((event.clientX - rect.left) / rect.width - 0.5) * 7);
            buttonY(((event.clientY - rect.top) / rect.height - 0.5) * 5);
          };
          const resetButton = () => {
            buttonX(0);
            buttonY(0);
          };
          listen(button, "pointermove", moveButton);
          listen(button, "pointerleave", resetButton);
        });
      }

      return () => {
        disposers.forEach((dispose) => dispose());
        gsap.set(".section-command > *, .project-row, [data-tilt], .project-name, .project-no, .project-open, .hero-actions a", {
          clearProps: "transform,opacity,visibility",
        });
      };
    });

    window.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
  }

  const transition = document.querySelector(".page-transition");
  document.querySelectorAll("a[data-case-link]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const href = link.getAttribute("href");
      if (!href) return;
      document.body.classList.add("is-transitioning");
      if (transition && hasGsap && !prefersReducedMotion) {
        gsap.fromTo(transition, {
          yPercent: 101,
        }, {
          yPercent: 0,
          duration: 0.72,
          ease: "power4.inOut",
          onComplete: () => { window.location.href = href; },
        });
      } else {
        window.location.href = href;
      }
    });
  });

  window.addEventListener("pagehide", () => {
    if (smoothScrollRaf && hasGsap) window.gsap.ticker.remove(smoothScrollRaf);
    smoothScroll?.destroy();
    window.__portfolioLenis = null;
  }, { once: true });
})();

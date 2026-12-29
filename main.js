const $ = (s, root = document) => root.querySelector(s);
const all = (s, root = document) => [...root.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const menu = $("#menu"),
  nav = $("nav");
function setMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", open);
}
menu.onclick = () => {
  setMenu(!nav.classList.contains("open"));
  if (nav.classList.contains("open"))
    $("a", nav).focus({ preventScroll: true });
};
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});
const sections = all("main>section");
function update() {
  const max = document.documentElement.scrollHeight - innerHeight;
  $("#progress").style.transform =
    "scaleX(" + Math.min(1, scrollY / Math.max(max, 1)) + ")";
  const active = sections
    .filter((el) => el.getBoundingClientRect().top < innerHeight * 0.4)
    .pop();
  all("nav a").forEach((a) => {
    const match = a.hash === "#" + active?.id;
    a.classList.toggle("current", match);
    if (match) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  });
}
addEventListener("scroll", update, { passive: true });
update();
const observer = new IntersectionObserver(
  (entries) =>
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      if (!reduced.matches)
        target.animate(
          [
            { opacity: 0.55, transform: "translateY(17px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 550, easing: "ease-out" },
        );
      observer.unobserve(target);
    }),
  { rootMargin: "0px 0px 30px 0px" },
);
all(".chapter h2, .feature,.contributions a,.stats").forEach((el) =>
  observer.observe(el),
);
const box = $(".toolbox"),
  groups = all(".group");
groups.forEach((group, i) => {
  const button = document.createElement("button");
  button.textContent = $("summary", group).textContent.trim();
  group.id = "group-" + i;
  button.setAttribute("aria-controls", group.id);
  button.setAttribute("aria-pressed", i === 0);
  button.onclick = () => {
    groups.forEach((other) => {
      other.open = group === other;
    });
    all(".categories button").forEach((tab) =>
      tab.setAttribute("aria-pressed", tab === button),
    );
    const list = button.parentNode;
    list.scrollTo({
      left:
        button.offsetLeft -
        list.offsetLeft -
        (list.clientWidth - button.clientWidth) / 2,
      behavior: reduced.matches ? "instant" : "smooth",
    });
  };
  $(".categories").append(button);
});
box.classList.add("enhanced");
const dialog = $("dialog"),
  large = $("img", dialog);
all(".shots a").forEach(
  (a) =>
    (a.onclick = (e) => {
      if (e.ctrlKey || e.metaKey || !dialog.showModal) return;
      e.preventDefault();
      large.src = $("img", a).src;
      large.alt = $("img", a).alt;
      dialog.showModal();
    }),
);
dialog.onclick = () => dialog.close();
let copyTimeout;
$("#copy").onclick = async () => {
  const out = $(".email output"),
    mail = $(".email a");
  try {
    await navigator.clipboard.writeText(mail.textContent);
    out.textContent = "Copied ✓";
  } catch {
    const r = document.createRange();
    r.selectNodeContents(mail);
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);
    out.textContent = "Selected · Copy with ⌘C or Ctrl+C";
  }
  clearTimeout(copyTimeout);
  copyTimeout = setTimeout(() => (out.textContent = ""), 3600);
};
// All three demonstrations use local, illustrative data only.
const flow = [
  ["on", "Input received. The worker queue is ready."],
  [
    "done on on",
    "Workers A and B start extraction and validation in parallel.",
  ],
  ["done fail done", "Worker A stops. Validation is complete."],
  ["done on done", "The lease expires. Worker B reclaims extraction."],
  ["done done done on", "Both branches are ready. Publishing the document."],
  [
    "done done done done",
    "Complete. Worker B recovered extraction without repeating validation.",
  ],
];
const meeting = [
  "Audio captured from the meeting tab.",
  "02:14 · Mira says “I’ll test the release on Friday.”",
  "The text is split into overlapping chunks.",
  "Gemini embeds the chunks and the question.",
  "Cosine similarity retrieves the segment at 02:14.",
  "Mira will test the release on Friday. [02:14]",
];
all(".run").forEach((button, i) => {
  const lab = button.closest(".lab"),
    nodes = all("b", lab),
    out = $("output", lab);
  let timer;
  button.onclick = () => {
    clearTimeout(timer);
    const winner = Math.floor(Math.random() * 8);
    const steps =
      i === 0
        ? flow
        : i === 1
          ? [
              ["on ".repeat(8), "Eight guests request the same room."],
              [
                nodes.map((_, j) => (j === winner ? "done" : "fail")).join(" "),
                "One reservation (201) · Seven conflicts (409)",
              ],
            ]
          : meeting.map((line, j) => [
              "done ".repeat(j) + (j === 5 ? "done" : "on"),
              line,
            ]);
    function paint(n) {
      const [states, message] = steps[n];
      nodes.forEach((node, j) => {
        node.className = states.split(" ")[j] || "";
        if (i === 1)
          node.textContent =
            n === 0 ? "0" + (j + 1) : j === winner ? "201" : "409";
      });
      out.textContent = message;
      if (n < steps.length - 1)
        timer = setTimeout(() => paint(n + 1), i === 1 ? 1100 : 970);
    }
    paint(reduced.matches ? steps.length - 1 : 0);
  };
});
const stage = $("#machine"),
  play = $("#trigger"),
  motion = $("#motion");
let requested = false;
const desktop = matchMedia("(min-width: 961px)");
let intent = false;
function loadScene() {
  const canAnimate =
    desktop.matches && !reduced.matches && !navigator.connection?.saveData;
  motion.hidden = !canAnimate;
  stage.classList.toggle("light", !canAnimate);
  stage.dispatchEvent(new Event("motion"));
  if (!canAnimate || requested || !intent) return;
  requested = true;
  const probe = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!probe) {
    motion.hidden = true;
    return;
  }
  // Software rasterizers have a much smaller frame budget. Keep navigation
  // responsive and let the visitor explicitly start the 3D simulation.
  const info = probe.getExtension("WEBGL_debug_renderer_info");
  const software =
    info &&
    /swiftshader|llvmpipe|software rasterizer/i.test(
      probe.getParameter(info.UNMASKED_RENDERER_WEBGL),
    );
  probe.getExtension("WEBGL_lose_context")?.loseContext();
  if (software) stage.classList.add("software");
  function start() {
    const script = document.createElement("script");
    script.src = window.embeddedScene || "scene.js";
    script.onerror = () => {
      motion.hidden = true;
    };
    document.body.append(script);
  }
  if (software) stage.addEventListener("workflow", start, { once: true });
  else start();
}
desktop.addEventListener("change", loadScene);
reduced.addEventListener("change", loadScene);
// Keep the first paint independent of shader compilation. Start WebGL on desktop input.
function activate() {
  intent = true;
  loadScene();
}
for (const event of ["pointermove", "pointerdown", "focusin"])
  $(".system").addEventListener(event, activate, { once: true, passive: true });
loadScene();
motion.onclick = () => {
  const paused = stage.classList.toggle("paused");
  motion.setAttribute("aria-label", paused ? "Resume motion" : "Pause motion");
  $("use", motion).setAttribute("href", paused ? "#icon-play" : "#icon-pause");
  stage.dispatchEvent(new Event("motion"));
};
let times = [];
$(".core").onclick = play.onclick = () => {
  times.forEach(clearTimeout);
  const label = $("span", play);
  if (stage.classList.contains("paused")) motion.click();
  activate();
  stage.dispatchEvent(new Event("workflow"));
  stage.classList.remove("running");

  stage.classList.add("running");
  const set = (text) => (label.textContent = text);
  set("Tasks dispatched");
  times = [
    setTimeout(() => set("Joining results"), 1000),
    setTimeout(() => {
      set("Complete ✓");
      stage.classList.remove("running");
    }, 2050),
    setTimeout(() => set("Run workflow"), 3350),
  ];
};

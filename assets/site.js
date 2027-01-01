// Everything on the page is readable and linked without this file.
// It adds: analytics consent, the count-up of the key figures, the video player, the source-code request and inline form sending.
{
  const $ = (selector) => document.querySelector(selector);
  const GA_ID = "G-W9RN3HLBTE";
  const SIGNUP_URL = "https://api.benjaminkrueger.com/signup";
  const CONTACT_URL = "https://formsubmit.co/ajax/hello@benjaminkrueger.com";
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* ---------- Analytics: nothing loads from Google until the visitor agrees ---------- */
  const consent = $("#consent");
  const store = {
    get() { try { return localStorage.getItem("analytics-consent"); } catch { return null; } },
    set(value) { try { localStorage.setItem("analytics-consent", value); } catch { /* storage blocked */ } },
  };

  function loadAnalytics() {
    if (window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA_ID);
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.append(script);
  }

  function clearAnalyticsCookies() {
    const host = location.hostname.replace(/^www\./, "");
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.split("=")[0].trim();
      if (!name.startsWith("_ga")) continue;
      for (const domain of ["", `; domain=${host}`, `; domain=.${host}`]) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
      }
    }
  }

  if (store.get() === "yes") loadAnalytics();
  else if (store.get() !== "no") consent.hidden = false;

  consent.addEventListener("click", (event) => {
    const choice = event.target.dataset.choice;
    if (!choice) return;
    const wasRunning = Boolean(window.gtag);
    store.set(choice);
    consent.hidden = true;
    if (choice === "yes") loadAnalytics();
    else {
      clearAnalyticsCookies();
      if (wasRunning) location.reload();
    }
  });
  $("#consent-open").hidden = false;
  $("#consent-open").addEventListener("click", () => {
    consent.hidden = false;
    consent.querySelector("button").focus();
  });

  /* ---------- Header: no bar while the portrait fills the screen ---------- */
  const header = $(".top");
  const updateHeader = () => header.classList.toggle("clear", scrollY < 60 && !$(".menu").open);
  addEventListener("scroll", updateHeader, { passive: true });
  $(".menu").addEventListener("toggle", updateHeader);
  updateHeader();

  /* ---------- Key figures count up once; the final numbers are already in the HTML ---------- */
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const DURATION = 1600;
    const figures = new Map();
    for (const node of document.querySelectorAll(".wins b, .figure, .exit li b")) {
      const final = node.textContent;
      const [number] = final.match(/\d+(\.\d+)?/) ?? ["0"];
      if (Number(number) === 0) continue;
      const decimals = number.split(".")[1]?.length ?? 0;
      const show = (share) => { node.textContent = share < 1 ? final.replace(number, (number * share).toFixed(decimals)) : final; };
      figures.set(node, show);
    }

    const visible = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        const show = figures.get(target);
        figures.delete(target);
        visible.unobserve(target);
        let start;
        requestAnimationFrame(function step(now) {
          start ??= now;
          const time = Math.min(1, (now - start) / DURATION);
          show(1 - (1 - time) ** 3);
          if (time < 1) requestAnimationFrame(step);
        });
      }
    }, { threshold: 0.6 });

    // Set a figure to zero shortly before it scrolls in, so the final number does not flash first.
    const near = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        near.unobserve(target);
        figures.get(target)?.(0);
      }
    }, { rootMargin: "60% 0px" });

    for (const node of figures.keys()) { near.observe(node); visible.observe(node); }
    addEventListener("beforeprint", () => figures.forEach((show) => show(1)));
  }

  /* ---------- Mobile menu ---------- */
  const menu = $(".menu");
  menu.addEventListener("click", (event) => { if (event.target.closest("a")) menu.open = false; });
  document.addEventListener("click", (event) => { if (!menu.contains(event.target)) menu.open = false; });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); }
  });

  /* ---------- Product posters: arrows for mouse users, swipe and keyboard work without them ---------- */
  const rail = $("#rail");
  const arrows = $("#arrows");
  const [back, forward] = arrows.querySelectorAll("button");
  function updateArrows() {
    const end = rail.scrollWidth - rail.clientWidth;
    arrows.hidden = end < 8;
    back.disabled = rail.scrollLeft < 8;
    forward.disabled = rail.scrollLeft > end - 8;
  }
  arrows.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const card = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
    const count = Math.max(1, Math.floor(rail.clientWidth / card) - 1);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollBy({ left: card * count * Number(button.dataset.step), behavior: calm ? "auto" : "smooth" });
  });
  rail.addEventListener("scroll", updateArrows, { passive: true });
  new ResizeObserver(updateArrows).observe(rail);

  /* ---------- Dialogs ---------- */
  for (const dialog of document.querySelectorAll("dialog")) {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog || event.target.closest(".close")) dialog.close();
    });
  }

  const player = $("#player");
  document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-video]");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const frame = document.createElement("iframe");
    frame.src = `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1`;
    frame.title = link.dataset.title;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    player.setAttribute("aria-label", link.dataset.title);
    player.append(frame);
    player.showModal();
  });
  player.addEventListener("close", () => player.querySelector("iframe")?.remove());

  /* ---------- Forms ---------- */
  function say(form, text, kind) {
    const status = form.querySelector(".status");
    status.textContent = text;
    status.className = `status ${kind}`;
  }

  function invalid(form, field, text) {
    field.setAttribute("aria-invalid", "true");
    say(form, text, "bad");
    field.focus();
    return false;
  }

  function check(form) {
    for (const field of form.querySelectorAll("[aria-invalid]")) field.removeAttribute("aria-invalid");
    const { email, message } = form.elements;
    if (!EMAIL.test(email.value.trim())) return invalid(form, email, "Please check your email address.");
    if (message && !message.value.trim()) return invalid(form, message, "Please write a short message.");
    return true;
  }

  async function send(form, url, body, done, failed) {
    const button = form.querySelector("[type=submit]");
    const label = button.textContent;
    button.disabled = true;
    button.textContent = "Sending…";
    say(form, "", "");
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => ({}));
      // FormSubmit can answer 200 and still report success: "false".
      if (!response.ok || String(result.success) === "false") throw new Error("not sent");
      form.reset();
      say(form, done, "good");
    } catch {
      say(form, failed, "bad"); // What the visitor typed stays in the form.
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  }

  const contact = $("#contact-form");
  contact.noValidate = true;
  contact.addEventListener("submit", (event) => {
    event.preventDefault();
    if (contact.elements._honey.value || !check(contact)) return;
    send(
      contact,
      CONTACT_URL,
      {
        email: contact.elements.email.value.trim(),
        message: contact.elements.message.value.trim(),
        _subject: "New message from benjaminkrueger.com",
      },
      "Your message is sent. I’ll reply by email.",
      "Your message could not be sent. Please try again, or write to hello@benjaminkrueger.com.",
    );
  });

  const source = $("#source");
  const sourceForm = $("#source-form");
  let resourceId = "";
  sourceForm.noValidate = true;
  for (const button of document.querySelectorAll("[data-resource]")) {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      resourceId = button.dataset.resource;
      $("#source-title").textContent = `Get the ${button.dataset.app} source code`;
      say(sourceForm, "", "");
      source.showModal();
      sourceForm.elements.email.focus();
    });
  }
  sourceForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!check(sourceForm)) return;
    send(
      sourceForm,
      SIGNUP_URL,
      { email: sourceForm.elements.email.value.trim(), resourceId },
      "Almost there. Open the email I just sent and confirm your address.",
      "That did not work. Please try again, or write to hello@benjaminkrueger.com.",
    );
  });
}

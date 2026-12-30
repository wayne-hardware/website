async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) { /* use the fallback below */ }
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let copied = false;
  try { copied = document.execCommand("copy"); } catch (_) { copied = false; }
  area.remove();
  return copied;
}

document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-copy-email]");
  if (!button) return;
  const copied = await copyText(button.dataset.copyEmail);
  button.closest("aside").querySelector(".feedback").textContent = copied ? button.dataset.copySuccess : button.dataset.copyFailure;
});

const form = document.querySelector(".quote-form");
if (form) {
  const feedback = form.querySelector(".feedback");
  const sku = new URLSearchParams(location.search).get("sku");
  if (sku) form.elements.sku.value = sku.slice(0, 80);
  const message = () => [...form.querySelectorAll("label")].map((label) => {
    const value = label.querySelector("input,textarea").value.trim();
    return value && `${label.firstChild.textContent.trim()}: ${value}`;
  }).filter(Boolean).join("\r\n");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const subject = `${form.dataset.subject}: ${form.elements.sku.value.trim()}`;
    location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message())}`;
    feedback.textContent = form.dataset.opened;
  });
  form.querySelector("[data-copy-message]").addEventListener("click", async () => {
    if (!form.reportValidity()) return;
    feedback.textContent = (await copyText(message())) ? form.dataset.copied : form.dataset.failed;
  });
}

// Dated announcements remove themselves once the event is over, even if the site has not been rebuilt.
document.querySelectorAll("[data-until]").forEach((item) => {
  if (Date.now() < Date.parse(item.dataset.until)) return;
  if (item.matches(".slide")) item.closest(".slideshow").querySelector("[data-slide]:nth-last-child(2)").remove();
  item.remove();
});

const slideshow = document.querySelector(".slideshow");
if (slideshow) {
  const slides = [...slideshow.querySelectorAll(".slide")];
  const dots = [...slideshow.querySelectorAll("[data-slide]")];
  const toggle = slideshow.querySelector(".slide-toggle");
  let current = 0;
  let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const show = (next) => {
    current = next;
    slides.forEach((slide, i) => { slide.classList.toggle("is-active", i === next); slide.inert = i !== next; });
    dots.forEach((dot, i) => { if (i === next) dot.setAttribute("aria-current", "true"); else dot.removeAttribute("aria-current"); });
  };
  const setPaused = (value) => {
    paused = value;
    toggle.classList.toggle("is-paused", paused);
    toggle.setAttribute("aria-label", paused ? slideshow.dataset.play : slideshow.dataset.pause);
  };
  dots.forEach((dot, i) => dot.addEventListener("click", () => { show(i); setPaused(true); }));
  toggle.addEventListener("click", () => setPaused(!paused));
  setPaused(paused);
  slideshow.querySelector(".slide-controls").hidden = false;
  // Hold the current photo while the visitor points at it, focuses it, or has the tab in the background.
  setInterval(() => {
    if (paused || document.hidden || slideshow.querySelector(".slides").matches(":hover, :focus-within")) return;
    show((current + 1) % slides.length);
  }, 5000);
}

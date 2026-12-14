// Waitlist sign-up, shared by /academy and the Lab Session. Every form[data-join] posts {email, source, hp_field} to
// /api/waitlist; on success every form on the page swaps to its thank-you (the [data-joined] next to it, same parent).
// A joined visitor is remembered on this device, so they see "You're on the list" instead of the form next time.
const SEEN = "pca-waitlist";
const forms = [...document.querySelectorAll("form[data-join]")];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function joined(already, focus) {
  document.documentElement.classList.add("is-joined");
  forms.forEach((f) => {
    const done = f.parentElement.querySelector("[data-joined]");
    done.querySelector("[data-joined-title]").textContent = already ? "You're already on the list." : "You're on the list.";
    f.hidden = true; done.hidden = false;
  });
  if (focus) focus.parentElement.querySelector("[data-joined]").focus();
}
try { if (localStorage.getItem(SEEN)) joined(true); } catch {}

forms.forEach((f) => {
  const input = f.elements.email, btn = f.querySelector("button"), msg = f.querySelector("[data-join-msg]"), label = btn.textContent;
  const fail = (text) => {
    msg.textContent = text; msg.hidden = false;
    input.setAttribute("aria-invalid", "true");
    btn.disabled = false; btn.textContent = label;
  };
  input.addEventListener("input", () => { msg.hidden = true; input.removeAttribute("aria-invalid"); });
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = input.value.trim();
    if (!EMAIL.test(email)) { fail("Enter a valid email, like you@example.com."); input.focus(); return; }
    btn.disabled = true; btn.textContent = "Joining…";
    try {
      const r = await fetch("/api/waitlist", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: f.elements.source.value, hp_field: f.elements.hp_field.value }) });
      const data = await r.json().catch(() => ({}));
      if (r.status === 400) return fail("That email doesn't look right. Check it and try again.");
      if (!r.ok || !data.ok) throw new Error(r.status);
      try { localStorage.setItem(SEEN, "1"); } catch {}
      joined(data.already, f);
    } catch { fail("Something went wrong on our end. Try again in a minute."); }
  });
});

// sticky bar (phones): jump to the first form and put the cursor in it
document.querySelector("[data-join-jump]")?.addEventListener("click", (e) => {
  const input = forms[0]?.elements.email;
  if (!input || forms[0].hidden) return;
  e.preventDefault();
  input.focus({ preventScroll: true });
  forms[0].scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
});

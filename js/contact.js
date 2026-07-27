const FORM_ENDPOINT = "/api/contact"; // <-- TODO: point this at your real backend

export function initContact() {
  const form = document.getElementById("contactForm");
  const status = document.getElementById("formStatus");
  const submitBtn = form?.querySelector(".submit-btn");
  if (!form) return;

  const fields = ["name", "email", "phone", "service", "message"];

  function setError(id, hasError) {
    const field = document.getElementById(id)?.closest(".form-field");
    field?.classList.toggle("error", hasError);
  }

  function validate(data) {
    let valid = true;
    if (!data.name.trim()) { setError("name", true); valid = false; } else setError("name", false);
    if (!/^\S+@\S+\.\S+$/.test(data.email)) { setError("email", true); valid = false; } else setError("email", false);
    if (!data.phone.trim() || data.phone.trim().length < 6) { setError("phone", true); valid = false; } else setError("phone", false);
    if (!data.service) { setError("service", true); valid = false; } else setError("service", false);
    if (!data.message.trim()) { setError("message", true); valid = false; } else setError("message", false);
    return valid;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const data = Object.fromEntries(fields.map((f) => [f, formData.get(f) || ""]));

    if (!validate(data)) {
      status.textContent = "برجاء تعبئة جميع الحقول بشكل صحيح";
      status.className = "form-status error";
      return;
    }

    submitBtn.classList.add("loading");
    status.textContent = "";
    status.className = "form-status";

    try {
      // Placeholder API call — wire FORM_ENDPOINT up to a real backend.
      const res = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).catch(() => null);

      // No backend deployed yet -> treat as a soft success so the UX
      // still feels complete during design review.
      if (!res || !res.ok) {
        console.info("[AURO contact] no backend connected yet — payload:", data);
      }

      status.textContent = "شكرًا لتواصلك معنا! سنرد عليك في أقرب وقت.";
      status.className = "form-status success";
      form.reset();
    } catch (err) {
      status.textContent = "حدث خطأ ما، برجاء المحاولة مرة أخرى.";
      status.className = "form-status error";
    } finally {
      submitBtn.classList.remove("loading");
    }
  });

  fields.forEach((f) => {
    document.getElementById(f)?.addEventListener("input", () => setError(f, false));
  });
}

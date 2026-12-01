const form = document.getElementById("regForm");
const formView = document.getElementById("formView");
const successBox = document.getElementById("success");
const card = document.getElementById("idCard");

const fields = ["name", "email", "mobile", "course", "gender", "password", "confirmPassword"];
const el = (name) => form.elements.namedItem(name);
const getValue = (name) => el(name).value;

// One validator per field: returns an error message, or "" when the value is fine.
const validators = {
  name(v) {
    if (v.trim().length < 2) return "Enter your full name.";
    if (!/^[A-Za-z][A-Za-z .'-]*$/.test(v.trim())) return "Use letters only in your name.";
    return "";
  },
  email(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "Enter a valid email, like name@example.com.";
  },
  mobile(v) {
    return /^[6-9]\d{9}$/.test(v) ? "" : "Enter 10 digits starting with 6, 7, 8 or 9.";
  },
  course(v) {
    return v ? "" : "Choose a course.";
  },
  gender(v) {
    return v ? "" : "Select a gender.";
  },
  password(v) {
    if (v.length < 8) return "Use at least 8 characters.";
    if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return "Include at least one letter and one number.";
    return "";
  },
  confirmPassword(v) {
    return v === getValue("password") ? "" : "Passwords do not match.";
  }
};

function validateField(name) {
  const message = validators[name](getValue(name));
  const errorEl = document.getElementById(name + "Error");
  errorEl.textContent = message;
  errorEl.closest(".field").classList.toggle("invalid", message !== "");
  return message === "";
}

/* ---------- Live student card ---------- */
const cardName = document.getElementById("cardName");
const cardCourse = document.getElementById("cardCourse");
const cardEmail = document.getElementById("cardEmail");
const cardMobile = document.getElementById("cardMobile");
const cardAvatar = document.getElementById("cardAvatar");

function setText(node, value, fallback) {
  node.textContent = value || fallback;
  node.classList.toggle("empty", !value);
}

function updateCard() {
  const name = getValue("name").trim();
  const mobile = getValue("mobile");
  setText(cardName, name, "Your name");
  setText(cardCourse, getValue("course"), "Course");
  setText(cardEmail, getValue("email").trim(), "you@example.com");
  setText(cardMobile, mobile.replace(/^(\d{5})(\d+)$/, "$1 $2"), "98765 43210");

  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  cardAvatar.textContent = initials || "?";
}

document.getElementById("cardId").textContent =
  "STU-" + new Date().getFullYear() + "-" + String(Math.floor(1000 + Math.random() * 9000));

// Gentle 3D tilt that follows the pointer.
const wrap = document.getElementById("cardWrap");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!reduceMotion) {
  wrap.addEventListener("pointermove", (e) => {
    const r = wrap.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.style.setProperty("--ry", (x * 12).toFixed(1) + "deg");
    card.style.setProperty("--rx", (-y * 12).toFixed(1) + "deg");
  });
  wrap.addEventListener("pointerleave", () => {
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
  });
}

/* ---------- Progress and password strength ---------- */
function updateProgress() {
  const done = fields.filter((f) => validators[f](getValue(f)) === "").length;
  document.getElementById("barFill").style.width = (done / fields.length) * 100 + "%";
  document.getElementById("progressText").textContent = `${done} of ${fields.length} complete`;
}

const strengthLabels = ["", "Weak", "Fair", "Good", "Strong"];
function updateStrength() {
  const v = getValue("password");
  let score = 0;
  if (v.length >= 8) score++;
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) score++;
  if (/\d/.test(v)) score++;
  if (/[^A-Za-z0-9]/.test(v)) score++;
  if (!v) score = 0;
  document.getElementById("meter").dataset.level = score;
  document.getElementById("strengthText").textContent =
    v ? "Strength: " + strengthLabels[score] : "At least 8 characters, with a letter and a number.";
}

/* ---------- Events ---------- */
// Keep only digits in the mobile field.
el("mobile").addEventListener("input", (e) => {
  e.target.value = e.target.value.replace(/\D/g, "");
});

fields.forEach((name) => {
  form.querySelectorAll(`[name="${name}"]`).forEach((input) => {
    input.addEventListener("blur", () => validateField(name));
    input.addEventListener("change", () => validateField(name));
    input.addEventListener("input", () => {
      if (document.getElementById(name + "Error").textContent) validateField(name);
    });
  });
});

form.addEventListener("input", () => {
  updateCard();
  updateStrength();
  updateProgress();
  // Re-check the confirm field when the password changes.
  if (document.getElementById("confirmPasswordError").textContent) validateField("confirmPassword");
});
form.addEventListener("change", () => { updateCard(); updateProgress(); });

document.querySelectorAll(".toggle").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = document.getElementById(btn.dataset.target);
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.textContent = show ? "Hide" : "Show";
    btn.setAttribute("aria-label", (show ? "Hide " : "Show ") + (btn.dataset.target === "password" ? "password" : "confirm password"));
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  let firstInvalid = null;
  fields.forEach((name) => {
    if (!validateField(name) && !firstInvalid) firstInvalid = form.querySelector(`[name="${name}"]`);
  });
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  // Send only what the backend needs (never the confirm field).
  const data = {
    name: getValue("name").trim(),
    email: getValue("email").trim(),
    mobile: getValue("mobile"),
    course: getValue("course"),
    gender: getValue("gender"),
    password: getValue("password")
  };

  // LATER: send `data` to your EC2 backend instead of just showing the message.
  // fetch("http://YOUR-EC2-PUBLIC-DNS:3000/register", {
  //   method: "POST",
  //   headers: { "Content-Type": "application/json" },
  //   body: JSON.stringify(data)
  // }).then((res) => res.json()).then(() => showSuccess(data)).catch(console.error);

  showSuccess(data);
});

function showSuccess(data) {
  document.getElementById("successText").textContent =
    `Thanks, ${data.name}. You're enrolled in ${data.course}. Details will be sent to ${data.email}.`;
  formView.hidden = true;
  successBox.hidden = false;
  card.classList.add("registered");
  successBox.focus();
}

document.getElementById("again").addEventListener("click", () => {
  form.reset();
  form.querySelectorAll(".field").forEach((f) => f.classList.remove("invalid"));
  form.querySelectorAll(".error").forEach((e) => (e.textContent = ""));
  card.classList.remove("registered");
  updateCard();
  updateStrength();
  updateProgress();
  successBox.hidden = true;
  formView.hidden = false;
  el("name").focus();
});

updateCard();
updateProgress();

// "Choose" buttons on the course cards: fill the course dropdown and jump to the form.
document.querySelectorAll(".pick").forEach((btn) => {
  btn.addEventListener("click", () => {
    form.elements.course.value = btn.dataset.course;
    validateField("course");
    document.getElementById("register").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => form.elements.name.focus({ preventScroll: true }), 600);
  });
});

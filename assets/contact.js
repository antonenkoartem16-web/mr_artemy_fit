(() => {
  "use strict";
  const endpoint = "https://wandering-shape-10c0.antonenkoartem16.workers.dev/";
  const origins = new Set(["https://mrartemyfit.com", "https://www.mrartemyfit.com"]);
  const locales = new Set(["ru", "uk", "pl", "en"]);
  const form = document.querySelector("[data-release-contact]");
  const status = document.querySelector("[data-release-contact-status]");
  if (!form || !status) return;
  const lang = form.dataset.formLang;
  const controls = [...form.querySelectorAll("input,textarea,select,button")];
  const byId = (id) => form.querySelector("#"+id);
  const nameInput = byId("fname"), contactInput = byId("fphone"), goalSelect = byId("fgoal"),
    formatSelect = byId("fformat"), messageInput = byId("fmsg"), consent = byId("fconsent");
  if (![nameInput,contactInput,goalSelect,formatSelect,messageInput,consent].every(Boolean)) return;

  const say = (key) => { status.textContent = form.dataset[key] || ""; };
  const clean = (value) => value.normalize("NFC").trim();
  const validName = (value) => value.length >= 1 && value.length <= 100 &&
    /^\p{L}[\p{L}\p{M} .’'\-]*$/u.test(value);
  const validContact = (value) => {
    if (value.length < 4 || value.length > 100) return false;
    if (/^@?[A-Za-z][A-Za-z0-9_]{3,31}$/.test(value)) return true;
    if (/^[^\s@<>]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z0-9-]{2,63}$/.test(value)) return true;
    if (/^(?:https:\/\/)?t\.me\/[A-Za-z][A-Za-z0-9_]{3,31}\/?$/i.test(value)) return true;
    if (/^(?:https:\/\/)?wa\.me\/[0-9]{7,15}\/?$/i.test(value)) return true;
    return /^\+?[0-9() .-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ""));
  };
  if (!origins.has(location.origin) || !locales.has(lang)) {
    say("msgUnavailable");
    return;
  }

  const allowedValues = (select) => new Set(["", ...[...select.options].filter(o=>!o.disabled).map(o=>o.value)]);
  const goals=allowedValues(goalSelect), formats=allowedValues(formatSelect);
  const invalid = (field,key) => {
    say(key);
    field.setAttribute("aria-invalid","true");
    field.focus();
  };
  const enable = (state) => controls.forEach((field) => { field.disabled = !state; });
  let pending = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending || !origins.has(location.origin) || !locales.has(lang)) return;
    const name=clean(nameInput.value), contact=clean(contactInput.value),
      goal=goalSelect.value, format=formatSelect.value, message=clean(messageInput.value);
    if (!validName(name)) return invalid(nameInput,"msgInvalidName");
    if (!validContact(contact)) return invalid(contactInput,"msgInvalidContact");
    if (!goals.has(goal)) return invalid(goalSelect,"msgInvalidSelection");
    if (!formats.has(format)) return invalid(formatSelect,"msgInvalidSelection");
    if (message.length > 2000 || /[\u0000-\u0008\u000B-\u001F\u007F]/.test(message)) return invalid(messageInput,"msgInvalidMessage");
    if (!consent.checked) return invalid(consent,"msgInvalidConsent");

    pending = true;
    enable(false);
    form.setAttribute("aria-busy","true");
    say("msgPending");
    const abort = new AbortController();
    const timeout = setTimeout(()=>abort.abort(),12000);
    try {
      const response = await fetch(endpoint,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({name,contact,goal,format,message,lang}),
        mode:"cors",
        credentials:"omit",
        cache:"no-store",
        redirect:"error",
        referrerPolicy:"no-referrer",
        signal:abort.signal,
      });
      if (!response.ok) throw new Error();
      const confirmation = await response.json();
      if (confirmation?.ok !== true) throw new Error();
      form.reset();
      say("msgSuccess");
    } catch {
      say("msgFailed");
    } finally {
      clearTimeout(timeout);
      pending=false;
      enable(true);
      form.removeAttribute("aria-busy");
    }
  });
  for (const control of controls) {
    control.addEventListener("input",()=>control.removeAttribute("aria-invalid"));
    control.addEventListener("change",()=>control.removeAttribute("aria-invalid"));
  }
  say("msgReady");
  enable(true);
  form.hidden=false;
})();

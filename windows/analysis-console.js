"use strict";

// No operation names or numerical formulas are defined in this adapter.
// The same code and generated controls run in Windows, Android and the PWA.
const AnalysisConsole = (() => {
  function fieldValue(field, raw) {
    if (raw === "") {
      if (!field.required) return undefined;
      throw Error("Required parameter: " + field.name);
    }
    if (field.nullable && raw === "null") return null;
    if (field.type === "number" || field.type === "integer") {
      const value = Number(raw);
      if (!raw.trim() || !Number.isFinite(value) ||
          (field.type === "integer" && !Number.isInteger(value))) {
        throw Error("Invalid number: " + field.name);
      }
      return value;
    }
    if (field.type === "boolean") {
      if (raw === "true") return true;
      if (raw === "false") return false;
      throw Error("Invalid boolean: " + field.name);
    }
    if (field.type === "array" || field.type === "object") {
      const value = JSON.parse(raw);
      if (field.type === "array" ? !Array.isArray(value) :
          !value || Array.isArray(value) || typeof value !== "object") {
        throw Error("Invalid JSON: " + field.name);
      }
      return value;
    }
    return raw;
  }

  function request(catalogue, action, values) {
    const spec = catalogue.actions[action];
    if (!spec || !Array.isArray(spec.fields)) throw Error("Unknown operation");
    const result = {apiVersion: catalogue.apiVersion, action};
    for (const field of spec.fields) {
      const value = fieldValue(field, values[field.name] ?? "");
      if (value !== undefined) result[field.name] = value;
    }
    return result;
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function control(field) {
    const options = field.enum || (field.type === "boolean" ? ["true", "false"] : null);
    let input;
    if (options) {
      input = element("select");
      input.append(new Option(T("انتخاب کنید", "Select…"), ""));
      for (const item of options) input.append(new Option(item, item));
    } else if (["array", "object"].includes(field.type) || field.name === "text") {
      input = element("textarea");
      input.rows = field.type === "object" ? 5 : 2;
      input.placeholder = field.type === "array" ? "[...]" :
        field.type === "object" ? "{...}" : "";
    } else {
      input = element("input");
      input.type = ["integer", "number"].includes(field.type) ? "number" : "text";
      if (input.type === "number") {
        input.step = field.type === "integer" ? "1" : "any";
        if (field.minimum !== undefined) input.min = field.minimum;
        if (field.maximum !== undefined) input.max = field.maximum;
      }
    }
    input.dir = "ltr";
    input.style.width = "100%";
    input.dataset.parameter = field.name;
    return input;
  }

  function mount() {
    const launcher = $("analysisConsole");
    if (!launcher) return;
    const dialog = panel("analysisConsoleDialog", T("تحلیل عمومی", "Analysis console"));
    let busy = false;

    async function open() {
      if (busy) return;
      busy = true;
      launcher.disabled = true;
      try {
        const catalogue = await engine({action: "analysis_catalogue"});
        render(catalogue);
        if (!dialog.open) dialog.showModal();
      } catch (error) {
        dialog.replaceChildren(element("h2", T("تحلیل عمومی", "Analysis console")));
        const close = element("button", T("بستن", "Close"));
        close.onclick = () => dialog.close();
        dialog.append(element("p", error.message), close);
        if (!dialog.open) dialog.showModal();
      } finally {
        launcher.disabled = false;
        busy = false;
      }
    }

    function render(catalogue) {
      dialog.innerHTML = closeButton;
      const title = element("h2", T("تحلیل عمومی", "Analysis console"));
      const description = element("p", T(
        "قابلیت‌ها مستقیم از هسته خوانده می‌شوند. داده‌ها و واحدها را صریح وارد کنید.",
        "Operations are discovered directly from the core. Enter explicit data and units."
      ), "sub");
      const choose = element("select");
      choose.id = "analysisAction";
      choose.setAttribute("aria-label", T("نوع تحلیل", "Analysis operation"));
      for (const name of Object.keys(catalogue.actions).sort()) {
        choose.append(new Option(name.replace(/_/g, " "), name));
      }
      const fields = element("div");
      const units = element("p", "", "sub");
      const status = element("p", "", "sub");
      status.setAttribute("role", "status");
      const result = element("pre");
      result.id = "analysisConsoleResult";
      result.dir = "ltr";
      result.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;max-height:40vh;overflow:auto;text-align:left";
      const run = element("button", T("اجرا", "Run analysis"), "primary");
      run.id = "analysisConsoleRun";
      const copy = element("button", T("ذخیره نتیجه", "Save result"));
      copy.disabled = true;
      let current = null;
      copy.onclick = () => {
        if (current) downloadFile("MechFEM-analysis.json", JSON.stringify(current, null, 2), "application/json");
      };

      function showFields() {
        fields.replaceChildren();
        const spec = catalogue.actions[choose.value];
        units.textContent = spec.inputUnits + " | " + spec.resultScope;
        for (const field of spec.fields) {
          const label = element("label");
          label.style.cssText = "display:block;margin:10px 0";
          label.append(element("span", field.name + (field.required ? " *" : "")), control(field));
          fields.append(label);
        }
        status.textContent = "";
        result.textContent = "";
        current = null;
        copy.disabled = true;
      }

      choose.onchange = showFields;
      run.onclick = async () => {
        run.disabled = true;
        choose.disabled = true;
        copy.disabled = true;
        result.textContent = "";
        current = null;
        status.textContent = T("در حال محاسبه…", "Calculating…");
        try {
          const values = Object.fromEntries([...fields.querySelectorAll("[data-parameter]")]
            .map(input => [input.dataset.parameter, input.value]));
          current = await engine({action: "analysis_run", request: request(catalogue, choose.value, values)});
          result.textContent = JSON.stringify(current, null, 2);
          status.textContent = T("محاسبه انجام شد.", "Analysis completed.");
          copy.disabled = false;
        } catch (error) {
          status.textContent = error.message;
        } finally {
          run.disabled = false;
          choose.disabled = false;
        }
      };
      dialog.append(title, description, choose, units, fields, run, copy, status, result);
      if (choose.options.length) {
        choose.value = choose.options[0].value;
        showFields();
      } else {
        run.disabled = true;
        status.textContent = T("قابلیتی در دسترس نیست.", "No registered operation available.");
      }
    }

    launcher.onclick = open;
  }
  return {request, mount};
})();

if (typeof module !== "undefined" && module.exports) module.exports = AnalysisConsole;
else AnalysisConsole.mount();

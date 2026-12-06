"use strict";

const form = document.querySelector("#worksheet");
const feedback = document.querySelector("#feedback");
const nResult = document.querySelector("#n-result");
const distanceResult = document.querySelector("#distance-result");
const downloadButton = document.querySelector("#download");
const pdfStatus = document.querySelector("#pdf-status");
const draftHelp = document.querySelector("#draft-help");
const draftStatus = document.querySelector("#draft-status");

const factors = Array.from(document.querySelectorAll("#factors tr"), (row) => {
  const input = row.querySelector("input");
  return {
    input,
    label: input.id === "l" ? "L" : input.id[0] + "_" + input.id[1],
    description: row.querySelector(".description"),
    notes: row.querySelector("textarea"),
    error: row.querySelector(".field-error"),
    fraction: row.hasAttribute("data-fraction"),
  };
});
const questions = Array.from(document.querySelectorAll("[data-question]"));
const draftKey = "drake-equation-revisited:v1:" + location.pathname.replace(/\/index\.html$/, "/");
const draftFields = new Set(form.querySelectorAll("input, textarea"));
const pendingEdits = new Map();
let hasResult = false;

function validateEstimate(text, fraction) {
  const trimmed = text.trim();
  if (!trimmed) return { error: "Enter an estimate." };

  const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  if (!numeric.test(trimmed)) {
    return { error: "Enter a number such as 0.5 or 1e-4." };
  }

  const value = Number(trimmed);
  const significand = trimmed.split(/e/i)[0];
  if (!Number.isFinite(value) || (value === 0 && /[1-9]/.test(significand))) {
    return { error: "Enter a number the calculator can represent." };
  }
  if (value < 0) return { error: "Enter zero or a positive number." };
  if (fraction && value > 1) return { error: "Enter a fraction from 0 to 1." };
  return { value };
}

function setFieldError(factor, error = "") {
  factor.error.textContent = error;
  if (error) factor.input.setAttribute("aria-invalid", "true");
  else factor.input.removeAttribute("aria-invalid");
}

function setStatus(element, message, isError = false) {
  element.toggleAttribute("data-error", isError);
  element.textContent = message;
}

function readDraft() {
  const saved = localStorage.getItem(draftKey);
  if (saved) {
    try {
      const draft = JSON.parse(saved);
      if (draft && typeof draft === "object" && !Array.isArray(draft)) return draft;
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }
  return {};
}

function showDraftWarning() {
  draftHelp.hidden = true;
  const message = "This browser could not save your progress. Download a PDF or take screenshots before closing the page.";
  if (draftStatus.textContent !== message) setStatus(draftStatus, message, true);
}

function formatMagnitude(coefficient, exponent) {
  const [rounded, shift] = coefficient.toExponential(5).split("e").map(Number);
  const power = exponent + shift;
  if (power >= -3 && power < 7) {
    return (rounded * 10 ** power).toLocaleString("en-US", {
      maximumSignificantDigits: 6,
    });
  }
  return rounded + "e" + power;
}

function calculate(values) {
  if (values.includes(0)) {
    return { n: "0", distance: "Undefined when N = 0" };
  }

  // Keep the coefficient and power of ten separate so that a very large
  // intermediate product cannot overflow or erase very small factors.
  let coefficient = 1;
  let exponent = 0;
  for (const value of values) {
    const [part, power] = value.toExponential().split("e").map(Number);
    coefficient *= part;
    exponent += power;
  }
  const distancePower = Math.floor((12 - exponent) / 3);
  const remainder = 12 - exponent - distancePower * 3;
  const distanceCoefficient = Math.cbrt((8 / coefficient) * 10 ** remainder);
  return {
    n: formatMagnitude(coefficient, exponent),
    distance: formatMagnitude(distanceCoefficient, distancePower) + " light-years",
  };
}

function displayResults(result) {
  hasResult = true;
  nResult.textContent = result.n;
  distanceResult.textContent = result.distance;
}

function updateResults() {
  const values = [];
  const invalid = [];
  for (const factor of factors) {
    const result = validateEstimate(factor.input.value, factor.fraction);
    setFieldError(factor, result.error);
    if (result.error) invalid.push(factor.input);
    else values.push(result.value);
  }

  if (invalid.length) {
    hasResult = false;
    nResult.textContent = "Pending";
    distanceResult.textContent = "Pending";
    pdfStatus.textContent = "";
    const noun = invalid.length === 1 ? "estimate" : "estimates";
    setStatus(feedback, `Check ${invalid.length} ${noun}. See the message by each marked field.`, true);
    invalid[0].focus();
    return null;
  }

  const result = calculate(values);
  displayResults(result);
  setStatus(feedback, `Estimated civilizations: ${result.n}. Question 3 distance: ${result.distance}.`);
  return result;
}

try {
  const draft = readDraft();
  for (const field of draftFields) {
    if (typeof draft[field.id] === "string") field.value = draft[field.id];
  }
  draftHelp.hidden = false;
  if (Array.from(draftFields).some((field) => field.value !== "")) {
    setStatus(draftStatus, "Your saved progress was restored.");
    const estimates = factors.map(({ input, fraction }) => validateEstimate(input.value, fraction));
    if (estimates.every(({ error }) => !error)) {
      displayResults(calculate(estimates.map(({ value }) => value)));
    }
  }
} catch {
  showDraftWarning();
}

form.addEventListener("input", (event) => {
  const field = event.target;
  if (!draftFields.has(field)) return;

  pendingEdits.set(field.id, field.value);
  try {
    const draft = { ...readDraft(), ...Object.fromEntries(pendingEdits) };
    localStorage.setItem(draftKey, JSON.stringify(draft));
    pendingEdits.clear();
    draftHelp.hidden = false;
    if (draftStatus.hasAttribute("data-error")) {
      setStatus(draftStatus, "Your progress was saved.");
    }
  } catch {
    showDraftWarning();
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  updateResults();
});

for (const factor of factors) {
  factor.input.addEventListener("input", () => {
    if (factor.input.hasAttribute("aria-invalid")) {
      setFieldError(factor, validateEstimate(factor.input.value, factor.fraction).error);
      if (!factors.some(({ input }) => input.hasAttribute("aria-invalid"))) {
        setStatus(feedback, "Select Calculate when your estimates are ready.");
      }
    }
    if (hasResult) {
      hasResult = false;
      nResult.textContent = "Recalculate";
      distanceResult.textContent = "Recalculate";
      setStatus(feedback, "Estimates changed. Select Calculate to update both results.");
    }
  });
}

function promptText(element) {
  const copy = element.cloneNode(true);
  for (const superscript of copy.querySelectorAll("sup")) {
    superscript.replaceWith("^" + superscript.textContent.replace("−", "-"));
  }
  return copy.textContent.trim();
}

function pdfDescription(element, label) {
  const description = [label + " – " + element.firstChild.textContent.trim()];
  for (const criterion of element.querySelectorAll("li")) {
    description.push("• " + criterion.textContent.trim());
  }
  return description.join("\n");
}

function makePdf(result) {
  const headers = ["Description of variable", "Estimated value", "Notes"]
    .map((text) => ({ text, bold: true, fillColor: "#DFEAEF" }));
  const rows = factors.map(({ label, description, input, notes }) => [
    pdfDescription(description, label),
    input.value.trim(),
    notes.value,
  ]);
  rows.push([
    { text: "N – number of communicative civilizations", bold: true },
    { text: result.n, bold: true },
    "",
  ]);

  return {
    info: { title: "The Drake Equation Revisited" },
    displayTitle: true,
    language: "en",
    pageSize: "LETTER",
    pageMargins: [40, 42, 40, 44],
    defaultStyle: { fontSize: 11, color: "#14273A", lineHeight: 1.15 },
    styles: {
      title: { fontSize: 25, bold: true, margin: [0, 0, 0, 13] },
      heading: { fontSize: 14, bold: true, color: "#084D46", margin: [0, 12, 0, 5] },
      paragraph: { margin: [0, 0, 0, 7] },
    },
    footer: (page, total) => ({
      text: `The Drake Equation Revisited  •  ${page} / ${total}`,
      alignment: "right", color: "#415467", fontSize: 9, margin: [40, 12, 40, 0],
    }),
    content: [
      { text: "The Drake Equation Revisited", style: "title" },
      {
        table: { headerRows: 1, widths: ["*", 90, 174], body: [headers, ...rows] },
        layout: {
          hLineColor: () => "#BACBD2",
          vLineColor: () => "#BACBD2",
          paddingLeft: () => 8,
          paddingRight: () => 8,
          paddingTop: () => 5,
          paddingBottom: () => 5,
        },
      },
      { text: "Drake Equation calculation", style: "heading" },
      { text: "N = n_s × f_p × n_e × f_l × f_i × f_c × L", style: "paragraph" },
      {
        text: "N = " + factors.map(({ input }) => input.value.trim()).join(" × ") + " = " + result.n,
        style: "paragraph",
      },
      ...questions.flatMap((question) => {
        const response = question.querySelector("textarea").value;
        const distance = question.dataset.question === "3" ? [
          { text: "d = cube root(V/N), where V = 8 × 10^12 cubic light-years.", style: "paragraph" },
          { text: "Calculated distance: " + result.distance, style: "paragraph", bold: true },
        ] : [];
        return [
          { text: question.querySelector("h3").textContent, style: "heading", headlineLevel: 1 },
          { text: promptText(question.querySelector(".prompt")), style: "paragraph" },
          ...distance,
          { text: "Your response", bold: true, margin: [0, 0, 0, 2], headlineLevel: 2 },
          { text: response.trim() ? response : "(No response entered)", style: "paragraph" },
        ];
      }),
    ],
    pageBreakBefore: (node, container) => Boolean(
      node.headlineLevel && !container.getFollowingNodesOnPage().length
    ),
  };
}

downloadButton.addEventListener("click", async () => {
  if (downloadButton.getAttribute("aria-disabled") === "true") return;
  const result = updateResults();
  if (!result) return;
  downloadButton.setAttribute("aria-disabled", "true");
  setStatus(pdfStatus, "Preparing your worksheet PDF.");
  try {
    if (!window.pdfMake) throw new Error("PDF library unavailable");
    await window.pdfMake.createPdf(makePdf(result)).download("drake-equation-worksheet.pdf");
    setStatus(pdfStatus, "PDF sent to your browser for download.");
  } catch (error) {
    console.error(error);
    setStatus(pdfStatus, "The PDF could not be created. Check that the PDF library and font files loaded, then try again.", true);
  } finally {
    downloadButton.removeAttribute("aria-disabled");
  }
});

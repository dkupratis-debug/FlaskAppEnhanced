const storageKey = "flaskappenhanced-learn-lab-progress";
const scenarios = {
  "first-pr": {
    goal: "Open your first clean PR and pass all required checks.",
    success: "PR is open with green checks and ready for review.",
    clicks: [
      "Code -> branch selector -> create new branch",
      "Commit small change on branch",
      "Pull requests -> New pull request",
      "Checks tab -> verify all green"
    ],
    steps: [
      {
        title: "Create branch",
        command: "git checkout -b docs/my-first-change",
        output: "Switched to a new branch 'docs/my-first-change'"
      },
      {
        title: "Commit change",
        command: "git add README.md && git commit -m \"Improve intro wording\"",
        output: "[docs/my-first-change abc1234] Improve intro wording"
      },
      {
        title: "Push and open PR",
        command: "git push -u origin docs/my-first-change",
        output: "Create a pull request by visiting the provided URL."
      }
    ]
  },
  "failing-ci": {
    goal: "Diagnose and fix one failing CI job.",
    success: "PR checks are green and merge gate unblocked.",
    clicks: [
      "Pull request -> Checks -> failing job",
      "Open log -> copy first error",
      "Fix locally -> push commit",
      "Refresh PR -> verify green"
    ],
    steps: [
      {
        title: "Run local checks",
        command: "pre-commit run --all-files",
        output: "markdownlint........................................Failed"
      },
      {
        title: "Fix and retest",
        command: "pre-commit run --all-files",
        output: "Passed"
      },
      {
        title: "Validate tests",
        command: "pytest -q tests",
        output: "...... [100%]"
      }
    ]
  },
  "release-flow": {
    goal: "Understand release/tag flow with protected v* tags.",
    success: "You can explain tag protection and release workflow.",
    clicks: [
      "Actions -> Release workflow",
      "Releases -> inspect latest notes/assets",
      "Rulesets -> review tag protections",
      "Tags -> confirm v* naming"
    ],
    steps: [
      {
        title: "Create version tag",
        command: "git tag v0.3.1",
        output: "Tag created locally."
      },
      {
        title: "Push tag",
        command: "git push origin v0.3.1",
        output: "Release workflow triggered."
      },
      {
        title: "Verify release",
        command: "gh release list --limit 5",
        output: "v0.3.1  Latest"
      }
    ]
  }
};

const select = document.getElementById("scenario-select");
const goal = document.getElementById("scenario-goal");
const success = document.getElementById("scenario-success");
const progress = document.getElementById("scenario-progress");
const stepTitle = document.getElementById("step-title");
const commandBox = document.getElementById("command-box");
const outputBox = document.getElementById("output-box");
const copyCommand = document.getElementById("copy-command");
const copyOutput = document.getElementById("copy-output");
const clickList = document.getElementById("click-list");
const prev = document.getElementById("prev-step");
const next = document.getElementById("next-step");
const reset = document.getElementById("reset-step");
const copyStatus = document.getElementById("copy-status");
const manualCopy = document.getElementById("manual-copy");
const copyField = document.getElementById("copy-text");

let index = 0;
let copyAttempt = 0;

const progressStore = window.LearningTools.createProgressStore(
  storageKey,
  (saved) => {
    const clean = {};
    for (const [name, scenario] of Object.entries(scenarios)) {
      const step = saved[name];
      clean[name] = Number.isInteger(step) && step >= 0 && step < scenario.steps.length ? step : 0;
    }
    return clean;
  },
  document.getElementById("progress-storage-status")
);

function renderClicks(items) {
  clickList.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    clickList.appendChild(li);
  });
}

function renderStep() {
  // A late clipboard result belongs to the step that initiated it.
  copyAttempt += 1;
  copyStatus.textContent = "";
  manualCopy.hidden = true;
  copyField.value = "";
  const data = scenarios[select.value];
  const step = data.steps[index];
  stepTitle.textContent = "Step " + (index + 1) + " of " + data.steps.length + ": " + step.title;
  commandBox.textContent = "$ " + step.command;
  outputBox.textContent = step.output;
  progress.textContent = Math.round(((index + 1) / data.steps.length) * 100) + "%";
  prev.disabled = index === 0;
  next.disabled = index === data.steps.length - 1;
}

function rememberStep() {
  progressStore.read()[select.value] = index;
  progressStore.save();
  renderStep();
}

function renderScenario() {
  const data = scenarios[select.value];
  goal.textContent = data.goal;
  success.textContent = data.success;
  renderClicks(data.clicks);
  index = progressStore.read()[select.value];
  renderStep();
}

select.addEventListener("change", renderScenario);
prev.addEventListener("click", () => {
  index -= 1;
  rememberStep();
});
next.addEventListener("click", () => {
  index += 1;
  rememberStep();
});
reset.addEventListener("click", () => {
  index = 0;
  rememberStep();
});

async function copyText(text, label) {
  const attempt = ++copyAttempt;
  copyStatus.textContent = "";
  manualCopy.hidden = true;
  try {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
      throw new Error("Clipboard unavailable");
    }
    await navigator.clipboard.writeText(text);
    if (attempt !== copyAttempt) return;
    copyStatus.textContent = "Copied " + label + ".";
  } catch (_) {
    if (attempt !== copyAttempt) return;
    copyField.value = text;
    manualCopy.hidden = false;
    copyStatus.textContent = "Clipboard unavailable. Copy manually from the selected text below.";
    copyField.focus();
    copyField.select();
  }
}

copyCommand.addEventListener("click", () => copyText(commandBox.textContent.replace(/^\$\s*/, ""), "command"));
copyOutput.addEventListener("click", () => copyText(outputBox.textContent, "expected output"));

renderScenario();

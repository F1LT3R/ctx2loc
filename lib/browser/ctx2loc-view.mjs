import { calculate as runCalc } from "../app/calculator.mjs"

const template = document.createElement("template")
template.innerHTML = `
<link rel="stylesheet" href="/vendor/tailwind.css">
<style>
  :host { display: block }
  input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0 }
  input[type="number"] { -moz-appearance: textfield }
</style>
<div class="w-full max-w-xl bg-gray-900 border border-gray-800 rounded-xl px-6 py-5 shadow-xl font-mono text-gray-200">
  <h2 class="text-lg font-bold text-blue-300 mb-5">ctx2loc</h2>

  <div class="space-y-3">
    <div class="flex items-center justify-between gap-3">
      <label class="text-sm text-gray-400">Context Window (tok)</label>
      <input type="number" id="ctx"
        class="w-28 bg-gray-950 text-gray-100 border border-gray-700 rounded px-2 py-1 text-right text-sm font-mono focus:border-blue-400 focus:ring-1 focus:ring-blue-400 outline-none"
        value="128000" min="1000" step="1000">
    </div>

    <div class="flex items-center justify-between gap-3">
      <label class="text-sm text-gray-400">System Prompt (tok)</label>
      <input type="number" id="sys"
        class="w-28 bg-gray-950 text-gray-100 border border-gray-700 rounded px-2 py-1 text-right text-sm font-mono focus:border-blue-400 focus:ring-1 focus:ring-blue-400 outline-none"
        value="0" min="0" step="100">
    </div>

    <div class="flex items-center justify-between gap-3">
      <label class="text-sm text-gray-400">Compaction (%)</label>
      <input type="number" id="compaction"
        class="w-28 bg-gray-950 text-gray-100 border border-gray-700 rounded px-2 py-1 text-right text-sm font-mono focus:border-blue-400 focus:ring-1 focus:ring-blue-400 outline-none"
        value="60" min="1" max="100">
    </div>

    <div class="flex items-center justify-between gap-3">
      <label class="text-sm text-gray-400">Tokens / LOC</label>
      <input type="number" id="tpl"
        class="w-28 bg-gray-950 text-gray-100 border border-gray-700 rounded px-2 py-1 text-right text-sm font-mono focus:border-blue-400 focus:ring-1 focus:ring-blue-400 outline-none"
        value="4" min="1" step="0.5">
    </div>

    <div class="flex items-center justify-between gap-3">
      <label class="text-sm text-gray-400">Thinking Budget (tok)</label>
      <input type="number" id="thinkBud"
        class="w-28 bg-gray-950 text-gray-100 border border-gray-700 rounded px-2 py-1 text-right text-sm font-mono focus:border-blue-400 focus:ring-1 focus:ring-blue-400 outline-none"
        value="0" min="0" step="1000">
    </div>

    <div class="flex items-center justify-between gap-3">
      <label class="text-sm text-gray-400">Task Init (tok)</label>
      <input type="number" id="taskInit"
        class="w-28 bg-gray-950 text-gray-100 border border-gray-700 rounded px-2 py-1 text-right text-sm font-mono focus:border-blue-400 focus:ring-1 focus:ring-blue-400 outline-none"
        value="500" min="0" step="50">
    </div>

    <div class="flex items-center justify-between gap-3">
      <label class="text-sm text-gray-400">Error Turns</label>
      <div class="flex items-center gap-1">
        <input type="number" id="errTurns"
          class="w-16 bg-gray-950 text-gray-100 border border-gray-700 rounded px-2 py-1 text-right text-sm font-mono focus:border-blue-400 focus:ring-1 focus:ring-blue-400 outline-none"
          value="2" min="0" step="1">
        <span class="text-gray-500 text-xs">×</span>
        <input type="number" id="errTok"
          class="w-20 bg-gray-950 text-gray-100 border border-gray-700 rounded px-2 py-1 text-right text-sm font-mono focus:border-blue-400 focus:ring-1 focus:ring-blue-400 outline-none"
          value="200" min="0" step="50">
      </div>
    </div>

    <div class="flex items-center justify-between gap-3">
      <label class="text-sm text-gray-400">Resolution Turns</label>
      <div class="flex items-center gap-1">
        <input type="number" id="resTurns"
          class="w-16 bg-gray-950 text-gray-100 border border-gray-700 rounded px-2 py-1 text-right text-sm font-mono focus:border-blue-400 focus:ring-1 focus:ring-blue-400 outline-none"
          value="1" min="0" step="1">
        <span class="text-gray-500 text-xs">×</span>
        <input type="number" id="resTok"
          class="w-20 bg-gray-950 text-gray-100 border border-gray-700 rounded px-2 py-1 text-right text-sm font-mono focus:border-blue-400 focus:ring-1 focus:ring-blue-400 outline-none"
          value="300" min="0" step="50">
      </div>
    </div>
  </div>

  <button id="calc"
    class="mt-5 w-full bg-blue-500 hover:bg-blue-400 active:bg-blue-300 text-gray-950 font-bold text-sm rounded-lg px-4 py-2 cursor-pointer transition-colors duration-100">
    Calculate
  </button>

  <div id="result"
    class="mt-5 bg-gray-950 border border-gray-800 rounded-lg px-4 py-4 space-y-1">
    <div id="idealLoc"
      class="text-lg font-bold text-green-400 text-center pb-1">—</div>
    <div class="flex justify-between text-xs text-gray-400">
      <span>Net Window</span>
      <span id="netWindow"></span>
    </div>
    <div class="flex justify-between text-xs text-gray-400">
      <span>Effective Budget</span>
      <span id="effBudget"></span>
    </div>
    <div class="flex justify-between text-xs text-gray-400">
      <span>Max Output LOC</span>
      <span id="outLoc"></span>
    </div>
  </div>
</div>
`

class Ctx2locView extends HTMLElement {
  constructor() {
    super()
    const root = this.attachShadow({ mode: "open" })
    root.appendChild(template.content.cloneNode(true))
  }

  connectedCallback() {
    this.shadowRoot
      .getElementById("calc")
      .addEventListener("click", () => this.calculate())
  }

  calculate() {
    const s = (id) => this.shadowRoot.getElementById(id)
    const val = (id) => parseFloat(s(id).value) || 0

    const result = runCalc({
      contextWindow:      val("ctx"),
      systemSize:         val("sys"),
      compactionBoundary: val("compaction") / 100,
      tokensPerLoc:       val("tpl"),
      thinkingBudget:     val("thinkBud"),
      taskInputInit:      val("taskInit"),
      errorTokSize:       val("errTok"),
      errorTurnCount:     val("errTurns"),
      resolutionTokSize:  val("resTok"),
      resolutionTurnCount:val("resTurns"),
      mode:               "generate",
    })

    const { idealLoc, breakdown } = result
    const b = breakdown

    if (idealLoc > 0) {
      s("idealLoc").textContent = idealLoc.toLocaleString() + " LOC"
    } else {
      s("idealLoc").textContent = "0 LOC (budget exhausted)"
    }

    s("netWindow").textContent = b.netWindow.toLocaleString() + " tok"
    s("effBudget").textContent =
      b.effectiveBudget.toLocaleString() + " tok" +
      (b.thinkingBudget > 0
        ? " (gen: " + b.generationBudget.toLocaleString() + ")"
        : "")
    s("outLoc").textContent =
      Math.floor(b.generationBudget / b.tokensPerLoc).toLocaleString() + " LOC"
  }
}

customElements.define("ctx2loc-view", Ctx2locView)

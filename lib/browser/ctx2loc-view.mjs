import { calculate as runCalc } from "../app/calculator.mjs"

const template = document.createElement("template")
template.innerHTML = `
<link rel="stylesheet" href="/vendor/style.css" />
<style>
  :host { display: block }
  .inner {
    background: #111827;
    border: 1px solid #1f2937;
    border-radius: 0.75rem;
    padding: 1.25rem 1.5rem;
    box-shadow: 0 20px 25px -5px rgba(0,0,0,.3),
                0 10px 10px -5px rgba(0,0,0,.2);
  }
</style>
<div class="inner">
  <div class="card-title">ctx2loc</div>

  <div class="input-row">
    <span class="input-label">Context Window (tok)</span>
    <input type="number" id="ctx" class="input-number"
      value="128000" min="1000" step="1000">
  </div>
  <div class="input-row">
    <span class="input-label">System Prompt (tok)</span>
    <input type="number" id="sys" class="input-number"
      value="0" min="0" step="100">
  </div>
  <div class="input-row">
    <span class="input-label">Compaction (%)</span>
    <input type="number" id="compaction" class="input-number"
      value="60" min="1" max="100">
  </div>
  <div class="input-row">
    <span class="input-label">Tokens / LOC</span>
    <input type="number" id="tpl" class="input-number"
      value="4" min="1" step="0.5">
  </div>
  <div class="input-row">
    <span class="input-label">Thinking Budget (tok)</span>
    <input type="number" id="thinkBud" class="input-number"
      value="0" min="0" step="1000">
  </div>
  <div class="input-row">
    <span class="input-label">Task Init (tok)</span>
    <input type="number" id="taskInit" class="input-number"
      value="500" min="0" step="50">
  </div>
  <div class="input-row">
    <span class="input-label">Error Turns</span>
    <div class="input-pair">
      <input type="number" id="errTurns" class="input-number"
        value="2" min="0" step="1"
        style="width:5rem">
      <span class="input-pair-sep">×</span>
      <input type="number" id="errTok" class="input-number"
        value="200" min="0" step="50"
        style="width:5rem">
    </div>
  </div>
  <div class="input-row">
    <span class="input-label">Resolution Turns</span>
    <div class="input-pair">
      <input type="number" id="resTurns" class="input-number"
        value="1" min="0" step="1"
        style="width:5rem">
      <span class="input-pair-sep">×</span>
      <input type="number" id="resTok" class="input-number"
        value="300" min="0" step="50"
        style="width:5rem">
    </div>
  </div>

  <button id="calc" class="btn-calc">Calculate</button>

  <div class="result-panel">
    <div id="idealLoc" class="result-ideal">&mdash;</div>
    <div class="result-line"><span>Net Window</span><span id="netWindow"></span></div>
    <div class="result-line"><span>Effective Budget</span><span id="effBudget"></span></div>
    <div class="result-line"><span>Max Output LOC</span><span id="outLoc"></span></div>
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
      contextWindow:       val("ctx"),
      systemSize:          val("sys"),
      compactionBoundary:  val("compaction") / 100,
      tokensPerLoc:        val("tpl"),
      thinkingBudget:      val("thinkBud"),
      taskInputInit:       val("taskInit"),
      errorTokSize:        val("errTok"),
      errorTurnCount:      val("errTurns"),
      resolutionTokSize:   val("resTok"),
      resolutionTurnCount: val("resTurns"),
      mode:                "generate",
    })

    const { idealLoc, breakdown } = result
    const b = breakdown

    s("idealLoc").textContent = idealLoc > 0
      ? idealLoc.toLocaleString() + " LOC"
      : "0 LOC (budget exhausted)"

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

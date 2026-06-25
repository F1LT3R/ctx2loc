import { calculate as runCalc } from "../app/calculator.mjs"

const template = document.createElement("template")
template.innerHTML = `
<style>
  :host {
    --bg: #1e1e2e
    --fg: #cdd6f4
    --accent: #89b4fa
    --border: #313244
    --input-bg: #313244
    --success: #a6e3a1
    font-family: monospace
    color: var(--fg)
    background: var(--bg)
    padding: 1.5rem
    border-radius: 12px
    display: block
    max-width: 640px
  }
  h2 { margin: 0 0 1rem; color: var(--accent) }
  .row {
    display: flex
    justify-content: space-between
    align-items: center
    margin: 0.5rem 0
  }
  .row label { flex: 1 }
  .row input {
    width: 120px
    background: var(--input-bg)
    color: var(--fg)
    border: 1px solid var(--border)
    border-radius: 4px
    padding: 0.25rem 0.5rem
    font: inherit
    text-align: right
  }
  .row input.narrow { width: 50px }
  .row input.short  { width: 70px }
  .result {
    background: #2a2a3e
    padding: 1rem
    border-radius: 8px
    margin-top: 1rem
  }
  .result .stat { display: flex; justify-content: space-between }
  .result .stat + .stat { margin-top: 0.25rem }
  .ideal {
    font-size: 1.5em
    font-weight: bold
    color: var(--success)
    text-align: center
    padding: 0.5rem 0
  }
  button {
    background: var(--accent)
    color: #1e1e2e
    border: none
    border-radius: 4px
    padding: 0.5rem 1rem
    font: inherit
    font-weight: bold
    cursor: pointer
    margin-top: 1rem
    width: 100%
  }
  button:active { opacity: 0.8 }
</style>
<h2>ctx2loc</h2>
<div class="row">
  <label>Context Window</label>
  <input type="number" id="ctx" value="128000" min="1000" step="1000">
</div>
<div class="row">
  <label>System Prompt Size</label>
  <input type="number" id="sys" value="0" min="0" step="100">
</div>
<div class="row">
  <label>Compaction %</label>
  <input type="number" id="compaction" value="60" min="1" max="100">
</div>
<div class="row">
  <label>Tokens / LOC</label>
  <input type="number" id="tpl" value="4" min="1" step="0.5">
</div>
<div class="row">
  <label>Thinking Budget</label>
  <input type="number" id="thinkBud" value="0" min="0" step="1000">
</div>
<div class="row">
  <label>Task Input Init</label>
  <input type="number" id="taskInit" value="500" min="0" step="50">
</div>
<div class="row">
  <label>Error Budget (turns × tok)</label>
  <input type="number" id="errTurns" value="2" min="0" step="1" class="narrow">
  <span>×</span>
  <input type="number" id="errTok" value="200" min="0" step="50" class="short">
</div>
<div class="row">
  <label>Resolution (turns × tok)</label>
  <input type="number" id="resTurns" value="1" min="0" step="1" class="narrow">
  <span>×</span>
  <input type="number" id="resTok" value="300" min="0" step="50" class="short">
</div>
<button id="calc">Calculate</button>
<div class="result" id="result">
  <div class="ideal" id="idealLoc">—</div>
  <div class="stat"><span>Net Window</span><span id="netWindow"></span></div>
  <div class="stat"><span>Effective Budget</span><span id="effBudget"></span></div>
  <div class="stat"><span>Max Output LOC</span><span id="outLoc"></span></div>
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

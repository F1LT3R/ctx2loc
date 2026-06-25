#!/usr/bin/env node

/**
 * ctx2loc — CLI Entry Point
 *
 * Usage:
 *   ctx2loc [--context <tokens>] [--system <tokens>] [--compaction <0-1>]
 *           [--tokens-per-loc <n>] [--mode generate|change]
 *           [--thinking-budget <tokens>]
 *
 * Default values come from data/defaults.json.
 * If --system is omitted, ctx2loc scans ~/.pi/agent/ and CWD for AGENTS.md/CLAUDE.md
 * and estimates token count from their content.
 */

import { readFileSync, existsSync } from "node:fs"
import { homedir } from "node:os"
import { resolve } from "node:path"

import { calculate, estimateSystemTokens } from "./calculator.mjs"
import { loadDefaults } from "./config.mjs"

function parseArgs() {
	const args = process.argv.slice(2)
	const map = {}
	for (let i = 0; i < args.length; i++) {
		if (args[i].startsWith("--")) {
			const key = args[i].replace(/^--/, "")
			const val = args[i + 1] && !args[i + 1].startsWith("--")
				? args[i + 1]
				: true
			if (val !== true) i++
			map[key] = val
		}
	}
	return map
}

function resolveSystemTokens(cliSystem) {
	if (cliSystem !== undefined && cliSystem !== null && cliSystem !== "") {
		const parsed = Number(cliSystem)
		if (!Number.isNaN(parsed)) return parsed
	}

	const scanDirs = [
		resolve(homedir(), ".pi", "agent"),
		process.cwd(),
	]

	const candidates = ["AGENTS.md", "CLAUDE.md"]
	let total = 0

	for (const dir of scanDirs) {
		for (const file of candidates) {
			const path = resolve(dir, file)
			if (existsSync(path)) {
				const content = readFileSync(path, "utf-8")
				const tok = estimateSystemTokens(content)
				total += tok
				console.error(`[ctx2loc] 📋 ${file} (${resolve(dir)}): ~${tok} tokens`)
			}
		}
	}

	if (total === 0) {
		console.error("[ctx2loc] ⚠ No AGENTS.md or CLAUDE.md found. Using system-size=0")
	}
	return total
}

function printResult(result) {
	const { idealLoc, outputMaxLoc, breakdown } = result
	console.log()
	console.log("╔══════════════════════════════════════════════════╗")
	console.log("║  ctx2loc — Ideal Module Size Calculator         ║")
	console.log("╚══════════════════════════════════════════════════╝")
	console.log()
	console.log(`📐 Context Window   : ${breakdown.contextWindow.toLocaleString()} tokens`)
	console.log(`📜 System Prompt    : ${breakdown.systemSize.toLocaleString()} tokens`)
	console.log(`📊 Net Window       : ${breakdown.netWindow.toLocaleString()} tokens`)
	console.log(`🎯 Compaction       : ${(breakdown.compactionBoundary * 100).toFixed(0)}%`)
	console.log(`📝 Tokens / LOC     : ${breakdown.tokensPerLoc}`)
	console.log(`💭 Thinking Budget  : ${breakdown.thinkingBudget.toLocaleString()} tokens`)
	console.log(`🔧 Mode             : ${breakdown.mode}`)
	console.log()
	console.log(`📥 Task Input      : ${breakdown.taskInput.toLocaleString()} tokens`)
	console.log(`⚠  Error Budget    : ${breakdown.errorBudget.total.toLocaleString()} tokens (${breakdown.errorBudget.turns} turns × ${breakdown.errorBudget.perTurn})`)
	console.log(`🔄 Resolution      : ${breakdown.resolutionBudget.total.toLocaleString()} tokens (${breakdown.resolutionBudget.turns} turns × ${breakdown.resolutionBudget.perTurn})`)
	console.log(`📎 Total Overhead  : ${breakdown.totalOverhead.toLocaleString()} tokens`)
	console.log()
	console.log(`🧠 After Overhead  : ${breakdown.afterOverhead.toLocaleString()} tokens`)
	console.log(`✂️  Effective Budget: ${breakdown.effectiveBudget.toLocaleString()} tokens (after compaction)`)
	if (breakdown.thinkingBudget > 0) {
		console.log(`🧠 Generation Budget: ${breakdown.generationBudget.toLocaleString()} tokens (minus thinking)`)
	}
	console.log()
	console.log(`🎉 IDEAL MODULE SIZE: ${idealLoc.toLocaleString()} LOC`)
	console.log(`📤 Max Output      : ${outputMaxLoc.toLocaleString()} LOC`)
	console.log()
}

async function askQuestion(query) {
	const rl = (await import("node:readline")).createInterface({
		input: process.stdin,
		output: process.stdout,
	})
	return new Promise((resolve) => rl.question(query, (a) => { rl.close(); resolve(a) }))
}

async function runInteractive() {
	console.log()
	console.log("╔══════════════════════════════════════════════════╗")
	console.log("║  ctx2loc — Interactive Mode                     ║")
	console.log("╚══════════════════════════════════════════════════╝")
	console.log()

	const defaults = loadDefaults()
	const ctx = await askQuestion(`Context window tokens [${defaults.contextWindow}]: `)
	const compaction = await askQuestion(`Compaction boundary [${defaults.compactionBoundary}]: `)
	const tpl = await askQuestion(`Tokens per LOC [${defaults.tokensPerLoc}]: `)
	const mode = await askQuestion(`Mode (generate/change) [generate]: `)
	const sys = await askQuestion(`System prompt token size (auto-detect if empty): `)
	const think = await askQuestion(`Thinking budget tokens [${defaults.thinkingBudget}]: `)
	const taskInit = await askQuestion(`Task input init tokens [${defaults.taskInputInit}]: `)
	const taskChange = await askQuestion(`Task input change tokens [${defaults.taskInputChange}]: `)
	const errTok = await askQuestion(`Error token size [${defaults.errorTokSize}]: `)
	const errTurns = await askQuestion(`Error turn count [${defaults.errorTurnCount}]: `)
	const resTok = await askQuestion(`Resolution token size [${defaults.resolutionTokSize}]: `)
	const resTurns = await askQuestion(`Resolution turn count [${defaults.resolutionTurnCount}]: `)

	const systemTokens = sys.trim() ? Number(sys) : resolveSystemTokens()

	const result = calculate({
		contextWindow: Number(ctx) || defaults.contextWindow,
		compactionBoundary: Number(compaction) || defaults.compactionBoundary,
		tokensPerLoc: Number(tpl) || defaults.tokensPerLoc,
		mode: mode.trim() || "generate",
		systemSize: systemTokens,
		thinkingBudget: Number(think) || defaults.thinkingBudget,
		taskInputInit: Number(taskInit) || defaults.taskInputInit,
		taskInputChange: Number(taskChange) || defaults.taskInputChange,
		errorTokSize: Number(errTok) || defaults.errorTokSize,
		errorTurnCount: Number(errTurns) || defaults.errorTurnCount,
		resolutionTokSize: Number(resTok) || defaults.resolutionTokSize,
		resolutionTurnCount: Number(resTurns) || defaults.resolutionTurnCount,
	})

	printResult(result)
}

async function main() {
	const args = parseArgs()

	if (args.interactive || args.i) {
		await runInteractive()
		return
	}

	const systemTokens = resolveSystemTokens(args.system || args.s)
	const defaults = loadDefaults()
	const mode = args.mode || args.m || "generate"

	const result = calculate({
		contextWindow: Number(args.context) || Number(args.c) || defaults.contextWindow,
		systemSize: systemTokens,
		compactionBoundary: Number(args.compaction) || Number(args.b) || defaults.compactionBoundary,
		tokensPerLoc: Number(args["tokens-per-loc"]) || Number(args.t) || defaults.tokensPerLoc,
		mode,
		thinkingBudget: Number(args["thinking-budget"]) || Number(args["think"]) || defaults.thinkingBudget,
		taskInputInit: Number(args["task-init"]) || defaults.taskInputInit,
		taskInputChange: Number(args["task-change"]) || defaults.taskInputChange,
		errorTokSize: Number(args["error-tok"]) || defaults.errorTokSize,
		errorTurnCount: Number(args["error-turns"]) || defaults.errorTurnCount,
		resolutionTokSize: Number(args["resolution-tok"]) || defaults.resolutionTokSize,
		resolutionTurnCount: Number(args["resolution-turns"]) || defaults.resolutionTurnCount,
	})

	printResult(result)
}

main().catch((err) => {
	console.error("[ctx2loc] ❌ Fatal:", err.message)
	process.exit(1)
})

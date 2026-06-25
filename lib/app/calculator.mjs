/**
 * ctx2loc — Calculator
 *
 * Mathematical function to derive ideal module size (LOC) from
 * a given context window, system message, compaction boundary,
 * thinking budget, and task/error/resolution token overhead.
 *
 * All variables are in tokens unless noted.
 * Output: LOC (lines of code)
 */

/**
 * Calculate ideal LOC for a code module given the available token budget.
 *
 * @param {object} params
 * @param {number} params.contextWindow       – total context window tokens (e.g. 128k)
 * @param {number} params.systemSize          – tokens consumed by system prompt / AGENTS.md
 * @param {number} params.compactionBoundary  – fraction of remaining budget allocated for generation (e.g. 0.6)
 * @param {number} params.tokensPerLoc        – estimated tokens consumed per LOC (e.g. 4)
 * @param {number} params.taskInputInit       – tokens for task prompt for initial generation
 * @param {number} params.taskInputChange     – tokens for task prompt for change/update
 * @param {number} params.errorTokSize        – tokens per error-turn
 * @param {number} params.errorTurnCount      – number of error-resolution turns
 * @param {number} params.resolutionTokSize   – tokens per resolution-turn
 * @param {number} params.resolutionTurnCount – number of resolution turns
 * @param {number} params.thinkingBudget      – tokens reserved for model extended thinking / CoT (default 0)
 * @param {string} params.mode                – "generate" or "change" (changes get a smaller init overhead)
 * @returns {{ idealLoc: number, breakdown: object }}
 */
export function calculate(params) {
	const {
		contextWindow = 128000,
		systemSize = 0,
		compactionBoundary = 0.6,
		tokensPerLoc = 4,
		taskInputInit = 500,
		taskInputChange = 300,
		errorTokSize = 200,
		errorTurnCount = 2,
		resolutionTokSize = 300,
		resolutionTurnCount = 1,
		thinkingBudget = 0,
		mode = "generate",
	} = params

	// 1. Base available after system prompt
	const netWindow = contextWindow - systemSize
	if (netWindow <= 0) {
		return {
			idealLoc: 0,
			breakdown: {
				error: "Net window is zero or negative; context window must be larger than system message size.",
				netWindow,
			},
		}
	}

	// 2. Task input overhead
	const taskInput = mode === "change" ? taskInputChange : taskInputInit

	// 3. Error resolution overhead
	const errorBudget = errorTokSize * errorTurnCount
	const resolutionBudget = resolutionTokSize * resolutionTurnCount

	// 4. Remaining tokens after overheads
	const afterOverhead = netWindow - taskInput - errorBudget - resolutionBudget

	if (afterOverhead <= 0) {
		return {
			idealLoc: 0,
			breakdown: {
				error: "After overheads no tokens remain for generation output.",
				netWindow,
				taskInput,
				errorBudget,
				resolutionBudget,
				afterOverhead,
			},
		}
	}

	// 5. Apply compaction boundary
	const effectiveBudget = Math.round(afterOverhead * compactionBoundary)

	// 6. Subtract thinking budget from effective generation budget.
	//    Thinking tokens (CoT / extended thinking) consume from the same
	//    pool as output tokens and reduce the amount available for code.
	const generationBudget = Math.max(0, effectiveBudget - thinkingBudget)

	// 7. Convert to LOC
	const idealLoc = Math.floor(generationBudget / tokensPerLoc)

	// 8. Also compute LOC for the output side
	const outputLoc = Math.floor(generationBudget / tokensPerLoc)

	return {
		idealLoc,
		outputMaxLoc: outputLoc,
		breakdown: {
			contextWindow,
			systemSize,
			netWindow,
			compactionBoundary,
			tokensPerLoc,
			taskInput,
			thinkingBudget,
			generationBudget,
			errorBudget: { perTurn: errorTokSize, turns: errorTurnCount, total: errorBudget },
			resolutionBudget: { perTurn: resolutionTokSize, turns: resolutionTurnCount, total: resolutionBudget },
			totalOverhead: taskInput + errorBudget + resolutionBudget + thinkingBudget,
			afterOverhead,
			effectiveBudget,
			mode,
		},
	}
}

/**
 * Estimate system prompt tokens from a string based on a simple token count.
 * Token counting is approximate: ~4 chars per token for English/prose.
 *
 * @param {string} text
 * @returns {number}
 */
export function estimateSystemTokens(text) {
	if (!text || text.trim() === "") return 0
	return Math.ceil(text.trim().length / 4)
}

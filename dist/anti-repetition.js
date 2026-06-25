/**
 * Anti-Repetition Mechanism for Sisyphus Orchestrator
 *
 * Prevents the AI orchestrator from getting stuck in infinite loops
 * when waiting for background tasks by:
 *
 * 1. State Machine (IDLE → WORKING → WAITING)
 * 2. Deduplication Filter (semantic similarity detection)
 * 3. "Nothing New" Detector (background task/user input checks)
 * 4. System Prompt Injection (explicit silence instructions)
 * 5. Cooldown Timer (output throttling)
 */
import { createContextLogger } from "./logger";
/**
 * State machine for orchestrator behavior
 */
export class OrchestratorStateMachine {
    state = "IDLE";
    activeTasks = new Set();
    logger;
    constructor() {
        this.logger = createContextLogger({ agentName: "state-machine" });
    }
    /**
     * Get current state
     */
    getState() {
        return this.state;
    }
    /**
     * Get active task count
     */
    getActiveTaskCount() {
        return this.activeTasks.size;
    }
    /**
     * Process state transition
     */
    transition(event) {
        const prevState = this.state;
        switch (event.type) {
            case "USER_INPUT":
                // User input always transitions to WORKING
                this.state = "WORKING";
                break;
            case "TASK_DISPATCHED":
                // Task dispatched → add to active tasks, transition to WORKING
                this.activeTasks.add(event.taskId);
                this.state = "WORKING";
                break;
            case "TASK_COMPLETED":
            case "TASK_FAILED":
                // Task finished → remove from active tasks
                this.activeTasks.delete(event.taskId);
                // If no more active tasks, transition to IDLE
                if (this.activeTasks.size === 0) {
                    this.state = "IDLE";
                }
                else if (this.state === "WAITING") {
                    // If tasks still running and we were waiting, go back to WORKING
                    this.state = "WORKING";
                }
                break;
            case "OUTPUT_GENERATED":
                // Output generated → if tasks still running, transition to WAITING
                if (this.activeTasks.size > 0) {
                    this.state = "WAITING";
                }
                else {
                    this.state = "IDLE";
                }
                break;
            case "NOTHING_NEW":
                // Nothing new to report → if tasks running, stay in WAITING
                if (this.activeTasks.size > 0 && this.state === "WORKING") {
                    this.state = "WAITING";
                }
                break;
            case "COOLDOWN_EXPIRED":
                // Cooldown expired → if in WAITING and tasks still running, stay WAITING
                // This doesn't change state, just allows output if there's new info
                break;
        }
        if (prevState !== this.state) {
            this.logger.debug({ from: prevState, to: this.state, event: event.type, activeTasks: this.activeTasks.size }, "State transition");
        }
        return this.state;
    }
    /**
     * Check if orchestrator should be silent
     */
    shouldSilence() {
        return this.state === "WAITING";
    }
    /**
     * Reset state machine
     */
    reset() {
        this.state = "IDLE";
        this.activeTasks.clear();
    }
}
const DEFAULT_DEDUP_CONFIG = {
    historySize: 3,
    similarityThreshold: 0.85,
    consecutiveThreshold: 2,
};
/**
 * Deduplication filter for output comparison
 */
export class DeduplicationFilter {
    history = [];
    consecutiveCount = 0;
    lastFingerprint = "";
    config;
    logger;
    constructor(config = {}) {
        this.config = { ...DEFAULT_DEDUP_CONFIG, ...config };
        this.logger = createContextLogger({ agentName: "dedup-filter" });
    }
    /**
     * Check if output should be suppressed
     */
    shouldSuppress(output) {
        const fingerprint = this.computeFingerprint(output);
        // Check if exact match to last output
        if (fingerprint === this.lastFingerprint && this.lastFingerprint !== "") {
            this.consecutiveCount++;
            if (this.consecutiveCount >= this.config.consecutiveThreshold) {
                this.logger.debug({ consecutiveCount: this.consecutiveCount }, "Suppressing duplicate output");
                return true;
            }
        }
        else {
            // Reset consecutive count on new output
            this.consecutiveCount = 0;
        }
        // Update history
        this.lastFingerprint = fingerprint;
        this.history.push({
            content: output,
            timestamp: Date.now(),
            fingerprint,
        });
        // Trim history
        if (this.history.length > this.config.historySize) {
            this.history = this.history.slice(-this.config.historySize);
        }
        return false;
    }
    /**
     * Compute fingerprint for output
     * Uses a simplified approach: normalize and extract key content
     */
    computeFingerprint(output) {
        // Normalize: remove whitespace and common status phrases
        const normalized = output
            .replace(/\s+/g, "")
            .replace(/后台任务在跑|完成后再汇报|请稍等|正在处理/g, "")
            .toLowerCase();
        // Use normalized content as fingerprint
        return normalized;
    }
    /**
     * Reset filter state
     */
    reset() {
        this.history = [];
        this.consecutiveCount = 0;
        this.lastFingerprint = "";
    }
    /**
     * Get current consecutive duplicate count
     */
    getConsecutiveCount() {
        return this.consecutiveCount;
    }
}
const DEFAULT_NOTHING_NEW_CONFIG = {
    cooldownMs: 2000,
    informationWindowMs: 10000,
    minInformationScore: 0.7,
};
/**
 * Detects when there's nothing new to report
 */
export class NothingNewDetector {
    tracker;
    config;
    logger;
    constructor(config = {}) {
        this.config = { ...DEFAULT_NOTHING_NEW_CONFIG, ...config };
        this.logger = createContextLogger({ agentName: "nothing-new-detector" });
        this.tracker = this.createEmptyTracker();
    }
    /**
     * Record background task completion
     */
    recordTaskCompletion(taskId) {
        this.tracker.lastBackgroundTaskCompletion = Date.now();
        this.tracker.completedTaskIds.add(taskId);
        this.tracker.newInformationScore = 1.0;
        this.logger.debug({ taskId }, "Recorded task completion");
    }
    /**
     * Record user input
     */
    recordUserInput() {
        this.tracker.lastUserInput = Date.now();
        this.tracker.newInformationScore = 1.0;
        this.logger.debug("Recorded user input");
    }
    /**
     * Record output generation
     */
    recordOutput() {
        this.tracker.lastOutput = Date.now();
        // Decay information score after output
        this.tracker.newInformationScore *= 0.5;
    }
    /**
     * Check if there's anything new to report
     */
    hasNewInformation() {
        const now = Date.now();
        // Check cooldown
        const timeSinceLastOutput = now - this.tracker.lastOutput;
        if (timeSinceLastOutput < this.config.cooldownMs) {
            this.logger.debug({ timeSinceLastOutput, cooldownMs: this.config.cooldownMs }, "Within cooldown period");
            return false;
        }
        // Check if there's new information
        return this.checkNewInformation(now);
    }
    /**
     * Get current new information score
     */
    getNewInformationScore() {
        return this.tracker.newInformationScore;
    }
    /**
     * Check for new information since last check
     */
    checkNewInformation(now) {
        // Has a background task completed since last output?
        const taskCompletedSinceOutput = this.tracker.lastBackgroundTaskCompletion > this.tracker.lastOutput;
        // Has user provided new input since last output?
        const userInputSinceOutput = this.tracker.lastUserInput > this.tracker.lastOutput;
        // Has enough time passed to consider it "new"?
        const enoughTimePassed = now - this.tracker.lastOutput > this.config.informationWindowMs;
        return taskCompletedSinceOutput || userInputSinceOutput || enoughTimePassed;
    }
    /**
     * Reset detector state
     */
    reset() {
        this.tracker = this.createEmptyTracker();
    }
    /**
     * Create empty tracker
     */
    createEmptyTracker() {
        return {
            lastBackgroundTaskCompletion: 0,
            lastUserInput: Date.now(),
            lastOutput: 0,
            completedTaskIds: new Set(),
            newInformationScore: 1.0,
        };
    }
}
// ─── System Prompt Injector ─────────────────────────────────────────────────────
/**
 * System prompt templates for different states
 */
const STATE_PROMPTS = {
    IDLE: "",
    WORKING: "",
    WAITING: `[CRITICAL ANTI-REPETITION INSTRUCTION]
You are currently in WAITING state. Background tasks are running.

ABSOLUTE RULES:
1. DO NOT output status updates like "后台任务在跑" or "请稍等"
2. DO NOT repeat information you've already provided
3. ONLY speak if:
   - A background task has completed (you'll receive the result)
   - The user has sent a new message
   - There is genuinely NEW information to report
4. If there is nothing new to report, OUTPUT NOTHING. Stay silent.

Violation of these rules causes infinite loops and wastes resources.`,
};
/**
 * Injects state-specific instructions into system prompt
 */
export class SystemPromptInjector {
    logger;
    constructor() {
        this.logger = createContextLogger({ agentName: "prompt-injector" });
    }
    /**
     * Get system prompt with state-specific instructions
     */
    getPrompt(state, basePrompt) {
        const statePrompt = STATE_PROMPTS[state];
        if (!statePrompt) {
            return basePrompt;
        }
        this.logger.debug({ state }, "Injecting state-specific prompt");
        // Inject at the beginning for maximum visibility
        return `${statePrompt}\n\n${basePrompt}`;
    }
    /**
     * Check if state requires prompt injection
     */
    shouldInject(state) {
        return state === "WAITING";
    }
}
const DEFAULT_COOLDOWN_CONFIG = {
    minIntervalMs: 2000,
    softCooldownMs: 10000,
    softCooldownMinScore: 0.7,
};
/**
 * Cooldown timer for output throttling
 */
export class CooldownTimer {
    lastOutputTime = 0;
    config;
    logger;
    constructor(config = {}) {
        this.config = { ...DEFAULT_COOLDOWN_CONFIG, ...config };
        this.logger = createContextLogger({ agentName: "cooldown-timer" });
    }
    /**
     * Check if output is allowed
     */
    canOutput(informationScore) {
        const now = Date.now();
        const timeSinceLastOutput = now - this.lastOutputTime;
        // Hard suppression: too fast
        if (timeSinceLastOutput < this.config.minIntervalMs) {
            this.logger.debug({ timeSinceLastOutput, minInterval: this.config.minIntervalMs }, "Hard cooldown: output suppressed");
            return false;
        }
        // Soft cooldown: require high information score
        if (timeSinceLastOutput < this.config.softCooldownMs) {
            if (informationScore < this.config.softCooldownMinScore) {
                this.logger.debug({
                    timeSinceLastOutput,
                    softCooldown: this.config.softCooldownMs,
                    score: informationScore,
                    threshold: this.config.softCooldownMinScore,
                }, "Soft cooldown: information score too low");
                return false;
            }
        }
        return true;
    }
    /**
     * Record output time
     */
    recordOutput() {
        this.lastOutputTime = Date.now();
    }
    /**
     * Get time since last output
     */
    getTimeSinceLastOutput() {
        return Date.now() - this.lastOutputTime;
    }
    /**
     * Reset timer
     */
    reset() {
        this.lastOutputTime = 0;
    }
}
/**
 * Main anti-repetition orchestrator
 *
 * Combines all components into a unified middleware
 */
export class AntiRepetitionOrchestrator {
    stateMachine;
    deduplicationFilter;
    nothingNewDetector;
    promptInjector;
    cooldownTimer;
    logger;
    constructor(config = {}) {
        this.stateMachine = new OrchestratorStateMachine();
        this.deduplicationFilter = new DeduplicationFilter(config.deduplication);
        this.nothingNewDetector = new NothingNewDetector(config.nothingNew);
        this.promptInjector = new SystemPromptInjector();
        this.cooldownTimer = new CooldownTimer(config.cooldown);
        this.logger = createContextLogger({ agentName: "anti-repetition" });
    }
    /**
     * Process user input event
     */
    onUserInput() {
        this.stateMachine.transition({ type: "USER_INPUT" });
        this.nothingNewDetector.recordUserInput();
    }
    /**
     * Process task dispatch event
     */
    onTaskDispatched(taskId) {
        this.stateMachine.transition({ type: "TASK_DISPATCHED", taskId });
    }
    /**
     * Process task completion event
     */
    onTaskCompleted(taskId) {
        this.stateMachine.transition({ type: "TASK_COMPLETED", taskId });
        this.nothingNewDetector.recordTaskCompletion(taskId);
    }
    /**
     * Process task failure event
     */
    onTaskFailed(taskId) {
        this.stateMachine.transition({ type: "TASK_FAILED", taskId });
        this.nothingNewDetector.recordTaskCompletion(taskId);
    }
    /**
     * Check if output should be allowed
     */
    shouldAllowOutput(output) {
        const state = this.stateMachine.getState();
        const informationScore = this.nothingNewDetector.getNewInformationScore();
        // Check state-based silence
        if (this.stateMachine.shouldSilence()) {
            // In WAITING state, only allow if there's new information
            if (!this.nothingNewDetector.hasNewInformation()) {
                return {
                    allowed: false,
                    reason: "WAITING state with no new information",
                    state,
                    informationScore,
                    promptModified: false,
                };
            }
        }
        // Check deduplication
        if (this.deduplicationFilter.shouldSuppress(output)) {
            return {
                allowed: false,
                reason: `Duplicate output (consecutive count: ${this.deduplicationFilter.getConsecutiveCount()})`,
                state,
                informationScore,
                promptModified: false,
            };
        }
        // Check cooldown
        if (!this.cooldownTimer.canOutput(informationScore)) {
            return {
                allowed: false,
                reason: "Cooldown period active",
                state,
                informationScore,
                promptModified: false,
            };
        }
        // Output allowed
        return {
            allowed: true,
            reason: "Output allowed",
            state,
            informationScore,
            promptModified: false,
        };
    }
    /**
     * Record that output was generated
     */
    recordOutput() {
        this.stateMachine.transition({ type: "OUTPUT_GENERATED" });
        this.nothingNewDetector.recordOutput();
        this.cooldownTimer.recordOutput();
    }
    /**
     * Get system prompt with state-specific instructions
     */
    getSystemPrompt(basePrompt) {
        const state = this.stateMachine.getState();
        return this.promptInjector.getPrompt(state, basePrompt);
    }
    /**
     * Check if system prompt was modified
     */
    isPromptModified() {
        return this.promptInjector.shouldInject(this.stateMachine.getState());
    }
    /**
     * Get current state
     */
    getState() {
        return this.stateMachine.getState();
    }
    /**
     * Get active task count
     */
    getActiveTaskCount() {
        return this.stateMachine.getActiveTaskCount();
    }
    /**
     * Reset all components
     */
    reset() {
        this.stateMachine.reset();
        this.deduplicationFilter.reset();
        this.nothingNewDetector.reset();
        this.cooldownTimer.reset();
        this.logger.info("Anti-repetition orchestrator reset");
    }
}
// ─── Factory Functions ──────────────────────────────────────────────────────────
/**
 * Create anti-repetition orchestrator with default config
 */
export function createAntiRepetitionOrchestrator(config) {
    return new AntiRepetitionOrchestrator(config);
}
/**
 * Create state machine
 */
export function createStateMachine() {
    return new OrchestratorStateMachine();
}
/**
 * Create deduplication filter
 */
export function createDeduplicationFilter(config) {
    return new DeduplicationFilter(config);
}
/**
 * Create nothing new detector
 */
export function createNothingNewDetector(config) {
    return new NothingNewDetector(config);
}
/**
 * Create cooldown timer
 */
export function createCooldownTimer(config) {
    return new CooldownTimer(config);
}
// ─── Exports ────────────────────────────────────────────────────────────────────
export { STATE_PROMPTS, DEFAULT_DEDUP_CONFIG, DEFAULT_NOTHING_NEW_CONFIG, DEFAULT_COOLDOWN_CONFIG };
//# sourceMappingURL=anti-repetition.js.map
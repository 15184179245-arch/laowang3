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

import { createContextLogger } from "./logger"

// ─── State Machine ──────────────────────────────────────────────────────────────

/**
 * Orchestrator states
 */
export type OrchestratorState = "IDLE" | "WORKING" | "WAITING"

/**
 * State transition events
 */
export type StateEvent =
  | { type: "USER_INPUT" }
  | { type: "TASK_DISPATCHED"; taskId: string }
  | { type: "TASK_COMPLETED"; taskId: string }
  | { type: "TASK_FAILED"; taskId: string }
  | { type: "OUTPUT_GENERATED" }
  | { type: "NOTHING_NEW" }
  | { type: "COOLDOWN_EXPIRED" }

/**
 * State machine for orchestrator behavior
 */
export class OrchestratorStateMachine {
  private state: OrchestratorState = "IDLE"
  private activeTasks: Set<string> = new Set()
  private readonly logger

  constructor() {
    this.logger = createContextLogger({ agentName: "state-machine" })
  }

  /**
   * Get current state
   */
  getState(): OrchestratorState {
    return this.state
  }

  /**
   * Get active task count
   */
  getActiveTaskCount(): number {
    return this.activeTasks.size
  }

  /**
   * Process state transition
   */
  transition(event: StateEvent): OrchestratorState {
    const prevState = this.state

    switch (event.type) {
      case "USER_INPUT":
        // User input always transitions to WORKING
        this.state = "WORKING"
        break

      case "TASK_DISPATCHED":
        // Task dispatched → add to active tasks, transition to WORKING
        this.activeTasks.add(event.taskId)
        this.state = "WORKING"
        break

      case "TASK_COMPLETED":
      case "TASK_FAILED":
        // Task finished → remove from active tasks
        this.activeTasks.delete(event.taskId)
        // If no more active tasks, transition to IDLE
        if (this.activeTasks.size === 0) {
          this.state = "IDLE"
        } else if (this.state === "WAITING") {
          // If tasks still running and we were waiting, go back to WORKING
          this.state = "WORKING"
        }
        break

      case "OUTPUT_GENERATED":
        // Output generated → if tasks still running, transition to WAITING
        if (this.activeTasks.size > 0) {
          this.state = "WAITING"
        } else {
          this.state = "IDLE"
        }
        break

      case "NOTHING_NEW":
        // Nothing new to report → if tasks running, stay in WAITING
        if (this.activeTasks.size > 0 && this.state === "WORKING") {
          this.state = "WAITING"
        }
        break

      case "COOLDOWN_EXPIRED":
        // Cooldown expired → if in WAITING and tasks still running, stay WAITING
        // This doesn't change state, just allows output if there's new info
        break
    }

    if (prevState !== this.state) {
      this.logger.debug(
        { from: prevState, to: this.state, event: event.type, activeTasks: this.activeTasks.size },
        "State transition",
      )
    }

    return this.state
  }

  /**
   * Check if orchestrator should be silent
   */
  shouldSilence(): boolean {
    return this.state === "WAITING"
  }

  /**
   * Reset state machine
   */
  reset(): void {
    this.state = "IDLE"
    this.activeTasks.clear()
  }
}

// ─── Deduplication Filter ───────────────────────────────────────────────────────

/**
 * Output record for deduplication
 */
interface OutputRecord {
  content: string
  timestamp: number
  fingerprint: string
}

/**
 * Deduplication filter configuration
 */
export interface DeduplicationConfig {
  /** Number of recent outputs to compare against */
  historySize: number
  /** Similarity threshold for considering outputs as duplicates (0-1) */
  similarityThreshold: number
  /** Consecutive duplicate count before suppression */
  consecutiveThreshold: number
}

const DEFAULT_DEDUP_CONFIG: DeduplicationConfig = {
  historySize: 3,
  similarityThreshold: 0.85,
  consecutiveThreshold: 2,
}

/**
 * Deduplication filter for output comparison
 */
export class DeduplicationFilter {
  private history: OutputRecord[] = []
  private consecutiveCount = 0
  private lastFingerprint = ""
  private readonly config: DeduplicationConfig
  private readonly logger

  constructor(config: Partial<DeduplicationConfig> = {}) {
    this.config = { ...DEFAULT_DEDUP_CONFIG, ...config }
    this.logger = createContextLogger({ agentName: "dedup-filter" })
  }

  /**
   * Check if output should be suppressed
   */
  shouldSuppress(output: string): boolean {
    const fingerprint = this.computeFingerprint(output)

    // Check if exact match to last output
    if (fingerprint === this.lastFingerprint && this.lastFingerprint !== "") {
      this.consecutiveCount++

      if (this.consecutiveCount >= this.config.consecutiveThreshold) {
        this.logger.debug(
          { consecutiveCount: this.consecutiveCount },
          "Suppressing duplicate output",
        )
        return true
      }
    } else {
      // Reset consecutive count on new output
      this.consecutiveCount = 0
    }

    // Update history
    this.lastFingerprint = fingerprint
    this.history.push({
      content: output,
      timestamp: Date.now(),
      fingerprint,
    })

    // Trim history
    if (this.history.length > this.config.historySize) {
      this.history = this.history.slice(-this.config.historySize)
    }

    return false
  }

  /**
   * Compute fingerprint for output
   * Uses a simplified approach: normalize and extract key content
   */
  private computeFingerprint(output: string): string {
    // Normalize: remove whitespace and common status phrases
    const normalized = output
      .replace(/\s+/g, "")
      .replace(/后台任务在跑|完成后再汇报|请稍等|正在处理/g, "")
      .toLowerCase()

    // Use normalized content as fingerprint
    return normalized
  }

  /**
   * Reset filter state
   */
  reset(): void {
    this.history = []
    this.consecutiveCount = 0
    this.lastFingerprint = ""
  }

  /**
   * Get current consecutive duplicate count
   */
  getConsecutiveCount(): number {
    return this.consecutiveCount
  }
}

// ─── Nothing New Detector ───────────────────────────────────────────────────────

/**
 * Event tracking for "nothing new" detection
 */
interface EventTracker {
  lastBackgroundTaskCompletion: number
  lastUserInput: number
  lastOutput: number
  completedTaskIds: Set<string>
  newInformationScore: number
}

/**
 * Nothing New Detector configuration
 */
export interface NothingNewConfig {
  /** Minimum time between outputs (ms) */
  cooldownMs: number
  /** Time window for "new information" check (ms) */
  informationWindowMs: number
  /** Minimum new information score to allow output */
  minInformationScore: number
}

const DEFAULT_NOTHING_NEW_CONFIG: NothingNewConfig = {
  cooldownMs: 2000,
  informationWindowMs: 10000,
  minInformationScore: 0.7,
}

/**
 * Detects when there's nothing new to report
 */
export class NothingNewDetector {
  private tracker: EventTracker
  private readonly config: NothingNewConfig
  private readonly logger

  constructor(config: Partial<NothingNewConfig> = {}) {
    this.config = { ...DEFAULT_NOTHING_NEW_CONFIG, ...config }
    this.logger = createContextLogger({ agentName: "nothing-new-detector" })
    this.tracker = this.createEmptyTracker()
  }

  /**
   * Record background task completion
   */
  recordTaskCompletion(taskId: string): void {
    this.tracker.lastBackgroundTaskCompletion = Date.now()
    this.tracker.completedTaskIds.add(taskId)
    this.tracker.newInformationScore = 1.0
    this.logger.debug({ taskId }, "Recorded task completion")
  }

  /**
   * Record user input
   */
  recordUserInput(): void {
    this.tracker.lastUserInput = Date.now()
    this.tracker.newInformationScore = 1.0
    this.logger.debug("Recorded user input")
  }

  /**
   * Record output generation
   */
  recordOutput(): void {
    this.tracker.lastOutput = Date.now()
    // Decay information score after output
    this.tracker.newInformationScore *= 0.5
  }

  /**
   * Check if there's anything new to report
   */
  hasNewInformation(): boolean {
    const now = Date.now()

    // Check cooldown
    const timeSinceLastOutput = now - this.tracker.lastOutput
    if (timeSinceLastOutput < this.config.cooldownMs) {
      this.logger.debug(
        { timeSinceLastOutput, cooldownMs: this.config.cooldownMs },
        "Within cooldown period",
      )
      return false
    }

    // Check if there's new information
    return this.checkNewInformation(now)
  }

  /**
   * Get current new information score
   */
  getNewInformationScore(): number {
    return this.tracker.newInformationScore
  }

  /**
   * Check for new information since last check
   */
  private checkNewInformation(now: number): boolean {
    // Has a background task completed since last output?
    const taskCompletedSinceOutput =
      this.tracker.lastBackgroundTaskCompletion > this.tracker.lastOutput

    // Has user provided new input since last output?
    const userInputSinceOutput = this.tracker.lastUserInput > this.tracker.lastOutput

    // Has enough time passed to consider it "new"?
    const enoughTimePassed = now - this.tracker.lastOutput > this.config.informationWindowMs

    return taskCompletedSinceOutput || userInputSinceOutput || enoughTimePassed
  }

  /**
   * Reset detector state
   */
  reset(): void {
    this.tracker = this.createEmptyTracker()
  }

  /**
   * Create empty tracker
   */
  private createEmptyTracker(): EventTracker {
    return {
      lastBackgroundTaskCompletion: 0,
      lastUserInput: Date.now(),
      lastOutput: 0,
      completedTaskIds: new Set(),
      newInformationScore: 1.0,
    }
  }
}

// ─── System Prompt Injector ─────────────────────────────────────────────────────

/**
 * System prompt templates for different states
 */
const STATE_PROMPTS: Record<OrchestratorState, string> = {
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
}

/**
 * Injects state-specific instructions into system prompt
 */
export class SystemPromptInjector {
  private readonly logger

  constructor() {
    this.logger = createContextLogger({ agentName: "prompt-injector" })
  }

  /**
   * Get system prompt with state-specific instructions
   */
  getPrompt(state: OrchestratorState, basePrompt: string): string {
    const statePrompt = STATE_PROMPTS[state]

    if (!statePrompt) {
      return basePrompt
    }

    this.logger.debug({ state }, "Injecting state-specific prompt")

    // Inject at the beginning for maximum visibility
    return `${statePrompt}\n\n${basePrompt}`
  }

  /**
   * Check if state requires prompt injection
   */
  shouldInject(state: OrchestratorState): boolean {
    return state === "WAITING"
  }
}

// ─── Cooldown Timer ─────────────────────────────────────────────────────────────

/**
 * Cooldown timer configuration
 */
export interface CooldownConfig {
  /** Minimum time between outputs (ms) - hard suppression */
  minIntervalMs: number
  /** Soft cooldown window (ms) - requires high information score */
  softCooldownMs: number
  /** Minimum information score during soft cooldown */
  softCooldownMinScore: number
}

const DEFAULT_COOLDOWN_CONFIG: CooldownConfig = {
  minIntervalMs: 2000,
  softCooldownMs: 10000,
  softCooldownMinScore: 0.7,
}

/**
 * Cooldown timer for output throttling
 */
export class CooldownTimer {
  private lastOutputTime = 0
  private readonly config: CooldownConfig
  private readonly logger

  constructor(config: Partial<CooldownConfig> = {}) {
    this.config = { ...DEFAULT_COOLDOWN_CONFIG, ...config }
    this.logger = createContextLogger({ agentName: "cooldown-timer" })
  }

  /**
   * Check if output is allowed
   */
  canOutput(informationScore: number): boolean {
    const now = Date.now()
    const timeSinceLastOutput = now - this.lastOutputTime

    // Hard suppression: too fast
    if (timeSinceLastOutput < this.config.minIntervalMs) {
      this.logger.debug(
        { timeSinceLastOutput, minInterval: this.config.minIntervalMs },
        "Hard cooldown: output suppressed",
      )
      return false
    }

    // Soft cooldown: require high information score
    if (timeSinceLastOutput < this.config.softCooldownMs) {
      if (informationScore < this.config.softCooldownMinScore) {
        this.logger.debug(
          {
            timeSinceLastOutput,
            softCooldown: this.config.softCooldownMs,
            score: informationScore,
            threshold: this.config.softCooldownMinScore,
          },
          "Soft cooldown: information score too low",
        )
        return false
      }
    }

    return true
  }

  /**
   * Record output time
   */
  recordOutput(): void {
    this.lastOutputTime = Date.now()
  }

  /**
   * Get time since last output
   */
  getTimeSinceLastOutput(): number {
    return Date.now() - this.lastOutputTime
  }

  /**
   * Reset timer
   */
  reset(): void {
    this.lastOutputTime = 0
  }
}

// ─── Anti-Repetition Orchestrator ───────────────────────────────────────────────

/**
 * Configuration for the anti-repetition mechanism
 */
export interface AntiRepetitionConfig {
  deduplication: Partial<DeduplicationConfig>
  nothingNew: Partial<NothingNewConfig>
  cooldown: Partial<CooldownConfig>
}

/**
 * Output decision
 */
export interface OutputDecision {
  /** Whether output should be allowed */
  allowed: boolean
  /** Reason for the decision */
  reason: string
  /** Current orchestrator state */
  state: OrchestratorState
  /** New information score (0-1) */
  informationScore: number
  /** Whether system prompt was modified */
  promptModified: boolean
}

/**
 * Main anti-repetition orchestrator
 *
 * Combines all components into a unified middleware
 */
export class AntiRepetitionOrchestrator {
  private readonly stateMachine: OrchestratorStateMachine
  private readonly deduplicationFilter: DeduplicationFilter
  private readonly nothingNewDetector: NothingNewDetector
  private readonly promptInjector: SystemPromptInjector
  private readonly cooldownTimer: CooldownTimer
  private readonly logger

  constructor(config: Partial<AntiRepetitionConfig> = {}) {
    this.stateMachine = new OrchestratorStateMachine()
    this.deduplicationFilter = new DeduplicationFilter(config.deduplication)
    this.nothingNewDetector = new NothingNewDetector(config.nothingNew)
    this.promptInjector = new SystemPromptInjector()
    this.cooldownTimer = new CooldownTimer(config.cooldown)
    this.logger = createContextLogger({ agentName: "anti-repetition" })
  }

  /**
   * Process user input event
   */
  onUserInput(): void {
    this.stateMachine.transition({ type: "USER_INPUT" })
    this.nothingNewDetector.recordUserInput()
  }

  /**
   * Process task dispatch event
   */
  onTaskDispatched(taskId: string): void {
    this.stateMachine.transition({ type: "TASK_DISPATCHED", taskId })
  }

  /**
   * Process task completion event
   */
  onTaskCompleted(taskId: string): void {
    this.stateMachine.transition({ type: "TASK_COMPLETED", taskId })
    this.nothingNewDetector.recordTaskCompletion(taskId)
  }

  /**
   * Process task failure event
   */
  onTaskFailed(taskId: string): void {
    this.stateMachine.transition({ type: "TASK_FAILED", taskId })
    this.nothingNewDetector.recordTaskCompletion(taskId)
  }

  /**
   * Check if output should be allowed
   */
  shouldAllowOutput(output: string): OutputDecision {
    const state = this.stateMachine.getState()
    const informationScore = this.nothingNewDetector.getNewInformationScore()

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
        }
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
      }
    }

    // Check cooldown
    if (!this.cooldownTimer.canOutput(informationScore)) {
      return {
        allowed: false,
        reason: "Cooldown period active",
        state,
        informationScore,
        promptModified: false,
      }
    }

    // Output allowed
    return {
      allowed: true,
      reason: "Output allowed",
      state,
      informationScore,
      promptModified: false,
    }
  }

  /**
   * Record that output was generated
   */
  recordOutput(): void {
    this.stateMachine.transition({ type: "OUTPUT_GENERATED" })
    this.nothingNewDetector.recordOutput()
    this.cooldownTimer.recordOutput()
  }

  /**
   * Get system prompt with state-specific instructions
   */
  getSystemPrompt(basePrompt: string): string {
    const state = this.stateMachine.getState()
    return this.promptInjector.getPrompt(state, basePrompt)
  }

  /**
   * Check if system prompt was modified
   */
  isPromptModified(): boolean {
    return this.promptInjector.shouldInject(this.stateMachine.getState())
  }

  /**
   * Get current state
   */
  getState(): OrchestratorState {
    return this.stateMachine.getState()
  }

  /**
   * Get active task count
   */
  getActiveTaskCount(): number {
    return this.stateMachine.getActiveTaskCount()
  }

  /**
   * Reset all components
   */
  reset(): void {
    this.stateMachine.reset()
    this.deduplicationFilter.reset()
    this.nothingNewDetector.reset()
    this.cooldownTimer.reset()
    this.logger.info("Anti-repetition orchestrator reset")
  }
}

// ─── Factory Functions ──────────────────────────────────────────────────────────

/**
 * Create anti-repetition orchestrator with default config
 */
export function createAntiRepetitionOrchestrator(
  config?: Partial<AntiRepetitionConfig>,
): AntiRepetitionOrchestrator {
  return new AntiRepetitionOrchestrator(config)
}

/**
 * Create state machine
 */
export function createStateMachine(): OrchestratorStateMachine {
  return new OrchestratorStateMachine()
}

/**
 * Create deduplication filter
 */
export function createDeduplicationFilter(
  config?: Partial<DeduplicationConfig>,
): DeduplicationFilter {
  return new DeduplicationFilter(config)
}

/**
 * Create nothing new detector
 */
export function createNothingNewDetector(config?: Partial<NothingNewConfig>): NothingNewDetector {
  return new NothingNewDetector(config)
}

/**
 * Create cooldown timer
 */
export function createCooldownTimer(config?: Partial<CooldownConfig>): CooldownTimer {
  return new CooldownTimer(config)
}

// ─── Exports ────────────────────────────────────────────────────────────────────

export { STATE_PROMPTS, DEFAULT_DEDUP_CONFIG, DEFAULT_NOTHING_NEW_CONFIG, DEFAULT_COOLDOWN_CONFIG }

export type { OutputRecord, EventTracker }

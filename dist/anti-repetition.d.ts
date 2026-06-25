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
/**
 * Orchestrator states
 */
export type OrchestratorState = "IDLE" | "WORKING" | "WAITING";
/**
 * State transition events
 */
export type StateEvent = {
    type: "USER_INPUT";
} | {
    type: "TASK_DISPATCHED";
    taskId: string;
} | {
    type: "TASK_COMPLETED";
    taskId: string;
} | {
    type: "TASK_FAILED";
    taskId: string;
} | {
    type: "OUTPUT_GENERATED";
} | {
    type: "NOTHING_NEW";
} | {
    type: "COOLDOWN_EXPIRED";
};
/**
 * State machine for orchestrator behavior
 */
export declare class OrchestratorStateMachine {
    private state;
    private activeTasks;
    private readonly logger;
    constructor();
    /**
     * Get current state
     */
    getState(): OrchestratorState;
    /**
     * Get active task count
     */
    getActiveTaskCount(): number;
    /**
     * Process state transition
     */
    transition(event: StateEvent): OrchestratorState;
    /**
     * Check if orchestrator should be silent
     */
    shouldSilence(): boolean;
    /**
     * Reset state machine
     */
    reset(): void;
}
/**
 * Output record for deduplication
 */
interface OutputRecord {
    content: string;
    timestamp: number;
    fingerprint: string;
}
/**
 * Deduplication filter configuration
 */
export interface DeduplicationConfig {
    /** Number of recent outputs to compare against */
    historySize: number;
    /** Similarity threshold for considering outputs as duplicates (0-1) */
    similarityThreshold: number;
    /** Consecutive duplicate count before suppression */
    consecutiveThreshold: number;
}
declare const DEFAULT_DEDUP_CONFIG: DeduplicationConfig;
/**
 * Deduplication filter for output comparison
 */
export declare class DeduplicationFilter {
    private history;
    private consecutiveCount;
    private lastFingerprint;
    private readonly config;
    private readonly logger;
    constructor(config?: Partial<DeduplicationConfig>);
    /**
     * Check if output should be suppressed
     */
    shouldSuppress(output: string): boolean;
    /**
     * Compute fingerprint for output
     * Uses a simplified approach: normalize and extract key content
     */
    private computeFingerprint;
    /**
     * Reset filter state
     */
    reset(): void;
    /**
     * Get current consecutive duplicate count
     */
    getConsecutiveCount(): number;
}
/**
 * Event tracking for "nothing new" detection
 */
interface EventTracker {
    lastBackgroundTaskCompletion: number;
    lastUserInput: number;
    lastOutput: number;
    completedTaskIds: Set<string>;
    newInformationScore: number;
}
/**
 * Nothing New Detector configuration
 */
export interface NothingNewConfig {
    /** Minimum time between outputs (ms) */
    cooldownMs: number;
    /** Time window for "new information" check (ms) */
    informationWindowMs: number;
    /** Minimum new information score to allow output */
    minInformationScore: number;
}
declare const DEFAULT_NOTHING_NEW_CONFIG: NothingNewConfig;
/**
 * Detects when there's nothing new to report
 */
export declare class NothingNewDetector {
    private tracker;
    private readonly config;
    private readonly logger;
    constructor(config?: Partial<NothingNewConfig>);
    /**
     * Record background task completion
     */
    recordTaskCompletion(taskId: string): void;
    /**
     * Record user input
     */
    recordUserInput(): void;
    /**
     * Record output generation
     */
    recordOutput(): void;
    /**
     * Check if there's anything new to report
     */
    hasNewInformation(): boolean;
    /**
     * Get current new information score
     */
    getNewInformationScore(): number;
    /**
     * Check for new information since last check
     */
    private checkNewInformation;
    /**
     * Reset detector state
     */
    reset(): void;
    /**
     * Create empty tracker
     */
    private createEmptyTracker;
}
/**
 * System prompt templates for different states
 */
declare const STATE_PROMPTS: Record<OrchestratorState, string>;
/**
 * Injects state-specific instructions into system prompt
 */
export declare class SystemPromptInjector {
    private readonly logger;
    constructor();
    /**
     * Get system prompt with state-specific instructions
     */
    getPrompt(state: OrchestratorState, basePrompt: string): string;
    /**
     * Check if state requires prompt injection
     */
    shouldInject(state: OrchestratorState): boolean;
}
/**
 * Cooldown timer configuration
 */
export interface CooldownConfig {
    /** Minimum time between outputs (ms) - hard suppression */
    minIntervalMs: number;
    /** Soft cooldown window (ms) - requires high information score */
    softCooldownMs: number;
    /** Minimum information score during soft cooldown */
    softCooldownMinScore: number;
}
declare const DEFAULT_COOLDOWN_CONFIG: CooldownConfig;
/**
 * Cooldown timer for output throttling
 */
export declare class CooldownTimer {
    private lastOutputTime;
    private readonly config;
    private readonly logger;
    constructor(config?: Partial<CooldownConfig>);
    /**
     * Check if output is allowed
     */
    canOutput(informationScore: number): boolean;
    /**
     * Record output time
     */
    recordOutput(): void;
    /**
     * Get time since last output
     */
    getTimeSinceLastOutput(): number;
    /**
     * Reset timer
     */
    reset(): void;
}
/**
 * Configuration for the anti-repetition mechanism
 */
export interface AntiRepetitionConfig {
    deduplication: Partial<DeduplicationConfig>;
    nothingNew: Partial<NothingNewConfig>;
    cooldown: Partial<CooldownConfig>;
}
/**
 * Output decision
 */
export interface OutputDecision {
    /** Whether output should be allowed */
    allowed: boolean;
    /** Reason for the decision */
    reason: string;
    /** Current orchestrator state */
    state: OrchestratorState;
    /** New information score (0-1) */
    informationScore: number;
    /** Whether system prompt was modified */
    promptModified: boolean;
}
/**
 * Main anti-repetition orchestrator
 *
 * Combines all components into a unified middleware
 */
export declare class AntiRepetitionOrchestrator {
    private readonly stateMachine;
    private readonly deduplicationFilter;
    private readonly nothingNewDetector;
    private readonly promptInjector;
    private readonly cooldownTimer;
    private readonly logger;
    constructor(config?: Partial<AntiRepetitionConfig>);
    /**
     * Process user input event
     */
    onUserInput(): void;
    /**
     * Process task dispatch event
     */
    onTaskDispatched(taskId: string): void;
    /**
     * Process task completion event
     */
    onTaskCompleted(taskId: string): void;
    /**
     * Process task failure event
     */
    onTaskFailed(taskId: string): void;
    /**
     * Check if output should be allowed
     */
    shouldAllowOutput(output: string): OutputDecision;
    /**
     * Record that output was generated
     */
    recordOutput(): void;
    /**
     * Get system prompt with state-specific instructions
     */
    getSystemPrompt(basePrompt: string): string;
    /**
     * Check if system prompt was modified
     */
    isPromptModified(): boolean;
    /**
     * Get current state
     */
    getState(): OrchestratorState;
    /**
     * Get active task count
     */
    getActiveTaskCount(): number;
    /**
     * Reset all components
     */
    reset(): void;
}
/**
 * Create anti-repetition orchestrator with default config
 */
export declare function createAntiRepetitionOrchestrator(config?: Partial<AntiRepetitionConfig>): AntiRepetitionOrchestrator;
/**
 * Create state machine
 */
export declare function createStateMachine(): OrchestratorStateMachine;
/**
 * Create deduplication filter
 */
export declare function createDeduplicationFilter(config?: Partial<DeduplicationConfig>): DeduplicationFilter;
/**
 * Create nothing new detector
 */
export declare function createNothingNewDetector(config?: Partial<NothingNewConfig>): NothingNewDetector;
/**
 * Create cooldown timer
 */
export declare function createCooldownTimer(config?: Partial<CooldownConfig>): CooldownTimer;
export { STATE_PROMPTS, DEFAULT_DEDUP_CONFIG, DEFAULT_NOTHING_NEW_CONFIG, DEFAULT_COOLDOWN_CONFIG };
export type { OutputRecord, EventTracker };
//# sourceMappingURL=anti-repetition.d.ts.map
import { spawn, type ChildProcess } from "node:child_process"
import { EventEmitter } from "node:events"
import { createContextLogger } from "./logger"

/**
 * 语音识别服务接口 - 封装 python-services/voice_service
 */
export interface VoiceServiceConfig {
  pythonPath?: string
  scriptPath?: string
  apiKey?: string
}

export interface RecognitionResult {
  text: string
  isFinal: boolean
  confidence?: number
}

export class VoiceService extends EventEmitter {
  private pythonPath: string
  private scriptPath: string
  private process: ChildProcess | null = null
  private logger = createContextLogger({ agentName: "voice-service" })
  private apiKey: string | undefined
  private autoRestart = true

  constructor(config: VoiceServiceConfig = {}) {
    super()
    this.pythonPath = config.pythonPath ?? "python3"
    this.scriptPath = config.scriptPath ?? "python-services/voice_service/main.py"
    this.apiKey = config.apiKey
  }

  async start(): Promise<void> {
    if (this.process) return
    this.process = spawn(this.pythonPath, [this.scriptPath], {
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env, ...(this.apiKey ? { DASHSCOPE_API_KEY: this.apiKey } : {}) },
    })
    this.process.stdout?.on("data", (data: Buffer) => {
      const text = data.toString().trim()
      if (text) {
        this.emit("result", { text, isFinal: true } as RecognitionResult)
      }
    })
    this.process.stderr?.on("data", (data: Buffer) => {
      this.logger.warn({ stderr: data.toString() }, "语音服务stderr")
    })
    this.process.on("exit", (code) => {
      this.logger.info({ exitCode: code }, "语音服务已退出")
      this.process = null
      this.emit("stopped")
      if (this.autoRestart) {
        setTimeout(() => {
          this.start().catch((err) => this.logger.error({ err }, "语音服务自动重连失败"))
        }, 1000)
      }
    })
  }

  async stop(): Promise<void> {
    if (!this.process) return
    this.autoRestart = false
    this.process.kill("SIGTERM")
    this.process = null
  }

  public sendAudio(audioData: Buffer): void {
    if (!this.process || !this.process.stdin) {
      this.logger.warn("语音服务未运行，无法发送音频")
      return
    }
    this.process.stdin.write(audioData)
  }

  isRunning(): boolean {
    return this.process !== null && this.process.exitCode === null
  }
}

export function createVoiceService(config?: VoiceServiceConfig): VoiceService {
  return new VoiceService(config)
}

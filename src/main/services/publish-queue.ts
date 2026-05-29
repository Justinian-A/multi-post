import { EventEmitter } from 'events'
import { databaseService, PublishRecord } from './database'
import { playwrightService } from './playwright'
import { ZhihuAutomation } from './zhihu-automation'
import { WechatAutomation } from './wechat-automation'
import { BilibiliAutomation } from './bilibili-automation'
import { XiaohongshuAutomation } from './xiaohongshu-automation'

export interface QueueTask {
  id: string
  draftId: number
  title: string
  content: string
  platforms: string[]
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
  results: Record<string, { success: boolean; error?: string; postUrl?: string }>
  createdAt: Date
  startedAt?: Date
  completedAt?: Date
}

export type QueueEventType = 'task-added' | 'task-started' | 'task-completed' | 'task-failed' | 'platform-completed' | 'queue-empty'

/**
 * 发布任务队列
 */
export class PublishQueue extends EventEmitter {
  private queue: QueueTask[] = []
  private isProcessing = false
  private maxConcurrent = 1 // 同时处理的任务数
  private currentTask: QueueTask | null = null

  constructor() {
    super()
  }

  /**
   * 添加任务到队列
   */
  addTask(draftId: number, title: string, content: string, platforms: string[]): QueueTask {
    const task: QueueTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      draftId,
      title,
      content,
      platforms,
      status: 'pending',
      results: {},
      createdAt: new Date()
    }

    this.queue.push(task)
    this.emit('task-added', task)

    // 自动开始处理
    this.processNext()

    return task
  }

  /**
   * 取消任务
   */
  cancelTask(taskId: string): boolean {
    const task = this.queue.find(t => t.id === taskId)
    if (task && task.status === 'pending') {
      task.status = 'cancelled'
      this.queue = this.queue.filter(t => t.id !== taskId)
      return true
    }
    return false
  }

  /**
   * 获取队列状态
   */
  getQueueStatus(): { pending: number; running: number; completed: number; failed: number } {
    return {
      pending: this.queue.filter(t => t.status === 'pending').length,
      running: this.queue.filter(t => t.status === 'running').length,
      completed: this.queue.filter(t => t.status === 'completed').length,
      failed: this.queue.filter(t => t.status === 'failed').length
    }
  }

  /**
   * 获取所有任务
   */
  getAllTasks(): QueueTask[] {
    return [...this.queue]
  }

  /**
   * 获取当前任务
   */
  getCurrentTask(): QueueTask | null {
    return this.currentTask
  }

  /**
   * 处理下一个任务
   */
  private async processNext(): Promise<void> {
    if (this.isProcessing) return

    const nextTask = this.queue.find(t => t.status === 'pending')
    if (!nextTask) {
      this.emit('queue-empty')
      return
    }

    this.isProcessing = true
    this.currentTask = nextTask
    nextTask.status = 'running'
    nextTask.startedAt = new Date()
    this.emit('task-started', nextTask)

    try {
      await this.executeTask(nextTask)
      nextTask.status = 'completed'
      nextTask.completedAt = new Date()
      this.emit('task-completed', nextTask)
    } catch (error: any) {
      nextTask.status = 'failed'
      nextTask.completedAt = new Date()
      this.emit('task-failed', nextTask, error.message)
    } finally {
      this.isProcessing = false
      this.currentTask = null

      // 从队列中移除已完成的任务
      this.queue = this.queue.filter(t => t.id !== nextTask.id)

      // 处理下一个任务
      this.processNext()
    }
  }

  /**
   * 执行任务
   */
  private async executeTask(task: QueueTask): Promise<void> {
    for (const platform of task.platforms) {
      try {
        const result = await this.publishToPlatform(platform, task.title, task.content)
        task.results[platform] = result
        this.emit('platform-completed', task, platform, result)

        // 保存发布记录
        databaseService.createPublishRecord({
          draftId: task.draftId,
          title: task.title,
          platform,
          status: result.success ? 'success' : 'failed',
          postUrl: result.postUrl,
          error: result.error
        })
      } catch (error: any) {
        task.results[platform] = { success: false, error: error.message }
        this.emit('platform-completed', task, platform, { success: false, error: error.message })

        // 保存失败记录
        databaseService.createPublishRecord({
          draftId: task.draftId,
          title: task.title,
          platform,
          status: 'failed',
          error: error.message
        })
      }
    }

    // 检查是否所有平台都失败
    const allFailed = Object.values(task.results).every(r => !r.success)
    if (allFailed) {
      throw new Error('All platforms failed')
    }
  }

  /**
   * 发布到指定平台
   */
  private async publishToPlatform(platform: string, title: string, content: string): Promise<{ success: boolean; error?: string; postUrl?: string }> {
    const session = await playwrightService.getSession(platform)

    switch (platform) {
      case 'zhihu': {
        const automation = new ZhihuAutomation(session.page)
        return await automation.publishArticle(title, content)
      }
      case 'wechat': {
        const automation = new WechatAutomation(session.page)
        return await automation.publishArticle(title, content)
      }
      case 'bilibili': {
        const automation = new BilibiliAutomation(session.page)
        return await automation.publishDynamic(content)
      }
      case 'xiaohongshu': {
        const automation = new XiaohongshuAutomation(session.page)
        return await automation.publishNote(title, content)
      }
      default:
        return { success: false, error: `Platform ${platform} not supported` }
    }
  }

  /**
   * 清空队列
   */
  clear(): void {
    this.queue = []
    this.emit('queue-empty')
  }
}

// 导出单例
export const publishQueue = new PublishQueue()

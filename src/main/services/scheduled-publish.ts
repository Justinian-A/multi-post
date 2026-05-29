import { databaseService, ScheduledTask } from './database'
import { playwrightService } from './playwright'
import { ZhihuAutomation } from './zhihu-automation'

export type ScheduledTaskStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'

/**
 * 定时发布服务
 */
export class ScheduledPublishService {
  private checkInterval: NodeJS.Timeout | null = null
  private isRunning = false

  /**
   * 启动定时任务检查
   */
  start(): void {
    if (this.isRunning) return

    this.isRunning = true
    // 每分钟检查一次待执行的任务
    this.checkInterval = setInterval(() => {
      this.checkAndExecuteTasks()
    }, 60 * 1000)

    // 启动时立即检查一次
    this.checkAndExecuteTasks()
    console.log('Scheduled publish service started')
  }

  /**
   * 停止定时任务检查
   */
  stop(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval)
      this.checkInterval = null
    }
    this.isRunning = false
    console.log('Scheduled publish service stopped')
  }

  /**
   * 检查并执行待执行的任务
   */
  private async checkAndExecuteTasks(): Promise<void> {
    try {
      const pendingTasks = databaseService.getPendingScheduledTasks()
      console.log(`Found ${pendingTasks.length} pending scheduled tasks`)

      for (const task of pendingTasks) {
        await this.executeTask(task)
      }
    } catch (error) {
      console.error('Error checking scheduled tasks:', error)
    }
  }

  /**
   * 执行定时任务
   */
  private async executeTask(task: ScheduledTask): Promise<void> {
    console.log(`Executing scheduled task: ${task.id} - ${task.title}`)

    // 更新状态为运行中
    databaseService.updateScheduledTaskStatus(task.id, 'running')

    try {
      // 获取草稿内容
      const draft = databaseService.getDraft(task.draftId)
      if (!draft) {
        throw new Error(`Draft not found: ${task.draftId}`)
      }

      const platforms = JSON.parse(task.platforms) as string[]
      const results: Record<string, { success: boolean; error?: string }> = {}

      // 逐个平台发布
      for (const platform of platforms) {
        try {
          const success = await this.publishToPlatform(platform, draft.title, draft.content)
          results[platform] = { success }
        } catch (error: any) {
          results[platform] = { success: false, error: error.message }
        }
      }

      // 检查是否所有平台都成功
      const allSuccess = Object.values(results).every(r => r.success)
      const resultStr = JSON.stringify(results)

      // 更新任务状态
      databaseService.updateScheduledTaskStatus(
        task.id,
        allSuccess ? 'completed' : 'failed',
        resultStr
      )

      console.log(`Scheduled task ${task.id} completed:`, results)
    } catch (error: any) {
      console.error(`Scheduled task ${task.id} failed:`, error)
      databaseService.updateScheduledTaskStatus(task.id, 'failed', error.message)
    }
  }

  /**
   * 发布到指定平台
   */
  private async publishToPlatform(platform: string, title: string, content: string): Promise<boolean> {
    switch (platform) {
      case 'zhihu':
        return this.publishToZhihu(title, content)
      default:
        console.warn(`Platform ${platform} not supported for scheduled publish`)
        return false
    }
  }

  /**
   * 发布到知乎
   */
  private async publishToZhihu(title: string, content: string): Promise<boolean> {
    try {
      const session = await playwrightService.getSession('zhihu')
      const automation = new ZhihuAutomation(session.page)
      const result = await automation.publishArticle(title, content)
      return result.success
    } catch (error) {
      console.error('Failed to publish to Zhihu:', error)
      return false
    }
  }

  /**
   * 创建定时任务
   */
  createTask(draftId: number, title: string, platforms: string[], scheduledAt: Date): ScheduledTask {
    return databaseService.createScheduledTask({
      draftId,
      title,
      platforms: JSON.stringify(platforms),
      scheduledAt: scheduledAt.toISOString()
    })
  }

  /**
   * 取消定时任务
   */
  cancelTask(taskId: number): boolean {
    return databaseService.cancelScheduledTask(taskId)
  }

  /**
   * 删除定时任务
   */
  deleteTask(taskId: number): boolean {
    return databaseService.deleteScheduledTask(taskId)
  }

  /**
   * 获取所有定时任务
   */
  getAllTasks(limit?: number, offset?: number): ScheduledTask[] {
    return databaseService.getAllScheduledTasks(limit, offset)
  }

  /**
   * 获取任务状态
   */
  getTaskStatus(taskId: number): ScheduledTask | null {
    return databaseService.getScheduledTask(taskId)
  }
}

// 导出单例
export const scheduledPublishService = new ScheduledPublishService()

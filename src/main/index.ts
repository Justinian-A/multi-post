import { app, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'
import { playwrightService } from './services/playwright'
import { ZhihuAutomation } from './services/zhihu-automation'
import { WechatAutomation } from './services/wechat-automation'
import { BilibiliAutomation } from './services/bilibili-automation'
import { XiaohongshuAutomation } from './services/xiaohongshu-automation'
import { databaseService } from './services/database'
import { scheduledPublishService } from './services/scheduled-publish'
import { publishQueue } from './services/publish-queue'

let mainWindow: BrowserWindow | null = null
let zhihuAutomation: ZhihuAutomation | null = null
let wechatAutomation: WechatAutomation | null = null
let bilibiliAutomation: BilibiliAutomation | null = null
let xiaohongshuAutomation: XiaohongshuAutomation | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 800,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  // 初始化数据库
  databaseService.initialize()

  // 启动定时发布服务
  scheduledPublishService.start()

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// 清理资源
app.on('before-quit', async () => {
  scheduledPublishService.stop()
  await playwrightService.closeAllSessions()
  databaseService.close()
})

// IPC handlers for platform operations
ipcMain.handle('get-platform-info', () => {
  return {
    platform: process.platform,
    arch: process.arch
  }
})

// Playwright 相关 IPC handlers
ipcMain.handle('playwright:check-login', async (_event, platform: string) => {
  try {
    return await playwrightService.checkLoginStatus(platform)
  } catch (error: any) {
    return false
  }
})

ipcMain.handle('playwright:open-login', async (_event, platform: string) => {
  try {
    await playwrightService.openLoginPage(platform)
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('playwright:wait-for-login', async (_event, platform: string, timeout?: number) => {
  try {
    return await playwrightService.waitForLogin(platform, timeout)
  } catch (error: any) {
    return { success: false, platform, error: error.message }
  }
})

ipcMain.handle('playwright:get-session-info', () => {
  return playwrightService.getSessionInfo()
})

ipcMain.handle('playwright:close-session', async (_event, platform: string) => {
  try {
    await playwrightService.closeSession(platform)
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

// 知乎发布 IPC handler
ipcMain.handle('zhihu:publish', async (_event, content: { title: string; body: string; columnId?: string }) => {
  try {
    const session = await playwrightService.getSession('zhihu')
    if (!zhihuAutomation) {
      zhihuAutomation = new ZhihuAutomation(session.page)
    }
    return await zhihuAutomation.publishArticle(content.title, content.body, content.columnId)
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

// 微信公众号发布 IPC handler
ipcMain.handle('wechat:publish', async (_event, content: { title: string; body: string; digest?: string }) => {
  try {
    const session = await playwrightService.getSession('wechat')
    if (!wechatAutomation) {
      wechatAutomation = new WechatAutomation(session.page)
    }
    return await wechatAutomation.publishArticle(content.title, content.body, content.digest)
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

// B站发布 IPC handler
ipcMain.handle('bilibili:publish', async (_event, content: { title: string; body: string; type?: 'dynamic' | 'article' }) => {
  try {
    const session = await playwrightService.getSession('bilibili')
    if (!bilibiliAutomation) {
      bilibiliAutomation = new BilibiliAutomation(session.page)
    }
    if (content.type === 'article') {
      return await bilibiliAutomation.publishArticle(content.title, content.body)
    } else {
      return await bilibiliAutomation.publishDynamic(content.body)
    }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

// 小红书发布 IPC handler
ipcMain.handle('xiaohongshu:publish', async (_event, content: { title: string; body: string; images?: string[] }) => {
  try {
    const session = await playwrightService.getSession('xiaohongshu')
    if (!xiaohongshuAutomation) {
      xiaohongshuAutomation = new XiaohongshuAutomation(session.page)
    }
    return await xiaohongshuAutomation.publishNote(content.title, content.body, content.images)
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

// ==================== 草稿相关 IPC handlers ====================

ipcMain.handle('draft:save', (_event, draft: { title: string; content: string; tags: string; platforms: string; coverUrl?: string }) => {
  try {
    return { success: true, data: databaseService.saveDraft(draft) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('draft:update', (_event, id: number, draft: Partial<{ title: string; content: string; tags: string; platforms: string; coverUrl?: string }>) => {
  try {
    return { success: true, data: databaseService.updateDraft(id, draft) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('draft:get', (_event, id: number) => {
  try {
    return { success: true, data: databaseService.getDraft(id) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('draft:get-all', (_event, limit?: number, offset?: number) => {
  try {
    return { success: true, data: databaseService.getAllDrafts(limit, offset) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('draft:delete', (_event, id: number) => {
  try {
    return { success: true, data: databaseService.deleteDraft(id) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('draft:search', (_event, keyword: string) => {
  try {
    return { success: true, data: databaseService.searchDrafts(keyword) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

// ==================== 发布记录相关 IPC handlers ====================

ipcMain.handle('publish:create', (_event, record: { draftId?: number; title: string; platform: string; status: string; postUrl?: string; error?: string }) => {
  try {
    return { success: true, data: databaseService.createPublishRecord(record) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('publish:update', (_event, id: number, record: Partial<{ status: string; postUrl?: string; error?: string }>) => {
  try {
    return { success: true, data: databaseService.updatePublishRecord(id, record) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('publish:get-all', (_event, limit?: number, offset?: number) => {
  try {
    return { success: true, data: databaseService.getAllPublishRecords(limit, offset) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('publish:get-by-platform', (_event, platform: string, limit?: number) => {
  try {
    return { success: true, data: databaseService.getPublishRecordsByPlatform(platform, limit) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('publish:delete', (_event, id: number) => {
  try {
    return { success: true, data: databaseService.deletePublishRecord(id) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('publish:stats', () => {
  try {
    return { success: true, data: databaseService.getPublishStats() }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

// ==================== 定时任务相关 IPC handlers ====================

ipcMain.handle('scheduled:create', (_event, task: { draftId: number; title: string; platforms: string[]; scheduledAt: string }) => {
  try {
    const scheduledAt = new Date(task.scheduledAt)
    return { success: true, data: scheduledPublishService.createTask(task.draftId, task.title, task.platforms, scheduledAt) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('scheduled:get-all', (_event, limit?: number, offset?: number) => {
  try {
    return { success: true, data: scheduledPublishService.getAllTasks(limit, offset) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('scheduled:cancel', (_event, taskId: number) => {
  try {
    return { success: scheduledPublishService.cancelTask(taskId) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('scheduled:delete', (_event, taskId: number) => {
  try {
    return { success: scheduledPublishService.deleteTask(taskId) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('scheduled:get-status', (_event, taskId: number) => {
  try {
    return { success: true, data: scheduledPublishService.getTaskStatus(taskId) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

// ==================== 发布队列相关 IPC handlers ====================

ipcMain.handle('queue:add', (_event, task: { draftId: number; title: string; content: string; platforms: string[] }) => {
  try {
    const result = publishQueue.addTask(task.draftId, task.title, task.content, task.platforms)
    return { success: true, data: result }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('queue:cancel', (_event, taskId: string) => {
  try {
    return { success: publishQueue.cancelTask(taskId) }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('queue:status', () => {
  try {
    return { success: true, data: publishQueue.getQueueStatus() }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('queue:all-tasks', () => {
  try {
    return { success: true, data: publishQueue.getAllTasks() }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('queue:current-task', () => {
  try {
    return { success: true, data: publishQueue.getCurrentTask() }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

ipcMain.handle('queue:clear', () => {
  try {
    publishQueue.clear()
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
})

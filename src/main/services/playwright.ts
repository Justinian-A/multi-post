import { Browser, BrowserContext, Page, chromium } from 'playwright'
import { join } from 'path'
import { app } from 'electron'

export interface BrowserSession {
  id: string
  platform: string
  browser: Browser
  context: BrowserContext
  page: Page
  createdAt: Date
  lastUsedAt: Date
}

export interface LoginResult {
  success: boolean
  platform: string
  username?: string
  error?: string
}

/**
 * Playwright 浏览器服务管理器
 * 负责管理浏览器实例和页面操作
 */
export class PlaywrightService {
  private sessions: Map<string, BrowserSession> = new Map()
  private userDataDir: string

  constructor() {
    this.userDataDir = join(app.getPath('userData'), 'browser-data')
  }

  /**
   * 获取或创建浏览器会话
   */
  async getSession(platform: string, headless = false): Promise<BrowserSession> {
    const existingSession = this.sessions.get(platform)
    if (existingSession) {
      existingSession.lastUsedAt = new Date()
      return existingSession
    }

    return this.createSession(platform, headless)
  }

  /**
   * 创建新的浏览器会话
   */
  async createSession(platform: string, headless = false): Promise<BrowserSession> {
    const browser = await chromium.launch({
      headless,
      args: ['--disable-blink-features=AutomationControlled']
    })

    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      storageState: await this.loadStorageState(platform)
    })

    const page = await context.newPage()

    const session: BrowserSession = {
      id: `${platform}-${Date.now()}`,
      platform,
      browser,
      context,
      page,
      createdAt: new Date(),
      lastUsedAt: new Date()
    }

    this.sessions.set(platform, session)
    return session
  }

  /**
   * 关闭浏览器会话
   */
  async closeSession(platform: string): Promise<void> {
    const session = this.sessions.get(platform)
    if (session) {
      await this.saveStorageState(platform, session.context)
      await session.browser.close()
      this.sessions.delete(platform)
    }
  }

  /**
   * 关闭所有会话
   */
  async closeAllSessions(): Promise<void> {
    for (const [platform] of this.sessions) {
      await this.closeSession(platform)
    }
  }

  /**
   * 保存登录状态
   */
  private async saveStorageState(platform: string, context: BrowserContext): Promise<void> {
    try {
      const state = await context.storageState()
      const fs = await import('fs')
      const statePath = join(this.userDataDir, `${platform}-state.json`)

      // 确保目录存在
      const dir = join(this.userDataDir)
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }

      fs.writeFileSync(statePath, JSON.stringify(state, null, 2))
    } catch (error) {
      console.error(`Failed to save storage state for ${platform}:`, error)
    }
  }

  /**
   * 加载登录状态
   */
  private async loadStorageState(platform: string): Promise<string | undefined> {
    try {
      const fs = await import('fs')
      const statePath = join(this.userDataDir, `${platform}-state.json`)

      if (fs.existsSync(statePath)) {
        return statePath
      }
    } catch (error) {
      console.error(`Failed to load storage state for ${platform}:`, error)
    }
    return undefined
  }

  /**
   * 检查登录状态
   */
  async checkLoginStatus(platform: string): Promise<boolean> {
    const session = this.sessions.get(platform)
    if (!session) {
      return false
    }

    // 各平台不同的登录检查逻辑
    switch (platform) {
      case 'zhihu':
        return this.checkZhihuLogin(session)
      case 'wechat':
        return this.checkWechatLogin(session)
      case 'bilibili':
        return this.checkBilibiliLogin(session)
      case 'xiaohongshu':
        return this.checkXiaohongshuLogin(session)
      default:
        return false
    }
  }

  /**
   * 检查知乎登录状态
   */
  private async checkZhihuLogin(session: BrowserSession): Promise<boolean> {
    try {
      await session.page.goto('https://www.zhihu.com', { waitUntil: 'domcontentloaded', timeout: 10000 })
      // 检查是否有登录按钮
      const loginButton = await session.page.$('button:has-text("登录")')
      return !loginButton
    } catch {
      return false
    }
  }

  /**
   * 检查微信登录状态
   */
  private async checkWechatLogin(session: BrowserSession): Promise<boolean> {
    try {
      await session.page.goto('https://mp.weixin.qq.com', { waitUntil: 'domcontentloaded', timeout: 10000 })
      // 检查是否跳转到登录页
      return !session.page.url().includes('login')
    } catch {
      return false
    }
  }

  /**
   * 检查B站登录状态
   */
  private async checkBilibiliLogin(session: BrowserSession): Promise<boolean> {
    try {
      await session.page.goto('https://www.bilibili.com', { waitUntil: 'domcontentloaded', timeout: 10000 })
      // 检查是否有登录按钮
      const loginButton = await session.page.$('.login-btn')
      return !loginButton
    } catch {
      return false
    }
  }

  /**
   * 检查小红书登录状态
   */
  private async checkXiaohongshuLogin(session: BrowserSession): Promise<boolean> {
    try {
      await session.page.goto('https://www.xiaohongshu.com', { waitUntil: 'domcontentloaded', timeout: 10000 })
      // 检查是否有登录按钮
      const loginButton = await session.page.$('.login-btn')
      return !loginButton
    } catch {
      return false
    }
  }

  /**
   * 打开登录页面
   */
  async openLoginPage(platform: string): Promise<void> {
    const session = await this.getSession(platform, false)

    switch (platform) {
      case 'zhihu':
        await session.page.goto('https://www.zhihu.com/signin')
        break
      case 'wechat':
        await session.page.goto('https://mp.weixin.qq.com')
        break
      case 'bilibili':
        await session.page.goto('https://passport.bilibili.com/login')
        break
      case 'xiaohongshu':
        await session.page.goto('https://www.xiaohongshu.com')
        break
    }
  }

  /**
   * 等待用户登录完成
   */
  async waitForLogin(platform: string, timeout = 120000): Promise<LoginResult> {
    const session = this.sessions.get(platform)
    if (!session) {
      return { success: false, platform, error: 'Session not found' }
    }

    try {
      // 等待登录成功（根据各平台特点判断）
      await session.page.waitForFunction(
        (platform) => {
          switch (platform) {
            case 'zhihu':
              return !document.querySelector('button:has-text("登录")')
            case 'bilibili':
              return !document.querySelector('.login-btn')
            default:
              return true
          }
        },
        platform,
        { timeout }
      )

      // 保存登录状态
      await this.saveStorageState(platform, session.context)

      return { success: true, platform }
    } catch (error: any) {
      return { success: false, platform, error: error.message }
    }
  }

  /**
   * 获取会话信息
   */
  getSessionInfo(): Array<{ platform: string; createdAt: Date; lastUsedAt: Date }> {
    return Array.from(this.sessions.entries()).map(([platform, session]) => ({
      platform,
      createdAt: session.createdAt,
      lastUsedAt: session.lastUsedAt
    }))
  }
}

// 导出单例
export const playwrightService = new PlaywrightService()

import { Page } from 'playwright'

export interface XiaohongshuLoginResult {
  success: boolean
  username?: string
  error?: string
}

export interface XiaohongshuPublishResult {
  success: boolean
  postUrl?: string
  error?: string
}

/**
 * 小红书浏览器自动化
 */
export class XiaohongshuAutomation {
  private page: Page | null = null

  constructor(page: Page) {
    this.page = page
  }

  /**
   * 检查登录状态
   */
  async checkLoginStatus(): Promise<boolean> {
    if (!this.page) return false

    try {
      await this.page.goto('https://www.xiaohongshu.com', {
        waitUntil: 'domcontentloaded',
        timeout: 15000
      })

      // 检查是否有登录按钮
      const loginButton = await this.page.$('.login-btn')
      return !loginButton
    } catch {
      return false
    }
  }

  /**
   * 打开登录页面
   */
  async openLoginPage(): Promise<void> {
    if (!this.page) throw new Error('Page not initialized')

    await this.page.goto('https://www.xiaohongshu.com', {
      waitUntil: 'domcontentloaded'
    })
  }

  /**
   * 等待登录完成
   */
  async waitForLogin(timeout = 120000): Promise<XiaohongshuLoginResult> {
    if (!this.page) {
      return { success: false, error: 'Page not initialized' }
    }

    try {
      // 等待登录成功（根据页面变化判断）
      await this.page.waitForFunction(
        () => !document.querySelector('.login-btn'),
        { timeout }
      )

      // 获取用户名
      const username = await this.page.$eval(
        '.user-name',
        (el) => el.textContent?.trim() || ''
      ).catch(() => '')

      return { success: true, username }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  /**
   * 发布图文笔记
   */
  async publishNote(title: string, content: string, images?: string[]): Promise<XiaohongshuPublishResult> {
    if (!this.page) {
      return { success: false, error: 'Page not initialized' }
    }

    try {
      // 1. 导航到发布页面
      await this.page.goto('https://creator.xiaohongshu.com/publish/publish', {
        waitUntil: 'domcontentloaded'
      })

      // 2. 等待编辑器加载
      await this.page.waitForSelector('.publish-container', { timeout: 10000 })

      // 3. 选择图文模式
      await this.page.click('button:has-text("图文")')

      // 4. 上传图片（如果有）
      if (images && images.length > 0) {
        // TODO: 实现图片上传
      }

      // 5. 输入标题
      await this.page.fill('.title-input input', title.substring(0, 20))

      // 6. 输入内容
      await this.page.fill('.content-input', this.stripHtml(content))

      // 7. 等待内容保存
      await this.page.waitForTimeout(1000)

      // 8. 点击发布按钮
      await this.page.click('button:has-text("发布")')

      // 9. 等待发布成功
      await this.page.waitForTimeout(3000)

      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  /**
   * 获取用户信息
   */
  async getUserInfo(): Promise<{ username: string; avatar: string } | null> {
    if (!this.page) return null

    try {
      const username = await this.page.$eval(
        '.user-name',
        (el) => el.textContent?.trim() || ''
      )

      const avatar = await this.page.$eval(
        '.user-avatar img',
        (el) => el.getAttribute('src') || ''
      )

      return { username, avatar }
    } catch {
      return null
    }
  }

  /**
   * 去除HTML标签
   */
  private stripHtml(html: string): string {
    return html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<\/div>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  }
}

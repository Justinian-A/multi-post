import { Page } from 'playwright'

export interface BilibiliLoginResult {
  success: boolean
  username?: string
  error?: string
}

export interface BilibiliPublishResult {
  success: boolean
  postUrl?: string
  error?: string
}

/**
 * B站浏览器自动化
 */
export class BilibiliAutomation {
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
      await this.page.goto('https://www.bilibili.com', {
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

    await this.page.goto('https://passport.bilibili.com/login', {
      waitUntil: 'domcontentloaded'
    })
  }

  /**
   * 等待登录完成
   */
  async waitForLogin(timeout = 120000): Promise<BilibiliLoginResult> {
    if (!this.page) {
      return { success: false, error: 'Page not initialized' }
    }

    try {
      // 等待页面跳转到首页
      await this.page.waitForURL('https://www.bilibili.com/', { timeout })

      // 获取用户名
      const username = await this.page.$eval(
        '.header-entry-avatar',
        (el) => el.getAttribute('alt') || ''
      ).catch(() => '')

      return { success: true, username }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  /**
   * 发布动态
   */
  async publishDynamic(content: string, images?: string[]): Promise<BilibiliPublishResult> {
    if (!this.page) {
      return { success: false, error: 'Page not initialized' }
    }

    try {
      // 1. 导航到动态发布页面
      await this.page.goto('https://t.bilibili.com', { waitUntil: 'domcontentloaded' })

      // 2. 等待编辑器加载
      await this.page.waitForSelector('.post-card-input', { timeout: 10000 })

      // 3. 输入内容
      await this.page.fill('.post-card-input', this.stripHtml(content))

      // 4. 如果有图片，上传图片
      if (images && images.length > 0) {
        // TODO: 实现图片上传
      }

      // 5. 点击发布按钮
      await this.page.click('button:has-text("发布")')

      // 6. 等待发布成功
      await this.page.waitForTimeout(2000)

      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  /**
   * 发布专栏文章
   */
  async publishArticle(title: string, content: string): Promise<BilibiliPublishResult> {
    if (!this.page) {
      return { success: false, error: 'Page not initialized' }
    }

    try {
      // 1. 导航到专栏编辑页面
      await this.page.goto('https://member.bilibili.com/platform/upload/text/edit', {
        waitUntil: 'domcontentloaded'
      })

      // 2. 等待编辑器加载
      await this.page.waitForSelector('.article-title', { timeout: 10000 })

      // 3. 输入标题
      await this.page.fill('.article-title input', title)

      // 4. 输入内容
      // 点击编辑器区域
      await this.page.click('.article-content')

      // 清空现有内容
      await this.page.keyboard.press('Control+A')
      await this.page.keyboard.press('Delete')

      // 输入新内容
      await this.page.keyboard.type(this.stripHtml(content))

      // 5. 等待内容保存
      await this.page.waitForTimeout(2000)

      // 6. 点击提交按钮
      await this.page.click('button:has-text("提交文章")')

      // 7. 等待提交成功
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
        '.header-entry-avatar',
        (el) => el.getAttribute('alt') || ''
      )

      const avatar = await this.page.$eval(
        '.header-entry-avatar',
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

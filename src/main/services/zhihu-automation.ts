import { Page } from 'playwright'

export interface ZhihuLoginResult {
  success: boolean
  username?: string
  error?: string
}

export interface ZhihuPublishResult {
  success: boolean
  postUrl?: string
  error?: string
}

/**
 * 知乎浏览器自动化
 */
export class ZhihuAutomation {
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
      await this.page.goto('https://www.zhihu.com', {
        waitUntil: 'domcontentloaded',
        timeout: 15000
      })

      // 检查是否有登录按钮
      const loginButton = await this.page.$('button:has-text("登录")')
      if (loginButton) {
        return false
      }

      // 检查用户头像是否存在（表示已登录）
      const avatar = await this.page.$('.AppHeader-profileAvatar')
      return !!avatar
    } catch {
      return false
    }
  }

  /**
   * 打开登录页面
   */
  async openLoginPage(): Promise<void> {
    if (!this.page) throw new Error('Page not initialized')

    await this.page.goto('https://www.zhihu.com/signin', {
      waitUntil: 'domcontentloaded'
    })
  }

  /**
   * 等待登录完成
   */
  async waitForLogin(timeout = 120000): Promise<ZhihuLoginResult> {
    if (!this.page) {
      return { success: false, error: 'Page not initialized' }
    }

    try {
      // 等待页面跳转到首页（表示登录成功）
      await this.page.waitForURL('https://www.zhihu.com/', { timeout })

      // 获取用户名
      const username = await this.page.$eval(
        '.AppHeader-profileAvatar',
        (el) => el.getAttribute('alt') || ''
      ).catch(() => '')

      return { success: true, username }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  /**
   * 发布文章到知乎专栏
   */
  async publishArticle(
    title: string,
    content: string,
    columnId?: string
  ): Promise<ZhihuPublishResult> {
    if (!this.page) {
      return { success: false, error: 'Page not initialized' }
    }

    try {
      // 1. 导航到专栏编辑页面
      const editUrl = columnId
        ? `https://zhuanlan.zhihu.com/write/${columnId}`
        : 'https://zhuanlan.zhihu.com/write'

      await this.page.goto(editUrl, { waitUntil: 'domcontentloaded' })

      // 2. 等待编辑器加载
      await this.page.waitForSelector('.WriteIndex-titleInput', { timeout: 10000 })

      // 3. 输入标题
      await this.page.fill('.WriteIndex-titleInput input', title)

      // 4. 输入内容（使用富文本编辑器）
      // 点击编辑器区域
      await this.page.click('.public-DraftEditor-content')

      // 清空现有内容
      await this.page.keyboard.press('Control+A')
      await this.page.keyboard.press('Delete')

      // 输入新内容
      await this.page.keyboard.type(this.stripHtml(content))

      // 5. 等待一下让内容保存
      await this.page.waitForTimeout(1000)

      // 6. 点击发布按钮
      await this.page.click('button:has-text("发布")')

      // 7. 等待发布确认弹窗
      await this.page.waitForSelector('.Modal-wrapper', { timeout: 5000 })

      // 8. 确认发布
      await this.page.click('button:has-text("确认发布")')

      // 9. 等待发布成功
      await this.page.waitForURL(/zhuanlan\.zhihu\.com\/p\/\d+/, { timeout: 15000 })

      const postUrl = this.page.url()

      return { success: true, postUrl }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  /**
   * 发布动态
   */
  async publishDynamic(content: string, images?: string[]): Promise<ZhihuPublishResult> {
    if (!this.page) {
      return { success: false, error: 'Page not initialized' }
    }

    try {
      // 1. 导航到首页
      await this.page.goto('https://www.zhihu.com', { waitUntil: 'domcontentloaded' })

      // 2. 点击发布动态入口
      await this.page.click('.Feed-publishCard')

      // 3. 等待编辑器出现
      await this.page.waitForSelector('.Publish-content', { timeout: 5000 })

      // 4. 输入内容
      await this.page.fill('.Publish-content textarea', this.stripHtml(content))

      // 5. 如果有图片，上传图片
      if (images && images.length > 0) {
        // TODO: 实现图片上传
      }

      // 6. 点击发布
      await this.page.click('button:has-text("发布")')

      // 7. 等待发布成功
      await this.page.waitForTimeout(2000)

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
        '.AppHeader-profileAvatar',
        (el) => el.getAttribute('alt') || ''
      )

      const avatar = await this.page.$eval(
        '.AppHeader-profileAvatar',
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

import { Page } from 'playwright'

export interface WechatLoginResult {
  success: boolean
  username?: string
  error?: string
}

export interface WechatPublishResult {
  success: boolean
  postUrl?: string
  error?: string
}

/**
 * 微信公众号浏览器自动化
 */
export class WechatAutomation {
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
      await this.page.goto('https://mp.weixin.qq.com', {
        waitUntil: 'domcontentloaded',
        timeout: 15000
      })

      // 检查是否跳转到登录页
      return !this.page.url().includes('login')
    } catch {
      return false
    }
  }

  /**
   * 打开登录页面
   */
  async openLoginPage(): Promise<void> {
    if (!this.page) throw new Error('Page not initialized')

    await this.page.goto('https://mp.weixin.qq.com', {
      waitUntil: 'domcontentloaded'
    })
  }

  /**
   * 等待登录完成
   */
  async waitForLogin(timeout = 120000): Promise<WechatLoginResult> {
    if (!this.page) {
      return { success: false, error: 'Page not initialized' }
    }

    try {
      // 等待页面跳转到管理后台
      await this.page.waitForURL(/mp\.weixin\.qq\.com\/cgi-bin\/home/, { timeout })

      // 获取公众号名称
      const username = await this.page.$eval(
        '.weui-desktop-account__nickname',
        (el) => el.textContent?.trim() || ''
      ).catch(() => '')

      return { success: true, username }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  /**
   * 发布图文消息
   */
  async publishArticle(title: string, content: string, digest?: string): Promise<WechatPublishResult> {
    if (!this.page) {
      return { success: false, error: 'Page not initialized' }
    }

    try {
      // 1. 导航到图文消息编辑页面
      await this.page.goto('https://mp.weixin.qq.com/cgi-bin/appmsg?t=media/appmsg_edit_v2&action=edit&isNew=1&type=77', {
        waitUntil: 'domcontentloaded'
      })

      // 2. 等待编辑器加载
      await this.page.waitForSelector('.js_title', { timeout: 10000 })

      // 3. 输入标题
      await this.page.fill('.js_title input', title)

      // 4. 输入作者（可选）
      // await this.page.fill('.js_author input', author)

      // 5. 输入摘要（可选）
      if (digest) {
        const digestInput = await this.page.$('.js_digest textarea')
        if (digestInput) {
          await digestInput.fill(digest)
        }
      }

      // 6. 输入内容
      // 点击编辑器区域
      await this.page.click('.ql-editor')

      // 清空现有内容
      await this.page.keyboard.press('Control+A')
      await this.page.keyboard.press('Delete')

      // 输入新内容（去除HTML标签）
      await this.page.keyboard.type(this.stripHtml(content))

      // 7. 等待内容保存
      await this.page.waitForTimeout(2000)

      // 8. 点击保存按钮
      await this.page.click('button:has-text("保存")')

      // 9. 等待保存成功
      await this.page.waitForSelector('.weui-desktop-toast__content', { timeout: 5000 })

      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  /**
   * 发布草稿
   */
  async publishDraft(): Promise<WechatPublishResult> {
    if (!this.page) {
      return { success: false, error: 'Page not initialized' }
    }

    try {
      // 点击群发按钮
      await this.page.click('button:has-text("群发")')

      // 等待确认弹窗
      await this.page.waitForSelector('.weui-desktop-dialog', { timeout: 5000 })

      // 确认群发
      await this.page.click('.weui-desktop-dialog__btn_primary')

      // 等待发送成功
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
        '.weui-desktop-account__nickname',
        (el) => el.textContent?.trim() || ''
      )

      const avatar = await this.page.$eval(
        '.weui-desktop-account__avatar img',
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

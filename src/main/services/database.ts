import Database from 'better-sqlite3'
import { join } from 'path'
import { app } from 'electron'

export interface Draft {
  id: number
  title: string
  content: string
  tags: string
  platforms: string
  coverUrl?: string
  createdAt: string
  updatedAt: string
}

export interface PublishRecord {
  id: number
  draftId?: number
  title: string
  platform: string
  status: 'success' | 'failed' | 'pending'
  postUrl?: string
  error?: string
  publishedAt: string
}

export interface ScheduledTask {
  id: number
  draftId: number
  title: string
  platforms: string
  scheduledAt: string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
  result?: string
  createdAt: string
  updatedAt: string
}

/**
 * 数据库服务
 */
export class DatabaseService {
  private db: Database.Database | null = null
  private dbPath: string

  constructor() {
    this.dbPath = join(app.getPath('userData'), 'multipost.db')
  }

  /**
   * 初始化数据库
   */
  initialize(): void {
    this.db = new Database(this.dbPath)
    this.createTables()
  }

  /**
   * 创建表结构
   */
  private createTables(): void {
    if (!this.db) throw new Error('Database not initialized')

    // 草稿表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS drafts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL DEFAULT '',
        content TEXT NOT NULL DEFAULT '',
        tags TEXT NOT NULL DEFAULT '[]',
        platforms TEXT NOT NULL DEFAULT '[]',
        cover_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // 发布记录表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS publish_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        draft_id INTEGER,
        title TEXT NOT NULL,
        platform TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        post_url TEXT,
        error TEXT,
        published_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (draft_id) REFERENCES drafts(id)
      )
    `)

    // 创建索引
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_drafts_updated_at ON drafts(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_publish_records_platform ON publish_records(platform);
      CREATE INDEX IF NOT EXISTS idx_publish_records_status ON publish_records(status);
    `)

    // 定时发布任务表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS scheduled_tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        draft_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        platforms TEXT NOT NULL DEFAULT '[]',
        scheduled_at DATETIME NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        result TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (draft_id) REFERENCES drafts(id)
      )
    `)

    // 创建定时任务索引
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_scheduled_tasks_status ON scheduled_tasks(status);
      CREATE INDEX IF NOT EXISTS idx_scheduled_tasks_scheduled_at ON scheduled_tasks(scheduled_at);
    `)
  }

  // ==================== 草稿操作 ====================

  /**
   * 保存草稿
   */
  saveDraft(draft: Omit<Draft, 'id' | 'createdAt' | 'updatedAt'>): Draft {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare(`
      INSERT INTO drafts (title, content, tags, platforms, cover_url)
      VALUES (@title, @content, @tags, @platforms, @coverUrl)
    `)

    const result = stmt.run({
      title: draft.title,
      content: draft.content,
      tags: draft.tags,
      platforms: draft.platforms,
      coverUrl: draft.coverUrl || null
    })

    return this.getDraft(Number(result.lastInsertRowid))!
  }

  /**
   * 更新草稿
   */
  updateDraft(id: number, draft: Partial<Omit<Draft, 'id' | 'createdAt' | 'updatedAt'>>): Draft | null {
    if (!this.db) throw new Error('Database not initialized')

    const fields: string[] = []
    const values: any = { id }

    if (draft.title !== undefined) {
      fields.push('title = @title')
      values.title = draft.title
    }
    if (draft.content !== undefined) {
      fields.push('content = @content')
      values.content = draft.content
    }
    if (draft.tags !== undefined) {
      fields.push('tags = @tags')
      values.tags = draft.tags
    }
    if (draft.platforms !== undefined) {
      fields.push('platforms = @platforms')
      values.platforms = draft.platforms
    }
    if (draft.coverUrl !== undefined) {
      fields.push('cover_url = @coverUrl')
      values.coverUrl = draft.coverUrl
    }

    if (fields.length === 0) return this.getDraft(id)

    fields.push('updated_at = CURRENT_TIMESTAMP')

    const stmt = this.db.prepare(`
      UPDATE drafts SET ${fields.join(', ')} WHERE id = @id
    `)

    stmt.run(values)
    return this.getDraft(id)
  }

  /**
   * 获取草稿
   */
  getDraft(id: number): Draft | null {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare('SELECT * FROM drafts WHERE id = ?')
    const row = stmt.get(id) as any

    if (!row) return null

    return this.mapDraft(row)
  }

  /**
   * 获取所有草稿
   */
  getAllDrafts(limit = 50, offset = 0): Draft[] {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare('SELECT * FROM drafts ORDER BY updated_at DESC LIMIT ? OFFSET ?')
    const rows = stmt.all(limit, offset) as any[]

    return rows.map(row => this.mapDraft(row))
  }

  /**
   * 删除草稿
   */
  deleteDraft(id: number): boolean {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare('DELETE FROM drafts WHERE id = ?')
    const result = stmt.run(id)

    return result.changes > 0
  }

  /**
   * 搜索草稿
   */
  searchDrafts(keyword: string): Draft[] {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare(`
      SELECT * FROM drafts 
      WHERE title LIKE ? OR content LIKE ? OR tags LIKE ?
      ORDER BY updated_at DESC
    `)

    const pattern = `%${keyword}%`
    const rows = stmt.all(pattern, pattern, pattern) as any[]

    return rows.map(row => this.mapDraft(row))
  }

  // ==================== 发布记录操作 ====================

  /**
   * 创建发布记录
   */
  createPublishRecord(record: Omit<PublishRecord, 'id' | 'publishedAt'>): PublishRecord {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare(`
      INSERT INTO publish_records (draft_id, title, platform, status, post_url, error)
      VALUES (@draftId, @title, @platform, @status, @postUrl, @error)
    `)

    const result = stmt.run({
      draftId: record.draftId || null,
      title: record.title,
      platform: record.platform,
      status: record.status,
      postUrl: record.postUrl || null,
      error: record.error || null
    })

    return this.getPublishRecord(Number(result.lastInsertRowid))!
  }

  /**
   * 更新发布记录
   */
  updatePublishRecord(id: number, record: Partial<Omit<PublishRecord, 'id' | 'publishedAt'>>): PublishRecord | null {
    if (!this.db) throw new Error('Database not initialized')

    const fields: string[] = []
    const values: any = { id }

    if (record.status !== undefined) {
      fields.push('status = @status')
      values.status = record.status
    }
    if (record.postUrl !== undefined) {
      fields.push('post_url = @postUrl')
      values.postUrl = record.postUrl
    }
    if (record.error !== undefined) {
      fields.push('error = @error')
      values.error = record.error
    }

    if (fields.length === 0) return this.getPublishRecord(id)

    const stmt = this.db.prepare(`
      UPDATE publish_records SET ${fields.join(', ')} WHERE id = @id
    `)

    stmt.run(values)
    return this.getPublishRecord(id)
  }

  /**
   * 获取发布记录
   */
  getPublishRecord(id: number): PublishRecord | null {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare('SELECT * FROM publish_records WHERE id = ?')
    const row = stmt.get(id) as any

    if (!row) return null

    return this.mapPublishRecord(row)
  }

  /**
   * 获取所有发布记录
   */
  getAllPublishRecords(limit = 50, offset = 0): PublishRecord[] {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare('SELECT * FROM publish_records ORDER BY published_at DESC LIMIT ? OFFSET ?')
    const rows = stmt.all(limit, offset) as any[]

    return rows.map(row => this.mapPublishRecord(row))
  }

  /**
   * 按平台获取发布记录
   */
  getPublishRecordsByPlatform(platform: string, limit = 50): PublishRecord[] {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare('SELECT * FROM publish_records WHERE platform = ? ORDER BY published_at DESC LIMIT ?')
    const rows = stmt.all(platform, limit) as any[]

    return rows.map(row => this.mapPublishRecord(row))
  }

  /**
   * 删除发布记录
   */
  deletePublishRecord(id: number): boolean {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare('DELETE FROM publish_records WHERE id = ?')
    const result = stmt.run(id)

    return result.changes > 0
  }

  /**
   * 获取发布统计
   */
  getPublishStats(): { total: number; success: number; failed: number; byPlatform: Record<string, number> } {
    if (!this.db) throw new Error('Database not initialized')

    const totalStmt = this.db.prepare('SELECT COUNT(*) as count FROM publish_records')
    const successStmt = this.db.prepare("SELECT COUNT(*) as count FROM publish_records WHERE status = 'success'")
    const failedStmt = this.db.prepare("SELECT COUNT(*) as count FROM publish_records WHERE status = 'failed'")
    const byPlatformStmt = this.db.prepare('SELECT platform, COUNT(*) as count FROM publish_records GROUP BY platform')

    const total = (totalStmt.get() as any).count
    const success = (successStmt.get() as any).count
    const failed = (failedStmt.get() as any).count
    const byPlatformRows = byPlatformStmt.all() as any[]

    const byPlatform: Record<string, number> = {}
    for (const row of byPlatformRows) {
      byPlatform[row.platform] = row.count
    }

    return { total, success, failed, byPlatform }
  }

  // ==================== 辅助方法 ====================

  private mapDraft(row: any): Draft {
    return {
      id: row.id,
      title: row.title,
      content: row.content,
      tags: row.tags,
      platforms: row.platforms,
      coverUrl: row.cover_url,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }
  }

  private mapPublishRecord(row: any): PublishRecord {
    return {
      id: row.id,
      draftId: row.draft_id,
      title: row.title,
      platform: row.platform,
      status: row.status,
      postUrl: row.post_url,
      error: row.error,
      publishedAt: row.published_at
    }
  }

  private mapScheduledTask(row: any): ScheduledTask {
    return {
      id: row.id,
      draftId: row.draft_id,
      title: row.title,
      platforms: row.platforms,
      scheduledAt: row.scheduled_at,
      status: row.status,
      result: row.result,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }
  }

  // ==================== 定时任务操作 ====================

  /**
   * 创建定时任务
   */
  createScheduledTask(task: Omit<ScheduledTask, 'id' | 'status' | 'result' | 'createdAt' | 'updatedAt'>): ScheduledTask {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare(`
      INSERT INTO scheduled_tasks (draft_id, title, platforms, scheduled_at)
      VALUES (@draftId, @title, @platforms, @scheduledAt)
    `)

    const result = stmt.run({
      draftId: task.draftId,
      title: task.title,
      platforms: task.platforms,
      scheduledAt: task.scheduledAt
    })

    return this.getScheduledTask(Number(result.lastInsertRowid))!
  }

  /**
   * 获取定时任务
   */
  getScheduledTask(id: number): ScheduledTask | null {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare('SELECT * FROM scheduled_tasks WHERE id = ?')
    const row = stmt.get(id) as any

    if (!row) return null

    return this.mapScheduledTask(row)
  }

  /**
   * 获取所有定时任务
   */
  getAllScheduledTasks(limit = 50, offset = 0): ScheduledTask[] {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare('SELECT * FROM scheduled_tasks ORDER BY scheduled_at DESC LIMIT ? OFFSET ?')
    const rows = stmt.all(limit, offset) as any[]

    return rows.map(row => this.mapScheduledTask(row))
  }

  /**
   * 获取待执行的定时任务
   */
  getPendingScheduledTasks(): ScheduledTask[] {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare(`
      SELECT * FROM scheduled_tasks 
      WHERE status = 'pending' AND scheduled_at <= datetime('now')
      ORDER BY scheduled_at ASC
    `)
    const rows = stmt.all() as any[]

    return rows.map(row => this.mapScheduledTask(row))
  }

  /**
   * 更新定时任务状态
   */
  updateScheduledTaskStatus(id: number, status: ScheduledTask['status'], result?: string): ScheduledTask | null {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare(`
      UPDATE scheduled_tasks 
      SET status = @status, result = @result, updated_at = CURRENT_TIMESTAMP
      WHERE id = @id
    `)

    stmt.run({ id, status, result: result || null })
    return this.getScheduledTask(id)
  }

  /**
   * 删除定时任务
   */
  deleteScheduledTask(id: number): boolean {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare('DELETE FROM scheduled_tasks WHERE id = ?')
    const result = stmt.run(id)

    return result.changes > 0
  }

  /**
   * 取消定时任务
   */
  cancelScheduledTask(id: number): boolean {
    if (!this.db) throw new Error('Database not initialized')

    const stmt = this.db.prepare(`
      UPDATE scheduled_tasks 
      SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND status = 'pending'
    `)
    const result = stmt.run(id)

    return result.changes > 0
  }

  /**
   * 关闭数据库
   */
  close(): void {
    if (this.db) {
      this.db.close()
      this.db = null
    }
  }
}

// 导出单例
export const databaseService = new DatabaseService()

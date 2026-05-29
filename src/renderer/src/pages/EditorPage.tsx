import { useState, useCallback, useEffect } from 'react'
import { Card, Typography, Button, Space, Tag, Input, Divider, message, Modal } from 'antd'
import {
  SendOutlined,
  EyeOutlined,
  SaveOutlined,
  PlusOutlined,
  CheckCircleOutlined
} from '@ant-design/icons'
import { RichEditor } from '../components/editor'

const { Title, Paragraph } = Typography

const AVAILABLE_PLATFORMS = [
  { id: 'zhihu', name: '知乎', icon: '📘', enabled: true },
  { id: 'wechat', name: '微信公众号', icon: '💬', enabled: true },
  { id: 'bilibili', name: 'B站', icon: '📺', enabled: true },
  { id: 'xiaohongshu', name: '小红书', icon: '📕', enabled: true }
]

interface PublishStatus {
  platform: string
  status: 'pending' | 'publishing' | 'success' | 'failed'
  message?: string
}

function EditorPage() {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['zhihu'])
  const [publishing, setPublishing] = useState(false)
  const [previewVisible, setPreviewVisible] = useState(false)
  const [publishResults, setPublishResults] = useState<PublishStatus[]>([])
  const [currentDraftId, setCurrentDraftId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  // 加载草稿数据（从草稿列表页面跳转过来时）
  useEffect(() => {
    const draftData = sessionStorage.getItem('editingDraft')
    if (draftData) {
      try {
        const draft = JSON.parse(draftData)
        setTitle(draft.title || '')
        setContent(draft.content || '')
        setTags(draft.tags ? JSON.parse(draft.tags) : [])
        setSelectedPlatforms(draft.platforms ? JSON.parse(draft.platforms) : ['zhihu'])
        setCurrentDraftId(draft.id)
        sessionStorage.removeItem('editingDraft')
      } catch (error) {
        console.error('Failed to load draft:', error)
      }
    }
  }, [])

  const handleContentChange = useCallback((value: string) => {
    setContent(value)
  }, [])

  const handleAddTag = useCallback(() => {
    const tag = tagInput.trim()
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag])
      setTagInput('')
    }
  }, [tagInput, tags])

  const handleRemoveTag = useCallback((tag: string) => {
    setTags(tags.filter(t => t !== tag))
  }, [tags])

  const handleSaveDraft = useCallback(async () => {
    if (!title.trim()) {
      message.warning('请输入标题')
      return
    }

    setSaving(true)
    try {
      const draftData = {
        title,
        content,
        tags: JSON.stringify(tags),
        platforms: JSON.stringify(selectedPlatforms)
      }

      let result
      if (currentDraftId) {
        result = await window.electronAPI.draft.update(currentDraftId, draftData)
      } else {
        result = await window.electronAPI.draft.save(draftData)
      }

      if (result.success) {
        if (result.data?.id) {
          setCurrentDraftId(result.data.id)
        }
        message.success('草稿已保存')
      } else {
        message.error('保存失败: ' + result.error)
      }
    } catch (error: any) {
      message.error('保存失败: ' + error.message)
    } finally {
      setSaving(false)
    }
  }, [title, content, tags, selectedPlatforms, currentDraftId])

  const handlePreview = useCallback(() => {
    if (!title.trim()) {
      message.warning('请输入标题')
      return
    }
    setPreviewVisible(true)
  }, [title])

  const handlePublish = useCallback(async (simulate = false) => {
    if (!title.trim()) {
      message.warning('请输入标题')
      return
    }
    if (!content.trim()) {
      message.warning('请输入内容')
      return
    }
    if (selectedPlatforms.length === 0) {
      message.warning('请选择至少一个平台')
      return
    }

    setPublishing(true)
    setPublishResults(
      selectedPlatforms.map(p => ({
        platform: p,
        status: 'pending'
      }))
    )

    // 模拟发布过程
    for (let i = 0; i < selectedPlatforms.length; i++) {
      const platformId = selectedPlatforms[i]
      setPublishResults(prev =>
        prev.map(r =>
          r.platform === platformId ? { ...r, status: 'publishing' } : r
        )
      )

      // 模拟延迟
      await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000))

      const success = Math.random() > 0.2 // 80% 成功率
      const postUrl = success ? `https://${platformId}.com/post/${Date.now()}` : undefined

      setPublishResults(prev =>
        prev.map(r =>
          r.platform === platformId
            ? {
                ...r,
                status: success ? 'success' : 'failed',
                message: success
                  ? simulate ? '模拟发布成功' : '发布成功'
                  : '发布失败，请重试'
              }
            : r
        )
      )

      // 保存发布记录到数据库
      if (!simulate) {
        try {
          await window.electronAPI.publish.create({
            draftId: currentDraftId || undefined,
            title,
            platform: platformId,
            status: success ? 'success' : 'failed',
            postUrl,
            error: success ? undefined : '发布失败'
          })
        } catch (error) {
          console.error('Failed to save publish record:', error)
        }
      }
    }

    setPublishing(false)
    message.success(simulate ? '模拟发布完成' : '发布完成')
  }, [title, content, selectedPlatforms, currentDraftId])

  const getPlatformName = (id: string) => {
    return AVAILABLE_PLATFORMS.find(p => p.id === id)?.name || id
  }

  const getPlatformIcon = (id: string) => {
    return AVAILABLE_PLATFORMS.find(p => p.id === id)?.icon || '📱'
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Title level={2} style={{ margin: 0 }}>内容编辑</Title>
        <Space>
          <Button icon={<SaveOutlined />} onClick={handleSaveDraft}>
            保存草稿
          </Button>
          <Button icon={<EyeOutlined />} onClick={handlePreview}>
            预览
          </Button>
          <Button
            type="default"
            icon={<SendOutlined />}
            onClick={() => handlePublish(true)}
            loading={publishing}
          >
            模拟发布
          </Button>
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={() => handlePublish(false)}
            loading={publishing}
          >
            发布
          </Button>
        </Space>
      </div>

      <div style={{ display: 'flex', gap: 16 }}>
        {/* 主编辑区 */}
        <div style={{ flex: 1 }}>
          <Card>
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              <Input
                placeholder="请输入标题"
                size="large"
                value={title}
                onChange={e => setTitle(e.target.value)}
                style={{ fontSize: 24, fontWeight: 'bold', border: 'none', boxShadow: 'none' }}
              />
              <Divider style={{ margin: 0 }} />
              <RichEditor
                value={content}
                onChange={handleContentChange}
                placeholder="开始编写你的内容..."
                minHeight={450}
              />
            </Space>
          </Card>
        </div>

        {/* 右侧设置面板 */}
        <div style={{ width: 300 }}>
          {/* 平台选择 */}
          <Card title="发布平台" style={{ marginBottom: 16 }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              {AVAILABLE_PLATFORMS.map(platform => (
                <div
                  key={platform.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    background: selectedPlatforms.includes(platform.id) ? '#e6f7ff' : '#fafafa',
                    borderRadius: 8,
                    cursor: 'pointer',
                    border: selectedPlatforms.includes(platform.id) ? '1px solid #91d5ff' : '1px solid transparent'
                  }}
                  onClick={() => {
                    if (selectedPlatforms.includes(platform.id)) {
                      setSelectedPlatforms(selectedPlatforms.filter(p => p !== platform.id))
                    } else {
                      setSelectedPlatforms([...selectedPlatforms, platform.id])
                    }
                  }}
                >
                  <Space>
                    <span style={{ fontSize: 20 }}>{platform.icon}</span>
                    <span>{platform.name}</span>
                  </Space>
                  {selectedPlatforms.includes(platform.id) && (
                    <CheckCircleOutlined style={{ color: '#1890ff' }} />
                  )}
                </div>
              ))}
            </Space>
          </Card>

          {/* 标签设置 */}
          <Card title="标签" style={{ marginBottom: 16 }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <Input
                  placeholder="添加标签"
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onPressEnter={handleAddTag}
                />
                <Button icon={<PlusOutlined />} onClick={handleAddTag} />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {tags.map(tag => (
                  <Tag
                    key={tag}
                    closable
                    onClose={() => handleRemoveTag(tag)}
                    color="blue"
                  >
                    {tag}
                  </Tag>
                ))}
              </div>
              {tags.length === 0 && (
                <Paragraph type="secondary" style={{ margin: 0, fontSize: 12 }}>
                  添加标签有助于内容被发现
                </Paragraph>
              )}
            </Space>
          </Card>

          {/* 字数统计 */}
          <Card title="统计">
            <Space direction="vertical" style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>标题字数</span>
                <span>{title.length}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>正文字数</span>
                <span>{content.replace(/<[^>]+>/g, '').length}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>标签数量</span>
                <span>{tags.length}</span>
              </div>
            </Space>
          </Card>
        </div>
      </div>

      {/* 预览弹窗 */}
      <Modal
        title="内容预览"
        open={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        footer={null}
        width={800}
      >
        <div style={{ padding: 16, background: '#fff', minHeight: 300 }}>
          <h1>{title}</h1>
          <Divider />
          <div dangerouslySetInnerHTML={{ __html: content }} />
          {tags.length > 0 && (
            <div style={{ marginTop: 16 }}>
              {tags.map(tag => (
                <Tag key={tag} color="blue">#{tag}</Tag>
              ))}
            </div>
          )}
        </div>
      </Modal>

      {/* 发布结果弹窗 */}
      <Modal
        title="发布结果"
        open={publishResults.length > 0 && !publishing}
        onCancel={() => setPublishResults([])}
        footer={[
          <Button key="close" onClick={() => setPublishResults([])}>
            关闭
          </Button>
        ]}
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          {publishResults.map(result => (
            <div
              key={result.platform}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                background: result.status === 'success' ? '#f6ffed' : result.status === 'failed' ? '#fff2f0' : '#fafafa',
                borderRadius: 8,
                border: `1px solid ${result.status === 'success' ? '#b7eb8f' : result.status === 'failed' ? '#ffccc7' : '#d9d9d9'}`
              }}
            >
              <Space>
                <span style={{ fontSize: 20 }}>{getPlatformIcon(result.platform)}</span>
                <span>{getPlatformName(result.platform)}</span>
              </Space>
              <Space>
                {result.status === 'success' && <Tag color="success">成功</Tag>}
                {result.status === 'failed' && <Tag color="error">失败</Tag>}
                {result.status === 'publishing' && <Tag color="processing">发布中</Tag>}
                {result.status === 'pending' && <Tag>等待中</Tag>}
              </Space>
            </div>
          ))}
        </Space>
      </Modal>
    </div>
  )
}

export default EditorPage

import { useState, useEffect, useCallback } from 'react'
import { Card, Typography, Table, Button, Space, Input, Tag, Modal, message, Popconfirm } from 'antd'
import {
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  ReloadOutlined,
  PlusOutlined
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'

const { Title, Paragraph, Text } = Typography

interface Draft {
  id: number
  title: string
  content: string
  tags: string
  platforms: string
  coverUrl?: string
  createdAt: string
  updatedAt: string
}

function DraftsPage() {
  const navigate = useNavigate()
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [loading, setLoading] = useState(false)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  })

  const loadDrafts = useCallback(async (page = 1, pageSize = 10, keyword?: string) => {
    setLoading(true)
    try {
      let result
      if (keyword) {
        result = await window.electronAPI.draft.search(keyword)
      } else {
        result = await window.electronAPI.draft.getAll(pageSize, (page - 1) * pageSize)
      }

      if (result.success && result.data) {
        setDrafts(result.data)
        setPagination(prev => ({
          ...prev,
          current: page,
          total: result.data.length >= pageSize ? page * pageSize + 1 : page * pageSize - pageSize + result.data.length
        }))
      }
    } catch (error: any) {
      message.error('加载草稿失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDrafts()
  }, [loadDrafts])

  const handleSearch = useCallback(() => {
    if (searchKeyword.trim()) {
      loadDrafts(1, pagination.pageSize, searchKeyword)
    } else {
      loadDrafts(1, pagination.pageSize)
    }
  }, [searchKeyword, pagination.pageSize, loadDrafts])

  const handleDelete = useCallback(async (id: number) => {
    try {
      const result = await window.electronAPI.draft.delete(id)
      if (result.success) {
        message.success('草稿已删除')
        loadDrafts(pagination.current, pagination.pageSize, searchKeyword || undefined)
      } else {
        message.error('删除失败: ' + result.error)
      }
    } catch (error: any) {
      message.error('删除失败: ' + error.message)
    }
  }, [pagination.current, pagination.pageSize, searchKeyword, loadDrafts])

  const handleEdit = useCallback((draft: Draft) => {
    // 将草稿数据存储到 sessionStorage，编辑器页面会读取
    sessionStorage.setItem('editingDraft', JSON.stringify(draft))
    navigate('/')
  }, [navigate])

  const handleNewDraft = useCallback(() => {
    sessionStorage.removeItem('editingDraft')
    navigate('/')
  }, [navigate])

  const parseTags = (tagsStr: string): string[] => {
    try {
      return JSON.parse(tagsStr)
    } catch {
      return []
    }
  }

  const parsePlatforms = (platformsStr: string): string[] => {
    try {
      return JSON.parse(platformsStr)
    } catch {
      return []
    }
  }

  const getPlatformName = (id: string) => {
    const names: Record<string, string> = {
      zhihu: '知乎',
      wechat: '微信',
      bilibili: 'B站',
      xiaohongshu: '小红书'
    }
    return names[id] || id
  }

  const getPlatformColor = (id: string) => {
    const colors: Record<string, string> = {
      zhihu: 'blue',
      wechat: 'green',
      bilibili: 'pink',
      xiaohongshu: 'red'
    }
    return colors[id] || 'default'
  }

  const columns = [
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
      width: 250,
      render: (text: string, record: Draft) => (
        <Text
          strong
          style={{ cursor: 'pointer', color: '#1890ff' }}
          onClick={() => handleEdit(record)}
        >
          {text || '(无标题)'}
        </Text>
      )
    },
    {
      title: '标签',
      dataIndex: 'tags',
      key: 'tags',
      width: 200,
      render: (tagsStr: string) => {
        const tags = parseTags(tagsStr)
        return (
          <Space size={4} wrap>
            {tags.slice(0, 3).map(tag => (
              <Tag key={tag} color="blue">#{tag}</Tag>
            ))}
            {tags.length > 3 && <Tag>+{tags.length - 3}</Tag>}
          </Space>
        )
      }
    },
    {
      title: '发布平台',
      dataIndex: 'platforms',
      key: 'platforms',
      width: 150,
      render: (platformsStr: string) => {
        const platforms = parsePlatforms(platformsStr)
        return (
          <Space size={4} wrap>
            {platforms.map(p => (
              <Tag key={p} color={getPlatformColor(p)}>{getPlatformName(p)}</Tag>
            ))}
          </Space>
        )
      }
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: 180,
      render: (text: string) => new Date(text).toLocaleString('zh-CN')
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: any, record: Draft) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除这个草稿吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>草稿箱</Title>
          <Paragraph type="secondary" style={{ margin: 0 }}>管理你的所有草稿内容</Paragraph>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => loadDrafts()}>
            刷新
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleNewDraft}>
            新建草稿
          </Button>
        </Space>
      </div>

      <Card>
        <div style={{ marginBottom: 16 }}>
          <Space>
            <Input
              placeholder="搜索草稿标题或内容"
              value={searchKeyword}
              onChange={e => setSearchKeyword(e.target.value)}
              onPressEnter={handleSearch}
              style={{ width: 300 }}
              prefix={<SearchOutlined />}
            />
            <Button type="primary" onClick={handleSearch}>搜索</Button>
            {searchKeyword && (
              <Button onClick={() => {
                setSearchKeyword('')
                loadDrafts()
              }}>
                清除
              </Button>
            )}
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={drafts}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (page, pageSize) => {
              loadDrafts(page, pageSize, searchKeyword || undefined)
            }
          }}
          locale={{ emptyText: '暂无草稿' }}
        />
      </Card>
    </div>
  )
}

export default DraftsPage

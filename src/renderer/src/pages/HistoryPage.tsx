import { useState, useEffect, useCallback } from 'react'
import { Card, Typography, Table, Tag, Space, Button, Select, Statistic, Row, Col, message, Popconfirm } from 'antd'
import {
  ReloadOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  LinkOutlined
} from '@ant-design/icons'

const { Title, Paragraph } = Typography

interface PublishRecord {
  id: number
  draftId?: number
  title: string
  platform: string
  status: 'success' | 'failed' | 'pending'
  postUrl?: string
  error?: string
  publishedAt: string
}

interface PublishStats {
  total: number
  success: number
  failed: number
  byPlatform: Record<string, number>
}

const PLATFORMS = [
  { id: 'zhihu', name: '知乎', icon: '📘', color: 'blue' },
  { id: 'wechat', name: '微信公众号', icon: '💬', color: 'green' },
  { id: 'bilibili', name: 'B站', icon: '📺', color: 'pink' },
  { id: 'xiaohongshu', name: '小红书', icon: '📕', color: 'red' }
]

function HistoryPage() {
  const [records, setRecords] = useState<PublishRecord[]>([])
  const [stats, setStats] = useState<PublishStats | null>(null)
  const [loading, setLoading] = useState(false)
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null)
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  })

  const loadRecords = useCallback(async (page = 1, pageSize = 10, platform?: string) => {
    setLoading(true)
    try {
      let result
      if (platform) {
        result = await window.electronAPI.publish.getByPlatform(platform, pageSize)
      } else {
        result = await window.electronAPI.publish.getAll(pageSize, (page - 1) * pageSize)
      }

      if (result.success && result.data) {
        setRecords(result.data)
        setPagination(prev => ({
          ...prev,
          current: page,
          total: result.data.length >= pageSize ? page * pageSize + 1 : page * pageSize - pageSize + result.data.length
        }))
      }
    } catch (error: any) {
      message.error('加载发布记录失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadStats = useCallback(async () => {
    try {
      const result = await window.electronAPI.publish.stats()
      if (result.success && result.data) {
        setStats(result.data)
      }
    } catch (error: any) {
      console.error('Failed to load stats:', error)
    }
  }, [])

  useEffect(() => {
    loadRecords()
    loadStats()
  }, [loadRecords, loadStats])

  const handleRefresh = useCallback(() => {
    loadRecords(pagination.current, pagination.pageSize, selectedPlatform || undefined)
    loadStats()
  }, [pagination.current, pagination.pageSize, selectedPlatform, loadRecords, loadStats])

  const handlePlatformChange = useCallback((value: string | null) => {
    setSelectedPlatform(value)
    loadRecords(1, pagination.pageSize, value || undefined)
  }, [pagination.pageSize, loadRecords])

  const handleDelete = useCallback(async (id: number) => {
    try {
      const result = await window.electronAPI.publish.delete(id)
      if (result.success) {
        message.success('记录已删除')
        loadRecords(pagination.current, pagination.pageSize, selectedPlatform || undefined)
        loadStats()
      } else {
        message.error('删除失败: ' + result.error)
      }
    } catch (error: any) {
      message.error('删除失败: ' + error.message)
    }
  }, [pagination.current, pagination.pageSize, selectedPlatform, loadRecords, loadStats])

  const getPlatformInfo = (platformId: string) => {
    return PLATFORMS.find(p => p.id === platformId) || { name: platformId, icon: '📱', color: 'default' }
  }

  const getStatusTag = (status: string) => {
    switch (status) {
      case 'success':
        return <Tag icon={<CheckCircleOutlined />} color="success">成功</Tag>
      case 'failed':
        return <Tag icon={<CloseCircleOutlined />} color="error">失败</Tag>
      case 'pending':
        return <Tag icon={<ClockCircleOutlined />} color="processing">待发布</Tag>
      default:
        return <Tag>{status}</Tag>
    }
  }

  const columns = [
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
      width: 250,
      render: (text: string, record: PublishRecord) => (
        <Space>
          {record.postUrl ? (
            <a href={record.postUrl} target="_blank" rel="noopener noreferrer">
              {text || '(无标题)'}
            </a>
          ) : (
            <span>{text || '(无标题)'}</span>
          )}
          {record.postUrl && (
            <a href={record.postUrl} target="_blank" rel="noopener noreferrer">
              <LinkOutlined style={{ color: '#1890ff' }} />
            </a>
          )}
        </Space>
      )
    },
    {
      title: '平台',
      dataIndex: 'platform',
      key: 'platform',
      width: 120,
      render: (platform: string) => {
        const info = getPlatformInfo(platform)
        return (
          <Tag color={info.color}>
            {info.icon} {info.name}
          </Tag>
        )
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => getStatusTag(status)
    },
    {
      title: '错误信息',
      dataIndex: 'error',
      key: 'error',
      ellipsis: true,
      width: 200,
      render: (error: string) => error ? (
        <Paragraph type="danger" style={{ margin: 0 }} ellipsis={{ tooltip: error }}>
          {error}
        </Paragraph>
      ) : '-'
    },
    {
      title: '发布时间',
      dataIndex: 'publishedAt',
      key: 'publishedAt',
      width: 180,
      render: (text: string) => new Date(text).toLocaleString('zh-CN')
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_: any, record: PublishRecord) => (
        <Popconfirm
          title="确定删除这条记录吗？"
          onConfirm={() => handleDelete(record.id)}
          okText="确定"
          cancelText="取消"
        >
          <Button type="link" size="small" danger icon={<DeleteOutlined />}>
            删除
          </Button>
        </Popconfirm>
      )
    }
  ]

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <Title level={2} style={{ margin: 0 }}>发布历史</Title>
          <Paragraph type="secondary" style={{ margin: 0 }}>查看所有发布记录和统计数据</Paragraph>
        </div>
        <Button icon={<ReloadOutlined />} onClick={handleRefresh}>
          刷新
        </Button>
      </div>

      {/* 统计卡片 */}
      {stats && (
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={6}>
            <Card>
              <Statistic title="总发布数" value={stats.total} />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="成功数"
                value={stats.success}
                valueStyle={{ color: '#3f8600' }}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="失败数"
                value={stats.failed}
                valueStyle={{ color: '#cf1322' }}
                prefix={<CloseCircleOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="成功率"
                value={stats.total > 0 ? ((stats.success / stats.total) * 100) : 0}
                suffix="%"
                precision={1}
                valueStyle={{ color: stats.total > 0 && stats.success / stats.total >= 0.8 ? '#3f8600' : '#cf1322' }}
              />
            </Card>
          </Col>
        </Row>
      )}

      {/* 平台统计 */}
      {stats && Object.keys(stats.byPlatform).length > 0 && (
        <Card title="各平台发布统计" style={{ marginBottom: 16 }}>
          <Space size="large" wrap>
            {PLATFORMS.map(platform => {
              const count = stats.byPlatform[platform.id] || 0
              return (
                <Space key={platform.id}>
                  <Tag color={platform.color}>{platform.icon} {platform.name}</Tag>
                  <span>{count} 次</span>
                </Space>
              )
            })}
          </Space>
        </Card>
      )}

      <Card>
        <div style={{ marginBottom: 16 }}>
          <Space>
            <span>按平台筛选：</span>
            <Select
              placeholder="全部平台"
              style={{ width: 150 }}
              allowClear
              value={selectedPlatform}
              onChange={handlePlatformChange}
            >
              {PLATFORMS.map(platform => (
                <Select.Option key={platform.id} value={platform.id}>
                  {platform.icon} {platform.name}
                </Select.Option>
              ))}
            </Select>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={records}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (page, pageSize) => {
              loadRecords(page, pageSize, selectedPlatform || undefined)
            }
          }}
          locale={{ emptyText: '暂无发布记录' }}
        />
      </Card>
    </div>
  )
}

export default HistoryPage

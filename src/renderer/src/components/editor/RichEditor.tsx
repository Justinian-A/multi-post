import React, { useRef, useState, useCallback } from 'react'
import { Space, Button, Tooltip, Divider, Select, ColorPicker } from 'antd'
import {
  BoldOutlined,
  ItalicOutlined,
  UnderlineOutlined,
  StrikethroughOutlined,
  AlignLeftOutlined,
  AlignCenterOutlined,
  AlignRightOutlined,
  OrderedListOutlined,
  UnorderedListOutlined,
  LinkOutlined,
  PictureOutlined,
  CodeOutlined,
  UndoOutlined,
  RedoOutlined
} from '@ant-design/icons'

interface RichEditorProps {
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  minHeight?: number
}

const FONT_SIZES = [
  { label: '12px', value: '2' },
  { label: '14px', value: '3' },
  { label: '16px', value: '4' },
  { label: '18px', value: '5' },
  { label: '24px', value: '6' },
  { label: '32px', value: '7' }
]

function RichEditor({ value = '', onChange, placeholder = '开始编写内容...', minHeight = 400 }: RichEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)
  const [activeFormats, setActiveFormats] = useState<Set<string>>(new Set())

  const execCommand = useCallback((command: string, value?: string) => {
    document.execCommand(command, false, value)
    updateActiveFormats()
    notifyChange()
  }, [])

  const updateActiveFormats = useCallback(() => {
    const formats = new Set<string>()
    if (document.queryCommandState('bold')) formats.add('bold')
    if (document.queryCommandState('italic')) formats.add('italic')
    if (document.queryCommandState('underline')) formats.add('underline')
    if (document.queryCommandState('strikeThrough')) formats.add('strikethrough')
    if (document.queryCommandState('justifyCenter')) formats.add('center')
    if (document.queryCommandState('justifyRight')) formats.add('right')
    if (document.queryCommandState('insertOrderedList')) formats.add('orderedList')
    if (document.queryCommandState('insertUnorderedList')) formats.add('unorderedList')
    setActiveFormats(formats)
  }, [])

  const notifyChange = useCallback(() => {
    if (editorRef.current && onChange) {
      onChange(editorRef.current.innerHTML)
    }
  }, [onChange])

  const handleInput = useCallback(() => {
    updateActiveFormats()
    notifyChange()
  }, [updateActiveFormats, notifyChange])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 'b':
          e.preventDefault()
          execCommand('bold')
          break
        case 'i':
          e.preventDefault()
          execCommand('italic')
          break
        case 'u':
          e.preventDefault()
          execCommand('underline')
          break
        case 'z':
          if (e.shiftKey) {
            e.preventDefault()
            execCommand('redo')
          } else {
            e.preventDefault()
            execCommand('undo')
          }
          break
      }
    }
  }, [execCommand])

  const insertLink = useCallback(() => {
    const url = prompt('请输入链接地址:', 'https://')
    if (url) {
      execCommand('createLink', url)
    }
  }, [execCommand])

  const insertImage = useCallback(() => {
    const url = prompt('请输入图片地址:', 'https://')
    if (url) {
      execCommand('insertImage', url)
    }
  }, [execCommand])

  const insertCodeBlock = useCallback(() => {
    const selection = window.getSelection()
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0)
      const code = document.createElement('pre')
      code.style.background = '#f5f5f5'
      code.style.padding = '12px'
      code.style.borderRadius = '4px'
      code.style.fontFamily = 'monospace'
      code.style.overflowX = 'auto'
      code.textContent = selection.toString() || '// 代码'
      range.deleteContents()
      range.insertNode(code)
      notifyChange()
    }
  }, [notifyChange])

  const handleFontSizeChange = useCallback((value: string) => {
    execCommand('fontSize', value)
  }, [execCommand])

  const handleColorChange = useCallback((_value: any, hex: string) => {
    execCommand('foreColor', hex)
  }, [execCommand])

  const isActive = (format: string) => activeFormats.has(format)

  const toolbarButtons = [
    {
      group: 'history',
      items: [
        { icon: <UndoOutlined />, command: 'undo', tooltip: '撤销 (Ctrl+Z)' },
        { icon: <RedoOutlined />, command: 'redo', tooltip: '重做 (Ctrl+Shift+Z)' }
      ]
    },
    {
      group: 'format',
      items: [
        { icon: <BoldOutlined />, command: 'bold', tooltip: '粗体 (Ctrl+B)', active: isActive('bold') },
        { icon: <ItalicOutlined />, command: 'italic', tooltip: '斜体 (Ctrl+I)', active: isActive('italic') },
        { icon: <UnderlineOutlined />, command: 'underline', tooltip: '下划线 (Ctrl+U)', active: isActive('underline') },
        { icon: <StrikethroughOutlined />, command: 'strikeThrough', tooltip: '删除线', active: isActive('strikethrough') }
      ]
    },
    {
      group: 'align',
      items: [
        { icon: <AlignLeftOutlined />, command: 'justifyLeft', tooltip: '左对齐', active: !isActive('center') && !isActive('right') },
        { icon: <AlignCenterOutlined />, command: 'justifyCenter', tooltip: '居中', active: isActive('center') },
        { icon: <AlignRightOutlined />, command: 'justifyRight', tooltip: '右对齐', active: isActive('right') }
      ]
    },
    {
      group: 'list',
      items: [
        { icon: <OrderedListOutlined />, command: 'insertOrderedList', tooltip: '有序列表', active: isActive('orderedList') },
        { icon: <UnorderedListOutlined />, command: 'insertUnorderedList', tooltip: '无序列表', active: isActive('unorderedList') }
      ]
    }
  ]

  return (
    <div style={{ border: '1px solid #d9d9d9', borderRadius: '8px', overflow: 'hidden' }}>
      {/* 工具栏 */}
      <div
        style={{
          padding: '8px 12px',
          background: '#fafafa',
          borderBottom: '1px solid #d9d9d9',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '4px',
          alignItems: 'center'
        }}
      >
        {toolbarButtons.map((group, groupIndex) => (
          <React.Fragment key={group.group}>
            {groupIndex > 0 && <Divider type="vertical" style={{ margin: '0 4px' }} />}
            <Space size={2}>
              {group.items.map((item) => (
                <Tooltip key={item.command} title={item.tooltip}>
                  <Button
                    type={item.active ? 'primary' : 'text'}
                    size="small"
                    icon={item.icon}
                    onClick={() => execCommand(item.command)}
                    style={{
                      width: 32,
                      height: 32
                    }}
                  />
                </Tooltip>
              ))}
            </Space>
          </React.Fragment>
        ))}

        <Divider type="vertical" style={{ margin: '0 4px' }} />

        {/* 字号选择 */}
        <Select
          size="small"
          defaultValue="3"
          style={{ width: 70 }}
          onChange={handleFontSizeChange}
          options={FONT_SIZES}
        />

        {/* 颜色选择 */}
        <ColorPicker size="small" onChange={handleColorChange}>
          <Button size="small" style={{ width: 32, height: 32, padding: 0 }}>
            <span style={{ color: '#000', fontSize: '16px', fontWeight: 'bold' }}>A</span>
          </Button>
        </ColorPicker>

        <Divider type="vertical" style={{ margin: '0 4px' }} />

        {/* 插入功能 */}
        <Space size={2}>
          <Tooltip title="插入链接">
            <Button size="small" icon={<LinkOutlined />} onClick={insertLink} style={{ width: 32, height: 32 }} />
          </Tooltip>
          <Tooltip title="插入图片">
            <Button size="small" icon={<PictureOutlined />} onClick={insertImage} style={{ width: 32, height: 32 }} />
          </Tooltip>
          <Tooltip title="代码块">
            <Button size="small" icon={<CodeOutlined />} onClick={insertCodeBlock} style={{ width: 32, height: 32 }} />
          </Tooltip>
        </Space>
      </div>

      {/* 编辑区域 */}
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        onMouseUp={updateActiveFormats}
        onKeyUp={updateActiveFormats}
        dangerouslySetInnerHTML={{ __html: value }}
        data-placeholder={placeholder}
        style={{
          minHeight,
          padding: '16px',
          outline: 'none',
          fontSize: '16px',
          lineHeight: '1.8',
          color: '#333',
          background: '#fff'
        }}
        suppressContentEditableWarning
      />

      <style>{`
        [contenteditable]:empty:before {
          content: attr(data-placeholder);
          color: #bfbfbf;
          pointer-events: none;
        }
        [contenteditable] img {
          max-width: 100%;
          height: auto;
          border-radius: 4px;
          margin: 8px 0;
        }
        [contenteditable] a {
          color: #1890ff;
          text-decoration: underline;
        }
        [contenteditable] pre {
          background: #f5f5f5;
          padding: 12px;
          border-radius: 4px;
          font-family: 'Monaco', 'Menlo', 'Consolas', monospace;
          overflow-x: auto;
        }
        [contenteditable] blockquote {
          border-left: 4px solid #d9d9d9;
          padding-left: 16px;
          margin: 16px 0;
          color: #666;
        }
      `}</style>
    </div>
  )
}

export default RichEditor

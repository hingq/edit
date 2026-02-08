import EditorJS, { OutputData } from '@editorjs/editorjs'
import { useEffect, useRef, useState } from 'react'
import { listenCode } from '@renderer/util/util'
import { Header, Quote, Link, CodeBlock, OrderListTool } from '@renderer/util/index'
import unOrderListTool from '@renderer/util/unOrderList'
import { useEditorEvents } from '@renderer/hooks/useEditorEvents'
import Sidebar from '@renderer/components/Sidebar'
import { SidebarIcon } from '@renderer/assets/icons/sidebar'

// Simple Markdown parser to Editor.js blocks
const parseMarkdownToBlocks = (content: string): OutputData['blocks'] => {
  const lines = content.split('\n')
  const blocks: OutputData['blocks'] = []
  let inCodeBlock = false
  let codeBuffer: string[] = []
  let codeLanguage = ''

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // End of code block
        blocks.push({
          type: 'code',
          data: {
            code: codeBuffer.join('\n'),
            language: codeLanguage
          }
        })
        inCodeBlock = false
        codeBuffer = []
        codeLanguage = ''
      } else {
        // Start of code block
        inCodeBlock = true
        codeLanguage = line.trim().substring(3).trim()
      }
      continue
    }

    if (inCodeBlock) {
      codeBuffer.push(line)
      continue
    }

    if (line.startsWith('# ')) {
      blocks.push({ type: 'header', data: { text: line.substring(2), level: 1 } })
    } else if (line.startsWith('## ')) {
      blocks.push({ type: 'header', data: { text: line.substring(3), level: 2 } })
    } else if (line.startsWith('### ')) {
      blocks.push({ type: 'header', data: { text: line.substring(4), level: 3 } })
    } else if (line.startsWith('#### ')) {
      blocks.push({ type: 'header', data: { text: line.substring(5), level: 4 } })
    } else if (line.trim() !== '') {
      blocks.push({ type: 'paragraph', data: { text: line } })
    }
  }
  return blocks
}

function App(): JSX.Element {
  const editorRef = useRef<EditorJS | null>(null)
  const [editorInstance, setEditorInstance] = useState<EditorJS | null>(null)
  const [isSidebarVisible, setSidebarVisible] = useState(true)
  const [files, setFiles] = useState<string[]>([])
  const [currentFile, setCurrentFile] = useState<string | null>(null)
  const [basePath, setBasePath] = useState<string | null>(null)
  const isInitialized = useRef(false)

  // Use the custom hook for event handling
  useEditorEvents(editorInstance)

  const handleOpenDirectory = async (): Promise<void> => {
    if (window.api && window.api.openDirectory) {
      const result = await window.api.openDirectory()
      if (result) {
        setBasePath(result.path)
        setFiles(result.files)
      }
    }
  }

  const handleSelectFile = async (filename: string): Promise<void> => {
    if (!basePath || !window.api || !window.api.readFile) return

    setCurrentFile(filename)
    try {
      const content = await window.api.readFile(`${basePath}/${filename}`)
      const blocks = parseMarkdownToBlocks(content)

      if (editorRef.current && typeof editorRef.current.render === 'function') {
        editorRef.current.render({ blocks, time: Date.now(), version: '2.30.8' })
      }
    } catch (error) {
      console.error('Failed to read file:', error)
    }
  }

  useEffect(() => {
    if (isInitialized.current) return
    isInitialized.current = true

    const initEditor = (): void => {
      const holder = document.getElementById('editorjs')
      if (!holder) {
        console.error('Editor holder element not found.')
        return
      }

      editorRef.current = new EditorJS({
        holder: 'editorjs',
        autofocus: true,
        tools: {
          header: {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            class: Header as any,
            inlineToolbar: true
          },
          code: {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            class: CodeBlock as any,
            inlineToolbar: false
          },
          quote: {
            class: Quote,
            inlineToolbar: true
          },
          orderList: {
            class: OrderListTool
          },
          unorderedList: {
            class: unOrderListTool
          },
          link: {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            class: Link as any,
            inlineToolbar: true,
            config: {
              herf: 'https://example.com/fetchUrl' // Your backend endpoint for url data fetching
            }
          }
        },
        onReady(): void {
          console.log('Editor.js is ready')
          // Update state to trigger the event hook
          setEditorInstance(editorRef.current)
        },
        onChange: (api): void => {
          listenCode(api)
        }
      })
    }

    if (!editorRef.current) {
      setTimeout(initEditor, 100)
    }

    return (): void => {
      if (editorRef.current) {
        if (typeof editorRef.current.destroy === 'function') {
          editorRef.current.destroy()
        }
      }
      editorRef.current = null
      setEditorInstance(null)
    }
  }, [])

  return (
    <div className="flex w-screen h-screen overflow-hidden">
      <Sidebar
        isVisible={isSidebarVisible}
        files={files}
        currentFile={currentFile}
        onSelectFile={handleSelectFile}
        onOpenDirectory={handleOpenDirectory}
      />

      <div className="flex-1 h-full relative flex flex-col">
        {/* Toggle Sidebar Button */}
        <div
          className="absolute top-[15px] left-[15px] z-[100] cursor-pointer opacity-50 transition-opacity duration-200 hover:opacity-100 text-[var(--ev-c-text-1)]"
          onClick={() => setSidebarVisible(!isSidebarVisible)}
          title="Toggle Sidebar"
        >
          <SidebarIcon />
        </div>

        <div id="editorjs" spellCheck={false} className="markdown-body"></div>
      </div>
    </div>
  )
}

export default App

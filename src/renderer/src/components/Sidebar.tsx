import React, { useState, useEffect, useRef, useCallback } from 'react'
import { FolderOpenIcon } from '@renderer/assets/icons/folder-open'

interface SidebarProps {
  isVisible: boolean
  files: string[]
  currentFile: string | null
  onSelectFile: (file: string) => void
  onOpenDirectory: () => void
}

const Sidebar: React.FC<SidebarProps> = ({
  isVisible,
  files,
  currentFile,
  onSelectFile,
  onOpenDirectory
}) => {
  const [width, setWidth] = useState(250)
  const [isResizing, setIsResizing] = useState(false)
  const sidebarRef = useRef<HTMLDivElement>(null)

  const startResizing = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setIsResizing(true)
  }, [])

  const stopResizing = useCallback(() => {
    setIsResizing(false)
  }, [])

  const resize = useCallback(
    (mouseMoveEvent: MouseEvent) => {
      if (isResizing) {
        const newWidth = mouseMoveEvent.clientX
        if (newWidth > 150 && newWidth < 600) {
          setWidth(newWidth)
        }
      }
    },
    [isResizing]
  )

  useEffect(() => {
    if (isResizing) {
      window.addEventListener('mousemove', resize)
      window.addEventListener('mouseup', stopResizing)
    } else {
      window.removeEventListener('mousemove', resize)
      window.removeEventListener('mouseup', stopResizing)
    }

    return (): void => {
      window.removeEventListener('mousemove', resize)
      window.removeEventListener('mouseup', stopResizing)
    }
  }, [isResizing, resize, stopResizing])

  // File Item Component for consistent styling
  const FileItem = ({
    name,
    indent = 0,
    isActive = false
  }: {
    name: string
    indent?: number
    isActive?: boolean
  }): JSX.Element => (
    <div
      className={`
        cursor-pointer flex items-center text-sm rounded-md mb-0.5 transition-colors duration-100 ease-in-out py-1.5 pr-2.5
        ${isActive
          ? 'text-[var(--ev-c-text-1)] bg-[var(--ev-c-gray-3)]'
          : 'text-[var(--ev-c-text-2)] bg-transparent hover:bg-[var(--ev-c-gray-3)] hover:text-[var(--ev-c-text-1)]'
        }
      `}
      style={{
        paddingLeft: `${10 + indent}px`
      }}
    >
      <span className="overflow-hidden text-ellipsis whitespace-nowrap">{name}</span>
    </div>
  )

  return (
    <div
      ref={sidebarRef}
      className="h-full bg-[var(--ev-c-black-soft)] border-r border-[var(--ev-c-black-mute)] overflow-hidden flex flex-col shrink-0 relative select-none"
      style={{
        width: isVisible ? `${width}px` : '0',
        transition: isResizing ? 'none' : 'width 0.3s ease'
      }}
    >
      {/* Header */}
      <div className="p-4 flex items-center justify-between border-b border-[var(--ev-c-black-mute)]">
        <span className="font-semibold text-[var(--ev-c-text-1)] text-sm">Explorer</span>
      </div>

      {/* File Tree */}
      <div
        className="flex-1 overflow-y-auto p-2.5"
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: 'var(--ev-c-gray-2) transparent'
        }}
      >
        {files.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center">
            <button
              onClick={onOpenDirectory}
              className="p-2 bg-transparent hover:bg-[var(--ev-c-gray-3)] text-[var(--ev-c-text-2)] hover:text-[var(--ev-c-text-1)] rounded-md transition-all duration-200 cursor-pointer border border-dashed border-[var(--ev-c-gray-2)] hover:border-[var(--ev-c-text-2)]"
              title="打开文件夹"
            >
              <FolderOpenIcon />
            </button>
          </div>
        ) : (
          <div className="mt-1">
            {files.map((file) => (
              <div key={file} onClick={() => onSelectFile(file)}>
                <FileItem name={file} indent={0} isActive={file === currentFile} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Resizer Handle */}
      {isVisible && (
        <div
          onMouseDown={startResizing}
          className={`
            absolute top-0 right-0 w-1 h-full cursor-col-resize z-10 transition-colors duration-200 hover:bg-[var(--ev-c-gray-1)]
            ${isResizing ? 'bg-[var(--ev-c-text-1)]' : 'bg-transparent'}
          `}
        />
      )}
    </div>
  )
}

export default Sidebar

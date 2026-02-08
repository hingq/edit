import { useEffect } from 'react'
import EditorJS, { API } from '@editorjs/editorjs'
import { make } from '@editorjs/dom'
import { getCurrentEle, setCursorToElement } from '@renderer/util/util'
import {
  deleteCurrentBlock,
  handleOrderedListBackspace,
  inertBlock,
  isArrowDown,
  isBackspaceOnEmptyCodeBlock,
  isBackspaceOnOrderedList,
  isdeleteHead,
  isHeading,
  isLinkDelete,
  isQuoteDelete,
  handleEdit,
  isUnOrderListDelete,
  isEnterOnOrderedList,
  isEnterOnunOrderedList
} from '@renderer/util/handle'

export const useEditorEvents = (
  editorApi: EditorJS | null,
  holderId: string = 'editorjs'
): void => {
  useEffect(() => {
    if (!editorApi) return

    const el = document.getElementById(holderId)
    if (!el) return

    const keyfunction = (e: KeyboardEvent, editor: EditorJS): void => {
      const index = editor.blocks.getCurrentBlockIndex()
      if (index === undefined || index === null) return
      const block = editor.blocks.getBlockByIndex(index) || null
      if (!block) return
      e.preventDefault()
      const level = Number(e.key)

      if (block.name === 'paragraph') {
        // @ts-ignore: API vs EditorJS type mismatch but compatible methods
        inertBlock(index, block, editor, 'header', level)
      } else if (block.name === 'header' && block.holder.querySelector(`h${level}`)) {
        // @ts-ignore: API vs EditorJS type mismatch but compatible methods
        inertBlock(index, block, editor, 'paragraph')
      } else {
        // @ts-ignore: API vs EditorJS type mismatch but compatible methods
        editor.blocks.update(block.id, { name: 'header', level }).then(() => {
          editor.caret.focus(true)
        })
      }
    }

    const handleKeydown = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null
      if (!target) return
      const key = e.key

      /*快捷键*/
      // @ts-ignore: Event type mismatch between React and DOM
      if (isHeading(e)) {
        e.preventDefault()
        // @ts-ignore: Event type mismatch between React and DOM
        keyfunction(e, editorApi)
      }
      // code 删除
      if (isBackspaceOnEmptyCodeBlock(key, target)) {
        const isempty = target.children.length === 0 && target.innerText.length === 0
        if (isempty) deleteCurrentBlock(editorApi as unknown as API)
        return
      }
      // 标题删除
      if (isdeleteHead(e)) {
        e.preventDefault()
        deleteCurrentBlock(editorApi as unknown as API)
      }
      // 删除quote
      if (isQuoteDelete(e)) {
        e.preventDefault()
        deleteCurrentBlock(editorApi as unknown as API)
      }
      //链接删除
      if (isLinkDelete(e)) {
        e.preventDefault()
        deleteCurrentBlock(editorApi as unknown as API)
      }
    }

    const handlePaste = (e: ClipboardEvent): void => {
      e.preventDefault()
      e.stopPropagation()

      const text = e.clipboardData?.getData('text') || ''
      const formattedText = text.trimStart()

      const selection = window.getSelection()
      if (!selection?.rangeCount) return

      const range = selection.getRangeAt(0)
      range.deleteContents()
      range.insertNode(document.createTextNode(formattedText))
      range.collapse(false)
      selection.removeAllRanges()
      selection.addRange(range)
    }

    const handleKeydownCapture = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement
      const key = e.key
      if (!target) return

      // order list 退出
      if (isEnterOnOrderedList(key, target, getCurrentEle() || undefined)) {
        // @ts-ignore: API vs EditorJS type mismatch
        deleteCurrentBlock(editorApi as unknown as API)
        // @ts-ignore: API vs EditorJS type mismatch
        inertBlock(
          editorApi.blocks.getCurrentBlockIndex(),
          {},
          editorApi as unknown as API,
          'paragraph'
        )
        return
      }

      // unorder list 退出
      if (isEnterOnunOrderedList(key, target, getCurrentEle() || undefined)) {
        // @ts-ignore: API vs EditorJS type mismatch
        deleteCurrentBlock(editorApi as unknown as API)
        // @ts-ignore: API vs EditorJS type mismatch
        inertBlock(
          editorApi.blocks.getCurrentBlockIndex(),
          {},
          editorApi as unknown as API,
          'paragraph'
        )
        return
      }

      // order list backspace
      if (isBackspaceOnOrderedList(key, target)) {
        e.preventDefault()
        // @ts-ignore: API vs EditorJS type mismatch
        handleOrderedListBackspace(target, editorApi as unknown as API)
        return
      }

      // unorder list backspace
      if (isUnOrderListDelete(e)) {
        e.preventDefault()
        const dom = getCurrentEle()
        if (!dom) return
        dom.innerHTML = ''
        const span = make('span', ['cdx-list__item-content'], { contentEditable: true })
        dom.appendChild(span)
        setCursorToElement(span)
        return
      }

      if (isArrowDown(key, target)) {
        const index = editorApi.blocks.getCurrentBlockIndex()
        const count = editorApi.blocks.getBlocksCount()
        if (index === count - 1) {
          // @ts-ignore: API vs EditorJS type mismatch
          editorApi.blocks.insert('paragraph', {}, {}, count, true, true).then(() => {
            editorApi.caret.setToBlock(count, 'end')
          })
        }
      }
    }

    // Using click for editing links
    const handleClick = (e: MouseEvent): void => {
      const target = e.target as HTMLElement
      if (
        target.tagName === 'A' &&
        target.parentElement?.classList.contains('link-tool__content')
      ) {
        // @ts-ignore: API vs EditorJS type mismatch
        handleEdit(e, editorApi as unknown as API, editorApi.blocks.getCurrentBlockIndex())
      }
    }

    el.addEventListener('keydown', handleKeydown)
    el.addEventListener('keydown', handleKeydownCapture, true)
    el.addEventListener('paste', handlePaste)
    el.addEventListener('click', handleClick)

    return (): void => {
      el.removeEventListener('keydown', handleKeydown)
      el.removeEventListener('keydown', handleKeydownCapture, true)
      el.removeEventListener('paste', handlePaste)
      el.removeEventListener('click', handleClick)
    }
  }, [editorApi, holderId])
}

import { API, BlockTool, BlockToolConstructorOptions } from '@editorjs/editorjs'
import { make } from '@editorjs/dom'
import hljs from 'highlight.js'

import { CodeIcon } from '@renderer/assets/icons/code'

interface toolConfig {
  title: string
  icon: string
}

class CodeBlock implements BlockTool {
  api: API
  data: { code: string; language: string }
  wrapper: HTMLElement
  codeElement!: HTMLElement

  constructor({ data, api }: BlockToolConstructorOptions) {
    this.api = api
    this.data = Object.assign({ code: '', language: 'javaScript' }, data)
    this.wrapper = document.createElement('div')
  }

  static get toolbox(): toolConfig {
    return {
      title: 'Code',
      icon: CodeIcon
    }
  }

  // 回车换行的默认行为
  public static get enableLineBreaks(): boolean {
    return true
  }

  render(): HTMLElement {
    this.wrapper.classList.add('code-block-wrapper')

    // 语言选择框
    const select = make('span', ['lan-span'], { contentEditable: true })
    select.textContent = this.data.language
    select.addEventListener('blur', (e) => {
      const text = (e.target as HTMLElement).textContent?.trim()
      if (text && text.length > 0 && text !== 'no language') {
        this.data.language = text
        this.codeElement.className = `language-${this.data.language}`
        this.highlightCode()
      } else {
        this.data.language = ''
        select.textContent = 'no language'
        this.codeElement.className = `no-highlight`
      }
      // 重新高亮
    })

    // 代码块
    const pre = make('pre', [`language-${this.data.language}`])
    this.codeElement = make('code', [], { contentEditable: 'true' })
    this.codeElement.textContent = this.data.code || ''
    pre.appendChild(this.codeElement)
    this.wrapper.appendChild(select)
    this.wrapper.appendChild(pre)

    this.codeElement.addEventListener('blur', () => {
      this.highlightCode()
    })

    // Click on wrapper should focus code element if not clicking on language selector or code content
    this.wrapper.addEventListener('click', (e) => {
      const target = e.target as HTMLElement
      if (target !== select) {
        // If clicking anywhere in the wrapper (except the language selector), ensure code element is focused
        // We use setTimeout to allow browser default selection behavior to happen first if applicable
        setTimeout(() => {
          if (document.activeElement !== this.codeElement) {
            this.codeElement.focus()

            // If clicking on wrapper or pre (empty space), move cursor to end
            if (target === this.wrapper || target === pre) {
              const range = document.createRange()
              range.selectNodeContents(this.codeElement)
              range.collapse(false)
              const sel = window.getSelection()
              sel?.removeAllRanges()
              sel?.addRange(range)
            }
          }
        }, 0)
      }
    })

    this.highlightCode()
    return this.wrapper
  }

  save(blockContent: HTMLElement): { code: string; language: string } {
    const code = (blockContent.querySelector('code') as HTMLElement)?.textContent || ''
    const language = (blockContent.querySelector('.lan-span') as HTMLElement)?.textContent || ''
    return {
      code,
      language
    }
  }

  private highlightCode(): void {
    try {
      // 调用 highlight.js 的高亮方法
      // use textContent to get the raw code with newlines
      const codeContent = this.codeElement.textContent || ''
      const _html = hljs.highlight(codeContent, {
        language: this.data.language
      })
      this.codeElement.innerHTML = _html.value
    } catch (e) {
      console.warn('Highlight failed or language not found', e)
      // If language not found, maybe try auto detection or just leave as is
      // hljs.highlightAuto(this.codeElement.innerText)
    }
  }
}

export default CodeBlock

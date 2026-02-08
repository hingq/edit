import { BlockTool, BlockToolConstructorOptions, ToolboxConfig } from '@editorjs/editorjs'
import { make } from '@editorjs/dom'
import { UnorderedListIcon } from '@renderer/assets/icons/unordered-list'

interface unOrderListData {
  text: string
}

export default class unOrderListTool implements BlockTool {
  private data: unOrderListData
  private container!: HTMLOListElement
  private readOnly: boolean

  constructor({ data, readOnly }: BlockToolConstructorOptions<unOrderListData>) {
    this.readOnly = readOnly
    this.data = data || ''
  }

  // 工具栏
  public static get toolbox(): ToolboxConfig {
    return {
      title: 'unOrdered List',
      icon: UnorderedListIcon
    }
  }
  // 处理换行
  public static get enableLineBreaks(): boolean {
    return true
  }

  public static get isReadOnlySupported(): boolean {
    return true
  }

  render(): HTMLElement {
    this.container = make('ul', [], {
      contentEditable: (!this.readOnly).toString()
    }) as HTMLOListElement
    const newLi = make('li', [], {
      innerText: this.data.text || '',
      contentEditable: (!this.readOnly).toString()
    })
    this.container.appendChild(newLi)
    this.container.setAttribute('data-type', 'unOrderList')
    return this.container
  }

  save(): string[] {
    const items: string[] = []
    this.container.querySelectorAll('li').forEach((li) => {
      const text = li.textContent?.trim() || ''
      if (text) items.push(text)
    })

    return items
  }
}

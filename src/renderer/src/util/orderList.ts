import { BlockTool, BlockToolConstructorOptions } from '@editorjs/editorjs'
import { make } from '@editorjs/dom'
import { OrderedListIcon } from '@renderer/assets/icons/ordered-list'

interface OrderListData {
  text: string
}

export default class OrderListTool implements BlockTool {
  private data: OrderListData
  private container!: HTMLOListElement
  private readOnly: boolean

  constructor({ data, readOnly }: BlockToolConstructorOptions<OrderListData>) {
    this.readOnly = readOnly
    this.data = data || ''
  }

  // 工具栏
  public static get toolbox(): { title: string; icon: string } {
    return {
      title: 'Ordered List',
      icon: OrderedListIcon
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
    this.container = make('ol', [], {
      contentEditable: (!this.readOnly).toString()
    }) as HTMLOListElement
    const newLi = make('li', [], {
      innerText: this.data.text || '',
      contentEditable: (!this.readOnly).toString()
    })
    this.container.appendChild(newLi)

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

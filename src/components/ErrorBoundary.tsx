import { Component, type ErrorInfo, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error, info: ErrorInfo) { if (import.meta.env.DEV) console.error(error, info) }
  render() {
    if (!this.state.failed) return this.props.children
    return <main className="fatal-error"><div><span className="eyebrow">Garden Radar</span><h1>应用暂时无法继续</h1><p>本地数据仍保存在这个浏览器中。请刷新后重试；如果问题持续，可先不要清除浏览器数据。</p><button className="button button--primary" onClick={() => window.location.reload()}>刷新应用</button></div></main>
  }
}

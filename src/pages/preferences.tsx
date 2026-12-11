import { Alert, Button, Segmented, Switch, Tag } from 'antd';
import { CheckOutlined, DesktopOutlined, MoonOutlined, ReloadOutlined, SunOutlined } from '@ant-design/icons';
import type { ReactNode } from 'react';
import { PageHeading, PanelHeading } from '@/components/page';
import { palettes, usePreferences } from '@/core/preferences';
import type { Palette, Scheme } from '@/core/preferences';

const schemes: { value: Scheme; label: string; icon: ReactNode }[] = [
  { value: 'light', label: '浅色', icon: <SunOutlined /> },
  { value: 'dark', label: '深色', icon: <MoonOutlined /> },
  { value: 'system', label: '跟随系统', icon: <DesktopOutlined /> },
];

function PreferenceRow({ title, text, control }: { title: string; text: string; control: ReactNode }) {
  return <div className="qa-preference-row"><div><strong>{title}</strong><p>{text}</p></div>{control}</div>;
}

export default function PreferencesPage() {
  const { settings, update, reset, dark } = usePreferences();
  return (
    <div className="qa-page">
      <PageHeading title="界面偏好" description="按自己的习惯调整外观与布局，变更在当前浏览器中自动保存。" actions={<Button icon={<ReloadOutlined />} onClick={reset}>恢复默认</Button>} />
      <div className="qa-preferences-grid">
        <section className="qa-panel qa-preferences-panel">
          <PanelHeading title="外观" description="颜色、明暗和组件主题实时更新。" />
          <PreferenceRow title="主题模式" text="浅色、深色或跟随设备设置" control={
            <Segmented<Scheme> aria-label="主题模式" options={schemes} value={settings.scheme} onChange={(scheme) => update({ scheme })} />
          } />
          <div className="qa-palette-row">
            <strong id="qa-palette-label">品牌色</strong>
            <div className="qa-palette-options" role="group" aria-labelledby="qa-palette-label">
              {(Object.entries(palettes) as [Palette, typeof palettes[Palette]][]).map(([palette, { label, color }]) => (
                <button key={palette} type="button" className="qa-palette-button" aria-pressed={settings.palette === palette} onClick={() => update({ palette })}>
                  <span className="qa-palette-swatch" style={{ backgroundColor: color }}>{settings.palette === palette && <CheckOutlined />}</span>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="qa-theme-preview"><Tag className="qa-brand-tag" variant="filled">{dark ? '深色模式' : '浅色模式'}</Tag><Button type="primary" tabIndex={-1} aria-hidden="true" style={{ pointerEvents: 'none' }}>主色预览</Button></div>
        </section>
        <section className="qa-panel qa-preferences-panel">
          <PanelHeading title="布局" description="调整导航与列表的信息密度。" />
          <PreferenceRow title="折叠侧边导航" text="桌面端使用仅图标的侧栏" control={<Switch aria-label="折叠侧边导航" checked={settings.compactNav} onChange={(compactNav) => update({ compactNav })} />} />
          <PreferenceRow title="显示页面标签" text="保留工作空间内访问过的页面入口" control={<Switch aria-label="显示页面标签" checked={settings.showTabs} onChange={(showTabs) => update({ showTabs })} />} />
          <PreferenceRow title="紧凑表格" text="压缩行间距，在列表中显示更多内容" control={<Switch aria-label="紧凑表格" checked={settings.denseTables} onChange={(denseTables) => update({ denseTables })} />} />
        </section>
      </div>
      <Alert type="info" showIcon title="快捷搜索" description="使用 Ctrl + K 或 ⌘ + K 打开功能搜索。搜索结果只包含当前角色可以访问的页面。" />
    </div>
  );
}

import { useRef, useState } from 'react';
import { Empty, Input, Modal } from 'antd';
import type { InputRef } from 'antd';
import { ArrowRightOutlined, SearchOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { matchKeyword } from '@/core/format';
import { moduleGroups } from './modules';
import type { AdminModule } from './modules';

export function CommandSearch({ menu, open, onClose }: { menu: readonly AdminModule[]; open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<InputRef>(null);
  const navigate = useNavigate();
  const matches = menu.filter(({ title, path, group, description }) => matchKeyword(query, title, path, moduleGroups[group], description));
  const active = matches.length > 0 ? Math.min(cursor, matches.length - 1) : 0;

  function choose(path: string) {
    onClose();
    void navigate(path);
  }

  return (
    <Modal
      open={open}
      title="搜索功能"
      width={540}
      footer={null}
      onCancel={onClose}
      afterOpenChange={(visible) => {
        if (visible) inputRef.current?.focus();
        else {
          setQuery('');
          setCursor(0);
        }
      }}
    >
      <Input
        ref={inputRef}
        size="large"
        prefix={<SearchOutlined />}
        aria-label="搜索功能名称"
        placeholder="搜索名称、模块或页面路径"
        value={query}
        allowClear
        onChange={(event) => {
          setQuery(event.target.value);
          setCursor(0);
        }}
        onKeyDown={(event) => {
          if (matches.length === 0 || event.nativeEvent.isComposing) return;
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setCursor((active + (event.key === 'ArrowDown' ? 1 : matches.length - 1)) % matches.length);
          }
          if (event.key === 'Enter') choose(matches[active].path);
        }}
      />
      {matches.length > 0 ? (
        <ul className="qa-search-results">
          {matches.map(({ path, title, group, icon: Icon }, index) => (
            <li key={path}>
              <button
                type="button"
                className={`qa-search-item${index === active ? ' is-selected' : ''}`}
                onMouseEnter={() => setCursor(index)}
                onClick={() => choose(path)}
              >
                <span className="qa-search-icon"><Icon /></span>
                <span><strong>{title}</strong><small>{moduleGroups[group]} / {path}</small></span>
                <ArrowRightOutlined />
              </button>
            </li>
          ))}
        </ul>
      ) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="未找到可访问的功能" />}
      <div className="qa-search-help"><kbd>↑</kbd><kbd>↓</kbd> 选择 <kbd>Enter</kbd> 打开 <kbd>Esc</kbd> 关闭</div>
    </Modal>
  );
}

import type { ReactNode } from 'react';
import { Alert, Button, Spin } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { errorMessage } from '@/api/types';

export function PageHeading({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return (
    <div className="qa-page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="qa-page-actions">{actions}</div>}
    </div>
  );
}

export function PanelHeading({ title, description, extra }: { title: string; description?: string; extra?: ReactNode }) {
  return (
    <div className="qa-panel-heading">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {extra}
    </div>
  );
}

export function Loading({ label = '正在载入' }: { label?: string }) {
  return (
    <div className="qa-loading" role="status">
      <Spin />
      <span>{label}…</span>
    </div>
  );
}

export function LoadError({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <Alert
      type="error"
      showIcon
      title="加载失败"
      description={errorMessage(error)}
      action={retry && <Button icon={<ReloadOutlined />} onClick={retry}>重试</Button>}
    />
  );
}

import type { ReactNode } from 'react';
import { Button } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, ExclamationCircleOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { homePath } from '@/app/modules';
import { readResultQuery } from '@/core/result-query';
import type { ResultKind } from '@/core/result-query';

const icons: Record<ResultKind, ReactNode> = {
  success: <CheckCircleOutlined />,
  info: <InfoCircleOutlined />,
  warning: <ExclamationCircleOutlined />,
  error: <CloseCircleOutlined />,
};

export default function ResultPage() {
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const view = readResultQuery(search.toString(), homePath);
  return (
    <div className="qa-page">
      <section className="qa-panel qa-result" aria-live="polite">
        <div className={`qa-result-mark qa-result-${view.kind}`} aria-hidden="true">{icons[view.kind]}</div>
        <h1>{view.title}</h1>
        <p>{view.detail}</p>
        <div className="qa-inline-actions">
          <Button type="primary" onClick={() => void navigate(view.back)}>{view.next}</Button>
          {view.back !== homePath && <Button onClick={() => void navigate(homePath)}>返回运营概览</Button>}
        </div>
      </section>
    </div>
  );
}

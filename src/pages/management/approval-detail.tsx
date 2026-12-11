import { Alert, Button, Descriptions, Input, Timeline } from 'antd';
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { requestKinds } from '@/api/management-types';
import type { Approval } from '@/api/management-types';
import { PageHeading, PanelHeading } from '@/components/page';
import { formatDateTime } from '@/core/format';
import { useCan } from '@/core/identity';
import { permissions } from '@/core/permissions';
import { RequestEditor } from '@/management/approval-ui';
import { ApprovalTag, ManagementData, useManagementCommand } from '@/management/components';
import { managementPaths } from '@/management/paths';

function Details({ item, reviewing }: { item: Approval; reviewing: boolean }) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState('');
  const canReview = useCan(permissions.approvalsWrite);
  const { pending, run } = useManagementCommand();
  return (
    <div className="qa-page">
      <PageHeading title={item.title} description={`${item.number} · ${reviewing ? '审批详情' : '申请详情'}`} actions={
        <Link className="qa-text-link" to={reviewing ? managementPaths.review : managementPaths.requests}>返回{reviewing ? '审批列表' : '我的申请'}</Link>
      } />
      <div className="qa-overview-grid">
        <section className="qa-panel qa-example-panel">
          <PanelHeading title="申请资料" extra={<ApprovalTag stage={item.stage} />} />
          <Descriptions className="qa-section-body" column={{ xs: 1, sm: 2 }} items={[
            { key: 'name', label: '申请人', children: item.applicantName },
            { key: 'kind', label: '申请类型', children: requestKinds[item.kind] },
            { key: 'at', label: '更新时间', children: formatDateTime(item.updatedAt) },
          ]} />
          <p className="qa-example-prose">{item.detail}</p>
          {!reviewing && item.stage === 'draft' && <div className="qa-inline-actions">
            <Button disabled={pending} onClick={() => setEditing(true)}>编辑草稿</Button>
            <Button type="primary" loading={pending} onClick={() => void run({ type: 'request.submit', id: item.id }, '申请已提交')}>提交审批</Button>
          </div>}
          {!reviewing && item.stage === 'pending' && <Button loading={pending} onClick={() => void run({ type: 'request.withdraw', id: item.id }, '申请已撤回')}>撤回申请</Button>}
          {reviewing && canReview && item.stage === 'pending' && <>
            <Input.TextArea aria-label="审批意见" rows={3} maxLength={300} showCount value={note} onChange={(event) => setNote(event.target.value)} placeholder="填写处理意见；驳回时必填" />
            <div className="qa-inline-actions qa-section-body">
              <Button type="primary" loading={pending} onClick={() => void run({ type: 'request.review', id: item.id, outcome: 'approved', note }, '审批已通过')}>通过申请</Button>
              <Button danger disabled={pending || !note.trim()} onClick={() => void run({ type: 'request.review', id: item.id, outcome: 'rejected', note }, '申请已驳回')}>驳回申请</Button>
            </div>
          </>}
        </section>
        <section className="qa-panel qa-example-panel">
          <PanelHeading title="流转记录" />
          <Timeline className="qa-section-body" items={item.history.map(({ label, actor, at, note: detail }) => ({
            content: <div className="qa-stack-label"><strong>{label}</strong><small>{actor} · {formatDateTime(at)}</small>{detail && <span>{detail}</span>}</div>,
          }))} />
        </section>
      </div>
      {editing && item.stage === 'draft' && <RequestEditor item={item} onClose={() => setEditing(false)} />}
    </div>
  );
}

export default function ApprovalDetailPage() {
  const { requestId } = useParams();
  const { pathname } = useLocation();
  const reviewing = pathname.startsWith(`${managementPaths.review}/`);
  return <ManagementData>{({ myRequests, approvals }) => {
    const item = (reviewing ? approvals : myRequests)?.find(({ id }) => id === requestId);
    return item ? <Details key={item.id} item={item} reviewing={reviewing} /> : <Alert type="warning" showIcon title="申请已不存在或当前账号不可访问。" action={
      <Link to={reviewing ? managementPaths.review : managementPaths.requests}>返回列表</Link>
    } />;
  }}</ManagementData>;
}

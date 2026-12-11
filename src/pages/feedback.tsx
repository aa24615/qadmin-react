import { useState } from 'react';
import { Alert, App, Button, Drawer, Empty, Modal, Progress, Segmented, Skeleton, Tag } from 'antd';
import { Link } from 'react-router-dom';
import { ApiError } from '@/api/types';
import { LoadError, PageHeading, PanelHeading } from '@/components/page';
import { ExampleTag } from '@/examples/store';

type State = 'normal' | 'loading' | 'empty' | 'error';

export default function FeedbackPage() {
  const [state, setState] = useState<State>('normal');
  const [modal, setModal] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [confirmed, setConfirmed] = useState(0);
  const { message, notification } = App.useApp();

  return (
    <div className="qa-page">
      <PageHeading title="状态与反馈" description="在一处体验常见加载与异常状态，以及弹窗、抽屉和即时反馈。" actions={<ExampleTag />} />
      <div className="qa-overview-grid">
        <section className="qa-panel qa-example-panel">
          <PanelHeading title="数据状态" description="切换预览状态，不会改动项目数据。" />
          <Segmented<State> className="qa-section-body" aria-label="预览数据状态" value={state} onChange={setState} options={[
            { value: 'normal', label: '正常' }, { value: 'loading', label: '加载中' }, { value: 'empty', label: '无数据' }, { value: 'error', label: '加载错误' },
          ]} />
          <div className="qa-feedback-preview qa-section-body" aria-live="polite">
            {state === 'normal' && <Alert type="success" showIcon title="查询成功" description="示例页面已加载，数据可正常显示。" />}
            {state === 'loading' && <Skeleton active title paragraph={{ rows: 3 }} />}
            {state === 'empty' && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有查询结果"><Button onClick={() => setState('normal')}>重置筛选</Button></Empty>}
            {state === 'error' && <LoadError error={new ApiError('这是一条演示错误，可点击重试恢复。', 502)} retry={() => setState('normal')} />}
          </div>
        </section>
        <section className="qa-panel qa-example-panel">
          <PanelHeading title="交互反馈" description="适用于轻提示、确认操作和侧栏详情。" />
          <div className="qa-inline-actions qa-section-body">
            <Button onClick={() => void message.success('操作成功')}>显示消息</Button>
            <Button onClick={() => notification.info({ title: '通知示例', description: '可用于提示较长的操作结果。' })}>显示通知</Button>
            <Button onClick={() => setModal(true)}>打开确认弹窗</Button>
            <Button onClick={() => setDrawer(true)}>打开详情抽屉</Button>
          </div>
          <p>本次确认次数 <Tag className="qa-brand-tag" variant="filled">{confirmed}</Tag></p>
        </section>
      </div>
      <section className="qa-panel qa-example-panel">
        <PanelHeading title="路由异常" description="路径不存在时显示 404；无权访问现有模块时显示 403。" />
        <Link className="qa-text-link" to="/examples/not-found-preview">打开实际 404 页面</Link>
      </section>
      <Modal title="确认这次示例操作？" open={modal} onCancel={() => setModal(false)} onOk={() => {
        setConfirmed((count) => count + 1);
        setModal(false);
        void message.success('已确认');
      }}><p>确认后计数增加，取消则不变。</p></Modal>
      <Drawer title="详情抽屉" open={drawer} onClose={() => setDrawer(false)}>
        <p>可在保留当前页面的情况下展示详情或表单。</p>
        <Progress percent={66} />
      </Drawer>
    </div>
  );
}

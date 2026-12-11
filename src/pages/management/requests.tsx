import { useState } from 'react';
import { Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { PageHeading } from '@/components/page';
import { ApprovalDirectory, RequestEditor } from '@/management/approval-ui';
import { ManagementData } from '@/management/components';

export default function RequestsPage() {
  const [editing, setEditing] = useState(false);
  return (
    <div className="qa-page">
      <PageHeading title="我的申请" description="保存草稿，提交给有审批权限的同事，跟踪处理结果。" actions={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing(true)}>新建申请</Button>
      } />
      <ManagementData>{({ myRequests }) => <ApprovalDirectory items={myRequests} />}</ManagementData>
      {editing && <RequestEditor onClose={() => setEditing(false)} />}
    </div>
  );
}

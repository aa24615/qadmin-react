import { Alert } from 'antd';
import { PageHeading } from '@/components/page';
import { ApprovalDirectory } from '@/management/approval-ui';
import { ManagementData } from '@/management/components';

export default function ReviewPage() {
  return (
    <div className="qa-page">
      <PageHeading title="审批管理" description="处理他人提交的申请，或按状态查看审批结果和处理记录。" />
      <ManagementData>{({ approvals }) => approvals
        ? <ApprovalDirectory items={approvals} reviewing />
        : <Alert type="warning" showIcon title="服务未返回审批数据。" />}
      </ManagementData>
    </div>
  );
}

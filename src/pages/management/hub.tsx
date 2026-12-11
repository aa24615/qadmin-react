import { ArrowRightOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { visibleModules } from '@/app/modules';
import { PageHeading, PanelHeading } from '@/components/page';
import { useIdentity } from '@/core/identity';
import { ManagementData } from '@/management/components';
import { managementPaths } from '@/management/paths';

const groups = ['workflow', 'system', 'operations', 'content', 'personal'] as const;

export default function ManagementHubPage() {
  const { permissions, navigation } = useIdentity();
  const links = visibleModules(permissions, navigation).filter(({ path, group }) => path !== managementPaths.hub && groups.includes(group as typeof groups[number]));
  return (
    <div className="qa-page">
      <PageHeading title="管理中心" description="从这里进入申请、组织、公告、会话和维护任务。" />
      <ManagementData>{({ myRequests, notices, approvals, operations }) => (
        <>
          <div className="qa-metric-grid">
            <div className="qa-panel qa-metric"><span>我的待审批</span><strong className="qa-metric-number">{myRequests.filter(({ stage }) => stage === 'pending').length}</strong></div>
            <div className="qa-panel qa-metric"><span>未读公告</span><strong className="qa-metric-number">{notices.filter(({ read }) => !read).length}</strong></div>
            <div className="qa-panel qa-metric"><span>待我处理</span><strong className="qa-metric-number">{approvals?.filter(({ stage }) => stage === 'pending').length ?? '—'}</strong></div>
            <div className="qa-panel qa-metric"><span>有效会话</span><strong className="qa-metric-number">{operations?.activeSessions ?? '—'}</strong></div>
          </div>
          <section className="qa-panel qa-example-panel">
            <PanelHeading title="功能入口" description="只显示当前角色可以访问的管理页面" />
            <div className="qa-quick-grid">
              {links.map(({ path, title, icon: Icon }) => (
                <Link className="qa-quick-link" to={path} key={path}><span className="qa-quick-icon"><Icon /></span><span>{title}</span><ArrowRightOutlined /></Link>
              ))}
            </div>
          </section>
        </>
      )}</ManagementData>
    </div>
  );
}

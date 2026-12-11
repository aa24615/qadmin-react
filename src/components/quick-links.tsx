import { ArrowRightOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { visibleModules } from '@/app/modules';
import { useIdentity } from '@/core/identity';
import { ticketsPath } from '@/examples/paths';
import { managementPaths } from '@/management/paths';
import { PanelHeading } from './page';

export function QuickLinks() {
  const { permissions, navigation } = useIdentity();
  const paths = [ticketsPath, managementPaths.hub, '/system/users', '/system/roles', '/system/audit', '/preferences'];
  const shortcuts = visibleModules(permissions, navigation).filter(({ path }) => paths.includes(path));

  return (
    <section className="qa-panel qa-quick-panel">
      <PanelHeading title="快捷入口" description="打开当前身份可访问的功能" />
      <div className="qa-quick-grid">
        {shortcuts.map(({ path, title, icon: Icon }) => (
          <Link className="qa-quick-link" to={path} key={path}>
            <span className="qa-quick-icon"><Icon /></span>
            <span>{title}</span>
            <ArrowRightOutlined />
          </Link>
        ))}
      </div>
    </section>
  );
}

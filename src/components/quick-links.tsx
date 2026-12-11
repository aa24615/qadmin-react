import { ArrowRightOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { visibleModules } from '@/app/modules';
import { useIdentity } from '@/core/identity';
import { ticketsPath } from '@/examples/paths';
import { PanelHeading } from './page';

export function QuickLinks() {
  const { permissions } = useIdentity();
  const shortcuts = visibleModules(permissions).filter(({ group, path }) => path === ticketsPath || group === 'personal' || (group === 'system' && path !== '/system/navigation'));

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

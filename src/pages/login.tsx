import { useEffect } from 'react';
import { App, Button, Form, Input } from 'antd';
import { ArrowRightOutlined, LockOutlined, UserOutlined } from '@ant-design/icons';
import { useMutation } from '@tanstack/react-query';
import { Navigate, useLocation } from 'react-router-dom';
import { api, isDemo } from '@/api/client';
import { demoAccounts, demoPassword } from '@/api/demo-data';
import { setSession, useSession } from '@/api/queries';
import { errorMessage } from '@/api/types';
import type { Credentials } from '@/api/types';
import { homePath } from '@/app/modules';
import { Brand, OrbitArt } from '@/components/brand';
import { Loading } from '@/components/page';
import { returnPath } from '@/core/navigation';

export default function LoginPage() {
  const [form] = Form.useForm<Credentials>();
  const { message } = App.useApp();
  const location = useLocation();
  const session = useSession();
  const signIn = useMutation({
    mutationFn: api.login,
    onSuccess: setSession,
    onError: (error) => { void message.error(errorMessage(error)); },
  });

  useEffect(() => { document.title = '登录 · QAdmin 后台管理'; }, []);

  if (session.data?.identity) return <Navigate to={returnPath(location.state, homePath)} replace />;
  if (session.isPending) return <div className="qa-full-screen"><Loading label="正在检查会话" /></div>;

  return (
    <main className="qa-login">
      <section className="qa-login-aside" aria-label="QAdmin 介绍">
        <div className="qa-login-brand"><Brand /></div>
        <div className="qa-login-pitch">
          <div className="qa-overline"><span /> QADMIN CONSOLE</div>
          <h1>让管理井然有序。</h1>
          <p>从运营指标到成员与权限，一个工作空间，连接日常管理的每一步。</p>
        </div>
        <OrbitArt className="qa-login-art" />
        <div className="qa-login-aside-caption"><span /> REACT · ANT DESIGN · TYPESCRIPT</div>
      </section>
      <section className="qa-login-main" aria-labelledby="login-heading">
        <div className="qa-login-form-wrap">
          <div className="qa-login-mini-brand"><Brand /></div>
          <div className="qa-login-kicker">欢迎使用 QAdmin</div>
          <h2 id="login-heading">登录后台</h2>
          <p className="qa-login-intro">输入账号信息以进入管理工作空间。</p>
          <Form<Credentials>
            name="qadmin-login"
            form={form}
            layout="vertical"
            requiredMark={false}
            initialValues={isDemo ? { username: 'admin', password: demoPassword } : undefined}
            onFinish={(fields) => signIn.mutate(fields)}
          >
            <Form.Item name="username" label="账号" rules={[{ required: true, whitespace: true, message: '请输入登录账号' }]}>
              <Input size="large" prefix={<UserOutlined />} placeholder="请输入账号" autoComplete="username" maxLength={64} />
            </Form.Item>
            <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
              <Input.Password size="large" prefix={<LockOutlined />} placeholder="请输入密码" autoComplete="current-password" />
            </Form.Item>
            <Button className="qa-login-submit" type="primary" size="large" htmlType="submit" loading={signIn.isPending} block>
              登录 QAdmin <ArrowRightOutlined />
            </Button>
          </Form>
          {isDemo && (
            <div className="qa-demo-box">
              <div><strong>本地演示</strong><span>点选身份填入账号，通用密码为 {demoPassword}。</span></div>
              <div className="qa-demo-accounts">
                {demoAccounts.map(({ username, label, access }) => (
                  <Button
                    key={username}
                    size="small"
                    title={access}
                    aria-label={`使用${label}演示账号`}
                    onClick={() => form.setFieldsValue({ username, password: demoPassword })}
                    disabled={signIn.isPending}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
        <footer className="qa-login-footer">QAdmin 后台管理框架</footer>
      </section>
    </main>
  );
}

import { useState } from 'react';
import { App, Button, Form, Input, Modal } from 'antd';
import { useMutation } from '@tanstack/react-query';
import { api, isDemo } from '@/api/client';
import { demoPassword } from '@/api/demo-data';
import { setSession } from '@/api/queries';
import { errorMessage } from '@/api/types';
import type { User } from '@/api/types';
import { Brand } from '@/components/brand';
import { releaseScreenLock } from '@/core/screen-lock';
import { confirmUnlock } from '@/core/unlock';

export function LockScreen({ user, roleName, onUnlocked }: { user: User; roleName: string; onUnlocked: () => void }) {
  const [form] = Form.useForm<{ password: string }>();
  const { message } = App.useApp();
  const [pending, setPending] = useState(false);
  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      releaseScreenLock();
      setSession(null);
    },
    onError: (error) => { void message.error(errorMessage(error)); },
  });

  async function unlock(password: string) {
    setPending(true);
    try {
      const result = await confirmUnlock({
        demo: isDemo,
        password,
        userId: user.id,
        username: user.username,
        demoPassword,
        readSession: () => api.getSession(),
        login: (credentials) => api.login(credentials),
      });
      if (result.type === 'expired' || (result.type === 'reject' && result.ended)) {
        releaseScreenLock();
        if (result.type === 'reject') {
          void message.error(result.message);
          await api.logout().catch(() => undefined);
        }
        await setSession(null);
        return;
      }
      if (result.type === 'reject') {
        void message.error(result.message);
        form.resetFields();
        return;
      }
      if (result.next) await setSession(result.next);
      onUnlocked();
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open
      title="屏幕已锁定"
      closable={false}
      keyboard={false}
      mask={{ closable: false }}
      footer={null}
      width={420}
      centered
    >
      <div className="qa-lock-brand"><Brand /></div>
      <p className="qa-lock-copy">
        {user.name} · {roleName}
        <br />
        {isDemo
          ? '输入当前登录密码以继续。演示环境与登录页使用同一密码，不会另设解锁口令。'
          : '输入当前账号的登录密码。系统按已有登录方式校验，不会另设解锁口令。'}
      </p>
      <Form form={form} layout="vertical" requiredMark={false} onFinish={({ password }) => void unlock(password)} disabled={pending || logout.isPending}>
        <Form.Item name="password" label="登录密码" rules={[{ required: true, message: '请输入登录密码' }]}>
          <Input.Password autoFocus autoComplete="current-password" placeholder="与登录时相同" />
        </Form.Item>
        <div className="qa-lock-actions">
          <Button type="primary" htmlType="submit" autoInsertSpace={false} loading={pending} block>解锁</Button>
          <Button type="link" disabled={pending || logout.isPending} onClick={() => logout.mutate()}>退出登录</Button>
        </div>
      </Form>
    </Modal>
  );
}

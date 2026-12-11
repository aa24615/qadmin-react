import { App, Button, Drawer, Form, Tag } from 'antd';
import type { FormInstance } from 'antd';
import { useMutation } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { api } from '@/api/client';
import { announcementStages, approvalStages } from '@/api/management-types';
import type { AnnouncementStage, ApprovalStage, ManagementCommand, ManagementSnapshot } from '@/api/management-types';
import { useManagement, useRefreshConsole } from '@/api/queries';
import { errorMessage } from '@/api/types';
import { LoadError, Loading } from '@/components/page';

export function ManagementData({ children }: { children: (data: ManagementSnapshot) => ReactNode }) {
  const query = useManagement();
  return (
    <>
      {query.isPending && <div className="qa-panel"><Loading /></div>}
      {query.isError && <LoadError error={query.error} retry={() => void query.refetch()} />}
      {query.data && children(query.data)}
    </>
  );
}

export function useManagementCommand() {
  const { message } = App.useApp();
  const refresh = useRefreshConsole();
  const mutation = useMutation({ mutationFn: api.runManagement, onSuccess: refresh });
  return {
    pending: mutation.isPending,
    async run(command: ManagementCommand, success?: string) {
      try {
        await mutation.mutateAsync(command);
        if (success) void message.success(success);
        return true;
      } catch (error) {
        void message.error(errorMessage(error));
        return false;
      }
    },
  };
}

export function ManagedEditor<T extends object>({
  title, form, name, size = 460, initialValues, pending, onSave, onClose, children,
}: {
  title: string;
  form: FormInstance<T>;
  name: string;
  size?: number;
  initialValues?: Partial<T>;
  pending: boolean;
  onSave: (values: T) => void | Promise<void>;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Drawer title={title} size={size} open onClose={() => !pending && onClose()}
      footer={<div className="qa-editor-footer"><Button disabled={pending} onClick={onClose}>取消</Button><Button type="primary" loading={pending} onClick={() => form.submit()}>保存</Button></div>}>
      <Form<T> form={form} name={name} layout="vertical" disabled={pending} initialValues={initialValues} onFinish={onSave}>{children}</Form>
    </Drawer>
  );
}

export function ApprovalTag({ stage }: { stage: ApprovalStage }) {
  return <Tag color={stage === 'approved' ? 'green' : stage === 'rejected' ? 'red' : stage === 'pending' ? 'orange' : 'default'} variant="filled">{approvalStages[stage]}</Tag>;
}

export function AnnouncementTag({ stage }: { stage: AnnouncementStage }) {
  return <Tag color={stage === 'published' ? 'green' : stage === 'withdrawn' ? 'orange' : 'default'} variant="filled">{announcementStages[stage]}</Tag>;
}

import { Alert, Button, Descriptions, Form, InputNumber, Select, Switch } from 'antd';
import { PageHeading, PanelHeading } from '@/components/page';
import { defaultExampleSettings, priorities, saveExampleSettings } from '@/examples/model';
import type { ExampleSettings } from '@/examples/model';
import { ExampleTag, useExampleData } from '@/examples/store';
import { priorityOptions } from '@/examples/ticket-fields';

export default function ParametersPage() {
  const { data, run } = useExampleData();
  const [form] = Form.useForm<ExampleSettings>();
  return (
    <div className="qa-page">
      <PageHeading title="系统参数" description="调整本地业务示例配置，新建工单、分步申请和 CSV 导入会读取这些默认值。" actions={<ExampleTag />} />
      <div className="qa-overview-grid">
        <section className="qa-panel qa-example-panel">
          <PanelHeading title="工单默认配置" description="修改后点击保存" />
          <Form<ExampleSettings> name="example-parameters" className="qa-section-body" form={form} layout="vertical" initialValues={data.settings}
            onFinish={(input) => run((current) => saveExampleSettings(current, input), '参数已保存')}>
            <Form.Item name="defaultPriority" label="默认优先级" rules={[{ required: true }]}>
              <Select options={priorityOptions} />
            </Form.Item>
            <Form.Item name="dueInDays" label="默认办理期限（天）" rules={[{ required: true, type: 'number', min: 1, max: 90, message: '请输入 1–90 天' }]}>
              <InputNumber min={1} max={90} precision={0} className="qa-full-width" />
            </Form.Item>
            <Form.Item name="notifyOnChange" label="写入工单通知" valuePropName="checked"><Switch aria-label="写入工单通知" /></Form.Item>
            <div className="qa-inline-actions">
              <Button type="primary" htmlType="submit">保存参数</Button>
              <Button onClick={() => form.setFieldsValue(defaultExampleSettings)}>填入默认值</Button>
            </div>
          </Form>
        </section>
        <section className="qa-panel qa-example-panel">
          <PanelHeading title="当前生效" description="已保存的配置" />
          <Descriptions className="qa-section-body" column={1} items={[
            { key: 'priority', label: '默认优先级', children: priorities[data.settings.defaultPriority] },
            { key: 'due', label: '默认办理期限', children: `${data.settings.dueInDays} 天` },
            { key: 'notify', label: '工单通知', children: data.settings.notifyOnChange ? '启用' : '关闭' },
          ]} />
          <Alert className="qa-section-body" type="info" showIcon title="不影响已创建的工单和已有通知。" />
        </section>
      </div>
    </div>
  );
}

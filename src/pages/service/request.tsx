import { useRef, useState } from 'react';
import { App, Button, Descriptions, Form, Steps } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { PageHeading } from '@/components/page';
import { useIdentity } from '@/core/identity';
import { browserStorage, readJson } from '@/core/storage';
import { addTickets, defaultTicket, priorities } from '@/examples/model';
import type { TicketInput } from '@/examples/model';
import { ticketPath } from '@/examples/paths';
import { ExampleTag, useExampleData } from '@/examples/store';
import { basicTicketFields, schedulingTicketFields, TicketBasics, TicketSchedule } from '@/examples/ticket-fields';

export default function TicketRequestPage() {
  const { data, run } = useExampleData();
  const { user } = useIdentity();
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [form] = Form.useForm<TicketInput>();
  const [step, setStep] = useState(0);
  const [review, setReview] = useState<TicketInput>();
  const committed = useRef(false);
  const draftKey = `qadmin.examples.draft.v1.${user.id}`;
  const [initial] = useState(() => {
    const saved = readJson(browserStorage, draftKey);
    return { ...defaultTicket(data), ...(saved && typeof saved === 'object' ? saved : {}) };
  });

  async function advance() {
    try {
      await form.validateFields(step === 0 ? [...basicTicketFields] : [...schedulingTicketFields]);
      if (step === 1) setReview(form.getFieldsValue(true));
      setStep((current) => current === step ? Math.min(step + 1, 2) : current);
    } catch {
      // Form displays invalid fields on the current step.
    }
  }

  function submit(input: TicketInput) {
    if (step !== 2 || committed.current) return;
    committed.current = true;
    const next = run((current) => addTickets(current, [input]), '申请已提交');
    if (next) {
      browserStorage.removeItem(draftKey);
      void navigate(ticketPath(next.tickets[0].id), { replace: true });
    } else committed.current = false;
  }

  return (
    <div className="qa-page">
      <PageHeading title="分步申请" description="分步骤填写、校验和预览，提交后会生成一条真实可编辑的演示工单。" actions={<ExampleTag />} />
      <section className="qa-panel qa-example-panel qa-wizard">
        <Steps size="small" current={step} items={[{ title: '基本信息' }, { title: '安排处理' }, { title: '确认提交' }]} />
        <Form<TicketInput> form={form} name="ticket-request" layout="vertical" initialValues={initial} onFinish={submit} className="qa-section-body">
          <div hidden={step !== 0}><TicketBasics data={data} /></div>
          <div hidden={step !== 1}><TicketSchedule data={data} /></div>
          {step === 2 && review && <Descriptions column={{ xs: 1, sm: 2 }} bordered items={[
            { key: 'title', label: '工单标题', children: review.title },
            { key: 'name', label: '申请人', children: review.requester },
            { key: 'category', label: '工单分类', children: data.dictionary.find(({ id }) => id === review.categoryId)?.label },
            { key: 'channel', label: '来源渠道', children: data.dictionary.find(({ id }) => id === review.channelId)?.label },
            { key: 'team', label: '负责部门', children: data.departments.find(({ id }) => id === review.teamId)?.name },
            { key: 'schedule', label: '处理安排', children: `${review.dueOn} · ${priorities[review.priority]}` },
            { key: 'note', label: '问题说明', span: 'filled', children: review.description || '未填写' },
          ]} />}
          <div className="qa-wizard-actions">
            <Button icon={<SaveOutlined />} onClick={() => {
              browserStorage.setItem(draftKey, JSON.stringify(form.getFieldsValue(true)));
              void message.success('草稿已保存在当前浏览器');
            }}>暂存草稿</Button>
            <div>
              {step > 0 && <Button onClick={() => setStep(step - 1)}>上一步</Button>}
              {step < 2
                ? <Button key="next" type="primary" onClick={() => void advance()}>下一步</Button>
                : <Button key="submit" type="primary" onClick={() => form.submit()}>提交申请</Button>}
            </div>
          </div>
        </Form>
      </section>
    </div>
  );
}

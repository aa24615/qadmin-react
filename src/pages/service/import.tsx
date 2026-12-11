import { useRef, useState } from 'react';
import { Alert, Button, Tag, Upload } from 'antd';
import type { TableColumnsType } from 'antd';
import { DownloadOutlined, InboxOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { DirectoryTable } from '@/components/directory';
import { PageHeading, PanelHeading } from '@/components/page';
import { downloadCsv } from '@/core/csv';
import { maxImportBytes, maxImportRows, prepareImport, ticketCsvHeaders } from '@/examples/import-csv';
import type { ImportRow } from '@/examples/import-csv';
import { addTickets } from '@/examples/model';
import { ticketsPath } from '@/examples/paths';
import { ExampleTag, useExampleData } from '@/examples/store';

const columns: TableColumnsType<ImportRow> = [
  { title: '行号', dataIndex: 'line', width: 75 },
  { title: '工单标题', dataIndex: 'title', width: 220, render: (title: string) => title || '—' },
  { title: '校验结果', key: 'validation', render: (_, row) => row.error ? <span className="qa-negative">{row.error}</span> : <Tag color="green" variant="filled">可导入</Tag> },
];

export default function TicketImportPage() {
  const { data, run } = useExampleData();
  const navigate = useNavigate();
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const request = useRef(0);
  const invalid = rows.filter((row) => row.error).length;
  const category = data.dictionary.find(({ group, enabled }) => group === 'category' && enabled);
  const channel = data.dictionary.find(({ group, enabled }) => group === 'channel' && enabled);

  async function load(file: File) {
    const serial = ++request.current;
    setName(file.name);
    setRows([]);
    setError('');
    setReading(true);
    try {
      if (!/\.csv$/i.test(file.name)) throw new Error('请选择 CSV 文件。');
      if (file.size > maxImportBytes) throw new Error('CSV 文件不能超过 1 MB。');
      const source = await file.text();
      if (request.current === serial) setRows(prepareImport(source, data));
    } catch (reason) {
      if (request.current === serial) setError(reason instanceof Error ? reason.message : '文件读取失败。');
    } finally {
      if (request.current === serial) setReading(false);
    }
  }

  return (
    <div className="qa-page">
      <PageHeading title="批量导入" description="先读取并校验 CSV，再一次性创建工单；预览不会修改数据。" actions={
        <><ExampleTag /><Button icon={<DownloadOutlined />} onClick={() => downloadCsv('qadmin-ticket-template.csv', [
          ticketCsvHeaders,
          ['检查运营报表', '李明', data.departments[0]?.id ?? '', category?.code ?? '', channel?.code ?? '', '', '', '请核对渠道统计'],
        ])}>下载 CSV 模板</Button></>
      } />
      <section className="qa-panel qa-example-panel">
        <Upload.Dragger accept=".csv,text/csv" multiple={false} showUploadList={false} beforeUpload={(file) => { void load(file); return Upload.LIST_IGNORE; }}>
          <p className="ant-upload-drag-icon"><InboxOutlined /></p>
          <p className="ant-upload-text">点击或拖拽 CSV 文件到这里</p>
          <p className="ant-upload-hint">UTF-8 编码，单次 {maxImportRows} 条以内，文件最大 1 MB</p>
        </Upload.Dragger>
        <div className="qa-section-body qa-muted">表格中的部门字段填写部门标识，分类和来源字段填写字典编码。优先级允许 low / normal / high，留空时使用演示系统参数。</div>
      </section>
      {error && <Alert showIcon type="error" title="无法读取导入数据" description={error} />}
      {reading && <Alert showIcon type="info" title="正在读取 CSV" />}
      {rows.length > 0 && (
        <section className="qa-panel qa-example-panel">
          <PanelHeading title="数据预览" description={`${name} · ${rows.length - invalid} 条可导入，${invalid} 条需修正`} extra={
            <Button type="primary" disabled={invalid > 0} onClick={() => {
              const inputs = rows.flatMap(({ input }) => input ? [input] : []);
              if (run((current) => addTickets(current, inputs), `已导入 ${inputs.length} 条工单`)) void navigate(ticketsPath);
            }}>确认导入</Button>
          } />
          <div className="qa-section-body"><DirectoryTable columns={columns} rows={rows} width={480} pagination={{ pageSize: 8, hideOnSinglePage: true }} /></div>
          {invalid > 0 && <Alert className="qa-section-body" type="warning" showIcon title="请修正错误行后重新上传，未写入任何工单。" />}
        </section>
      )}
    </div>
  );
}

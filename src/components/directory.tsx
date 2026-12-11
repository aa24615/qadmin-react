import { Empty, Input, Table } from 'antd';
import type { TableColumnsType, TablePaginationConfig, TableProps } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { usePreferences } from '@/core/preferences';

export function DirectorySearch({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <Input
      className="qa-directory-search"
      prefix={<SearchOutlined />}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={label}
      placeholder={label}
      maxLength={100}
      allowClear
    />
  );
}

export function DirectoryTable<Row extends { id: string }>({
  rows, columns, pagination, rowSelection, width = 780, empty = '没有符合条件的记录', size,
}: {
  rows: Row[];
  columns: TableColumnsType<Row>;
  pagination: false | TablePaginationConfig;
  rowSelection?: TableProps<Row>['rowSelection'];
  width?: number;
  empty?: string;
  size?: 'middle' | 'small';
}) {
  const { settings } = usePreferences();
  return (
    <Table<Row>
      rowKey="id"
      columns={columns}
      dataSource={rows}
      size={size ?? (settings.denseTables ? 'small' : 'middle')}
      scroll={{ x: width }}
      pagination={pagination}
      rowSelection={rowSelection}
      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={empty} /> }}
    />
  );
}

import { useEffect, useState } from 'react';
import { App, Button, Drawer, Popconfirm, Space, Upload } from 'antd';
import type { TableColumnsType } from 'antd';
import { DownloadOutlined, FileOutlined, InboxOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DirectorySearch, DirectoryTable } from '@/components/directory';
import { LoadError, Loading, PageHeading } from '@/components/page';
import { formatDateTime, matchKeyword } from '@/core/format';
import { useIdentity } from '@/core/identity';
import { useListUrl } from '@/core/list-url';
import { addFile, downloadLocalFile, listFiles, maxFileSize, removeFile } from '@/examples/files';
import type { LocalFile } from '@/examples/files';
import { ExampleTag } from '@/examples/store';

function bytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function FilePreview({ file, onClose }: { file: LocalFile; onClose: () => void }) {
  const image = /^image\/(?:png|jpeg|gif|webp|avif|bmp)$/i.test(file.mime);
  const text = file.mime.startsWith('text/') || ['application/json', 'application/xml'].includes(file.mime)
    || /\.(txt|csv|json|md|log)$/i.test(file.name);
  const [url, setUrl] = useState('');
  const [content, setContent] = useState<string>();

  useEffect(() => {
    if (image) {
      const objectUrl = URL.createObjectURL(file.blob);
      setUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    }
    if (text) {
      let active = true;
      void file.blob.slice(0, 20 * 1024).text().then((value) => { if (active) setContent(value); }, () => {
        if (active) setContent('无法读取文件预览。');
      });
      return () => { active = false; };
    }
  }, [file, image, text]);

  return (
    <Drawer title={file.name} size={600} open onClose={onClose} footer={<div className="qa-editor-footer">
      <Button icon={<DownloadOutlined />} onClick={() => downloadLocalFile(file)}>下载原文件</Button>
    </div>}>
      <p className="qa-muted">{file.mime || '未知类型'} · {bytes(file.size)}</p>
      {image && url && <img className="qa-file-image" src={url} alt={file.name} />}
      {!image && text && <>
        {content === undefined ? <Loading /> : <pre className="qa-file-text">{content || '空文件'}</pre>}
        {file.size > 20 * 1024 && <p className="qa-muted">仅预览前 20 KB。</p>}
      </>}
      {!image && !text && <p>该格式仅支持下载。</p>}
    </Drawer>
  );
}

export default function FilesPage() {
  const { user } = useIdentity();
  const { message } = App.useApp();
  const client = useQueryClient();
  const { keyword, filter, pagination } = useListUrl();
  const [preview, setPreview] = useState<LocalFile>();
  const queryKey = ['console', user.id, 'example-files'];
  const query = useQuery({ queryKey, queryFn: () => listFiles(user.id) });
  const errorToast = (error: Error) => { void message.error(error.message || '无法操作本地文件。'); };
  const refresh = () => client.invalidateQueries({ queryKey });
  const upload = useMutation({ mutationFn: (file: File) => addFile(user.id, file), onSuccess: refresh, onError: errorToast });
  const remove = useMutation({ mutationFn: (id: string) => removeFile(user.id, id), onSuccess: refresh, onError: errorToast });
  const rows = (query.data ?? []).filter(({ name, mime }) => matchKeyword(keyword, name, mime));
  const columns: TableColumnsType<LocalFile> = [
    { title: '文件名', key: 'name', width: 220, render: (_, file) => (
      <Button type="link" className="qa-file-link" aria-label={`预览 ${file.name}`} icon={<FileOutlined />} onClick={() => setPreview(file)}>{file.name}</Button>
    ) },
    { title: '类型', dataIndex: 'mime', width: 150, ellipsis: true, render: (mime: string) => mime || '文件' },
    { title: '大小', dataIndex: 'size', width: 95, render: bytes },
    { title: '添加时间', dataIndex: 'at', width: 140, render: formatDateTime },
    { title: '操作', key: 'action', width: 140, render: (_, file) => (
      <Space size={2}>
        <Button type="link" size="small" aria-label={`下载 ${file.name}`} onClick={() => downloadLocalFile(file)}>下载</Button>
        <Popconfirm title="删除该文件？" okButtonProps={{ danger: true, 'aria-label': '确认删除文件' }} onConfirm={() => remove.mutateAsync(file.id).catch(() => undefined)}>
          <Button type="link" size="small" danger aria-label={`删除 ${file.name}`}>删除</Button>
        </Popconfirm>
      </Space>
    ) },
  ];

  return (
    <div className="qa-page">
      <PageHeading title="文件中心" description="拖拽添加、预览与下载常用文件。文件保存在当前浏览器，不会上传到服务端。" actions={<ExampleTag />} />
      <section className="qa-panel qa-example-panel">
        <Upload.Dragger multiple showUploadList={false} beforeUpload={(file) => {
          if (file.size > maxFileSize) void message.warning(`${file.name} 超过 10 MB，未保存。`);
          else upload.mutate(file);
          return Upload.LIST_IGNORE;
        }}>
          <p className="ant-upload-drag-icon"><InboxOutlined /></p>
          <p className="ant-upload-text">点击或拖拽文件到这里</p>
          <p className="ant-upload-hint">支持多选，单个文件最大 10 MB</p>
        </Upload.Dragger>
      </section>
      {query.isPending && <div className="qa-panel"><Loading /></div>}
      {query.isError && <LoadError error={query.error} retry={() => void query.refetch()} />}
      {query.data && <section className="qa-panel qa-directory">
        <div className="qa-directory-toolbar"><DirectorySearch label="搜索文件名或类型" value={keyword} onChange={(q) => filter({ q })} /></div>
        <DirectoryTable rows={rows} columns={columns} pagination={pagination(rows.length)} width={745} empty="没有符合条件的文件" />
      </section>}
      {preview && <FilePreview file={preview} onClose={() => setPreview(undefined)} />}
    </div>
  );
}

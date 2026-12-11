import { describe, expect, it, vi } from 'vitest';
import { createHttpApi } from './http';

describe('HTTP 适配器', () => {
  it('传递会话 Cookie、JSON 请求体和 URL 编码', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
    const api = createHttpApi('/api/', fetcher);
    await api.saveRole({ name: '运营', description: '', permissions: [] }, 'role/a');
    expect(fetcher).toHaveBeenCalledWith('/api/roles/role%2Fa', expect.objectContaining({
      method: 'PUT',
      credentials: 'include',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '运营', description: '', permissions: [] }),
    }));
    await api.deleteUser('u-a');
    expect(fetcher).toHaveBeenLastCalledWith('/api/users/u-a', expect.objectContaining({ method: 'DELETE' }));
  });

  it('区分未登录、权限拒绝、服务异常和无效响应', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ message: 'Unauthorized' }, { status: 401 }))
      .mockResolvedValueOnce(Response.json({ message: '无权读取' }, { status: 403 }))
      .mockResolvedValueOnce(new Response('<html></html>', { status: 502 }))
      .mockResolvedValueOnce(new Response('<html></html>', { status: 200 }))
      .mockRejectedValueOnce(new TypeError('network'));
    const api = createHttpApi('/api', fetcher);
    await expect(api.getSession()).resolves.toBeNull();
    await expect(api.listUsers()).rejects.toMatchObject({ status: 403, message: '无权读取' });
    await expect(api.listRoles()).rejects.toMatchObject({ status: 502 });
    await expect(api.getDashboard(7)).rejects.toMatchObject({ message: '服务返回了无法识别的响应。' });
    await expect(api.listActivity()).rejects.toMatchObject({ status: 0 });
  });

  it('向读取请求传递取消信号', async () => {
    const controller = new AbortController();
    const abort = new DOMException('aborted', 'AbortError');
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(abort);
    controller.abort();
    const api = createHttpApi('/api', fetcher);
    await expect(api.getDashboard(30, controller.signal)).rejects.toBe(abort);
    expect(fetcher).toHaveBeenCalledWith('/api/dashboard?range=30', expect.objectContaining({ signal: controller.signal }));
  });
});

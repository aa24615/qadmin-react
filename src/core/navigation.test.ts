import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';
import { clampPage } from './list-url';
import { returnPath } from './navigation';
import { sanitizePreferences } from './preferences';

describe('框架工具', () => {
  it('保留站内登录返回路径并拒绝外部地址', () => {
    const fallback = '/overview';
    const from = '/system/users?q=admin#table';
    expect(returnPath({ from }, fallback)).toBe(from);
    for (const invalid of ['https://example.com', '//example.com', '/\\example.com', '/\t/example.com', '/login?x=1', null]) {
      expect(returnPath({ from: invalid }, fallback)).toBe(fallback);
    }
  });

  it('在筛选或删除后将分页限制在有效范围内', () => {
    expect(clampPage(8, 8, 11)).toBe(2);
    expect(clampPage(2, 8, 0)).toBe(1);
    expect(clampPage(0.5, 8, 15)).toBe(1);
  });

  it('对 CSV 转义逗号、引号和类似电子表格公式的值', () => {
    expect(toCsv([['成员', 'A, B', '带"引号"', ' =1+1'], ['@name', '正常条目']]))
      .toBe('"成员","A, B","带""引号""","\' =1+1"\r\n"\'@name","正常条目"');
  });

  it('保留有效的旧偏好，为缺失和无效值使用默认项', () => {
    expect(sanitizePreferences({ scheme: 'dark', palette: '__proto__', showTabs: false, compactNav: 'no' }))
      .toEqual({
        scheme: 'dark', palette: 'blue', layout: 'side', compactNav: false, showTabs: false,
        denseTables: false, showFooter: true, showWatermark: false,
      });
    expect(sanitizePreferences({ palette: ['teal'] }).palette).toBe('blue');
    expect(sanitizePreferences({ palette: 'teal', layout: 'mix', showFooter: false, showWatermark: true }))
      .toMatchObject({ palette: 'teal', layout: 'mix', showFooter: false, showWatermark: true });
    expect(sanitizePreferences({ layout: 'horizontal' }).layout).toBe('side');
  });
});

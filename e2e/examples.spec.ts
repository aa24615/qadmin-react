import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });

async function login(page: Page, target = '/') {
  await page.goto(target);
  await page.getByRole('button', { name: '登录 QAdmin' }).click();
}

async function select(page: Page, label: string, value: string) {
  await page.getByRole('combobox', { name: label }).click();
  await page.locator('.ant-select-dropdown:visible').getByText(value, { exact: true }).click();
}

test('分步校验、创建工单、看板流转和通知已读', async ({ page }) => {
  await login(page, '/service/request');
  await expect(heading(page, '分步申请')).toBeVisible();
  await page.getByRole('button', { name: '下一步' }).click();
  await expect(page.getByText('请填写工单标题')).toBeVisible();
  await page.getByRole('textbox', { name: '工单标题' }).fill('验证分步申请');
  await page.getByRole('textbox', { name: '申请人' }).fill('测试人员');
  await select(page, '工单分类', '系统故障');
  await select(page, '来源渠道', '网页提交');
  await page.getByRole('button', { name: '暂存草稿' }).click();
  await page.reload();
  await expect(page.getByRole('textbox', { name: '工单标题' })).toHaveValue('验证分步申请');
  await page.getByRole('button', { name: '下一步' }).click();
  await select(page, '负责部门', '技术支持组');
  await page.getByRole('button', { name: '下一步' }).click();
  await expect(page.getByText('验证分步申请', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/service\/request$/);
  await page.getByRole('button', { name: '提交申请' }).click();
  await expect(heading(page, '验证分步申请')).toBeVisible();
  await expect(page).toHaveURL(/\/service\/tickets\/ticket-7$/);
  await expect(page.getByRole('navigation', { name: '页面标签' }).getByRole('link', { name: /工单详情/ })).toBeVisible();

  await page.getByRole('navigation', { name: '侧边导航' }).getByRole('link', { name: '工单看板' }).click();
  await page.getByRole('button', { name: '流转 QA-0007' }).click();
  await page.getByRole('menuitem', { name: '处理中' }).click();
  await expect(page.getByRole('region', { name: '处理中' }).getByRole('link', { name: '验证分步申请' })).toBeVisible();
  await page.getByRole('button', { name: '消息通知' }).click();
  await expect(heading(page, '消息通知')).toBeVisible();
  await page.getByRole('button', { name: /工单状态更新.*验证分步申请/ }).click();
  await expect(page.getByRole('dialog', { name: '工单状态更新' })).toBeVisible();
  await page.getByRole('link', { name: '查看关联工单' }).click();
  await expect(page.getByText('状态从「待处理」改为「处理中」')).toBeVisible();
});

test('CSV 无效行拦截、通过后导入和文件持久化预览', async ({ page }) => {
  await login(page, '/service/import');
  await expect(heading(page, '批量导入')).toBeVisible();
  const csv = (team: string) => Buffer.from(`title,requester,department,category,channel,priority,dueOn,description\n导入回归工单,小贾,${team},system,web,normal,2026-12-29,检查内容`);
  const file = page.locator('input[type=file]');
  await file.setInputFiles({ name: 'batch.csv', mimeType: 'text/csv', buffer: csv('missing') });
  await expect(page.getByText('请选择有效的负责部门。')).toBeVisible();
  await expect(page.getByRole('button', { name: '确认导入' })).toBeDisabled();
  await file.setInputFiles({ name: 'batch.csv', mimeType: 'text/csv', buffer: csv('tech') });
  await page.getByRole('button', { name: '确认导入' }).click();
  await expect(page.getByRole('link', { name: '导入回归工单' })).toBeVisible();

  await page.goto('/content/files');
  await expect(heading(page, '文件中心')).toBeVisible();
  await file.setInputFiles({ name: 'guide.txt', mimeType: 'text/plain', buffer: Buffer.from('QAdmin 本地文件内容') });
  await expect(page.getByRole('button', { name: '预览 guide.txt' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: '预览 guide.txt' }).click();
  await expect(page.getByText('QAdmin 本地文件内容')).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '下载原文件' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('guide.txt');
});

test('其余新增入口均可打开，支持报表钻取和错误重试', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await login(page, '/reports');
  await expect(heading(page, '运营报表')).toBeVisible();
  await page.getByRole('button', { name: /^\d{4}-\d{2}-\d{2}$/ }).first().click();
  await expect(page.getByRole('dialog', { name: /指标明细/ })).toBeVisible();
  for (const [path, title] of [
    ['/service/calendar', '工单日程'],
    ['/content/departments', '组织架构'],
    ['/content/dictionary', '数据字典'],
    ['/content/parameters', '系统参数'],
    ['/system/navigation', '菜单目录'],
    ['/examples/feedback', '状态与反馈'],
  ]) {
    await page.goto(path);
    await expect(heading(page, title)).toBeVisible();
  }
  await page.getByText('加载错误', { exact: true }).click();
  await expect(page.getByText('这是一条演示错误，可点击重试恢复。')).toBeVisible();
  await page.getByRole('button', { name: /重试|重 试/ }).click();
  await expect(page.getByText('查询成功')).toBeVisible();
  expect(errors).toEqual([]);
});

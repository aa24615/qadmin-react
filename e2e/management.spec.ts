import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function enter(page: Page, account: '访客' | '运营员' | '管理员', path: string) {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: '登录后台' })).toBeVisible();
  await page.getByRole('button', { name: `使用${account}演示账号` }).click();
  await page.getByRole('button', { name: '登录 QAdmin' }).click();
  await page.goto(path);
}

test('申请从草稿提交到审批通过，并出现在登录日志', async ({ page }) => {
  await enter(page, '访客', '/workflow/requests');
  await expect(page.getByRole('heading', { name: '我的申请' })).toBeVisible();
  await page.getByRole('button', { name: '新建申请' }).click();
  const editor = page.getByRole('dialog', { name: '新建申请' });
  await editor.getByRole('textbox', { name: '申请标题' }).fill('申请共享目录');
  await editor.getByRole('combobox', { name: '申请类型' }).click();
  await page.locator('.ant-select-dropdown:visible').getByText('资源申请', { exact: true }).click();
  await editor.getByRole('textbox', { name: '申请说明' }).fill('需要读取共享资料。');
  await editor.getByRole('button', { name: /保\s*存/ }).click();
  await expect(page.getByRole('link', { name: '申请共享目录' })).toBeVisible();
  await page.getByRole('link', { name: '申请共享目录' }).click();
  await page.getByRole('button', { name: '提交审批' }).click();
  await expect(page.getByText('待审批')).toBeVisible();

  await page.getByRole('button', { name: '账户菜单' }).click();
  await page.getByRole('menuitem', { name: '退出登录' }).click();
  await enter(page, '运营员', '/workflow/review');
  await page.getByRole('link', { name: '申请共享目录' }).click();
  await page.getByRole('textbox', { name: '审批意见' }).fill('同意');
  await page.getByRole('button', { name: '通过申请' }).click();
  await expect(page.getByText('已通过', { exact: true })).toBeVisible();
  await page.goto('/system/login-logs');
  await expect(page.getByRole('row', { name: /登录 QAdmin/ }).first()).toBeVisible();
});

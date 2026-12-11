import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const side = (page: Page) => page.getByRole('navigation', { name: '侧边导航' });
const tabs = (page: Page) => page.getByRole('navigation', { name: '页面标签' });
const menuItem = (page: Page, name: string) => page.getByRole('menu').last().getByRole('menuitem', { name, exact: true });

async function login(page: Page) {
  await page.goto('/');
  await expect(heading(page, '登录后台')).toBeVisible();
  await page.getByRole('button', { name: '登录 QAdmin' }).click();
  await expect(heading(page, '运营概览')).toBeVisible();
}

test('导航布局、页脚、水印、全屏和锁屏', async ({ page }) => {
  await login(page);
  await expect(page.getByRole('contentinfo', { name: '控制台页脚' })).toBeVisible();
  await page.goto('/system/login-logs');
  await page.getByRole('textbox', { name: '搜索账号或事件' }).fill('登录 QAdmin');
  await expect(page.getByRole('row', { name: /登录 QAdmin/ }).first()).toBeVisible();
  const signedIn = await page.getByRole('row', { name: /登录 QAdmin/ }).count();
  await page.getByRole('textbox', { name: '搜索账号或事件' }).fill('登录校验未通过');
  await expect(page.getByRole('row', { name: /登录校验未通过/ }).first()).toBeVisible();
  const rejected = await page.getByRole('row', { name: /登录校验未通过/ }).count();

  await side(page).getByRole('link', { name: '界面偏好', exact: true }).click();
  await page.getByText('顶栏', { exact: true }).click();
  await expect(page.locator('.qa-aside')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: '顶部导航' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('navigation', { name: '顶部导航' })).toBeVisible();
  await page.getByRole('navigation', { name: '顶部导航' }).getByRole('button', { name: '工作空间' }).click();
  await menuItem(page, '运营概览').click();
  await expect(heading(page, '运营概览')).toBeVisible();

  await page.getByRole('navigation', { name: '顶部导航' }).getByRole('button', { name: '个人' }).click();
  await menuItem(page, '界面偏好').click();
  await page.getByText('混合', { exact: true }).click();
  await expect(page.getByRole('navigation', { name: '导航分组' })).toBeVisible();
  await expect(page.locator('.qa-aside')).toBeVisible();
  await page.getByRole('navigation', { name: '导航分组' }).getByRole('button', { name: '系统管理' }).click();
  await expect(heading(page, '用户管理')).toBeVisible();
  await page.getByRole('navigation', { name: '导航分组' }).getByRole('button', { name: '个人' }).click();
  await side(page).getByRole('link', { name: '界面偏好', exact: true }).click();
  await page.getByText('侧栏', { exact: true }).click();
  await expect(page.getByRole('navigation', { name: '顶部导航' })).toHaveCount(0);

  await page.getByRole('switch', { name: '显示页脚' }).click();
  await expect(page.getByRole('contentinfo', { name: '控制台页脚' })).toHaveCount(0);
  await page.getByRole('switch', { name: '显示页脚' }).click();
  await expect(page.getByRole('contentinfo', { name: '控制台页脚' })).toBeVisible();
  await page.getByRole('switch', { name: '显示水印' }).click();
  await expect(page.locator('.qa-watermark')).toBeVisible();
  await page.reload();
  await expect(page.locator('.qa-watermark')).toBeVisible();
  await page.getByRole('switch', { name: '显示水印' }).click();
  await expect(page.locator('.qa-watermark')).toHaveCount(0);

  await page.getByRole('button', { name: '内容全屏' }).click();
  await expect(page.getByRole('button', { name: '退出内容全屏' })).toBeVisible();
  await expect(page.locator('.qa-aside')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('.qa-aside')).toBeVisible();

  await page.getByRole('button', { name: '锁定屏幕' }).click();
  const dialog = page.getByRole('dialog', { name: '屏幕已锁定' });
  await dialog.getByLabel('登录密码').fill('wrong-pass');
  await dialog.getByRole('button', { name: '解锁' }).click();
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('登录密码').fill('qadmin123');
  await dialog.getByRole('button', { name: '解锁' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: '锁定屏幕' }).click();
  await page.reload();
  await expect(page.getByRole('dialog', { name: '屏幕已锁定' })).toBeVisible();
  await page.getByLabel('登录密码').fill('qadmin123');
  await page.getByRole('button', { name: '解锁' }).click();
  await expect(page.getByRole('dialog', { name: '屏幕已锁定' })).toHaveCount(0);

  await page.goto('/system/login-logs');
  await page.getByRole('textbox', { name: '搜索账号或事件' }).fill('登录 QAdmin');
  await expect(page.getByRole('row', { name: /登录 QAdmin/ })).toHaveCount(signedIn);
  await page.getByRole('textbox', { name: '搜索账号或事件' }).fill('登录校验未通过');
  await expect(page.getByRole('row', { name: /登录校验未通过/ })).toHaveCount(rejected);
});

test('标签可关闭一侧、关闭非固定并刷新当前页', async ({ page }) => {
  await login(page);
  await side(page).getByRole('link', { name: '用户管理', exact: true }).click();
  await side(page).getByRole('link', { name: '角色权限', exact: true }).click();
  await side(page).getByRole('link', { name: '操作日志', exact: true }).click();
  await tabs(page).getByRole('link', { name: '角色权限' }).click({ button: 'right' });
  await menuItem(page, '关闭右侧').click();
  await expect(tabs(page).getByRole('link', { name: '操作日志' })).toHaveCount(0);
  await expect(heading(page, '角色权限')).toBeVisible();
  await expect(tabs(page).getByRole('link', { name: '用户管理' })).toBeVisible();

  await side(page).getByRole('link', { name: '操作日志', exact: true }).click();
  await tabs(page).getByRole('button', { name: '标签操作' }).click();
  await menuItem(page, '关闭左侧').click();
  await expect(tabs(page).getByRole('link', { name: '用户管理' })).toHaveCount(0);
  await expect(tabs(page).getByRole('link', { name: '角色权限' })).toHaveCount(0);
  await expect(heading(page, '操作日志')).toBeVisible();

  await side(page).getByRole('link', { name: '状态与反馈', exact: true }).click();
  await page.getByRole('button', { name: '打开确认弹窗' }).click();
  await page.getByRole('dialog', { name: '确认这次示例操作？' }).getByRole('button', { name: /确\s*定/ }).click();
  await expect(page.getByText('本次确认次数')).toContainText('1');
  await tabs(page).getByRole('button', { name: '标签操作' }).click();
  await menuItem(page, '刷新当前页').click();
  await expect(page.getByText('本次确认次数')).toContainText('0');

  await tabs(page).getByRole('button', { name: '标签操作' }).click();
  await menuItem(page, '关闭所有非固定标签').click();
  await expect(heading(page, '运营概览')).toBeVisible();
  await expect(tabs(page).getByRole('link', { name: '状态与反馈' })).toHaveCount(0);
});

test('用户表记住列与密度，保存资料后进入结果页', async ({ page }) => {
  await login(page);
  await side(page).getByRole('link', { name: '用户管理', exact: true }).click();
  await page.getByRole('button', { name: '列显示' }).click();
  await page.getByRole('checkbox', { name: '邮箱' }).uncheck();
  await expect(page.getByRole('columnheader', { name: '邮箱' })).toHaveCount(0);
  await page.getByRole('radiogroup', { name: '表格密度' }).getByText('紧凑', { exact: true }).click();
  await page.reload();
  await expect(page.getByRole('columnheader', { name: '邮箱' })).toHaveCount(0);
  await expect(page.locator('.qa-directory .ant-table-small')).toBeVisible();
  await page.getByRole('button', { name: '列显示' }).click();
  await page.getByRole('checkbox', { name: '邮箱' }).check();
  await expect(page.getByRole('columnheader', { name: '邮箱' })).toBeVisible();

  await side(page).getByRole('link', { name: '个人中心', exact: true }).click();
  await expect(page.getByText('账号安全')).toBeVisible();
  await page.getByRole('textbox', { name: '显示名称' }).fill('管理员甲');
  await page.getByRole('button', { name: '保存资料' }).click();
  await expect(heading(page, '资料已保存')).toBeVisible();
  await page.getByRole('button', { name: '返回个人中心' }).click();
  await expect(page.getByRole('textbox', { name: '显示名称' })).toHaveValue('管理员甲');
  await page.goto('/result');
  await expect(heading(page, '操作结果')).toBeVisible();
  await page.goto('/result?kind=error&title=未能完成&detail=请稍后再试&back=https://example.com');
  await expect(heading(page, '未能完成')).toBeVisible();
  await page.getByRole('button', { name: '返回运营概览' }).click();
  await expect(heading(page, '运营概览')).toBeVisible();
});

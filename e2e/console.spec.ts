import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const side = (page: Page) => page.getByRole('navigation', { name: '侧边导航' });
const tabs = (page: Page) => page.getByRole('navigation', { name: '页面标签' });
const openPage = (page: Page, name: string) => side(page).getByRole('link', { name, exact: true }).click();

async function login(page: Page, account?: '运营员' | '访客') {
  await expect(heading(page, '登录后台')).toBeVisible();
  if (account) await page.getByRole('button', { name: `使用${account}演示账号` }).click();
  await page.getByRole('button', { name: '登录 QAdmin' }).click();
}

async function logout(page: Page) {
  await page.getByRole('button', { name: '账户菜单' }).click();
  await page.getByRole('menuitem', { name: '退出登录' }).click();
  await expect(heading(page, '登录后台')).toBeVisible();
}

test('仪表盘时间范围、键盘搜索和标签页保留筛选', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/');
  await login(page);
  await expect(heading(page, '运营概览')).toBeVisible();
  await expect(page.locator('.recharts-area-area').first()).toBeVisible();
  await page.getByText('近 30 天', { exact: true }).click();
  await expect(page.getByText('最近 30 天累计')).toBeVisible();

  await page.keyboard.press('Control+k');
  const search = page.getByRole('textbox', { name: '搜索功能名称' });
  await search.fill('用户管理');
  await search.press('Enter');
  await expect(heading(page, '用户管理')).toBeVisible();

  await page.getByRole('textbox', { name: '搜索姓名、账号或邮箱' }).fill('linjia');
  await expect(page.getByRole('row', { name: /林佳/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /林晓/ })).toHaveCount(0);
  await openPage(page, '操作日志');
  await expect(heading(page, '操作日志')).toBeVisible();
  await tabs(page).getByRole('link', { name: '用户管理' }).click();
  await expect(page.getByRole('textbox', { name: '搜索姓名、账号或邮箱' })).toHaveValue('linjia');
  await tabs(page).getByRole('button', { name: '关闭用户管理标签' }).click();
  await expect(tabs(page).getByRole('link', { name: '用户管理' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('角色配置、用户增改删与操作日志导出', async ({ page }) => {
  await page.goto('/');
  await login(page);
  await openPage(page, '角色权限');
  await page.getByRole('button', { name: '新增角色' }).click();
  const roleDrawer = page.getByRole('dialog', { name: '新增角色' });
  await roleDrawer.getByRole('textbox', { name: '角色名称' }).fill('审计观察员');
  await roleDrawer.getByRole('checkbox', { name: '查看操作日志' }).check();
  await roleDrawer.getByRole('button', { name: '保存角色' }).click();
  await expect(page.getByRole('row', { name: /审计观察员/ })).toBeVisible();
  await expect(roleDrawer).toBeHidden();

  await openPage(page, '用户管理');
  await page.getByRole('button', { name: '新增用户' }).click();
  const userDrawer = page.getByRole('dialog', { name: '新增用户' });
  await userDrawer.getByRole('textbox', { name: '登录账号' }).fill('quality-test');
  await userDrawer.getByRole('textbox', { name: '姓名' }).fill('测试成员');
  await userDrawer.getByRole('textbox', { name: '邮箱' }).fill('quality-test@example.com');
  await userDrawer.getByRole('combobox', { name: '所属角色' }).click();
  await page.locator('.ant-select-dropdown:visible').getByText('审计观察员', { exact: true }).click();
  await userDrawer.getByRole('button', { name: '保存用户' }).click();
  const member = page.getByRole('row', { name: /quality-test/ });
  await expect(member).toContainText('审计观察员');
  await member.getByRole('button', { name: '编辑 测试成员' }).click();
  const edit = page.getByRole('dialog', { name: '编辑用户' });
  await edit.getByRole('textbox', { name: '姓名' }).fill('更新后的成员');
  await edit.getByRole('button', { name: '保存用户' }).click();
  await expect(member).toContainText('更新后的成员');
  await page.reload();
  await expect(member).toContainText('更新后的成员');
  await member.getByRole('button', { name: '删除 更新后的成员' }).click();
  await page.getByRole('button', { name: '确认删除用户' }).click();
  await expect(member).toHaveCount(0);

  await openPage(page, '操作日志');
  await page.getByRole('textbox', { name: '搜索操作人或操作详情' }).fill('更新后的成员');
  await expect(page.getByRole('row', { name: /删除了成员 更新后的成员/ })).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '导出筛选结果' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^qadmin-activity-.*\.csv$/);
});

test('未登录深链、只读角色与 403/404', async ({ page }) => {
  await page.goto('/system/users?q=linjia');
  await login(page, '运营员');
  await expect(page).toHaveURL(/\/system\/users\?q=linjia$/);
  await expect(page.getByRole('row', { name: /林佳/ })).toBeVisible();
  await expect(page.getByRole('button', { name: '新增用户' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '编辑 林佳' })).toHaveCount(0);
  await expect(side(page).getByRole('link', { name: '角色权限' })).toHaveCount(0);
  await page.goto('/system/roles');
  await expect(heading(page, '没有访问权限')).toBeVisible();
  await page.goto('/missing-page');
  await expect(heading(page, '此页面不存在')).toBeVisible();
  await logout(page);
  await login(page, '访客');
  await expect(heading(page, '运营概览')).toBeVisible();
  await expect(side(page).getByRole('link', { name: '用户管理' })).toHaveCount(0);
  await expect(heading(page, '最近动态')).toHaveCount(0);
});

test('品牌色实时应用到组件、Logo 和横幅，并在深色模式刷新后保留', async ({ page }) => {
  await page.goto('/');
  await expect(heading(page, '登录后台')).toBeVisible();
  const loginAside = page.locator('.qa-login-aside');
  const blueLogin = await loginAside.evaluate((element) => getComputedStyle(element).backgroundImage);
  await login(page);
  const banner = page.locator('.qa-overview-banner');
  const art = page.locator('.qa-banner-art linearGradient stop').first();
  const logo = page.locator('.qa-aside .qa-brand-mark stop').last();
  await expect(banner).toBeVisible();
  await expect(logo).toHaveCSS('stop-color', 'rgb(36, 94, 234)');
  const blueBanner = await banner.evaluate((element) => getComputedStyle(element).backgroundImage);
  const blueArt = await art.evaluate((element) => getComputedStyle(element).stopColor);

  await openPage(page, '界面偏好');
  const primary = page.locator('.qa-theme-preview .ant-btn-primary');
  const tag = page.locator('.qa-theme-preview .qa-brand-tag');
  await page.getByRole('button', { name: '暮云紫' }).click();
  await expect(primary).toHaveCSS('background-color', 'rgb(117, 71, 221)');
  await expect(tag).toHaveCSS('color', 'rgb(117, 71, 221)');
  await expect(logo).toHaveCSS('stop-color', 'rgb(117, 71, 221)');
  await openPage(page, '运营概览');
  await expect(banner).toBeVisible();
  await expect(banner).not.toHaveCSS('background-image', blueBanner);
  await expect(banner).not.toHaveCSS('background-image', 'none');
  await expect(art).not.toHaveCSS('stop-color', blueArt);

  await openPage(page, '界面偏好');
  await page.getByText('深色', { exact: true }).click();
  await openPage(page, '用户管理');
  const edit = page.getByRole('button', { name: '编辑 林佳' });
  const violetLink = await edit.evaluate((element) => getComputedStyle(element).color);
  await openPage(page, '界面偏好');
  await page.getByRole('button', { name: '松石青' }).click();
  await expect(tag).toHaveCSS('color', 'rgb(146, 198, 194)');
  await openPage(page, '用户管理');
  await expect(edit).not.toHaveCSS('color', violetLink);
  const tealLink = await edit.evaluate((element) => getComputedStyle(element).color);

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-qa-theme', 'dark');
  await expect(edit).toHaveCSS('color', tealLink);
  await expect(logo).toHaveCSS('stop-color', 'rgb(8, 126, 117)');
  await logout(page);
  await expect(loginAside).not.toHaveCSS('background-image', blueLogin);
  await expect(loginAside).not.toHaveCSS('background-image', 'none');
  await login(page);
  await openPage(page, '界面偏好');
  await page.getByRole('button', { name: '恢复默认' }).click();
  await expect(primary).toHaveCSS('background-color', 'rgb(36, 94, 234)');
  await expect(logo).toHaveCSS('stop-color', 'rgb(36, 94, 234)');
});

test('小屏导航、主题偏好和个人待办持久化', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await login(page);
  await expect(heading(page, '运营概览')).toBeVisible();
  expect(await page.locator('html').evaluate((root) => root.scrollWidth <= root.clientWidth)).toBe(true);

  await page.getByRole('button', { name: '切换侧边导航' }).click();
  await openPage(page, '界面偏好');
  await expect(heading(page, '界面偏好')).toBeVisible();
  await page.getByText('深色', { exact: true }).click();
  await page.getByRole('button', { name: '暮云紫' }).click();
  await page.getByRole('switch', { name: '显示页面标签' }).click();
  await expect(tabs(page)).toHaveCount(0);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-qa-theme', 'dark');
  await expect(page.getByRole('button', { name: '暮云紫' })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: '切换侧边导航' }).click();
  await openPage(page, '个人工作台');
  await page.getByRole('textbox', { name: '待办内容' }).fill('核对权限配置');
  await page.getByRole('button', { name: '添加待办' }).click();
  const task = page.getByRole('checkbox', { name: '核对权限配置' });
  await task.check();
  await page.reload();
  await expect(task).toBeChecked();
  await page.getByRole('button', { name: '删除待办：核对权限配置' }).click();
  await expect(task).toHaveCount(0);
});

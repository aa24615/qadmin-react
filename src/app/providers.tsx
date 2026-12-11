import { useEffect, useLayoutEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
import { App as AntdApp, ConfigProvider, theme } from 'antd';
import type { ThemeConfig } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { QueryClientProvider } from '@tanstack/react-query';
import { isDemo } from '@/api/client';
import { demoDataKey, demoSessionKey } from '@/api/demo';
import { consoleKey, queryClient, sessionKey } from '@/api/queries';
import { palettes, PreferencesProvider, usePreferences } from '@/core/preferences';

function ThemedApp({ children }: { children: ReactNode }) {
  const { dark, settings } = usePreferences();
  const { color, darkText } = palettes[settings.palette];
  const accentText = dark ? darkText : color;
  const config = useMemo<ThemeConfig>(() => ({
    algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: color,
      colorLink: accentText,
      colorBgLayout: dark ? '#101722' : '#f3f6fb',
      colorBgContainer: dark ? '#172231' : '#ffffff',
      colorBgElevated: dark ? '#1d2939' : '#ffffff',
      colorTextBase: dark ? '#ecf2fb' : '#192943',
      colorBorderSecondary: dark ? '#2a394f' : '#e5ebf4',
      fontFamily: 'var(--qa-font)',
      borderRadius: 9,
      controlHeight: 36,
    },
    components: {
      Button: { defaultShadow: 'none', primaryShadow: 'none' },
      Table: { headerBg: dark ? '#1c293b' : '#f7f9fd', headerSplitColor: 'transparent' },
      Segmented: { trackPadding: 4 },
    },
  }), [accentText, color, dark]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.qaTheme = dark ? 'dark' : 'light';
    root.style.setProperty('--qa-accent', color);
    root.style.setProperty('--qa-accent-text', accentText);
  }, [accentText, color, dark]);

  useEffect(() => {
    if (!isDemo) return;
    function sync(event: StorageEvent) {
      if (event.key !== null && event.key !== demoDataKey && event.key !== demoSessionKey) return;
      void queryClient.invalidateQueries({ queryKey: sessionKey }).then(() =>
        queryClient.invalidateQueries({ queryKey: consoleKey }),
      );
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  return (
    <ConfigProvider locale={zhCN} theme={config}>
      <AntdApp className="qa-root">{children}</AntdApp>
    </ConfigProvider>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <PreferencesProvider>
        <ThemedApp>{children}</ThemedApp>
      </PreferencesProvider>
    </QueryClientProvider>
  );
}

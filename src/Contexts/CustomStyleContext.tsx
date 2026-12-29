import React, { createContext, useContext, useState, useEffect } from 'react';
import { SettingsStore } from '../Settings/SettingsStore';
import { IframeMessageTypes } from '../Content/Iframe/iframeManager';
import { Utils } from '../Utils';
import type { ThemeOptions } from '@mui/material/styles';
import githubMarkdownDarkStyle from '../Shared/Styles/markdown-styles/github-markdown-dark';
import githubMarkdownLightStyle from '../Shared/Styles/markdown-styles/github-markdown-light';
import { SizeHandler } from '../SizeHandler';
import { StrongboxColours } from '../StrongboxColours';

interface ThemeContextType {
  getCustomStyle: (components?: object | null) => object;
  darkMode: boolean;
  systemMode: boolean;
  fontSize: FontSize;
  toggleDarkMode: (isDark: boolean) => void;
  setFontSize: (fontSize: FontSize) => void;
  setSpacing: (spacing: Spacing) => void;
  switchToSystemMode: () => void;
  sizeHandler: SizeHandler;
  convertToColouredChar: (char: string, ColourPalete: ColourPalete) => string;
}

const CustomStyleContext = createContext<ThemeContextType | undefined>(undefined);

export enum ColourPalete {
  dark,
  light,
  darkForBlind,
  lightForBlind,
}

export enum LightOrDarkAppearance {
  dark,
  light,
  system,
}

export enum FontSize {
  small = 20,
  medium = 16,
  large = 12,
  xl = 10,
}

export enum Spacing {
  small = 4,
  medium = 6,
  large = 8,
}

export function useCustomStyle() {
  const context = useContext(CustomStyleContext);
  if (!context) {
    throw new Error('useCustomStyle must be used within a CustomStyleProvider');
  }
  return context;
}

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function CustomStyleProvider({ children }: ThemeProviderProps) {
  const [darkMode, setDarkMode] = useState(false);
  const [systemMode, setSystemMode] = useState(true);
  const [fontSize, setFontSize] = useState(FontSize.medium);
  const [spacing, setSpacing] = useState(Spacing.medium);

  React.useEffect(() => {
    initializeStyles();
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = (event: MediaQueryListEvent) => {
      if (event.matches && systemMode) {
        setDarkMode(true);
        addColorSchemeTag(true);
      } else if (systemMode) {
        setDarkMode(false);
        addColorSchemeTag(false);
      }
    };
    mediaQuery.addEventListener('change', handleSystemThemeChange);
    return () => {
      mediaQuery.removeEventListener('change', handleSystemThemeChange);
    };
  }, [systemMode]);

  const isDark = systemMode ? window.matchMedia('(prefers-color-scheme: dark)').matches : darkMode;

  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = isDark ? githubMarkdownDarkStyle : githubMarkdownLightStyle;
    document.head.appendChild(style);
    return () => style.remove();
  }, [isDark]);

  const getCustomStyle = (): ThemeOptions => ({
    palette: {
      mode: isDark ? 'dark' : 'light',
      primary: { main: isDark ? '#80ebff' : '#0060df' },
      secondary: { main: isDark ? '#dbdbe3' : '#52525e' },
      background: { default: isDark ? '#393943' : '#f9f9fb', paper: isDark ? '#42414d' : '#ffffff' },
      text: { primary: isDark ? '#fbfbfe' : '#15141a', secondary: isDark ? '#d6d6de' : '#52525e' },
      divider: isDark ? 'rgba(251, 251, 254, 0.22)' : 'rgba(21, 20, 26, 0.18)',
      action: {
        active: isDark ? '#f5f5fa' : '#2b2a33',
        hover: isDark ? 'rgba(251, 251, 254, 0.13)' : 'rgba(21, 20, 26, 0.08)',
        focus: isDark ? 'rgba(251, 251, 254, 0.16)' : 'rgba(21, 20, 26, 0.10)',
      },
    },
    shape: { borderRadius: 3 },
    spacing,
    typography: {
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      htmlFontSize: Number(fontSize),
      fontSize: 13,
      button: { textTransform: 'none', letterSpacing: 'normal' },
    },
    components: {
      MuiButton: { defaultProps: { disableElevation: true, size: 'small' } },
      MuiIconButton: {
        defaultProps: { size: 'small' },
        styleOverrides: { root: ({ theme }) => ({ borderRadius: theme.shape.borderRadius }) },
      },
      MuiTextField: { defaultProps: { size: 'small' } },
      MuiMenuItem: { defaultProps: { dense: true } },
      MuiList: { defaultProps: { dense: true } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiTab: { styleOverrides: { root: { minHeight: 34, alignItems: 'flex-start', textTransform: 'none', letterSpacing: 'normal' } } },
      MuiChip: {
        defaultProps: { size: 'small', variant: 'outlined' },
        styleOverrides: { root: ({ theme }) => ({ borderRadius: theme.shape.borderRadius }) },
      },
      MuiButtonBase: {
        defaultProps: { disableRipple: true },
        styleOverrides: {
          root: ({ theme }) => ({
            '&.Mui-focusVisible': { outline: `2px solid ${theme.palette.primary.main}`, outlineOffset: -2 },
          }),
        },
      },
    },
  });

  const toggleDarkMode = (isDark: boolean) => {
    setDarkMode(isDark);
    addColorSchemeTag(isDark);
    setSystemMode(false);
  };

  const switchToSystemMode = () => {
    const matches = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setDarkMode(matches);
    addColorSchemeTag(matches);
    setSystemMode(true);
  };

  const initializeStyles = async () => {
    const stored = await SettingsStore.getSettings();

    
    switch (stored.lightOrDarkAppearance) {
      case LightOrDarkAppearance.dark:
      case LightOrDarkAppearance.light:
        toggleDarkMode(stored.lightOrDarkAppearance == LightOrDarkAppearance.dark);
        break;
      case LightOrDarkAppearance.system:
        switchToSystemMode();
        break;
    }

    
    setFontSize(stored.fontSize as FontSize);

    
    setSpacing(stored.spacing as Spacing);
  };

  const addColorSchemeTag = (isDark: boolean) => {
    if (Utils.isFirefox()) {
      removeColorSchemeTag();

      const metaTag = document.createElement('meta');
      metaTag.name = 'color-scheme';
      metaTag.content = isDark ? 'dark' : 'light';
      const head = document.head || document.getElementsByTagName('head')[0];
      head.appendChild(metaTag);

      parent.postMessage({ type: IframeMessageTypes.colorSchemeChanged, data: isDark ? 'dark' : 'light' }, '*');
    }
  };

  const removeColorSchemeTag = () => {
    const head = document.head || document.getElementsByTagName('head')[0];
    const metaTag = document.querySelector('meta[name="color-scheme"]');

    if (metaTag) {
      head.removeChild(metaTag);
    }
  };

  const convertToColouredChar = (char: string, colourPalete: ColourPalete): string => {
    if (/[a-z]/.test(char)) {
      switch (colourPalete) {
        case ColourPalete.dark:
          return StrongboxColours.darkLowerLetterColor;
        case ColourPalete.light:
          return StrongboxColours.lightLowerLetterColor;
        case ColourPalete.darkForBlind:
          return StrongboxColours.darkColorBlindLowerLetterColor;
        case ColourPalete.lightForBlind:
          return StrongboxColours.lightColorBlindLowerLetterColor;
      }
    } else if (/[A-Z]/.test(char)) {
      switch (colourPalete) {
        case ColourPalete.dark:
          return StrongboxColours.darkUpperLetterColor;
        case ColourPalete.light:
          return StrongboxColours.lightUpperLetterColor;
        case ColourPalete.darkForBlind:
          return StrongboxColours.darkColorBlindUpperLetterColor;
        case ColourPalete.lightForBlind:
          return StrongboxColours.lightColorBlindUpperLetterColor;
      }
    } else if (/[0-9]/.test(char)) {
      switch (colourPalete) {
        case ColourPalete.dark:
          return StrongboxColours.darkNumberColor;
        case ColourPalete.light:
          return StrongboxColours.lightNumberColor;
        case ColourPalete.darkForBlind:
          return StrongboxColours.darkColorBlindNumberColor;
        case ColourPalete.lightForBlind:
          return StrongboxColours.lightColorBlindNumberColor;
      }
    } else {
      switch (colourPalete) {
        case ColourPalete.dark:
          return StrongboxColours.darkSymbolColor;
        case ColourPalete.light:
          return StrongboxColours.lightSymbolColor;
        case ColourPalete.darkForBlind:
          return StrongboxColours.darkColorBlindSymbolColor;
        case ColourPalete.lightForBlind:
          return StrongboxColours.lightColorBlindSymbolColor;
      }
    }
  };

  const sizeHandler = new SizeHandler(fontSize);

  const contextValue = {
    getCustomStyle,
    darkMode,
    toggleDarkMode,
    setFontSize,
    setSpacing,
    systemMode,
    switchToSystemMode,
    fontSize,
    sizeHandler,
    convertToColouredChar,
  };

  return <CustomStyleContext.Provider value={contextValue}>{children}</CustomStyleContext.Provider>;
}

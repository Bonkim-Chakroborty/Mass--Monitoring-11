import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { TRANSLATIONS, type Language } from '../i18n/translations';

interface State {
  hasError: boolean;
  message: string;
}

function getCurrentLang(): Language {
  try {
    const val = localStorage.getItem('mess_manager_lang');
    if (val === 'bn' || val === 'en') return val;
  } catch {
    // ignore
  }
  return document.documentElement.lang === 'bn' ? 'bn' : 'en';
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    const dict = TRANSLATIONS[getCurrentLang()];
    let readable = dict.errors.renderFallback;
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        readable = parsed.error.includes('Quota exceeded')
          ? dict.errors.quotaReached
          : parsed.error;
      }
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  override componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  override render() {
    if (this.state.hasError) {
      const dict = TRANSLATIONS[getCurrentLang()];
      return (
        <div className="min-h-screen bg-[#F4F5F7] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-black/6 p-8 shadow-sm text-center">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#FCECEC] text-[#9F1239] flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#141518] mb-2">
              {dict.errors.unableToLoad}
            </h1>
            <p className="text-sm text-[#5B606A] mb-6 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#111214] text-white text-sm font-medium hover:bg-[#23252A] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              {dict.errors.reloadApp}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

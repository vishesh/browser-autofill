import browser from 'webextension-polyfill';
import './content.css';
import { ContentScriptManager } from './ContentScriptManager';
import { Utils } from '../Utils';
import { loginFieldOptions } from './RememberedFields';

const contentScriptManager = new ContentScriptManager();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', afterDOMLoaded);
} else {
  afterDOMLoaded();
}

function afterDOMLoaded() {
  contentScriptManager.onDOMLoaded();
}

// Opening the toolbar can blur the input before the popup asks for it.
let recentInput: HTMLInputElement | undefined;
let forgetInput: number | undefined;
if (window === window.top) {
  document.addEventListener(
    'blur',
    event => {
      const input = event.composedPath()[0];
      recentInput = input instanceof HTMLInputElement ? input : undefined;
      window.clearTimeout(forgetInput);
      if (recentInput)
        forgetInput = window.setTimeout(() => {
          recentInput = undefined;
        }, 5000);
    },
    true,
  );
  document.addEventListener(
    'focus',
    () => {
      recentInput = undefined;
    },
    true,
  );
}

browser.runtime.onMessage.addListener(message => {
  if (message.type === 'login-field-options' && window === window.top) {
    return loginFieldOptions(recentInput);
  }
  if (message.credential) {
    contentScriptManager.autoFillWithCredential(message.credential, message.onLoadFill, null, false, true);
  } else if (message.restoreFocus) {
    contentScriptManager.iframeManager.restoreFocus();
  } else if (message.openCreateNewDialog) {
    if (Utils.isParentDocument()) {
      contentScriptManager.showCreateNewDialog();
    }
  } else if (message.openInlineMenu) {
    contentScriptManager.forceShowInlineMenuOnCurrentInput();
  }
});

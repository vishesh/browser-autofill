import { AutoFillCredential } from '../Messaging/Protocol/AutoFillCredential';
import { PageAnalyser } from './PageAnalyser';
import { fieldRole, isUsable } from './RememberedFields';

export class AutoFiller {
  async doIt(credential: AutoFillCredential, inlineFieldInitiator: HTMLInputElement | null = null, inlineFieldInitiatorIsPassword = false, fillMultiple = false): Promise<boolean> {
    const { usernames, passwords, remembered } = await PageAnalyser.getLoginInputs();
    if (remembered && inlineFieldInitiator && ![...usernames, ...passwords].includes(inlineFieldInitiator)) {
      return false;
    }

    const userTargets = inlineFieldInitiator && !inlineFieldInitiatorIsPassword ? [inlineFieldInitiator] : usernames;
    const passTargets = inlineFieldInitiator && inlineFieldInitiatorIsPassword ? [inlineFieldInitiator] : passwords;
    let filledSomething = false;
    for (const input of userTargets) {
      if (remembered && (!isUsable(input) || fieldRole(input) !== 'username')) continue;
      this.fillFieldAndAnimate(input, credential.username);
      filledSomething = true;
      if (!fillMultiple) break;
    }
    for (const input of passTargets) {
      if (remembered && (!isUsable(input) || fieldRole(input) !== 'password')) continue;
      this.fillFieldAndAnimate(input, credential.password);
      filledSomething = true;
      if (!fillMultiple) break;
    }
    return filledSomething;
  }

  async doItSingleField(text: string, inlineFieldInitiator: HTMLInputElement, appendValue = false): Promise<void> {
    this.fillFieldAndAnimate(inlineFieldInitiator, text, appendValue);
  }

  private fillFieldAndAnimate(field: HTMLInputElement, value: string, appendValue = false) {
    this.fillField(field, value, appendValue);

    field.classList.add('com-phoebecode-strongbox-autofill-animated');

    setTimeout(function () {
      if (field) {
        field.classList.remove('com-phoebecode-strongbox-autofill-animated');
      }
    }, 500);
  }

  private getKeyboardEvent(eventName: string) {
    return new window.KeyboardEvent(eventName, {
      bubbles: true,
      cancelable: false,
    });
  }

  private fillField(field: HTMLInputElement, value: string, appendValue = false) {
    const originalValue = field.value;

    const clickEvent = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      view: window,
    });

    clickEvent.stopPropagation();

    field.dispatchEvent(clickEvent);
    field.focus();

    field.dispatchEvent(this.getKeyboardEvent('keydown'));
    field.dispatchEvent(this.getKeyboardEvent('keypress'));
    field.dispatchEvent(this.getKeyboardEvent('keyup'));

    if (field.value !== originalValue) {
      field.value = originalValue;
    }

    field.value = appendValue ? field.value + value : value;
    value = appendValue ? field.value : value;

    field.dispatchEvent(this.getKeyboardEvent('keydown'));
    field.dispatchEvent(this.getKeyboardEvent('keypress'));
    field.dispatchEvent(this.getKeyboardEvent('keyup'));

    const onInputEvent = field.ownerDocument.createEvent('HTMLEvents');
    onInputEvent.initEvent('input', true, true);
    field.dispatchEvent(onInputEvent);

    const onChangeEvent = field.ownerDocument.createEvent('HTMLEvents');
    onChangeEvent.initEvent('change', true, true);
    field.dispatchEvent(onChangeEvent);

    field.blur();

    if (field.value !== value) {
      field.value = value;
    }
  }
}

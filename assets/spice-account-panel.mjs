import {createSpiceAccount} from './spice-account-client.mjs?v=366dff8cae48d407';

const translations = {
  en: {
    title: 'Account', signIn: 'Sign in', register: 'Create account', reset: 'Reset password',
    signOut: 'Sign out', guest: 'Continue without an account', email: 'Email address',
    password: 'Password', newPassword: 'New password (at least 12 characters)',
    code: 'Email verification code', verify: 'Verify code', back: 'Back',
    checking: 'Checking your account…', sent: 'Enter the verification code from your email.',
    signedIn: 'You’re signed in.', signedOut: 'You’re signed out.',
    registered: 'Account created. You can now sign in.', resetDone: 'Password reset. Sign in with your new password.',
    credentials: 'Check your email address and password.', invalidCode: 'The code is incorrect or expired.',
    retry: 'Too many attempts. Wait a moment and try again.', unavailable: 'Account service is unavailable. Try again.',
  },
  de: {
    title: 'Konto', signIn: 'Anmelden', register: 'Konto erstellen', reset: 'Passwort zurücksetzen',
    signOut: 'Abmelden', guest: 'Ohne Konto fortfahren', email: 'E-Mail-Adresse',
    password: 'Passwort', newPassword: 'Neues Passwort (mindestens 12 Zeichen)',
    code: 'Bestätigungscode aus der E-Mail', verify: 'Code bestätigen', back: 'Zurück',
    checking: 'Konto wird überprüft…', sent: 'Gib den Bestätigungscode aus deiner E-Mail ein.',
    signedIn: 'Du bist angemeldet.', signedOut: 'Du bist abgemeldet.',
    registered: 'Konto erstellt. Du kannst dich jetzt anmelden.', resetDone: 'Passwort geändert. Melde dich mit deinem neuen Passwort an.',
    credentials: 'Überprüfe deine E-Mail-Adresse und dein Passwort.', invalidCode: 'Der Code ist falsch oder abgelaufen.',
    retry: 'Zu viele Versuche. Warte kurz und versuche es erneut.', unavailable: 'Der Kontodienst ist nicht verfügbar. Versuche es erneut.',
  },
  yo: {
    title: 'Àkọọ́lẹ̀', signIn: 'Wọlé', register: 'Ṣẹ̀dá àkọọ́lẹ̀', reset: 'Tún ọ̀rọ̀ aṣínà ṣe',
    signOut: 'Jáde', guest: 'Tẹ̀síwájú láìsí àkọọ́lẹ̀', email: 'Àdírẹ́sì ímeèlì',
    password: 'Ọ̀rọ̀ aṣínà', newPassword: 'Ọ̀rọ̀ aṣínà tuntun (ó kéré tán àmì 12)',
    code: 'Kóòdù ìmúdájú ímeèlì', verify: 'Jẹ́rìí kóòdù', back: 'Padà',
    checking: 'A ń yẹ àkọọ́lẹ̀ rẹ wò…', sent: 'Tẹ kóòdù ìmúdájú tó wà nínú ímeèlì rẹ.',
    signedIn: 'O ti wọlé.', signedOut: 'O ti jáde.',
    registered: 'A ti ṣẹ̀dá àkọọ́lẹ̀ rẹ. O lè wọlé báyìí.', resetDone: 'A ti tún ọ̀rọ̀ aṣínà rẹ ṣe. Wọlé pẹ̀lú ọ̀rọ̀ aṣínà tuntun.',
    credentials: 'Ṣàyẹ̀wò àdírẹ́sì ímeèlì àti ọ̀rọ̀ aṣínà rẹ.', invalidCode: 'Kóòdù náà kò tọ́ tàbí ó ti parí.',
    retry: 'O ti gbìyànjú jù. Dúró díẹ̀ kí o sì tún gbìyànjú.', unavailable: 'Iṣẹ́ àkọọ́lẹ̀ kò ṣiṣẹ́ báyìí. Tún gbìyànjú.',
  },
  pcm: {
    title: 'Account', signIn: 'Sign in', register: 'Open account', reset: 'Change forgotten password',
    signOut: 'Sign out', guest: 'Continue without account', email: 'Email address',
    password: 'Password', newPassword: 'New password (use at least 12 characters)',
    code: 'Code from your email', verify: 'Check code', back: 'Go back',
    checking: 'We dey check your account…', sent: 'Enter the code wey we send to your email.',
    signedIn: 'You don sign in.', signedOut: 'You don sign out.',
    registered: 'Your account don ready. You fit sign in now.', resetDone: 'Your password don change. Use the new one sign in.',
    credentials: 'Check your email address and password.', invalidCode: 'The code no correct or e don expire.',
    retry: 'You don try too many times. Wait small, then try again.', unavailable: 'Account service no dey available. Try again.',
  },
};

const labels = {'sign-in': 'signIn', register: 'register', 'reset-password': 'reset'};
const errors = {
  'invalid-email-or-password': 'credentials',
  'invalid-product-credentials': 'credentials',
  'invalid-email-code': 'invalidCode',
  'invalid-or-expired-email-code': 'invalidCode',
  'wait-and-retry': 'retry',
};

export function createSpiceAccountPanel({
  locale = 'en', account = createSpiceAccount(), close, onSessionChange = () => {},workspace,
} = {}) {
  let disposed=false,revision=0;
  const words = translations[locale] ?? translations.en;
  const panel = document.createElement('section');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const content = document.createElement('div');
  panel.append(status, content);

  function button(label, action, type = 'button') {
    const control = document.createElement('button');
    control.type = type;
    control.textContent = label;
    if (action) control.addEventListener('click', action);
    return control;
  }

  function field(form, label, options) {
    const row = document.createElement('label');
    row.className = 'property';
    const caption = document.createElement('span');
    caption.textContent = label;
    const input = Object.assign(document.createElement('input'), {required: true}, options);
    row.append(caption, input);
    form.append(row);
    return input;
  }

  async function run(container, action, onSuccess, onFailure) {
    if(disposed||panel.getAttribute('aria-busy')==='true')return;
    const operation=revision;
    panel.setAttribute('aria-busy', 'true');
    const previousFocus = document.activeElement;
    const controls = [...container.querySelectorAll('button, input')];
    controls.forEach(control => { control.disabled = true; });
    status.textContent = words.checking;
    try {
      const value=await action();if(disposed||operation!==revision)return;await onSuccess(value);
    } catch (error) {
      if(disposed||operation!==revision)return;
      onFailure?.();
      status.textContent = words[errors[error.message]] ?? words.unavailable;
    } finally {
      if(disposed||operation!==revision)return;
      panel.removeAttribute('aria-busy');
      controls.forEach(control => { control.disabled = false; });
      if (controls.includes(previousFocus) && content.contains(previousFocus)) previousFocus.focus();
    }
  }

  function guest(message, focus = false) {
    status.textContent = message;
    const signIn = button(words.signIn, () => credentials('sign-in'));
    content.replaceChildren(signIn, button(words.register, () => credentials('register')),
      button(words.reset, () => credentials('reset-password')));
    if (close) content.append(button(words.guest, close));
    if (focus) signIn.focus();
  }

  function member() {
    status.textContent = words.signedIn;
    const signOut = button(words.signOut, () => {
      run(content, () => account.signOut(), async value => { guest(words.signedOut, true);await onSessionChange(value); });
    });
    content.replaceChildren(signOut);
    if(workspace?.pendingGuest){
      const labels={en:['Guest files kept privately','Download selected file','Continue with account workspace'],de:['Gastdateien privat aufbewahrt','Ausgewählte Datei herunterladen','Mit dem Kontoarbeitsbereich fortfahren'],yo:['Àwọn fáìlì àlejò wà ní ìpamọ́','Gba fáìlì tí o yàn','Tẹ̀síwájú pẹ̀lú àyè iṣẹ́ àkọọ́lẹ̀'],pcm:['Guest files dey private','Download di file wey you choose','Continue with account workspace']}[locale]??['Guest files kept privately','Download selected file','Continue with account workspace'];
      const files=workspace.guestDownloads();
      if(files.length){const label=document.createElement('label');label.textContent=labels[0];label.className='property';const select=document.createElement('select');select.setAttribute('aria-label',labels[0]);files.forEach((file,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=file.name;select.append(option);});label.append(select);content.append(label,button(labels[1],()=>{const file=workspace.guestDownloads()[Number(select.value)];if(!file)return;const url=URL.createObjectURL(file.blob),link=document.createElement('a');link.href=url;link.download=String(file.name).split(/[\\/]/).pop().replace(/[<>:"|?*\x00-\x1f]/g,'_')||'circuit.bsc';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}));}
      if(workspace.guestConflict)content.append(button(labels[2],()=>run(content,()=>workspace.continueWithoutGuest(),async()=>{await onSessionChange();})));
    }
    signOut.focus();
  }

  function credentials(mode) {
    status.textContent = '';
    const form = document.createElement('form');
    const email = field(form, words.email, {type: 'email', autocomplete: 'email', maxLength: 254});
    const password = field(form, mode === 'sign-in' ? words.password : words.newPassword, {
      type: 'password', autocomplete: mode === 'sign-in' ? 'current-password' : 'new-password',
      minLength: 12, maxLength: 256,
    });
    form.append(button(words[labels[mode]], null, 'submit'), button(words.back, () => guest('', true)));
    form.addEventListener('submit', event => {
      event.preventDefault();
      run(form, () => account.begin(mode, email.value, password.value), verification);
    });
    content.replaceChildren(form);
    email.focus();
  }

  function verification() {
    status.textContent = words.sent;
    const form = document.createElement('form');
    const code = field(form, words.code, {
      type: 'text', inputMode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9]{6,10}', maxLength: 10,
    });
    form.append(button(words.verify, null, 'submit'), button(words.back, () => guest('', true)));
    form.addEventListener('submit', event => {
      event.preventDefault();
      run(form, () => account.verify(code.value), async value => {
        const {step}=value;
        if (step === 'signed-in') { member();await onSessionChange({...value,explicitLogin:true}); }
        else guest(step === 'registered' ? words.registered : words.resetDone, true);
      });
    });
    content.replaceChildren(form);
    code.focus();
  }

  return {
    title: words.title,
    instance:account.instance,
    dispose(){disposed=true;revision++;account.dispose?.();for(const field of panel.querySelectorAll('input'))field.value='';content.replaceChildren();status.textContent='';},
    panel,
    start: () => run(content, () => account.status(), ({step}) => {
      if (step === 'signed-in') member();
      else guest('', true);
    }, () => guest('', true)),
  };
}

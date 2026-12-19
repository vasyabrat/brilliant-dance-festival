(() => {
  'use strict';
  const form = document.querySelector('#partner-registration');
  const fields = document.querySelector('[data-partner-fields]');
  const preview = document.querySelector('[data-partner-preview]');
  const mail = document.querySelector('[data-partner-mail]');
  const copy = document.querySelector('[data-partner-copy]');
  const summary = document.querySelector('[data-partner-summary]');
  const status = document.querySelector('[data-partner-status]');
  if (!form || !fields || !preview || !mail || !copy || !summary || !status) return;
  const inbox = 'dance@brilliantdancefestival.com';
  const clean = value => String(value || '').trim().replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const get = key => clean(data.get(key));
    const many = key => data.getAll(key).map(clean).filter(Boolean).join(', ');
    const name = get('dancer');
    if (!name) {
      form.elements.dancer.setCustomValidity('Please enter the dancer’s name.');
      form.elements.dancer.reportValidity();
      return;
    }
    if (get('permission') !== 'Yes') return;
    const subject = 'Brilliant Dance Festival Partner Search — ' + name;
    const facts = [
      ['Dancer', name], ['Studio / coach', get('studio')], ['City, state/province, country', get('location')],
      ['Contact email (private)', get('email')], ['Contact phone (private)', get('phone')],
      ['Dancer’s age', get('age')], ['Age divisions open to', get('age_divisions')],
      ['Competitive level', get('level')], ['Dance styles', many('style')], ['Goals', get('goals')],
      ['Travel / relocation / hosting', many('travel')], ['Studio sharing', get('studio_share')],
      ['Next competition', get('next_competition')], ['Payment plan', get('payment')]
    ];
    const draft = [
      'Hi Nina,', '', 'I’d like to submit this partner-search announcement for Brilliant Dance Festival.', '',
      ...facts.filter(([,value]) => value).map(([label,value]) => label + ': ' + value),
      '', 'Announcement permission: Yes. For a dancer under 18, permission is given by the parent or legal guardian.',
      '', 'Thank you!'
    ].join('\r\n');
    mail.href = 'mailto:' + inbox + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(draft);
    summary.textContent = 'Subject: ' + subject + '\n\n' + draft;
    status.textContent = '';
    preview.hidden = false;
    preview.querySelector('h3').focus();
  });
  form.addEventListener('input', event => {
    if (event.target === form.elements.dancer) form.elements.dancer.setCustomValidity('');
    if (!preview.hidden) {
      preview.hidden = true;
      mail.href = 'mailto:' + inbox;
      summary.textContent = '';
      status.textContent = '';
    }
  });
  copy.addEventListener('click', async () => {
    if (!summary.textContent) return;
    try {
      await navigator.clipboard.writeText(summary.textContent);
      status.textContent = 'Copied. Paste it into a new email to ' + inbox + ', attach the photo, and send.';
    } catch {
      summary.closest('details').open = true;
      status.textContent = 'Copy the email text below and paste it into a new email to ' + inbox + '.';
    }
  });
  fields.disabled = false;
})();

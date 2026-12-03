(() => {
  'use strict';

  const form = document.getElementById('project-intake');
  if (!form) return;

  // Replace this placeholder with the inbox that should receive client briefs.
  const recipient = 'YOUR_EMAIL_HERE';
  const trackNames = {
    deck: 'Executive / Technical Presentation',
    report: '1-Page Data or Strategy Report',
    web: 'Static Website / Scrollytelling Prototype',
    visuals: 'Visual System & Custom Diagrams'
  };
  const trackRadios = [...form.querySelectorAll('input[name="track"]')];
  const panels = [...form.querySelectorAll('[data-panel]')];
  const errorMessage = document.getElementById('form-error');
  const submitButton = document.getElementById('submit-brief');
  const summary = {
    track: document.getElementById('summary-track'),
    scope: document.getElementById('summary-scope'),
    timeline: document.getElementById('summary-timeline'),
    budget: document.getElementById('summary-budget'),
    source: document.getElementById('summary-source')
  };
  const successState = document.getElementById('success-state');
  const briefOutput = document.getElementById('formatted-brief');
  const copyButton = document.getElementById('copy-brief');
  const copyFeedback = document.getElementById('copy-feedback');
  const reopenButton = document.getElementById('reopen-email');
  let generatedMailto = '';

  function activeTrack() {
    return trackRadios.find((radio) => radio.checked)?.value || 'deck';
  }

  function updateTrack(track) {
    if (!trackNames[track]) track = 'deck';
    const selected = trackRadios.find((radio) => radio.value === track);
    if (selected) selected.checked = true;
    panels.forEach((panel) => {
      const active = panel.dataset.panel === track;
      panel.hidden = !active;
      panel.disabled = !active;
      panel.querySelectorAll('input,select,textarea').forEach((input) => { input.disabled = !active; });
    });
    document.querySelectorAll('.track-card').forEach((card) => card.setAttribute('aria-checked', String(card.querySelector('input').checked)));
    updateSummary();
  }

  function value(name) {
    const fields = [...form.querySelectorAll(`[name="${CSS.escape(name)}"]`)];
    const checked = fields.find((field) => field.checked && !field.disabled);
    if (checked) return checked.value;
    const field = fields.find((item) => !item.disabled && item.type !== 'radio' && item.type !== 'checkbox');
    return field ? field.value.trim() : '';
  }

  function selectedScope() {
    const track = activeTrack();
    const scopeFields = {
      deck: [['presentation_audience', 'Primary audience'], ['slide_count', 'Approximate slide count'], ['material_state', 'Current material state']],
      report: [['report_purpose', 'Report purpose'], ['data_format', 'Primary data format'], ['key_decision', 'Key decision or metric']],
      web: [['site_scope', 'Site scope'], ['content_readiness', 'Content & visual readiness']],
      visuals: [['visual_deliverable', 'Deliverable type'], ['complexity', 'Technical complexity'], ['brand_guidelines', 'Existing brand guidelines']]
    }[track];
    const rows = scopeFields.map(([name, label]) => [label, value(name)]).filter(([, answer]) => answer);
    if (track === 'web') {
      const features = [...form.querySelectorAll('[name="web_features[]"]:checked:not(:disabled)')].map((item) => item.value);
      if (features.length) rows.push(['Required features', features.join(', ')]);
    }
    return rows;
  }

  function updateSummary() {
    const track = activeTrack();
    const scope = selectedScope();
    summary.track.textContent = trackNames[track];
    summary.scope.textContent = scope.length ? scope.map(([label, answer]) => `${label}: ${answer}`).join(' · ') : 'Add project scope details';
    summary.timeline.textContent = value('timeline') || 'Not specified';
    summary.budget.textContent = value('budget') || 'Not specified';
    summary.source.textContent = value('source_link') ? 'Project link provided; attach files in email draft' : 'Attach source files in email draft';
  }

  function makeBrief() {
    const track = activeTrack();
    const details = [
      ['Full name', value('name')],
      ['Work email', value('email')],
      ['Company / role', value('company_role')],
      ['Target timeline', value('timeline')],
      ['Estimated budget tier', value('budget')],
      ['Source link', value('source_link')],
      ['Additional context', value('project_context')]
    ];
    const lines = [
      'PROJECT BRIEF — JANKI VYAS',
      '========================================',
      '',
      `DELIVERABLE TRACK: ${trackNames[track]}`,
      '',
      'TRACK-SPECIFIC SCOPE',
      ...selectedScope().map(([label, answer]) => `• ${label}: ${answer}`),
      '',
      'CORE DETAILS',
      ...details.filter(([, answer]) => answer).map(([label, answer]) => `${label}: ${answer}`),
      '',
      'Source files: I will attach files directly to this email draft.'
    ];
    return lines.join('\n');
  }

  function openEmail(brief) {
    const subject = `Project brief — ${trackNames[activeTrack()]}`;
    generatedMailto = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(brief)}`;
    window.location.href = generatedMailto;
  }

  trackRadios.forEach((radio) => radio.addEventListener('change', () => updateTrack(radio.value)));
  form.addEventListener('input', updateSummary);
  form.addEventListener('change', updateSummary);

  const queryTrack = new URLSearchParams(window.location.search).get('track');
  updateTrack(['deck', 'report', 'web', 'visuals'].includes(queryTrack) ? queryTrack : 'deck');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    errorMessage.hidden = true;
    errorMessage.textContent = '';
    if (!form.reportValidity()) return;

    const brief = makeBrief();
    briefOutput.value = brief;
    document.querySelector('.intake-layout').hidden = true;
    document.querySelector('.intake-hero').hidden = true;
    successState.hidden = false;
    successState.focus();
    openEmail(brief);
  });

  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(briefOutput.value);
    } catch (error) {
      briefOutput.focus();
      briefOutput.select();
      document.execCommand('copy');
    }
    copyFeedback.textContent = 'Copied!';
    copyButton.textContent = 'Copied!';
    window.setTimeout(() => {
      copyFeedback.textContent = '';
      copyButton.textContent = 'Copy Brief to Clipboard';
    }, 2200);
  });

  reopenButton.addEventListener('click', () => {
    if (generatedMailto) window.location.href = generatedMailto;
  });
})();

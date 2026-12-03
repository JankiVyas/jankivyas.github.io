(() => {
  'use strict';

  const form = document.getElementById('project-intake');
  if (!form) return;

  const trackNames = {
    deck: 'Executive / Technical Presentation',
    report: '1-Page Data or Strategy Report',
    web: 'Static Website / Scrollytelling Prototype',
    visuals: 'Visual System & Custom Diagrams'
  };
  const trackRadios = [...form.querySelectorAll('input[name="track"]')];
  const panels = [...form.querySelectorAll('[data-panel]')];
  const trackLabelField = document.getElementById('track-label-field');
  const fileInput = document.getElementById('attachment');
  const dropzone = document.getElementById('dropzone');
  const fileStatus = document.getElementById('file-status');
  const errorMessage = document.getElementById('form-error');
  const submitButton = document.getElementById('submit-brief');
  const submitLabel = submitButton.querySelector('.submit-label');
  const loadingLabel = submitButton.querySelector('.submit-loading');
  const summary = {
    track: document.getElementById('summary-track'),
    scope: document.getElementById('summary-scope'),
    timeline: document.getElementById('summary-timeline'),
    budget: document.getElementById('summary-budget'),
    source: document.getElementById('summary-source')
  };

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
      panel.querySelectorAll('input, select, textarea').forEach((input) => {
        input.disabled = !active;
      });
    });

    document.querySelectorAll('.track-card').forEach((card) => {
      const radio = card.querySelector('input');
      card.setAttribute('aria-checked', String(radio.checked));
    });
    trackLabelField.value = trackNames[track];
    updateSummary();
  }

  function getValue(name) {
    const checked = form.querySelector(`[name="${CSS.escape(name)}"]:checked`);
    if (checked) return checked.value;
    const field = form.querySelector(`[name="${CSS.escape(name)}"]`);
    return field && !field.disabled ? field.value.trim() : '';
  }

  function scopeValues(track) {
    const keys = {
      deck: [['presentation_audience', 'Audience'], ['slide_count', 'Slide count'], ['material_state', 'Materials']],
      report: [['report_purpose', 'Purpose'], ['data_format', 'Data'], ['key_decision', 'Key decision']],
      web: [['site_scope', 'Site scope'], ['content_readiness', 'Readiness']],
      visuals: [['visual_deliverable', 'Deliverable'], ['complexity', 'Complexity'], ['brand_guidelines', 'Brand']]
    }[track];
    const values = keys.map(([name, label]) => {
      if (name === 'web_features[]') return '';
      const value = getValue(name);
      return value ? `${label}: ${value}` : '';
    }).filter(Boolean);
    if (track === 'web') {
      const features = [...form.querySelectorAll('[name="web_features[]"]:checked')].map((item) => item.value);
      if (features.length) values.push(`Features: ${features.join(', ')}`);
    }
    return values.length ? values.join(' · ') : 'Add project scope details';
  }

  function updateSummary() {
    const track = activeTrack();
    summary.track.textContent = trackNames[track];
    summary.scope.textContent = scopeValues(track);
    summary.timeline.textContent = getValue('timeline') || 'Not specified';
    summary.budget.textContent = getValue('budget') || 'Not specified';
    const file = fileInput.files && fileInput.files[0];
    const link = getValue('source_link');
    summary.source.textContent = file ? `${file.name} (${formatBytes(file.size)})` : (link ? 'Project link provided' : 'No file or link added');
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function showFile(file) {
    if (!file) {
      fileStatus.textContent = 'No file selected';
      updateSummary();
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      fileInput.value = '';
      fileStatus.textContent = 'File exceeds the 5 MB limit. Choose a smaller file or share a link.';
      updateSummary();
      return;
    }
    fileStatus.textContent = `${file.name} · ${formatBytes(file.size)}`;
    updateSummary();
  }

  trackRadios.forEach((radio) => radio.addEventListener('change', () => updateTrack(radio.value)));
  form.addEventListener('input', updateSummary);
  form.addEventListener('change', updateSummary);
  fileInput.addEventListener('change', () => showFile(fileInput.files[0]));

  ['dragenter', 'dragover'].forEach((eventName) => dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.add('drag-over');
  }));
  ['dragleave', 'drop'].forEach((eventName) => dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove('drag-over');
  }));
  dropzone.addEventListener('drop', (event) => {
    const [file] = event.dataTransfer.files;
    if (!file) return;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    fileInput.files = transfer.files;
    showFile(file);
  });

  const queryTrack = new URLSearchParams(window.location.search).get('track');
  updateTrack(trackNames[queryTrack] ? queryTrack : (['deck', 'report', 'web', 'visuals'].includes(queryTrack) ? queryTrack : 'deck'));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorMessage.hidden = true;
    errorMessage.textContent = '';

    if (!form.reportValidity()) return;
    if (fileInput.files[0] && fileInput.files[0].size > 5 * 1024 * 1024) {
      errorMessage.textContent = 'The attachment is larger than 5 MB. Please choose a smaller file or share a link.';
      errorMessage.hidden = false;
      return;
    }

    submitButton.disabled = true;
    submitLabel.hidden = true;
    loadingLabel.hidden = false;

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'The form service could not accept this submission. Please try again.');
      }
      document.querySelector('.intake-layout').hidden = true;
      document.querySelector('.intake-hero').hidden = true;
      const success = document.getElementById('success-state');
      success.hidden = false;
      success.focus();
    } catch (error) {
      errorMessage.textContent = error.message || 'Something went wrong. Please try again or contact me through Upwork.';
      errorMessage.hidden = false;
      submitButton.disabled = false;
      submitLabel.hidden = false;
      loadingLabel.hidden = true;
    }
  });
})();

(() => {
'use strict';
const vettingLab = document.getElementById('vetting-lab');
const verdictButtons = vettingLab ? [...vettingLab.querySelectorAll('.verdict-button')] : [];

if (vettingLab && verdictButtons.length) {
  const candidateCases = [
    {
      name: 'CZ-SIM 2416.01', period: '8.73 d', depth: '0.74%', profile: 'planet', curveDepth: 48,
      morphologyLabel: 'U-shaped event', answer: 'planet',
      neighbor: { x: 82, y: -38, size: 9, opacity: .38 }, centroid: { length: 4, angle: -25 },
      companion: { size: 0, opacity: 0, x: 19, y: -9 }, secondary: false,
      evidence: [
        ['positive', 'U-shaped; odd/even agree', 'No detectable secondary eclipse'],
        ['positive', '0.05 px from target', 'Signal is spatially consistent with the target'],
        ['positive', 'No companion detected', 'Δmag 5.2 sensitivity at 0.2″'],
        ['positive', 'g′ and z′ depths agree', 'RUWE 1.03 · no astrometric warning']
      ],
      explanation: 'A centered, achromatic, U-shaped event with no resolved contaminant is the coherent planet interpretation.'
    },
    {
      name: 'CZ-SIM 3189.01', period: '13.42 d', depth: '0.39%', profile: 'diluted', curveDepth: 35,
      morphologyLabel: 'Shallow U-shaped event', answer: 'diluted',
      neighbor: { x: 42, y: -21, size: 8, opacity: .24 }, centroid: { length: 5, angle: -27 },
      companion: { size: 8, opacity: .82, x: 20, y: -10 }, secondary: false,
      evidence: [
        ['positive', 'U-shaped; odd/even agree', 'Transit morphology remains planet-like'],
        ['positive', '0.07 px from target', 'No significant off-target centroid shift'],
        ['warning', 'Companion at 0.18″', 'Δmag 1.7 · inside the discovery aperture'],
        ['warning', 'Depths agree after blending', 'The companion contributes substantial extra flux']
      ],
      explanation: 'The event is planet-like and on target, but the resolved companion dilutes the transit. The planet radius must be corrected upward.'
    },
    {
      name: 'CZ-SIM 4072.01', period: '2.16 d', depth: '2.46%', profile: 'background', curveDepth: 72,
      morphologyLabel: 'V-shaped event', answer: 'background',
      neighbor: { x: 88, y: 16, size: 17, opacity: .9 }, centroid: { length: 59, angle: 10 },
      companion: { size: 0, opacity: 0, x: 19, y: -9 }, secondary: false,
      evidence: [
        ['danger', 'V-shaped; long ingress', 'Geometry is consistent with a grazing eclipse'],
        ['danger', '1.8 px toward neighbor', 'The dimming source is spatially off target'],
        ['positive', 'No subarcsecond companion', 'Close-in contrast curve is clean'],
        ['danger', 'Transit is deeper in g′', 'Gaia source 2.9 mag fainter at 11″']
      ],
      explanation: 'The centroid moves toward the nearby Gaia source during a chromatic, V-shaped event: the signal is a background eclipsing contaminant.'
    },
    {
      name: 'CZ-SIM 5528.01', period: '4.91 d', depth: '1.83%', profile: 'eb', curveDepth: 66,
      morphologyLabel: 'Unequal eclipses', answer: 'eb',
      neighbor: { x: -74, y: -42, size: 8, opacity: .3 }, centroid: { length: 3, angle: 210 },
      companion: { size: 0, opacity: 0, x: 19, y: -9 }, secondary: true,
      evidence: [
        ['danger', 'Odd/even depths differ', 'A secondary eclipse appears at phase 0.5'],
        ['positive', '0.03 px from target', 'The eclipses originate on the target'],
        ['positive', 'No companion detected', 'No resolved third-light source'],
        ['danger', 'Secondary eclipse detected', 'RUWE 2.41 · astrometric excess noise']
      ],
      explanation: 'The signal is centered on the target, but unequal primary and secondary eclipses identify an eclipsing stellar binary rather than a planet.'
    }
  ];

  const candidateVisual = document.getElementById('candidate-visual');
  const vettingField = document.getElementById('vetting-field');
  const candidateName = document.getElementById('candidate-name');
  const candidatePeriod = document.getElementById('candidate-period');
  const candidateMorphologyLabel = document.getElementById('candidate-morphology-label');
  const candidateSignalLine = document.getElementById('candidate-signal-line');
  const candidateSecondaryMark = document.getElementById('candidate-secondary-mark');
  const vettingFeedback = document.getElementById('verdict-feedback');
  const vettingNext = document.getElementById('screen-next');
  const vettingCaseStrong = document.querySelector('#vetting-case-count strong');
  const vettingScoreStrong = document.querySelector('#vetting-score strong');
  const evidenceCards = [
    document.getElementById('evidence-morphology'),
    document.getElementById('evidence-centroid'),
    document.getElementById('evidence-speckle'),
    document.getElementById('evidence-color')
  ];
  const evidenceValues = [
    document.getElementById('evidence-morphology-value'),
    document.getElementById('evidence-centroid-value'),
    document.getElementById('evidence-speckle-value'),
    document.getElementById('evidence-color-value')
  ];
  const evidenceNotes = [
    document.getElementById('evidence-morphology-note'),
    document.getElementById('evidence-centroid-note'),
    document.getElementById('evidence-speckle-note'),
    document.getElementById('evidence-color-note')
  ];
  const answerLabels = {
    planet: 'Strong planet candidate',
    diluted: 'Planet diluted by companion',
    eb: 'Eclipsing binary on target',
    background: 'Background contaminant'
  };
  const evidenceHelp = {
    morphology: {
      title: 'Transit morphology',
      why: 'The shape and repetition of the dimming test whether a small object crossing a star is a plausible explanation. Stellar eclipses often leave extra structure that a simple planet transit does not.',
      lookFor: 'Consistent odd and even events, a duration compatible with the orbit and host star, and no convincing secondary eclipse. A flat or gently rounded bottom can support a full transit.',
      caveat: 'A V-shaped event, unequal alternating depths, ellipsoidal variation, or a secondary eclipse can indicate a grazing or stellar binary. Shape alone is not decisive: grazing planets and noisy data can also look V-shaped.'
    },
    centroid: {
      title: 'Difference-image centroid',
      why: 'TESS pixels are large enough to contain several stars. Comparing in-transit and out-of-transit images helps locate which point on the detector actually became fainter.',
      lookFor: 'A difference-image source and centroid shift consistent with the intended target within the measurement uncertainty, with no repeatable motion toward a nearby star.',
      caveat: 'A significant shift toward a neighbor points to a background or nearby eclipsing system. Crowded fields and low-signal transits can weaken the test, so the uncertainty matters as much as the offset.'
    },
    speckle: {
      title: 'Speckle imaging',
      why: 'High-resolution imaging searches inside the blurred footprint of ordinary images for close stars that can dilute a transit, create host-star ambiguity, or produce the event themselves.',
      lookFor: 'Either no companion down to a stated contrast curve, or a measured companion whose separation and brightness are included when correcting the transit depth and testing possible hosts.',
      caveat: 'A detected companion does not automatically invalidate the planet. It changes the false-positive analysis and usually increases the inferred planet radius; the contrast limit also varies strongly with separation.'
    },
    color: {
      title: 'Color photometry + Gaia',
      why: 'A dark planet blocks nearly the same fraction of starlight in different optical bands, while blends of stars with different temperatures often produce wavelength-dependent eclipse depths. Gaia adds nearby-source and astrometric information.',
      lookFor: 'Transit depths that agree across filters within their uncertainties, no plausible Gaia contaminant in the aperture, and astrometry consistent with a well-behaved single-source solution.',
      caveat: 'A much deeper event in one band can expose a blended eclipsing star, and elevated RUWE can flag unresolved multiplicity. Small color differences from limb darkening are normal, and RUWE is a clue rather than proof of a companion.'
    }
  };
  const evidenceHelpDialog = document.getElementById('evidence-help-dialog');
  const evidenceHelpClose = document.getElementById('evidence-help-close');
  const evidenceHelpTitle = document.getElementById('evidence-help-title');
  const evidenceHelpWhy = document.getElementById('evidence-help-why');
  const evidenceHelpLookFor = document.getElementById('evidence-help-look-for');
  const evidenceHelpCaveat = document.getElementById('evidence-help-caveat');
  const evidenceHelpTriggers = [...vettingLab.querySelectorAll('.evidence-help-trigger')];
  let lastEvidenceHelpTrigger = null;
  let candidateIndex = 0;
  let vettingCorrect = 0;
  let vettingAttempts = 0;
  let candidateAnswered = false;

  const closeEvidenceHelp = () => {
    if (!evidenceHelpDialog) return;
    if (typeof evidenceHelpDialog.close === 'function' && evidenceHelpDialog.open) {
      evidenceHelpDialog.close();
    } else {
      evidenceHelpDialog.removeAttribute('open');
      lastEvidenceHelpTrigger?.focus();
    }
  };

  evidenceHelpTriggers.forEach(trigger => {
    trigger.addEventListener('click', () => {
      const guide = evidenceHelp[trigger.dataset.evidenceHelp];
      if (!guide || !evidenceHelpDialog) return;
      lastEvidenceHelpTrigger = trigger;
      evidenceHelpTitle.textContent = guide.title;
      evidenceHelpWhy.textContent = guide.why;
      evidenceHelpLookFor.textContent = guide.lookFor;
      evidenceHelpCaveat.textContent = guide.caveat;
      if (typeof evidenceHelpDialog.showModal === 'function') {
        if (!evidenceHelpDialog.open) evidenceHelpDialog.showModal();
      } else {
        evidenceHelpDialog.setAttribute('open', '');
      }
    });
  });

  evidenceHelpClose?.addEventListener('click', closeEvidenceHelp);
  evidenceHelpDialog?.addEventListener('click', event => {
    if (event.target === evidenceHelpDialog) closeEvidenceHelp();
  });
  evidenceHelpDialog?.addEventListener('close', () => {
    lastEvidenceHelpTrigger?.focus();
  });

  const buildCandidateCurve = candidate => {
    const points = [];
    const total = 120;
    for (let index = 0; index < total; index += 1) {
      const phase = index / (total - 1);
      const x = 8 + phase * 504;
      const noise = Math.sin(index * 1.73 + candidateIndex) * .9 + Math.sin(index * .47 + 1.2) * .55;
      let drop = 0;

      if (candidate.profile === 'eb') {
        const primaryDistance = Math.abs(phase - .34);
        const secondaryDistance = Math.abs(phase - .75);
        if (primaryDistance < .095) drop = candidate.curveDepth * (1 - primaryDistance / .095);
        if (secondaryDistance < .07) drop = Math.max(drop, 23 * (1 - secondaryDistance / .07));
      } else if (candidate.profile === 'background') {
        const distance = Math.abs(phase - .5);
        if (distance < .14) drop = candidate.curveDepth * (1 - distance / .14);
      } else {
        const distance = Math.abs(phase - .5);
        if (distance < .12) {
          drop = distance <= .075
            ? candidate.curveDepth
            : candidate.curveDepth * (1 - (distance - .075) / .045);
        }
      }

      points.push(`${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${(40 + drop + noise).toFixed(1)}`);
    }
    return points.join(' ');
  };

  const renderCandidate = () => {
    const candidate = candidateCases[candidateIndex];
    candidateAnswered = false;
    candidateName.textContent = candidate.name;
    candidatePeriod.textContent = `${candidate.period} · ${candidate.depth}`;
    candidateMorphologyLabel.textContent = candidate.morphologyLabel;
    candidateSignalLine.setAttribute('d', buildCandidateCurve(candidate));
    candidateSecondaryMark.style.opacity = candidate.secondary ? '1' : '0';
    candidateVisual.style.setProperty('--neighbor-x', `${candidate.neighbor.x}px`);
    candidateVisual.style.setProperty('--neighbor-y', `${candidate.neighbor.y}px`);
    candidateVisual.style.setProperty('--neighbor-size', `${candidate.neighbor.size}px`);
    candidateVisual.style.setProperty('--neighbor-opacity', String(candidate.neighbor.opacity));
    candidateVisual.style.setProperty('--centroid-length', `${candidate.centroid.length}px`);
    candidateVisual.style.setProperty('--centroid-angle', `${candidate.centroid.angle}deg`);
    candidateVisual.style.setProperty('--centroid-opacity', candidate.centroid.length > 10 ? '.92' : '.28');
    candidateVisual.style.setProperty('--vetting-companion-size', `${candidate.companion.size}px`);
    candidateVisual.style.setProperty('--vetting-companion-opacity', String(candidate.companion.opacity));
    candidateVisual.style.setProperty('--vetting-companion-x', `${candidate.companion.x}px`);
    candidateVisual.style.setProperty('--vetting-companion-y', `${candidate.companion.y}px`);

    candidate.evidence.forEach((evidence, index) => {
      evidenceCards[index].dataset.state = evidence[0];
      evidenceValues[index].textContent = evidence[1];
      evidenceNotes[index].textContent = evidence[2];
    });

    verdictButtons.forEach(button => {
      button.disabled = false;
      button.classList.remove('correct', 'incorrect');
    });
    vettingFeedback.className = 'verdict-feedback';
    vettingFeedback.innerHTML = '<strong>Make the call.</strong> The strongest disposition should explain all four measurements at once.';
    vettingCaseStrong.textContent = `${candidateIndex + 1} / ${candidateCases.length}`;
    vettingScoreStrong.textContent = `${vettingCorrect} / ${vettingAttempts}`;
    vettingNext.textContent = candidateIndex === candidateCases.length - 1 ? 'Cycle to the first candidate →' : 'Next simulated candidate →';
    vettingField.setAttribute('aria-label', `TESS aperture for ${candidate.name}; difference-image centroid shift ${candidate.evidence[1][1]}.`);
    vettingLab.setAttribute('aria-label', `Candidate-screening case ${candidateIndex + 1} of ${candidateCases.length}: ${candidate.name}.`);
  };

  verdictButtons.forEach(button => {
    button.addEventListener('click', () => {
      if (candidateAnswered) return;
      candidateAnswered = true;
      vettingAttempts += 1;
      const candidate = candidateCases[candidateIndex];
      const choice = button.dataset.verdict;
      const isCorrect = choice === candidate.answer;
      if (isCorrect) vettingCorrect += 1;

      verdictButtons.forEach(option => {
        option.disabled = true;
        if (option.dataset.verdict === candidate.answer) option.classList.add('correct');
      });
      if (!isCorrect) button.classList.add('incorrect');

      vettingFeedback.className = `verdict-feedback ${isCorrect ? 'correct' : 'incorrect'}`;
      vettingFeedback.innerHTML = `<strong>${isCorrect ? 'Good call.' : `Best disposition: ${answerLabels[candidate.answer]}.`}</strong> ${candidate.explanation}`;
      vettingScoreStrong.textContent = `${vettingCorrect} / ${vettingAttempts}`;
    });
  });

  vettingNext.addEventListener('click', () => {
    candidateIndex = (candidateIndex + 1) % candidateCases.length;
    renderCandidate();
  });

  renderCandidate();
}

})();

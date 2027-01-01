let activeStep = null;
let queue = [];
const listeners = new Set();
let suppressed = false;

function emit() {
  for (const listener of listeners) listener(activeStep);
}

export function subscribeToOnboardingTour(listener) {
  listeners.add(listener);
  listener(activeStep);
  return () => listeners.delete(listener);
}

export function setOnboardingSuppressed(value) {
  suppressed = Boolean(value);
  if (suppressed) {
    queue = [];
    activeStep = null;
    emit();
  }
}

export function isOnboardingSuppressed() {
  return suppressed;
}

export function requestOnboardingStep(step) {
  if (suppressed || !step || queue.includes(step) || activeStep === step) return;
  queue.push(step);
  if (!activeStep) {
    activeStep = queue.shift();
    emit();
  }
}

export function completeOnboardingStep(step) {
  if (activeStep !== step) return;
  activeStep = queue.shift() || null;
  emit();
}

export function startOnboardingTour(steps) {
  suppressed = false;
  queue = [];
  activeStep = null;
  emit();
  steps.forEach(requestOnboardingStep);
}

export function clearOnboardingTour() {
  queue = [];
  activeStep = null;
  emit();
}

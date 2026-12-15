export type SystemFeedbackType = 'error' | 'warning' | 'info' | 'success';

export type SystemFeedbackMessage = {
  type: SystemFeedbackType;
  title: string;
  message: string;
};

const eventName = 'stamp-collection:feedback';

export function notifySystem(feedback: SystemFeedbackMessage) {
  window.dispatchEvent(new CustomEvent<SystemFeedbackMessage>(eventName, { detail: feedback }));
}

export function subscribeToSystemFeedback(listener: (feedback: SystemFeedbackMessage) => void) {
  const handleFeedback = (event: Event) => {
    listener((event as CustomEvent<SystemFeedbackMessage>).detail);
  };
  window.addEventListener(eventName, handleFeedback);
  return () => window.removeEventListener(eventName, handleFeedback);
}

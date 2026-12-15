import { useEffect, useState } from 'react';
import { notifySystem, subscribeToSystemFeedback, type SystemFeedbackMessage } from '../../services/systemFeedback';

export default function SystemFeedback() {
  const [alert, setAlert] = useState<SystemFeedbackMessage | null>(null);
  const [toast, setToast] = useState<SystemFeedbackMessage | null>(null);

  useEffect(() => {
    let toastTimer: number | undefined;
    const unsubscribe = subscribeToSystemFeedback((feedback) => {
      if (feedback.type === 'error') {
        window.clearTimeout(toastTimer);
        setAlert(feedback);
        setToast(null);
        return;
      }

      setToast(feedback);
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => setToast(null), 4500);
    });
    const handleError = () => notifySystem({
      type: 'error',
      title: 'Erro inesperado',
      message: 'Ocorreu um problema na aplicação. Recarregue a página para tentar novamente.',
    });
    const handleRejection = (event: PromiseRejectionEvent) => {
      if (event.reason instanceof Error && event.reason.name !== 'AbortError') {
        notifySystem({
          type: 'error',
          title: 'Operação não concluída',
          message: event.reason.message || 'Ocorreu um problema inesperado. Recarregue a página para tentar novamente.',
        });
      }
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);
    return () => {
      unsubscribe();
      window.clearTimeout(toastTimer);
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  return <>
    {alert && <div className="system-feedback-backdrop" role="presentation">
      <section className="system-feedback-dialog" role="alertdialog" aria-modal="true" aria-labelledby="system-feedback-title" aria-describedby="system-feedback-message">
        <div className="system-feedback-icon" aria-hidden="true">!</div>
        <p className="eyebrow">Estado do sistema</p>
        <h2 id="system-feedback-title">{alert.title}</h2>
        <p id="system-feedback-message">{alert.message}</p>
        <div className="system-feedback-actions">
          <button type="button" className="system-feedback-dismiss" onClick={() => setAlert(null)}>Fechar</button>
          <button type="button" className="primary-button" onClick={() => window.location.reload()}>Tentar novamente</button>
        </div>
      </section>
    </div>}
    {toast && <div className={`system-feedback-toast ${toast.type}`} role={toast.type === 'success' ? 'status' : 'alert'}>
      <div><strong>{toast.title}</strong><span>{toast.message}</span></div>
      <button type="button" aria-label="Fechar notificação" onClick={() => setToast(null)}>×</button>
    </div>}
  </>;
}

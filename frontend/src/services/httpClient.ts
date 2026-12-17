import { notifySystem } from './systemFeedback';
import { trackApiRequest } from './apiRequestActivity';
import { appPath } from '../utils/appPath';

export async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const finishRequest = trackApiRequest();
  try {
    let response: Response;
    try {
      response = await fetch(appPath(url), init);
    } catch (cause) {
      if (cause instanceof Error && cause.name === 'AbortError') throw cause;
      const message = 'Não foi possível contactar a API PHP local. Confirme que o servidor local está ativo e que a porta 8000 está disponível.';
      notifySystem({
        type: 'error',
        title: 'API indisponível',
        message: `${message} Inicie novamente a aplicação com npm run local ou npm run preview e tente outra vez.`,
      });
      throw new Error(message);
    }

    let payload: { error?: { message?: string } };
    try {
      payload = await response.json();
    } catch (cause) {
      if (cause instanceof Error && cause.name === 'AbortError') throw cause;
      const unavailable = response.status >= 500;
      const message = unavailable
        ? 'O servidor local não conseguiu comunicar com a API PHP. Confirme se o serviço PHP está ativo e a escutar na porta 8000.'
        : 'A API respondeu num formato inesperado. Confirme se o backend PHP está a funcionar corretamente.';
      notifySystem({
        type: 'error',
        title: unavailable ? 'API indisponível' : 'Resposta inválida',
        message: `${message} Código HTTP ${response.status}.`,
      });
      throw new Error(message);
    }

    if (!response.ok) {
      const serverMessage = payload?.error?.message;
      const message = serverMessage ?? 'O pedido não foi concluído.';
      const guidance = response.status >= 500
        ? 'Confirme se o MySQL está ativo e se backend/config.local.php e as migrações estão configurados.'
        : response.status === 404
          ? 'Confirme se o backend corresponde à versão atual do frontend.'
          : '';
      notifySystem({
        type: 'error',
        title: response.status >= 500 ? 'Erro no serviço' : 'Pedido não concluído',
        message: [message, guidance, `Código HTTP ${response.status}.`].filter(Boolean).join(' '),
      });
      throw new Error(message);
    }

    const method = (init.method ?? 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      notifySystem({
        type: 'success',
        title: 'Operação concluída',
        message: 'A alteração foi guardada com sucesso.',
      });
    }

    return payload as T;
  } finally {
    finishRequest();
  }
}

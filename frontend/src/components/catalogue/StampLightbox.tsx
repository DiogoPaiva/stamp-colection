import Icon from '../ui/Icon';
import { formatFaceValue } from '../../utils/faceValue';
import { titlePt } from '../../utils/titlePt';
import type { Stamp } from '../../types/catalogue';

export default function StampLightbox({ stamp, onClose }: { stamp: Stamp | null; onClose: () => void }) {
  if (!stamp) return null;
  const title = stamp.catalogue_name_pt || titlePt(stamp.catalogue_name || stamp.issue_title);
  return <div className="stamp-lightbox" role="dialog" aria-modal="true" aria-label={`Imagem ampliada: ${title}`} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="stamp-lightbox-panel"><button className="stamp-lightbox-close" type="button" onClick={onClose} aria-label="Fechar imagem ampliada"><Icon name="close" /></button>
      {stamp.image_url ? <img src={stamp.image_url} alt={title} /> : <div className="stamp-lightbox-empty"><Icon name="stamp" /><span>Sem imagem disponível</span></div>}
      <div className="stamp-lightbox-caption"><strong>{title}</strong><span>{formatFaceValue(stamp.face_text, stamp.currency_text) || 'Valor facial não indicado'} · Afinsa: {stamp.afinsa_number || '—'}</span></div>
    </div>
  </div>;
}

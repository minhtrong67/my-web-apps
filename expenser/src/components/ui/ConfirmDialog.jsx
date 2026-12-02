import { useT } from '../../i18n';
import Modal from './Modal';
import Button from './Button';
import Icon from './Icon';

export default function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmText, confirmIcon, danger = true, loading }) {
  const t = useT();
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={title || t('common.confirm')}
      footer={
        <div className="grid w-full grid-cols-2 gap-3">
          <Button variant="tonal" onClick={onClose} disabled={loading} className="w-full">
            {t('common.cancel')}
          </Button>
          <Button variant={danger ? 'danger' : 'filled'} icon={confirmIcon || (danger ? 'delete' : 'check')} onClick={onConfirm} loading={loading} className="w-full">
            {confirmText || t('common.delete')}
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-3">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${danger ? 'bg-error-container text-on-error-container' : 'bg-primary-container text-on-primary-container'}`}>
          <Icon name={danger ? 'warning' : 'help'} size={22} />
        </span>
        <p className="pt-2 text-body-lg text-on-surface-variant">{message}</p>
      </div>
    </Modal>
  );
}

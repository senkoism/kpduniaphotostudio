import { Modal } from './Modal';
import { Icon } from './Icon';

interface ConfirmDeleteProps {
  open: boolean;
  entityTitle: string;
  keyLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmDelete({
  open,
  entityTitle,
  keyLabel,
  onClose,
  onConfirm,
}: ConfirmDeleteProps) {
  return (
    <Modal
      open={open}
      title={`Hapus ${entityTitle}?`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-light" onClick={onClose}>
            Batal
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            <Icon name="trash-2" />
            <span>Hapus</span>
          </button>
        </>
      }
    >
      <p className="full" style={{ margin: 0 }}>
        Data <strong>{keyLabel}</strong> akan dihapus dan tidak bisa dikembalikan.
      </p>
    </Modal>
  );
}


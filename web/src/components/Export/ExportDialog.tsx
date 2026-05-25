import './Export.css';

interface ExportDialogProps {
  isOpen: boolean;
  currentFrame: number;
  totalFrames: number;
  percent: number;
  stage: 'idle' | 'processing' | 'encoding' | 'done' | 'error';
  error?: string;
  onCancel: () => void;
  onClose: () => void;
}

export function ExportDialog({
  isOpen,
  currentFrame,
  totalFrames,
  percent,
  stage,
  error,
  onCancel,
  onClose,
}: ExportDialogProps) {
  if (!isOpen) return null;

  const getStatusText = () => {
    switch (stage) {
      case 'processing':
        return `Processing frame ${currentFrame} of ${totalFrames}...`;
      case 'encoding':
        return 'Encoding video...';
      case 'done':
        return 'Export complete!';
      case 'error':
        return `Error: ${error}`;
      default:
        return 'Preparing...';
    }
  };

  return (
    <div className="export-overlay">
      <div className="export-dialog">
        <h2>Exporting Video</h2>

        <div className="export-progress">
          <div
            className="export-progress-bar"
            style={{ width: `${percent}%` }}
          />
        </div>

        <p className="export-status">{getStatusText()}</p>
        <p className="export-percent">{percent}%</p>

        <div className="export-actions">
          {stage === 'done' || stage === 'error' ? (
            <button onClick={onClose} className="export-button">
              Close
            </button>
          ) : (
            <button onClick={onCancel} className="export-button cancel">
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

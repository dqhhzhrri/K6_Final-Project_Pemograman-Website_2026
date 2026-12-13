import { getComplaintStatusBadgeClass } from './complaintUtils';
import { DEFAULT_AVATAR } from '../../services/tenantService';

export default function ComplaintCard({ item, onDetail }) {
  return (
    <article className="kost-card complaint-card">
      <div className="complaint-card-header">
        <div className="complaint-user">
          <img
            src={item.avatar || DEFAULT_AVATAR}
            alt={item.tenantName}
            className="complaint-avatar"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = DEFAULT_AVATAR;
            }}
          />
          <div className="complaint-user-info">
            <div className="complaint-user-name">{item.tenantName}</div>
            <div className="complaint-user-meta">{item.room}</div>
            <div className="complaint-user-meta">{item.submittedAt}</div>
          </div>
        </div>

        <span className={getComplaintStatusBadgeClass(item.status)}>
          {item.status}
        </span>
      </div>

      <hr className="complaint-card-divider" />

      <div className="complaint-card-body">
        <p className="complaint-description">{item.description}</p>
        {item.response && (
          <div className="complaint-reply-preview">
            <span className="complaint-reply-label">Tanggapan:</span>{' '}
            {item.response}
          </div>
        )}
      </div>

      <div className="complaint-card-footer">
        <button
          type="button"
          className="complaint-detail-btn"
          onClick={() => onDetail(item)}
        >
          Detail
        </button>
      </div>
    </article>
  );
}

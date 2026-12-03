export default function SummaryCard({ title, value, subtitle, onDetailClick}){
    return (
        <div className="kost-card summary-card">
            <div className="summary-title">{title}</div>
            <div className="summary-value">{value}</div>
            {subtitle && <div className="summary-subtitle">{subtitle}</div>}
            {onDetailClick && (
                <button
                  type="button"
                  className="summary-detail-btn"
                  onClick={onDetailClick}
                >
                  Detail
                </button>


            )}
        </div>
    );
}
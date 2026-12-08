import { useState } from 'react';
import Button from '../../components/common/Button';
import useKostkuData from '../../hooks/useKostkuData';
import { getSession } from '../../services/authService';
import { addComplaint, getComplaints } from '../../services/complaintService';
import { formatComplaintTimestamp } from '../../components/owner/complaintUtils';

export default function Complaint() {
  useKostkuData();
  const user = getSession();
  const [text, setText] = useState('');
  const mine = getComplaints().filter((c) => c.tenantId === user.id);

  function send() {
    addComplaint({ tenantId: user.id, description: text });
    setText('');
  }

  return (
    <div className="stack">
      <section className="t-card">
        <h1 className="pay-title">Komplain</h1>
        <label htmlFor="komplain">Apa yang perlu diperbaiki?</label>
        <textarea id="komplain" rows="4" maxLength="500" value={text} onChange={(e) => setText(e.target.value)} />
        <Button disabled={!text.trim()} onClick={send}>Kirim komplain</Button>
      </section>
      {mine.map((c) => (
        <section className="t-card" key={c.id}>
          <div className="t-card-label">{formatComplaintTimestamp(c.createdAt)}, {c.status}</div>
          <p>{c.description}</p>
          {c.response && <p className="reply"><strong>Balasan pemilik:</strong> {c.response}</p>}
        </section>
      ))}
    </div>
  );
}
